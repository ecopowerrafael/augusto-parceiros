/* global console */
import express from 'express'
import { randomUUID } from 'node:crypto'
import { getDatabasePool, withTransaction } from './database.js'
import { consumeRateLimit, requireCsrf, requireRole, writeAudit, writeAuditWithExecutor, validationError } from './auth.js'
import { actionSchema, billingItemSchema, documentSchema, evaluateService, externalQuerySchema, fieldSchema, messageSchema, optionSchema, queryMappingSchema, ruleSchema, sectionSchema, serviceBillingSchema, serviceSchema, simulationRequestSchema, validateConfiguration, vehicleModificationDocumentSchema, vehicleModificationMessageSchema, vehicleModificationSchema } from './service-config.js'
import { HYBRID_SERVICES, isCommercialBillingReady, validateHybridPublication } from './commercial-config.js'
import { isGenericCommercialBillingReady } from './commercial-rules.js'
import { changeServiceVersionStatus, changeServiceVersionStatusOnConnection } from './service-version-publication.js'
import { MODIFICATION_RULE_CATALOG } from './modification-details.js'
import { evaluateCommission } from './commissions.js'

const router = express.Router()
const JSON_COLUMNS = new Set(['conditions', 'technical_limits', 'calculation', 'condition_expression', 'visibility_condition', 'required_condition', 'editability_condition', 'default_value', 'payload', 'supported_fields'])
const valueType = (value) => value === null ? 'null' : value === undefined ? 'undefined' : Array.isArray(value) ? 'array' : typeof value
function editorErrorDetails(error) {
  return {
    errorName: error instanceof Error ? error.name : typeof error,
    message: error instanceof Error ? error.message : String(error),
    code: error?.code || 'UNKNOWN',
    stack: error instanceof Error ? error.stack : undefined,
  }
}
function logEditorFailure(requestId, stage, error, metadata = {}) {
  console.error(JSON.stringify({ event: 'editor_processing_failed', requestId, stage, ...editorErrorDetails(error), ...metadata }))
}
function logEditorStage(stage, requestId, metadata = {}) {
  console.log(JSON.stringify({ event: stage, requestId, ...metadata }))
}
function parseJsonValue(value, context) {
  if (value === null || value === undefined || typeof value !== 'string') return value === undefined ? null : value
  try {
    return JSON.parse(value)
  } catch (error) {
    const enriched = new Error(error instanceof Error ? error.message : String(error), { cause: error })
    enriched.code = 'EDITOR_CONFIG_JSON_INVALID'
    logEditorFailure(context.requestId, context.stage, error, { rowIndex: context.rowIndex, column: context.column, valueType: valueType(value), normalizedCode: enriched.code })
    throw enriched
  }
}
function parseConfigRows(rows, stage, requestId) {
  return rows.map((row, rowIndex) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, JSON_COLUMNS.has(key) ? parseJsonValue(value, { requestId, stage, rowIndex, column: key }) : value])))
}
function runEditorStage(stage, requestId, callback) {
  try {
    return callback()
  } catch (error) {
    logEditorFailure(requestId, stage, error)
    throw error
  }
}
const json = (value) => parseJsonValue(value, { requestId: null, stage: 'data_sources', rowIndex: null, column: 'supported_fields' })
const bodyError = (response, parsed) => response.status(400).json(validationError(parsed.error))
const id = () => randomUUID()
const actor = (request) => request.auth.user.id
const publicBillingName = (item) => item?.code === 'TRANSFER_FEE' ? 'Taxa de modificação' : item?.name
const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
async function timedQuery(pool, operation, sql, params, requestId = null) { const startedAt = Date.now(); try { const result = await pool.query(sql, params); console.log(JSON.stringify({ event: 'service_editor_query', requestId, operation, durationMs: Date.now() - startedAt })); return result } catch (error) { console.error(JSON.stringify({ event: 'service_editor_query_failed', requestId, operation, durationMs: Date.now() - startedAt, code: error.code || 'UNKNOWN', errno: error.errno || null, sqlState: error.sqlState || null })); throw error } }
async function updateRow(table, rowId, values, mapping) { const entries = Object.entries(mapping).filter(([key]) => values[key] !== undefined); if (!entries.length) return 0; const set = entries.map(([, column]) => `${column} = ?`).join(', '); const params = entries.map(([key]) => values[key]); params.push(rowId); const [result] = await getDatabasePool().execute(`UPDATE ${table} SET ${set}, updated_at = UTC_TIMESTAMP() WHERE id = ?`, params); return result.affectedRows }
export const serviceSlugFromName = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 170) || 'servico'
export const serviceCodeFromName = (value) => String(value || '').trim() ? serviceSlugFromName(value).replace(/-/g, '_').toUpperCase().slice(0, 56) : 'SERVICE'
async function normalizeServicePayload(connection, payload) {
  const raw = { ...payload }
  const baseCode = raw.code ? String(raw.code).trim().toUpperCase() : serviceCodeFromName(raw.name)
  const baseSlug = raw.slug ? String(raw.slug).trim().toLowerCase() : serviceSlugFromName(raw.name)
  let code = baseCode; let slug = baseSlug; let suffix = 1
  while (true) {
    const [rows] = await connection.execute('SELECT code, slug FROM services WHERE code = ? OR slug = ? LIMIT 1 FOR UPDATE', [code, slug])
    if (!rows[0]) break
    suffix += 1; code = `${baseCode.slice(0, 60 - String(suffix).length - 1)}_${suffix}`; slug = `${baseSlug.slice(0, 180 - String(suffix).length - 1)}-${suffix}`
  }
  const parsed = serviceSchema.safeParse({ ...raw, code, slug })
  if (!parsed.success) { const error = new Error('INVALID_SERVICE_CONFIGURATION'); error.details = parsed.error; throw error }
  return parsed.data
}

export async function loadEditor(versionId, requestId = null, pool = getDatabasePool()) {
  const [[version]] = await timedQuery(pool, 'editor.version', `SELECT v.*, s.code, s.name AS service_name, s.slug, s.category, s.short_description, s.detailed_description, s.service_type, s.availability_mode, s.is_active, s.available_to_client, s.available_to_partner FROM service_versions v JOIN services s ON s.id = v.service_id WHERE v.id = ? LIMIT 1`, [versionId], requestId)
  if (!version) return null
  const [[sections], [fields], [options], [billingItems], [rules], [documents], [messages], [queries], [ruleActions]] = await Promise.all([
    timedQuery(pool, 'editor.sections', 'SELECT * FROM service_form_sections WHERE service_version_id = ? ORDER BY display_order, label', [versionId], requestId),
    timedQuery(pool, 'editor.fields', 'SELECT * FROM service_form_fields WHERE service_version_id = ? ORDER BY display_order, label', [versionId], requestId),
    timedQuery(pool, 'editor.options', 'SELECT o.* FROM service_field_options o JOIN service_form_fields f ON f.id = o.field_id WHERE f.service_version_id = ? ORDER BY o.display_order, o.option_label', [versionId], requestId),
    timedQuery(pool, 'editor.billing_items', `SELECT sbi.*, bi.code, bi.name, bi.description, bi.default_amount_cents, bi.amount_status, bi.charge_nature, bi.payment_mode, bi.status AS item_status FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = ? AND bi.status NOT IN ('INACTIVE', 'ARCHIVED') ORDER BY sbi.display_order, bi.name`, [versionId], requestId),
    timedQuery(pool, 'editor.rules', "SELECT r.*, vc.code AS vehicle_category_code FROM technical_rules r LEFT JOIN vehicle_categories vc ON vc.id = r.vehicle_category_id WHERE r.service_version_id = ? AND r.status <> 'ARCHIVED' ORDER BY r.priority, r.name", [versionId], requestId),
    timedQuery(pool, 'editor.documents', 'SELECT * FROM service_documents WHERE service_version_id = ? ORDER BY display_order, name', [versionId], requestId),
    timedQuery(pool, 'editor.messages', 'SELECT * FROM service_messages WHERE service_version_id = ? ORDER BY display_order, message_key', [versionId], requestId),
    timedQuery(pool, 'editor.external_queries', `SELECT q.*, ds.code AS source_code, ds.name AS source_name FROM service_external_queries q JOIN service_data_sources ds ON ds.id = q.source_id WHERE q.service_version_id = ? ORDER BY q.query_key`, [versionId], requestId),
    timedQuery(pool, 'editor.rule_actions', 'SELECT a.* FROM technical_rule_actions a JOIN technical_rules r ON r.id = a.technical_rule_id WHERE r.service_version_id = ? ORDER BY a.technical_rule_id, a.display_order, a.id', [versionId], requestId),
  ])
  logEditorStage('editor.queries_completed', requestId, { versionId, counts: { sections: sections.length, fields: fields.length, options: options.length, billingItems: billingItems.length, rules: rules.length, documents: documents.length, messages: messages.length, externalQueries: queries.length, ruleActions: ruleActions.length } })
  const parsedSections = runEditorStage('editor.sections_mapped', requestId, () => parseConfigRows(sections, 'editor.sections_mapped', requestId)); logEditorStage('editor.sections_mapped', requestId, { count: parsedSections.length })
  const parsedFields = runEditorStage('editor.fields_mapped', requestId, () => parseConfigRows(fields, 'editor.fields_mapped', requestId)); logEditorStage('editor.fields_mapped', requestId, { count: parsedFields.length })
  const parsedOptionsAll = runEditorStage('editor.options_mapped', requestId, () => parseConfigRows(options, 'editor.options_mapped', requestId)); logEditorStage('editor.options_mapped', requestId, { count: parsedOptionsAll.length })
  const parsedRuleActions = runEditorStage('editor.rule_actions_mapped', requestId, () => parseConfigRows(ruleActions, 'editor.rule_actions_mapped', requestId)); logEditorStage('editor.rule_actions_mapped', requestId, { count: parsedRuleActions.length })
  const parsedRules = runEditorStage('editor.rules_mapped', requestId, () => parseConfigRows(rules, 'editor.rules_mapped', requestId).map((rule) => ({ ...rule, actions: parsedRuleActions.filter((action) => action.technical_rule_id === rule.id) }))); logEditorStage('editor.rules_mapped', requestId, { count: parsedRules.length })
  const parsedBilling = runEditorStage('editor.billing_items_mapped', requestId, () => parseConfigRows(billingItems, 'editor.billing_items_mapped', requestId).map((item) => ({ ...item, name: publicBillingName(item) }))); logEditorStage('editor.billing_items_mapped', requestId, { count: parsedBilling.length })
  const parsedDocuments = runEditorStage('editor.documents_mapped', requestId, () => parseConfigRows(documents, 'editor.documents_mapped', requestId)); logEditorStage('editor.documents_mapped', requestId, { count: parsedDocuments.length })
  const parsedMessages = runEditorStage('editor.messages_mapped', requestId, () => parseConfigRows(messages, 'editor.messages_mapped', requestId)); logEditorStage('editor.messages_mapped', requestId, { count: parsedMessages.length })
  const parsedQueries = runEditorStage('editor.external_queries_mapped', requestId, () => parseConfigRows(queries, 'editor.external_queries_mapped', requestId)); logEditorStage('editor.external_queries_mapped', requestId, { count: parsedQueries.length })
  const stateField = parsedFields.find((field) => field.field_key === 'vehicle_target.state')
  const nonStateOptions = parsedOptionsAll.filter((option) => !stateField || option.field_id !== stateField.id)
  const persistedStateOptions = parsedOptionsAll.filter((option) => stateField && option.field_id === stateField.id && ['SP', 'OTHER_STATE'].includes(option.option_value))
  const stateOptions = stateField ? [
    persistedStateOptions.find((option) => option.option_value === 'SP') || { id: 'ui-sao-paulo', field_id: stateField.id, option_value: 'SP', option_label: 'São Paulo', display_order: 998 },
    persistedStateOptions.find((option) => option.option_value === 'OTHER_STATE') || { id: 'ui-other-state', field_id: stateField.id, option_value: 'OTHER_STATE', option_label: 'Outros estados', display_order: 999 },
  ] : []
  const parsedOptions = [...nonStateOptions, ...stateOptions]
  const isVehicleTransfer = String(version.code).toUpperCase() === 'VEHICLE_TRANSFER'
  const fieldsForPresentation = isVehicleTransfer ? parsedFields.map((field) => field.field_key === 'transfer.document_type' ? { ...field, label: 'Você já possui a ATPV-e emitida ou o documento de venda físico?', description: 'Se ainda não possui o documento, selecione a opção de emissão/orientação. A equipe poderá anexar a ATPV-e produzida após o pagamento.' } : field) : parsedFields
  const optionsForPresentation = isVehicleTransfer ? parsedOptions.map((option) => option.field_id === fieldsForPresentation.find((field) => field.field_key === 'transfer.document_type')?.id && option.option_value === 'UNKNOWN' ? { ...option, option_label: 'Não, preciso de emissão/orientação' } : option) : parsedOptions
  const documentsForPresentation = isVehicleTransfer ? parsedDocuments.map((document) => document.document_code === 'SALE_DOCUMENT' ? { ...document, requirement_type: 'CONDITIONAL', condition_expression: { any: [{ field: 'transfer.document_type', operator: 'EQUALS', value: 'ATPV_E_DIGITAL' }, { field: 'transfer.document_type', operator: 'EQUALS', value: 'CRV_PAPER' }] }, description: 'Envie somente se já possuir a ATPV-e emitida ou o documento de venda físico.' } : document) : parsedDocuments
  const conditions = [...fieldsForPresentation.flatMap((field) => [field.visibility_condition, field.required_condition, field.editability_condition]), ...parsedRules.map((rule) => rule.conditions), ...parsedBilling.map((item) => item.condition_expression), ...documentsForPresentation.map((item) => item.condition_expression), ...parsedMessages.map((item) => item.condition_expression), ...parsedQueries.filter((query) => query.plate_field_key).map((query) => ({ field: query.plate_field_key }))].filter(Boolean)
  const validationErrors = runEditorStage('editor.validation_completed', requestId, () => validateConfiguration(fieldsForPresentation, conditions)); logEditorStage('editor.validation_completed', requestId, { errorCount: validationErrors.length })
  const editor = { version, sections: parsedSections, fields: fieldsForPresentation, options: optionsForPresentation, billingItems: parsedBilling, rules: parsedRules, documents: documentsForPresentation, messages: parsedMessages, queries: parsedQueries, validationErrors }
  logEditorStage('editor.response_built', requestId, { versionId })
  return editor
}

export function simulateLoadedService(editor, payload) {
  if (editor.validationErrors.length) { const error = new Error('INVALID_SERVICE_CONFIGURATION'); error.code = 'INVALID_SERVICE_CONFIGURATION'; error.details = editor.validationErrors; throw error }
  const result = evaluateService({ fields: editor.fields, options: editor.options, billingItems: editor.billingItems, rules: editor.rules, documents: editor.documents, messages: editor.messages, answers: payload.answers, context: payload.fixtureContext, modificationCatalog: editor.modificationCatalog || [] })
  return { result, simulated: true, version: editor.version.version_number, externalCalls: 0 }
}

export async function loadActiveModificationCatalog(pool) {
  const [catalog] = await pool.execute('SELECT vm.*, bi.default_amount_cents AS billing_amount_cents FROM vehicle_modifications vm LEFT JOIN billing_items bi ON bi.id = vm.billing_item_id WHERE vm.status = \'ACTIVE\' ORDER BY vm.category, vm.display_order, vm.name')
  if (!catalog.length) return catalog
  const [categoryScopes] = await pool.execute('SELECT vmc.modification_id, vc.code FROM vehicle_modification_categories vmc JOIN vehicle_categories vc ON vc.id = vmc.vehicle_category_id')
  const [ufScopes] = await pool.execute('SELECT modification_id, uf FROM vehicle_modification_ufs')
  const [documents] = await pool.execute('SELECT * FROM vehicle_modification_documents ORDER BY modification_id, display_order, name')
  const categoriesByModification = new Map(); const ufsByModification = new Map()
  for (const scope of categoryScopes) { const values = categoriesByModification.get(scope.modification_id) || []; values.push(scope.code); categoriesByModification.set(scope.modification_id, values) }
  for (const scope of ufScopes) { const values = ufsByModification.get(scope.modification_id) || []; values.push(scope.uf); ufsByModification.set(scope.modification_id, values) }
  return catalog.map((item) => ({ ...item, vehicle_category_codes: categoriesByModification.get(item.id) || [], ufs: ufsByModification.get(item.id) || [], documents: documents.filter((document) => document.modification_id === item.id) }))
}

async function insertVersion(connection, serviceId, userId, sourceVersionId = null) {
  const [rows] = await connection.execute('SELECT COALESCE(MAX(version_number), 0) + 1 AS next_version FROM service_versions WHERE service_id = ?', [serviceId])
  const versionId = id(); await connection.execute('INSERT INTO service_versions (id, service_id, version_number, status, source_version_id, created_by, updated_by) VALUES (?, ?, ?, \'DRAFT\', ?, ?, ?)', [versionId, serviceId, rows[0].next_version, sourceVersionId, userId, userId]); return versionId
}

async function cloneVersion(connection, sourceVersionId, targetVersionId) {
  const sectionMap = new Map(); const fieldMap = new Map(); const queryMap = new Map(); const ruleMap = new Map()
  const [sections] = await connection.execute('SELECT * FROM service_form_sections WHERE service_version_id = ?', [sourceVersionId])
  for (const row of sections) { const newId = id(); sectionMap.set(row.id, newId); await connection.execute('INSERT INTO service_form_sections (id, service_version_id, stable_key, label, description, display_order, visibility_condition) VALUES (?, ?, ?, ?, ?, ?, ?)', [newId, targetVersionId, row.stable_key, row.label, row.description, row.display_order, row.visibility_condition]) }
  const [fields] = await connection.execute('SELECT * FROM service_form_fields WHERE service_version_id = ?', [sourceVersionId])
  for (const row of fields) { const newId = id(); fieldMap.set(row.id, newId); await connection.execute('INSERT INTO service_form_fields (id, service_version_id, section_id, field_key, label, description, placeholder, field_type, default_value, unit, is_required, is_editable, min_value, max_value, display_order, visibility_condition, required_condition, editability_condition, data_origin, source_path, calculation) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [newId, targetVersionId, sectionMap.get(row.section_id) || null, row.field_key, row.label, row.description, row.placeholder, row.field_type, row.default_value, row.unit, row.is_required, row.is_editable, row.min_value, row.max_value, row.display_order, row.visibility_condition, row.required_condition, row.editability_condition, row.data_origin, row.source_path, row.calculation]) }
  const [options] = await connection.execute('SELECT * FROM service_field_options WHERE field_id IN (SELECT id FROM service_form_fields WHERE service_version_id = ?)', [sourceVersionId])
  for (const row of options) await connection.execute('INSERT INTO service_field_options (id, field_id, option_value, option_label, display_order) VALUES (?, ?, ?, ?, ?)', [id(), fieldMap.get(row.field_id), row.option_value, row.option_label, row.display_order])
  const [billing] = await connection.execute("SELECT sbi.* FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = ? AND bi.status NOT IN ('INACTIVE', 'ARCHIVED')", [sourceVersionId])
  for (const row of billing) await connection.execute('INSERT INTO service_billing_items (id, service_version_id, billing_item_id, billing_mode, quantity, quantity_expression, amount_override_cents, discount_allowed, editable_by_admin, visible_to_partner, visible_to_client, include_in_total, condition_expression, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id(), targetVersionId, row.billing_item_id, row.billing_mode, row.quantity, row.quantity_expression, row.amount_override_cents, row.discount_allowed, row.editable_by_admin, row.visible_to_partner, row.visible_to_client, row.include_in_total, row.condition_expression, row.display_order])
  const [queries] = await connection.execute('SELECT * FROM service_external_queries WHERE service_version_id = ?', [sourceVersionId])
  for (const row of queries) { const newId = id(); queryMap.set(row.id, newId); await connection.execute('INSERT INTO service_external_queries (id, service_version_id, source_id, query_key, label, context_key, plate_field_key, is_required, is_enabled) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [newId, targetVersionId, row.source_id, row.query_key, row.label, row.context_key, row.plate_field_key, row.is_required, row.is_enabled]) }
  const [mappings] = await connection.execute('SELECT * FROM service_query_mappings WHERE query_id IN (SELECT id FROM service_external_queries WHERE service_version_id = ?)', [sourceVersionId])
  for (const row of mappings) await connection.execute('INSERT INTO service_query_mappings (id, query_id, target_field_key, normalized_path, data_origin) VALUES (?, ?, ?, ?, ?)', [id(), queryMap.get(row.query_id), row.target_field_key, row.normalized_path, row.data_origin])
  const [rules] = await connection.execute('SELECT * FROM technical_rules WHERE service_version_id = ?', [sourceVersionId])
  for (const row of rules) { const newId = id(); ruleMap.set(row.id, newId); await connection.execute('INSERT INTO technical_rules (id, service_id, service_version_id, name, description, vehicle_category_id, uf, conditions, technical_limits, expected_result, reference_text, last_verified_at, status, priority, version, internal_notes, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, \'DRAFT\', ?, ?, ?, ?, ?)', [newId, row.service_id, targetVersionId, row.name, row.description, row.vehicle_category_id, row.uf, row.conditions, row.technical_limits, row.expected_result, row.reference_text, row.last_verified_at, row.priority, row.version + 1, row.internal_notes, row.created_by, row.updated_by]) }
  const [actions] = await connection.execute('SELECT a.* FROM technical_rule_actions a JOIN technical_rules r ON r.id = a.technical_rule_id WHERE r.service_version_id = ?', [sourceVersionId])
  for (const row of actions) await connection.execute('INSERT INTO technical_rule_actions (id, technical_rule_id, action_type, target_key, payload, display_order) VALUES (?, ?, ?, ?, ?, ?)', [id(), ruleMap.get(row.technical_rule_id), row.action_type, row.target_key, row.payload, row.display_order])
  const [documents] = await connection.execute('SELECT * FROM service_documents WHERE service_version_id = ?', [sourceVersionId]); for (const row of documents) await connection.execute('INSERT INTO service_documents (id, service_version_id, document_code, name, description, requirement_type, condition_expression, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id(), targetVersionId, row.document_code, row.name, row.description, row.requirement_type, row.condition_expression, row.display_order])
  const [messages] = await connection.execute('SELECT * FROM service_messages WHERE service_version_id = ?', [sourceVersionId]); for (const row of messages) await connection.execute('INSERT INTO service_messages (id, service_version_id, message_key, severity, content, condition_expression, display_order) VALUES (?, ?, ?, ?, ?, ?, ?)', [id(), targetVersionId, row.message_key, row.severity, row.content, row.condition_expression, row.display_order])
}

const COMMERCIAL_VERSION_COMPONENTS = Object.freeze(['sections', 'fields', 'options', 'billing', 'externalQueries', 'queryMappings', 'rules', 'ruleActions', 'documents', 'messages'])

export function isCommercialVersionIntegrityComplete(sourceCounts, targetCounts) {
  return COMMERCIAL_VERSION_COMPONENTS.every((component) => Number(sourceCounts?.[component] || 0) === Number(targetCounts?.[component] || 0))
}

async function readVersionComponentCounts(connection, versionId) {
  const [[sections]] = await connection.execute('SELECT COUNT(*) AS count FROM service_form_sections WHERE service_version_id = ?', [versionId])
  const [[fields]] = await connection.execute('SELECT COUNT(*) AS count FROM service_form_fields WHERE service_version_id = ?', [versionId])
  const [[options]] = await connection.execute('SELECT COUNT(*) AS count FROM service_field_options o JOIN service_form_fields f ON f.id = o.field_id WHERE f.service_version_id = ?', [versionId])
  // Cloning intentionally omits inactive/archived billing links, matching cloneVersion.
  // Compare the effective commercial set while preserving historical published links.
  const [[billing]] = await connection.execute("SELECT COUNT(*) AS count FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = ? AND bi.status NOT IN ('INACTIVE', 'ARCHIVED')", [versionId])
  const [[externalQueries]] = await connection.execute('SELECT COUNT(*) AS count FROM service_external_queries WHERE service_version_id = ?', [versionId])
  const [[queryMappings]] = await connection.execute('SELECT COUNT(*) AS count FROM service_query_mappings m JOIN service_external_queries q ON q.id = m.query_id WHERE q.service_version_id = ?', [versionId])
  const [[rules]] = await connection.execute('SELECT COUNT(*) AS count FROM technical_rules WHERE service_version_id = ?', [versionId])
  const [[ruleActions]] = await connection.execute('SELECT COUNT(*) AS count FROM technical_rule_actions a JOIN technical_rules r ON r.id = a.technical_rule_id WHERE r.service_version_id = ?', [versionId])
  const [[documents]] = await connection.execute('SELECT COUNT(*) AS count FROM service_documents WHERE service_version_id = ?', [versionId])
  const [[messages]] = await connection.execute('SELECT COUNT(*) AS count FROM service_messages WHERE service_version_id = ?', [versionId])
  return { sections: Number(sections.count), fields: Number(fields.count), options: Number(options.count), billing: Number(billing.count), externalQueries: Number(externalQueries.count), queryMappings: Number(queryMappings.count), rules: Number(rules.count), ruleActions: Number(ruleActions.count), documents: Number(documents.count), messages: Number(messages.count) }
}

async function assertClonedVersionIntegrity(connection, sourceVersionId, targetVersionId) {
  const [sourceCounts, targetCounts] = await Promise.all([readVersionComponentCounts(connection, sourceVersionId), readVersionComponentCounts(connection, targetVersionId)])
  if (!isCommercialVersionIntegrityComplete(sourceCounts, targetCounts)) {
    const error = new Error('COMMERCIAL_VERSION_INTEGRITY_FAILED'); error.code = 'COMMERCIAL_VERSION_INTEGRITY_FAILED'; error.details = [{ sourceCounts, targetCounts }]; throw error
  }
}

export function parseCommercialPriceChanges(body, allowedServiceCodes = new Set(HYBRID_SERVICES.map((item) => item.code))) {
  if (!Array.isArray(body?.changes) || body.changes.length === 0 || body.changes.length > 100) {
    const error = new Error('COMMERCIAL_PRICE_CHANGES_REQUIRED'); error.code = 'COMMERCIAL_PRICE_CHANGES_REQUIRED'; throw error
  }
  const seen = new Set()
  return body.changes.map((change) => {
    const serviceCode = String(change?.serviceCode || '')
    const billingItemCode = String(change?.billingItemCode || '')
    const key = `${serviceCode}:${billingItemCode}`
    const amount = change?.amountOverrideCents
    if (!allowedServiceCodes.has(serviceCode) || !/^[A-Z0-9_]{2,80}$/.test(serviceCode) || !/^[A-Z0-9_]{2,80}$/.test(billingItemCode) || seen.has(key)) {
      const error = new Error('INVALID_COMMERCIAL_PRICE_CHANGE'); error.code = 'INVALID_COMMERCIAL_PRICE_CHANGE'; throw error
    }
    if (amount !== null && (!Number.isSafeInteger(amount) || amount < 0 || amount > 999999999999)) {
      const error = new Error('INVALID_COMMERCIAL_PRICE_AMOUNT'); error.code = 'INVALID_COMMERCIAL_PRICE_AMOUNT'; throw error
    }
    seen.add(key)
    return { serviceCode, billingItemCode, amountOverrideCents: amount }
  })
}

async function ensureCommercialPriceDraft(connection, serviceCode, actorId) {
  const [[service]] = await connection.execute('SELECT id, code FROM services WHERE code = ? AND is_active = 1 FOR UPDATE', [serviceCode])
  if (!service) { const error = new Error('SERVICE_NOT_FOUND'); error.code = 'SERVICE_NOT_FOUND'; throw error }
  const [[published]] = await connection.execute("SELECT id, version_number FROM service_versions WHERE service_id = ? AND status = 'PUBLISHED' ORDER BY version_number DESC LIMIT 1 FOR UPDATE", [service.id])
  if (!published) { const error = new Error('PUBLISHED_VERSION_NOT_FOUND'); error.code = 'PUBLISHED_VERSION_NOT_FOUND'; throw error }
  // A matching source_version_id does not prove that a draft contains a complete clone.
  // Price-only publication must never mutate an administrative draft of unknown integrity.
  const versionId = await insertVersion(connection, service.id, actorId, published.id)
  await cloneVersion(connection, published.id, versionId)
  await assertClonedVersionIntegrity(connection, published.id, versionId)
  return { service, published, versionId, created: true }
}

export function createServiceRouter({ databaseRequired, activeAccount }) {
  router.use(databaseRequired, requireRole('ADMINISTRATOR'), activeAccount)
  router.get('/services', async (request, response) => {
    const q = String(request.query.q || '').trim().slice(0, 80); const status = String(request.query.status || '').trim().toUpperCase(); const category = String(request.query.category || '').trim().slice(0, 80); const params = []; const clauses = []
    if (q) { clauses.push('(s.name LIKE ? OR s.code LIKE ? OR s.slug LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`) }
    if (status === 'ACTIVE' || status === 'INACTIVE') { clauses.push('s.is_active = ?'); params.push(status === 'ACTIVE' ? 1 : 0) }
    if (category) { clauses.push('s.category = ?'); params.push(category) }
    const filter = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const [items] = await getDatabasePool().execute(`SELECT s.id, s.code, s.name, s.slug, s.category, s.service_type, s.is_active, s.available_to_client, s.available_to_partner, s.availability_mode, s.display_order, s.updated_at, (SELECT COUNT(*) FROM service_versions v WHERE v.service_id = s.id) AS version_count, (SELECT MAX(v.version_number) FROM service_versions v WHERE v.service_id = s.id) AS latest_version, (SELECT v.status FROM service_versions v WHERE v.service_id = s.id ORDER BY v.version_number DESC LIMIT 1) AS latest_version_status,
      (SELECT GROUP_CONCAT(uf ORDER BY uf SEPARATOR ', ') FROM service_ufs WHERE service_id=s.id AND is_available=1) AS states,
      pub.version_number AS published_version,
      (SELECT SUM(COALESCE(link.amount_override_cents, item.default_amount_cents))
       FROM service_billing_items link JOIN billing_items item ON item.id=link.billing_item_id
       WHERE link.service_version_id=pub.id AND item.charge_nature='HONORARY'
       AND item.status NOT IN ('INACTIVE','ARCHIVED') AND link.include_in_total=1 AND link.billing_mode='REQUIRED') AS fees
      FROM services s LEFT JOIN service_versions pub ON pub.id=(
        SELECT v.id FROM service_versions v WHERE v.service_id=s.id AND v.status='PUBLISHED' ORDER BY v.version_number DESC LIMIT 1
      ) ${filter} ORDER BY s.display_order, s.name`, params)
    response.json({ items })
  })

  router.post('/services', requireCsrf, async (request, response) => {
    try {
      const result = await withTransaction(async (connection) => { const data = await normalizeServicePayload(connection, request.body); const serviceId = id(); await connection.execute(`INSERT INTO services (id, code, name, slug, short_description, detailed_description, category, service_type, availability_mode, is_active, available_to_client, available_to_partner, display_order, general_guidance, internal_notes, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?, ?, ?)`, [serviceId, data.code, data.name, data.slug, data.shortDescription || null, data.detailedDescription || null, data.category, data.serviceType, data.availabilityMode, data.displayOrder, data.generalGuidance || null, data.internalNotes || null, actor(request), actor(request)]); const versionId = await insertVersion(connection, serviceId, actor(request)); return { serviceId, versionId, code: data.code, slug: data.slug } })
      await writeAudit(actor(request), 'SERVICE_CREATED', 'service', result.serviceId, { versionId: result.versionId }); response.status(201).json(result)
    } catch (error) { if (error.code === 'INVALID_SERVICE_CONFIGURATION') return response.status(400).json({ error: error.code }); if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'SERVICE_CODE_OR_SLUG_ALREADY_EXISTS' }); throw error }
  })

  router.patch('/services/:serviceId', requireCsrf, async (request, response) => {
    const parsed = serviceSchema.partial().safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const affected = await updateRow('services', request.params.serviceId, d, { code: 'code', name: 'name', slug: 'slug', shortDescription: 'short_description', detailedDescription: 'detailed_description', category: 'category', serviceType: 'service_type', availabilityMode: 'availability_mode', displayOrder: 'display_order', availableToClient: 'available_to_client', availableToPartner: 'available_to_partner', isActive: 'is_active', generalGuidance: 'general_guidance', internalNotes: 'internal_notes' }); if (!affected) return response.status(404).json({ error: 'SERVICE_NOT_FOUND' }); await writeAudit(actor(request), 'SERVICE_UPDATED', 'service', request.params.serviceId, { fields: Object.keys(d), lifecycle: d.isActive === undefined ? undefined : (d.isActive ? 'ACTIVATED' : 'DEACTIVATED') }); response.json({ status: 'updated' })
  })

  router.delete('/services/:serviceId', requireCsrf, asyncRoute(async (request, response) => {
    try {
      await withTransaction(async (connection) => {
        const [[service]] = await connection.execute('SELECT id, code FROM services WHERE id = ? FOR UPDATE', [request.params.serviceId])
        if (!service) { const error = new Error('SERVICE_NOT_FOUND'); error.code = 'SERVICE_NOT_FOUND'; throw error }
        const [[history]] = await connection.execute('SELECT (SELECT COUNT(*) FROM budgets WHERE service_code = ?) AS budgets, (SELECT COUNT(*) FROM service_orders WHERE service_code = ?) AS orders', [service.code, service.code])
        if (Number(history.budgets) || Number(history.orders)) { const error = new Error('SERVICE_HAS_OPERATIONAL_HISTORY'); error.code = 'SERVICE_HAS_OPERATIONAL_HISTORY'; throw error }
        const [result] = await connection.execute('DELETE FROM services WHERE id = ?', [service.id])
        if (!result.affectedRows) { const error = new Error('SERVICE_NOT_FOUND'); error.code = 'SERVICE_NOT_FOUND'; throw error }
        await writeAuditWithExecutor(connection, actor(request), 'SERVICE_DELETED', 'service', service.id, { code: service.code })
      })
      response.status(204).send()
    } catch (error) {
      if (['SERVICE_NOT_FOUND', 'SERVICE_HAS_OPERATIONAL_HISTORY'].includes(error.code)) return response.status(409).json({ error: error.code })
      throw error
    }
  }))

  router.get('/services/:serviceId/editor', asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const [serviceRows] = await timedQuery(pool, 'editor.service', 'SELECT id, code, name, slug, category, short_description, detailed_description, service_type, availability_mode, is_active, available_to_client, available_to_partner FROM services WHERE id = ? LIMIT 1', [request.params.serviceId], request.requestId)
    if (!serviceRows[0]) return response.status(404).json({ error: 'SERVICE_NOT_FOUND' })
    const [versions] = await timedQuery(pool, 'editor.versions', 'SELECT id, service_id, version_number, status, change_summary, created_at, updated_at FROM service_versions WHERE service_id = ? ORDER BY version_number DESC', [request.params.serviceId], request.requestId)
    let versionId = String(request.query.versionId || versions[0]?.id || '')
    if (!versionId) {
      const created = await withTransaction(async (connection) => {
        const [existing] = await connection.execute('SELECT id FROM service_versions WHERE service_id = ? ORDER BY version_number DESC LIMIT 1 FOR UPDATE', [request.params.serviceId])
        if (existing[0]?.id) return existing[0].id
        return insertVersion(connection, request.params.serviceId, actor(request))
      })
      versionId = String(created)
      versions.push({ id: versionId, service_id: request.params.serviceId, version_number: 1, status: 'DRAFT', change_summary: null })
      await writeAudit(actor(request), 'SERVICE_VERSION_INITIALIZED', 'service', request.params.serviceId, { versionId })
    }
    const editor = await loadEditor(versionId, request.requestId); if (!editor || editor.version.service_id !== request.params.serviceId) return response.status(404).json({ error: 'SERVICE_VERSION_NOT_FOUND' }); const payload = { ...editor, versions }; runEditorStage('editor.response_serialized', request.requestId, () => JSON.stringify(payload)); logEditorStage('editor.response_serialized', request.requestId, { versionId }); response.json(payload)
  }))

  router.get('/services/:serviceId/scopes', asyncRoute(async (request, response) => {
    const pool = getDatabasePool()
    const [[service]] = await pool.execute('SELECT id FROM services WHERE id = ? LIMIT 1', [request.params.serviceId])
    if (!service) return response.status(404).json({ error: 'SERVICE_NOT_FOUND' })
    const [[categories], [states], [selectedCategories], [selectedUfs]] = await Promise.all([
      pool.execute('SELECT id, code, name FROM vehicle_categories WHERE is_active = 1 ORDER BY name'),
      pool.execute('SELECT uf, name FROM brazilian_states WHERE is_active = 1 ORDER BY uf'),
      pool.execute('SELECT vehicle_category_id FROM service_vehicle_categories WHERE service_id = ?', [request.params.serviceId]),
      pool.execute('SELECT uf, is_available FROM service_ufs WHERE service_id = ?', [request.params.serviceId]),
    ])
    response.json({ categories, states, vehicleCategoryIds: selectedCategories.map((row) => row.vehicle_category_id), ufs: selectedUfs.filter((row) => Number(row.is_available) === 1).map((row) => row.uf) })
  }))

  router.put('/services/:serviceId/scopes', requireCsrf, asyncRoute(async (request, response) => {
    const categoryIds = Array.isArray(request.body?.vehicleCategoryIds) ? [...new Set(request.body.vehicleCategoryIds.filter((value) => typeof value === 'string').map((value) => value.trim()).filter(Boolean))] : []
    const ufs = Array.isArray(request.body?.ufs) ? [...new Set(request.body.ufs.filter((value) => typeof value === 'string').map((value) => value.trim().toUpperCase()).filter((value) => /^[A-Z]{2}$/.test(value)))] : []
    const result = await withTransaction(async (connection) => {
      const [[service]] = await connection.execute('SELECT id FROM services WHERE id = ? FOR UPDATE', [request.params.serviceId])
      if (!service) { const error = new Error('SERVICE_NOT_FOUND'); error.code = 'SERVICE_NOT_FOUND'; throw error }
      if (categoryIds.length) {
        const [rows] = await connection.execute(`SELECT id FROM vehicle_categories WHERE is_active = 1 AND id IN (${categoryIds.map(() => '?').join(',')})`, categoryIds)
        if (rows.length !== categoryIds.length) { const error = new Error('INVALID_VEHICLE_CATEGORY_SCOPE'); error.code = 'INVALID_VEHICLE_CATEGORY_SCOPE'; throw error }
      }
      if (ufs.length) {
        const [rows] = await connection.execute(`SELECT uf FROM brazilian_states WHERE is_active = 1 AND uf IN (${ufs.map(() => '?').join(',')})`, ufs)
        if (rows.length !== ufs.length) { const error = new Error('INVALID_UF_SCOPE'); error.code = 'INVALID_UF_SCOPE'; throw error }
      }
      await connection.execute('DELETE FROM service_vehicle_categories WHERE service_id = ?', [request.params.serviceId])
      await connection.execute('DELETE FROM service_ufs WHERE service_id = ?', [request.params.serviceId])
      for (const categoryId of categoryIds) await connection.execute('INSERT INTO service_vehicle_categories (service_id, vehicle_category_id) VALUES (?, ?)', [request.params.serviceId, categoryId])
      for (const uf of ufs) await connection.execute('INSERT INTO service_ufs (service_id, uf, is_available) VALUES (?, ?, 1)', [request.params.serviceId, uf])
      await writeAuditWithExecutor(connection, actor(request), 'SERVICE_SCOPES_UPDATED', 'service', request.params.serviceId, { vehicleCategoryCount: categoryIds.length, ufCount: ufs.length })
      return { vehicleCategoryIds: categoryIds, ufs }
    })
    response.json(result)
  }))

  router.post('/commercial-prices/publish', requireCsrf, asyncRoute(async (request, response) => {
    let changes
    try { const [services] = await getDatabasePool().execute('SELECT code FROM services WHERE is_active = 1'); changes = parseCommercialPriceChanges(request.body, new Set(services.map((service) => service.code))) } catch (error) {
      return response.status(400).json({ error: error.code || 'INVALID_COMMERCIAL_PRICE_CHANGE' })
    }
    try {
      const result = await withTransaction(async (connection) => {
        const grouped = new Map()
        for (const change of changes) grouped.set(change.serviceCode, [...(grouped.get(change.serviceCode) || []), change])
        const expectedVersionIds = request.body?.expectedVersionIds && typeof request.body.expectedVersionIds === 'object' ? request.body.expectedVersionIds : {}
        const publishedVersions = []
        for (const [serviceCode, serviceChanges] of grouped) {
          const [[publishedService]] = await connection.execute("SELECT s.id, s.code, v.id AS version_id, v.version_number FROM services s JOIN service_versions v ON v.service_id = s.id WHERE s.code = ? AND s.is_active = 1 AND v.status = 'PUBLISHED' ORDER BY v.version_number DESC LIMIT 1 FOR UPDATE", [serviceCode])
          if (!publishedService) { const error = new Error('PUBLISHED_VERSION_NOT_FOUND'); error.code = 'PUBLISHED_VERSION_NOT_FOUND'; throw error }
          if (expectedVersionIds[serviceCode] && String(expectedVersionIds[serviceCode]) !== String(publishedService.version_id)) { const error = new Error('COMMERCIAL_PRICE_REVIEW_STALE'); error.code = 'COMMERCIAL_PRICE_REVIEW_STALE'; throw error }
          const [publishedBilling] = await connection.execute('SELECT bi.code, COALESCE(sbi.amount_override_cents, bi.default_amount_cents) AS effective_amount_cents FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = ?', [publishedService.version_id])
          const unchanged = serviceChanges.every((change) => Number(publishedBilling.find((item) => item.code === change.billingItemCode)?.effective_amount_cents) === change.amountOverrideCents)
          if (unchanged) {
            const [rows] = await connection.execute('SELECT v.id AS version_id, v.version_number, v.status, bi.code, bi.name, sbi.amount_override_cents, bi.default_amount_cents FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id JOIN service_versions v ON v.id = sbi.service_version_id WHERE v.id = ? ORDER BY sbi.display_order, bi.name', [publishedService.version_id])
            publishedVersions.push({ serviceCode, versionId: publishedService.version_id, versionNumber: publishedService.version_number, status: 'PUBLISHED', billing: rows }); continue
          }
          const draft = await ensureCommercialPriceDraft(connection, serviceCode, actor(request))
          const affectedPlaceholders = serviceChanges.map(() => '?').join(', ')
          const [affectedRows] = await connection.execute(`SELECT DISTINCT s.code, s.name FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id JOIN service_versions v ON v.id = sbi.service_version_id JOIN services s ON s.id = v.service_id WHERE v.status = 'PUBLISHED' AND bi.code IN (${affectedPlaceholders})`, serviceChanges.map((change) => change.billingItemCode))
          const auditChanges = []
          for (const change of serviceChanges) {
            const [[link]] = await connection.execute('SELECT sbi.id, sbi.amount_override_cents, bi.code, bi.name FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = ? AND bi.code = ? FOR UPDATE', [draft.versionId, change.billingItemCode])
            if (!link) { const error = new Error('COMMERCIAL_BILLING_LINK_NOT_FOUND'); error.code = 'COMMERCIAL_BILLING_LINK_NOT_FOUND'; error.details = [{ serviceCode, billingItemCode: change.billingItemCode }]; throw error }
            const previousAmountCents = link.amount_override_cents === null || link.amount_override_cents === undefined ? null : Number(link.amount_override_cents)
            await connection.execute('UPDATE service_billing_items SET amount_override_cents = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [change.amountOverrideCents, link.id])
            auditChanges.push({ billingItemCode: change.billingItemCode, previousAmountCents, amountOverrideCents: change.amountOverrideCents })
          }
          await changeServiceVersionStatusOnConnection(connection, { versionId: draft.versionId, serviceId: draft.service.id, status: 'PUBLISHED', actorId: actor(request), requestId: request.requestId })
          await writeAuditWithExecutor(connection, actor(request), 'COMMERCIAL_PRICES_PUBLISHED', 'service_version', draft.versionId, { serviceCode, changes: auditChanges, createdDraft: draft.created })
          const [rows] = await connection.execute('SELECT v.id AS version_id, v.version_number, v.status, bi.code, bi.name, sbi.amount_override_cents, bi.default_amount_cents FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id JOIN service_versions v ON v.id = sbi.service_version_id WHERE v.id = ? ORDER BY sbi.display_order, bi.name', [draft.versionId])
          publishedVersions.push({ serviceCode, versionId: draft.versionId, versionNumber: rows[0]?.version_number, status: rows[0]?.status, billing: rows, affectedServices: affectedRows })
        }
        return { services: publishedVersions }
      })
      return response.json({ status: 'published', ...result })
    } catch (error) {
      if (['SERVICE_NOT_FOUND', 'PUBLISHED_VERSION_NOT_FOUND', 'COMMERCIAL_DRAFT_CONFLICT', 'COMMERCIAL_BILLING_LINK_NOT_FOUND', 'COMMERCIAL_VERSION_INTEGRITY_FAILED', 'COMMERCIAL_PRICE_REVIEW_STALE'].includes(error.code)) return response.status(409).json({ error: error.code, details: error.details || [] })
      throw error
    }
  }))

  router.post('/commercial-prices/preview', requireCsrf, asyncRoute(async (request, response) => {
    let changes
    try { const [services] = await getDatabasePool().execute('SELECT code FROM services WHERE is_active = 1'); changes = parseCommercialPriceChanges(request.body, new Set(services.map((service) => service.code))) } catch (error) { return response.status(400).json({ error: error.code || 'INVALID_COMMERCIAL_PRICE_CHANGE' }) }
    const grouped = new Map()
    for (const change of changes) grouped.set(change.serviceCode, [...(grouped.get(change.serviceCode) || []), change])
    const [commissionRows] = await getDatabasePool().execute('SELECT default_model AS model, default_percentage AS percentage, default_fixed_amount_cents AS fixedAmountCents, honorarium_only AS honorariumOnly FROM commission_settings WHERE id = ? LIMIT 1', ['45000000-0000-4000-8000-000000000001'])
    const services = []
    for (const [serviceCode, serviceChanges] of grouped) {
      const [[published]] = await getDatabasePool().execute("SELECT s.id AS service_id, s.code, s.name, v.id AS version_id, v.version_number FROM services s JOIN service_versions v ON v.service_id = s.id WHERE s.code = ? AND s.is_active = 1 AND v.status = 'PUBLISHED' ORDER BY v.version_number DESC LIMIT 1", [serviceCode])
      if (!published) return response.status(409).json({ error: 'PUBLISHED_VERSION_NOT_FOUND' })
      const [items] = await getDatabasePool().execute('SELECT bi.code, bi.name, bi.charge_nature, bi.is_public_fee, sbi.include_in_total, sbi.billing_mode, COALESCE(sbi.amount_override_cents, bi.default_amount_cents) AS effective_amount_cents FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = ? ORDER BY sbi.display_order, bi.name', [published.version_id])
      const updated = items.map((item) => { const change = serviceChanges.find((candidate) => candidate.billingItemCode === item.code); return change ? { ...item, effective_amount_cents: change.amountOverrideCents } : item })
      const missing = serviceChanges.filter((change) => !items.some((item) => item.code === change.billingItemCode))
      if (missing.length) return response.status(409).json({ error: 'COMMERCIAL_BILLING_LINK_NOT_FOUND', details: missing.map((change) => ({ serviceCode, billingItemCode: change.billingItemCode })) })
      const charges = updated.filter((item) => Number(item.include_in_total) === 1 && item.effective_amount_cents !== null).map((item) => ({ amountCents: Number(item.effective_amount_cents), chargeNature: item.charge_nature, isPublicFee: Boolean(item.is_public_fee) }))
      let commission = null
      if (commissionRows[0]) { try { commission = evaluateCommission(commissionRows[0], charges) } catch (error) { commission = { error: error.message } } }
      const affectedPlaceholders = serviceChanges.map(() => '?').join(', ')
      const [affectedServices] = await getDatabasePool().execute(`SELECT DISTINCT s.code, s.name FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id JOIN service_versions v ON v.id = sbi.service_version_id JOIN services s ON s.id = v.service_id WHERE v.status = 'PUBLISHED' AND bi.code IN (${affectedPlaceholders})`, serviceChanges.map((change) => change.billingItemCode))
      services.push({ serviceCode, serviceName: published.name, publishedVersionId: published.version_id, versionNumber: published.version_number, billing: updated, totalCents: commission?.totalCents ?? null, commission, affectedServices })
    }
    response.json({ simulated: true, persists: false, createsOrder: false, createsCommission: false, services })
  }))

  router.get('/commercial-prices/history', asyncRoute(async (_request, response) => {
    const [rows] = await getDatabasePool().execute("SELECT id, actor_user_id, entity_id, metadata, created_at FROM audit_logs WHERE action = 'COMMERCIAL_PRICES_PUBLISHED' ORDER BY created_at DESC LIMIT 100")
    response.json({ items: rows.map((row) => { let metadata = {}; try { metadata = typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata || {} } catch { metadata = {} } return { id: row.id, actorUserId: row.actor_user_id, entityId: row.entity_id, ...metadata, createdAt: row.created_at } }) })
  }))

  router.post('/services/:serviceId/versions', requireCsrf, asyncRoute(async (request, response) => {
    const result = await withTransaction(async connection => {
      const serviceId = request.params.serviceId
      const sourceId = request.body.sourceVersionId || null
      const [[service]] = await connection.execute('SELECT id FROM services WHERE id=? FOR UPDATE', [serviceId])
      if (!service) return null
      if (sourceId) {
        const [[source]] = await connection.execute('SELECT id FROM service_versions WHERE id=? AND service_id=? FOR UPDATE', [sourceId, serviceId])
        if (!source) return null
      }
      const versionId = await insertVersion(connection, serviceId, actor(request), sourceId)
      if (sourceId) {
        await cloneVersion(connection, sourceId, versionId)
        await assertClonedVersionIntegrity(connection, sourceId, versionId)
      }
      await writeAuditWithExecutor(connection, actor(request), 'SERVICE_VERSION_CREATED', 'service', serviceId, {versionId, sourceId})
      return versionId
    })
    if (!result) return response.status(404).json({error:'SERVICE_VERSION_NOT_FOUND'})
    response.status(201).json({ versionId: result })
  }))
  router.patch('/service-versions/:versionId/status', requireCsrf, asyncRoute(async (request, response) => {
    request.publicationVersionId = request.params.versionId
    request.publicationStage = 'validate_input'
    const status = String(request.body.status || '').toUpperCase()
    if (!['DRAFT', 'PUBLISHED', 'ARCHIVED'].includes(status)) return response.status(400).json({ error: 'INVALID_VERSION_STATUS' })
    const pool = getDatabasePool()
    request.publicationStage = 'validate_configuration'
    const hybrid = await validateHybridPublication(pool, request.params.versionId)
    const editor = hybrid ? null : await loadEditor(request.params.versionId, request.requestId)
    if (!hybrid && !editor) return response.status(404).json({ error: 'SERVICE_VERSION_NOT_FOUND' })
    if (status === 'PUBLISHED') {
      if (hybrid?.issues.length) return response.status(422).json({ error: 'INVALID_COMMERCIAL_CONFIGURATION', details: hybrid.issues })
      if (editor?.validationErrors.length) return response.status(422).json({ error: 'INVALID_SERVICE_CONFIGURATION', details: editor.validationErrors })
    }
    const serviceId = hybrid?.service.id || editor.version.service_id
    request.publicationStage = 'transaction'
    await changeServiceVersionStatus({ versionId: request.params.versionId, serviceId, status, actorId: actor(request), requestId: request.requestId, onStage: (stage) => { request.publicationStage = stage } })
    response.json({ status })
  }))

  router.post('/services/:serviceId/duplicate', requireCsrf, async (request, response) => {
    const result = await withTransaction(async (connection) => {
      const [sourceRows] = await connection.execute('SELECT * FROM services WHERE id = ? FOR UPDATE', [request.params.serviceId])
      if (!sourceRows[0]) return null
      const source = sourceRows[0]
      const data = await normalizeServicePayload(connection, {
        ...source,
        ...request.body,
        shortDescription: request.body?.shortDescription ?? source.short_description,
        detailedDescription: request.body?.detailedDescription ?? source.detailed_description,
        serviceType: request.body?.serviceType ?? source.service_type,
        availabilityMode: request.body?.availabilityMode ?? source.availability_mode,
        availableToClient: false,
        availableToPartner: false,
        displayOrder: request.body?.displayOrder ?? source.display_order,
        generalGuidance: request.body?.generalGuidance ?? source.general_guidance,
        internalNotes: request.body?.internalNotes ?? source.internal_notes,
      })
      const [sourceVersions] = await connection.execute('SELECT id FROM service_versions WHERE service_id = ? ORDER BY version_number DESC LIMIT 1', [request.params.serviceId])
      const serviceId = id()
      await connection.execute('INSERT INTO services (id, code, name, slug, short_description, detailed_description, category, service_type, availability_mode, is_active, available_to_client, available_to_partner, display_order, general_guidance, internal_notes, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?, ?, ?, ?)', [serviceId, data.code, data.name, data.slug, data.shortDescription || null, data.detailedDescription || null, data.category, data.serviceType, data.availabilityMode, data.displayOrder, data.generalGuidance || null, data.internalNotes || null, actor(request), actor(request)])
      const versionId = await insertVersion(connection, serviceId, actor(request), sourceVersions[0]?.id || null)
      if (sourceVersions[0]) await cloneVersion(connection, sourceVersions[0].id, versionId)
      return { serviceId, versionId, code: data.code, slug: data.slug }
    })
    if (!result) return response.status(404).json({ error: 'SERVICE_NOT_FOUND' })
    await writeAudit(actor(request), 'SERVICE_DUPLICATED', 'service', result.serviceId, { sourceServiceId: request.params.serviceId })
    response.status(201).json(result)
  })

  router.post('/service-versions/:versionId/sections', requireCsrf, async (request, response) => { const parsed = sectionSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO service_form_sections (id, service_version_id, stable_key, label, description, display_order, visibility_condition) VALUES (?, ?, ?, ?, ?, ?, ?)', [newId, request.params.versionId, d.stableKey, d.label, d.description || null, d.displayOrder, d.visibilityCondition ? JSON.stringify(d.visibilityCondition) : null]); await writeAudit(actor(request), 'SERVICE_SECTION_CREATED', 'service_version', request.params.versionId, { sectionId: newId }); response.status(201).json({ id: newId }) })
  router.post('/service-versions/:versionId/fields', requireCsrf, async (request, response) => { const parsed = fieldSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO service_form_fields (id, service_version_id, section_id, field_key, label, description, placeholder, field_type, default_value, unit, is_required, is_editable, min_value, max_value, display_order, visibility_condition, required_condition, editability_condition, data_origin, source_path, calculation) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [newId, request.params.versionId, d.sectionId || null, d.fieldKey, d.label, d.description || null, d.placeholder || null, d.fieldType, d.defaultValue === undefined ? null : JSON.stringify(d.defaultValue), d.unit || null, d.isRequired, d.isEditable, d.minValue ?? null, d.maxValue ?? null, d.displayOrder, d.visibilityCondition ? JSON.stringify(d.visibilityCondition) : null, d.requiredCondition ? JSON.stringify(d.requiredCondition) : null, d.editabilityCondition ? JSON.stringify(d.editabilityCondition) : null, d.dataOrigin, d.sourcePath || null, d.calculation ? JSON.stringify(d.calculation) : null]); await writeAudit(actor(request), 'SERVICE_FIELD_CREATED', 'service_version', request.params.versionId, { fieldId: newId, fieldKey: d.fieldKey }); response.status(201).json({ id: newId }) })
  router.post('/fields/:fieldId/options', requireCsrf, async (request, response) => { const parsed = optionSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO service_field_options (id, field_id, option_value, option_label, display_order) VALUES (?, ?, ?, ?, ?)', [newId, request.params.fieldId, d.optionValue, d.optionLabel, d.displayOrder]); await writeAudit(actor(request), 'SERVICE_FIELD_OPTION_CREATED', 'service_field', request.params.fieldId, { optionId: newId }); response.status(201).json({ id: newId }) })
  router.patch('/sections/:sectionId', requireCsrf, async (request, response) => { const parsed = sectionSchema.partial().safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const affected = await updateRow('service_form_sections', request.params.sectionId, { ...d, visibilityCondition: d.visibilityCondition === undefined ? undefined : d.visibilityCondition ? JSON.stringify(d.visibilityCondition) : null }, { stableKey: 'stable_key', label: 'label', description: 'description', displayOrder: 'display_order', visibilityCondition: 'visibility_condition' }); if (!affected) return response.status(404).json({ error: 'SECTION_NOT_FOUND' }); await writeAudit(actor(request), 'SERVICE_SECTION_UPDATED', 'service_section', request.params.sectionId, { fields: Object.keys(d) }); response.json({ status: 'updated' }) })
  router.patch('/fields/:fieldId', requireCsrf, async (request, response) => { const parsed = fieldSchema.partial().safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const values = { ...d, sectionId: d.sectionId, description: d.description, placeholder: d.placeholder, defaultValue: d.defaultValue === undefined ? undefined : d.defaultValue === null ? null : JSON.stringify(d.defaultValue), visibilityCondition: d.visibilityCondition === undefined ? undefined : d.visibilityCondition ? JSON.stringify(d.visibilityCondition) : null, requiredCondition: d.requiredCondition === undefined ? undefined : d.requiredCondition ? JSON.stringify(d.requiredCondition) : null, editabilityCondition: d.editabilityCondition === undefined ? undefined : d.editabilityCondition ? JSON.stringify(d.editabilityCondition) : null, calculation: d.calculation === undefined ? undefined : d.calculation ? JSON.stringify(d.calculation) : null }; const affected = await updateRow('service_form_fields', request.params.fieldId, values, { sectionId: 'section_id', fieldKey: 'field_key', label: 'label', description: 'description', placeholder: 'placeholder', fieldType: 'field_type', defaultValue: 'default_value', unit: 'unit', isRequired: 'is_required', isEditable: 'is_editable', minValue: 'min_value', maxValue: 'max_value', displayOrder: 'display_order', visibilityCondition: 'visibility_condition', requiredCondition: 'required_condition', editabilityCondition: 'editability_condition', dataOrigin: 'data_origin', sourcePath: 'source_path', calculation: 'calculation' }); if (!affected) return response.status(404).json({ error: 'FIELD_NOT_FOUND' }); await writeAudit(actor(request), 'SERVICE_FIELD_UPDATED', 'service_field', request.params.fieldId, { fields: Object.keys(d) }); response.json({ status: 'updated' }) })
  router.delete('/fields/:fieldId', requireCsrf, async (request, response) => { const [result] = await getDatabasePool().execute('DELETE FROM service_form_fields WHERE id = ?', [request.params.fieldId]); if (!result.affectedRows) return response.status(404).json({ error: 'FIELD_NOT_FOUND' }); await writeAudit(actor(request), 'SERVICE_FIELD_DELETED', 'service_field', request.params.fieldId, {}); response.status(204).send() })
  router.delete('/sections/:sectionId', requireCsrf, async (request, response) => { const [result] = await getDatabasePool().execute('DELETE FROM service_form_sections WHERE id = ?', [request.params.sectionId]); if (!result.affectedRows) return response.status(404).json({ error: 'SECTION_NOT_FOUND' }); await writeAudit(actor(request), 'SERVICE_SECTION_DELETED', 'service_section', request.params.sectionId, {}); response.status(204).send() })

  router.get('/billing-items', async (_request, response) => { const [items] = await getDatabasePool().query("SELECT * FROM billing_items WHERE status NOT IN ('INACTIVE', 'ARCHIVED') ORDER BY name"); response.json({ items: items.map((item) => ({ ...item, name: publicBillingName(item) })) }) })

  router.get('/modification-catalog', async (_request, response) => {
    const [items] = await getDatabasePool().execute(`SELECT vm.*, bi.code AS billing_code, bi.name AS billing_name, bi.default_amount_cents AS billing_amount_cents FROM vehicle_modifications vm LEFT JOIN billing_items bi ON bi.id = vm.billing_item_id ORDER BY vm.category, vm.display_order, vm.name`)
    const [[categoryScopes], [ufScopes]] = await Promise.all([
      getDatabasePool().execute('SELECT vmc.modification_id, vc.code FROM vehicle_modification_categories vmc JOIN vehicle_categories vc ON vc.id = vmc.vehicle_category_id'),
      getDatabasePool().execute('SELECT modification_id, uf FROM vehicle_modification_ufs'),
    ])
    const categoriesByModification = new Map(); const ufsByModification = new Map()
    for (const scope of categoryScopes) { const values = categoriesByModification.get(scope.modification_id) || []; values.push(scope.code); categoriesByModification.set(scope.modification_id, values) }
    for (const scope of ufScopes) { const values = ufsByModification.get(scope.modification_id) || []; values.push(scope.uf); ufsByModification.set(scope.modification_id, values) }
    const enriched = items.map((item) => {
      const ruleMetadata = MODIFICATION_RULE_CATALOG[item.code] || null
      const isAutomaticPath = ruleMetadata?.mode === 'AUTOMATIC_WITH_REQUIREMENTS'
      const databaseBlocked = item.status !== 'ACTIVE' || !item.billing_item_id
      return { ...item, billing_name: publicBillingName({ code: item.billing_code, name: item.billing_name }), vehicle_category_codes: categoriesByModification.get(item.id) || [], ufs: ufsByModification.get(item.id) || [], rule_metadata: ruleMetadata, rule_status: { mode: ruleMetadata?.mode || 'MANUAL_REVIEW', automaticPath: Boolean(isAutomaticPath), availableForAutomaticBudget: Boolean(isAutomaticPath && !databaseBlocked), blockedByDatabase: databaseBlocked, blockedReason: item.status !== 'ACTIVE' ? 'INACTIVE' : !item.billing_item_id ? 'COMMERCIAL_CONFIGURATION_MISSING' : null } }
    })
    const indicators = { total: enriched.length, active: enriched.filter((item) => item.status === 'ACTIVE').length, confirmed: enriched.filter((item) => item.legal_status === 'CONFIRMED').length, pendingLegal: enriched.filter((item) => item.legal_status !== 'CONFIRMED').length, manualReview: enriched.filter((item) => item.requires_manual_review || item.rule_metadata?.mode === 'MANUAL_REVIEW').length, automaticPaths: enriched.filter((item) => item.rule_status.automaticPath).length, availableAutomatic: enriched.filter((item) => item.rule_status.availableForAutomaticBudget).length, blockedByDatabase: enriched.filter((item) => item.rule_status.blockedByDatabase).length, pendingCommercial: enriched.filter((item) => item.rule_status.blockedReason === 'COMMERCIAL_CONFIGURATION_MISSING').length }
    response.json({ items: enriched, indicators })
  })
  router.get('/modification-catalog-reference-data', async (_request, response) => {
    const [[categories], [states], [billingItems]] = await Promise.all([
      getDatabasePool().execute('SELECT id, code, name FROM vehicle_categories ORDER BY name'),
      getDatabasePool().execute('SELECT uf, name FROM brazilian_states ORDER BY uf'),
      getDatabasePool().execute("SELECT id, code, name, default_amount_cents FROM billing_items WHERE status NOT IN ('INACTIVE', 'ARCHIVED') ORDER BY name"),
    ])
    response.json({ categories, states, billingItems: billingItems.map((item) => ({ ...item, name: publicBillingName(item) })) })
  })
  router.post('/modification-catalog', requireCsrf, async (request, response) => {
    const parsed = vehicleModificationSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed)
    const data = parsed.data
    if (['ENGINE_REGISTRATION', 'ENGINE_NO_INVOICE'].includes(data.code)) return response.status(422).json({ error: 'ENGINE_MODIFICATION_NOT_ALLOWED' })
    const newId = id()
    try {
      await getDatabasePool().execute('INSERT INTO vehicle_modifications (id, code, name, category, description, status, display_order, billing_item_id, requires_prior_authorization, requires_csv, requires_ecv, requires_manual_review, requires_description, official_reference_url, guidance, legal_status, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [newId, data.code, data.name, data.category, data.description || null, data.status, data.displayOrder, data.billingItemId || null, data.requiresPriorAuthorization, data.requiresCsv, data.requiresEcv, data.requiresManualReview, data.requiresDescription, data.officialReferenceUrl || null, data.guidance || null, data.legalStatus, actor(request), actor(request)])
    } catch (error) { if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'MODIFICATION_CODE_ALREADY_EXISTS' }); throw error }
    await writeAudit(actor(request), 'VEHICLE_MODIFICATION_CREATED', 'vehicle_modification', newId, { code: data.code }); response.status(201).json({ id: newId })
  })
  router.patch('/modification-catalog/:modificationId', requireCsrf, async (request, response) => {
    const parsed = vehicleModificationSchema.partial().safeParse(request.body); if (!parsed.success) return bodyError(response, parsed)
    const data = parsed.data
    if (data.code && ['ENGINE_REGISTRATION', 'ENGINE_NO_INVOICE'].includes(data.code)) return response.status(422).json({ error: 'ENGINE_MODIFICATION_NOT_ALLOWED' })
    const values = { ...data, description: data.description, billingItemId: data.billingItemId, officialReferenceUrl: data.officialReferenceUrl, guidance: data.guidance }
    const affected = await updateRow('vehicle_modifications', request.params.modificationId, values, { code: 'code', name: 'name', category: 'category', description: 'description', status: 'status', displayOrder: 'display_order', billingItemId: 'billing_item_id', requiresPriorAuthorization: 'requires_prior_authorization', requiresCsv: 'requires_csv', requiresEcv: 'requires_ecv', requiresManualReview: 'requires_manual_review', requiresDescription: 'requires_description', officialReferenceUrl: 'official_reference_url', guidance: 'guidance', legalStatus: 'legal_status' })
    if (!affected) return response.status(404).json({ error: 'MODIFICATION_NOT_FOUND' }); await writeAudit(actor(request), 'VEHICLE_MODIFICATION_UPDATED', 'vehicle_modification', request.params.modificationId, { fields: Object.keys(data) }); response.json({ status: 'updated' })
  })
  router.get('/modification-catalog/:modificationId/details', async (request, response) => {
    const pool = getDatabasePool(); const [[item], [documents], [messages], [categories], [ufs]] = await Promise.all([
      pool.execute('SELECT vm.*, bi.code AS billing_code, bi.name AS billing_name, bi.default_amount_cents AS billing_amount_cents FROM vehicle_modifications vm LEFT JOIN billing_items bi ON bi.id = vm.billing_item_id WHERE vm.id = ? LIMIT 1', [request.params.modificationId]),
      pool.execute('SELECT * FROM vehicle_modification_documents WHERE modification_id = ? ORDER BY display_order, name', [request.params.modificationId]),
      pool.execute('SELECT * FROM vehicle_modification_messages WHERE modification_id = ? ORDER BY display_order, message_key', [request.params.modificationId]),
      pool.execute('SELECT vc.id, vc.code, vc.name FROM vehicle_modification_categories vmc JOIN vehicle_categories vc ON vc.id = vmc.vehicle_category_id WHERE vmc.modification_id = ? ORDER BY vc.name', [request.params.modificationId]),
      pool.execute('SELECT uf FROM vehicle_modification_ufs WHERE modification_id = ? ORDER BY uf', [request.params.modificationId]),
    ]); if (!item) return response.status(404).json({ error: 'MODIFICATION_NOT_FOUND' }); response.json({ item, documents, messages, categories, ufs })
  })
  router.post('/modification-catalog/:modificationId/documents', requireCsrf, async (request, response) => { const parsed = vehicleModificationDocumentSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO vehicle_modification_documents (id, modification_id, document_code, name, requirement_type, description, condition_expression, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [newId, request.params.modificationId, d.documentCode, d.name, d.requirementType, d.description || null, d.conditionExpression ? JSON.stringify(d.conditionExpression) : null, d.displayOrder]); await writeAudit(actor(request), 'VEHICLE_MODIFICATION_DOCUMENT_CREATED', 'vehicle_modification', request.params.modificationId, { documentId: newId }); response.status(201).json({ id: newId }) })
  router.patch('/modification-catalog-documents/:documentId', requireCsrf, async (request, response) => { const parsed = vehicleModificationDocumentSchema.partial().safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const values = { ...d, description: d.description, conditionExpression: d.conditionExpression === undefined ? undefined : d.conditionExpression ? JSON.stringify(d.conditionExpression) : null }; const affected = await updateRow('vehicle_modification_documents', request.params.documentId, values, { documentCode: 'document_code', name: 'name', requirementType: 'requirement_type', description: 'description', conditionExpression: 'condition_expression', displayOrder: 'display_order' }); if (!affected) return response.status(404).json({ error: 'MODIFICATION_DOCUMENT_NOT_FOUND' }); await writeAudit(actor(request), 'VEHICLE_MODIFICATION_DOCUMENT_UPDATED', 'vehicle_modification_document', request.params.documentId, { fields: Object.keys(d) }); response.json({ status: 'updated' }) })
  router.post('/modification-catalog/:modificationId/messages', requireCsrf, async (request, response) => { const parsed = vehicleModificationMessageSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO vehicle_modification_messages (id, modification_id, message_key, severity, content, condition_expression, display_order) VALUES (?, ?, ?, ?, ?, ?, ?)', [newId, request.params.modificationId, d.messageKey, d.severity, d.content, d.conditionExpression ? JSON.stringify(d.conditionExpression) : null, d.displayOrder]); await writeAudit(actor(request), 'VEHICLE_MODIFICATION_MESSAGE_CREATED', 'vehicle_modification', request.params.modificationId, { messageId: newId }); response.status(201).json({ id: newId }) })
  router.patch('/modification-catalog-messages/:messageId', requireCsrf, async (request, response) => { const parsed = vehicleModificationMessageSchema.partial().safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const values = { ...d, content: d.content, conditionExpression: d.conditionExpression === undefined ? undefined : d.conditionExpression ? JSON.stringify(d.conditionExpression) : null }; const affected = await updateRow('vehicle_modification_messages', request.params.messageId, values, { messageKey: 'message_key', severity: 'severity', content: 'content', conditionExpression: 'condition_expression', displayOrder: 'display_order' }); if (!affected) return response.status(404).json({ error: 'MODIFICATION_MESSAGE_NOT_FOUND' }); await writeAudit(actor(request), 'VEHICLE_MODIFICATION_MESSAGE_UPDATED', 'vehicle_modification_message', request.params.messageId, { fields: Object.keys(d) }); response.json({ status: 'updated' }) })
  router.put('/modification-catalog/:modificationId/scope', requireCsrf, async (request, response) => {
    const categories = Array.isArray(request.body?.vehicleCategoryIds) ? request.body.vehicleCategoryIds.filter((value) => typeof value === 'string').slice(0, 50) : []
    const ufs = Array.isArray(request.body?.ufs) ? request.body.ufs.filter((value) => typeof value === 'string' && /^[A-Z]{2}$/.test(value)).slice(0, 30) : []
    await withTransaction(async (connection) => { await connection.execute('DELETE FROM vehicle_modification_categories WHERE modification_id = ?', [request.params.modificationId]); await connection.execute('DELETE FROM vehicle_modification_ufs WHERE modification_id = ?', [request.params.modificationId]); for (const categoryId of categories) await connection.execute('INSERT INTO vehicle_modification_categories (modification_id, vehicle_category_id) VALUES (?, ?)', [request.params.modificationId, categoryId]); for (const uf of ufs) await connection.execute('INSERT INTO vehicle_modification_ufs (modification_id, uf) VALUES (?, ?)', [request.params.modificationId, uf]) })
    await writeAudit(actor(request), 'VEHICLE_MODIFICATION_SCOPE_UPDATED', 'vehicle_modification', request.params.modificationId, { categoryCount: categories.length, ufCount: ufs.length }); response.json({ status: 'updated' })
  })
  router.post('/billing-items', requireCsrf, async (request, response) => { const parsed = billingItemSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO billing_items (id, code, name, description, financial_category, default_amount_cents, status, valid_from, valid_until, uf, vehicle_category_id, commercial_profile, partner_company_id, charge_nature, amount_status, payment_mode, is_public_fee, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [newId, d.code, d.name, d.description || null, d.financialCategory, d.defaultAmountCents ?? null, d.status, d.validFrom || null, d.validUntil || null, d.uf || null, d.vehicleCategoryId || null, d.commercialProfile || null, d.partnerCompanyId || null, d.chargeNature, d.amountStatus, d.paymentMode, d.isPublicFee, actor(request), actor(request)]); await writeAudit(actor(request), 'BILLING_ITEM_CREATED', 'billing_item', newId, { code: d.code }); response.status(201).json({ id: newId }) })
  router.patch('/billing-items/:itemId', requireCsrf, async (request, response) => { const parsed = billingItemSchema.partial().safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const affected = await updateRow('billing_items', request.params.itemId, d, { code: 'code', name: 'name', description: 'description', financialCategory: 'financial_category', defaultAmountCents: 'default_amount_cents', status: 'status', validFrom: 'valid_from', validUntil: 'valid_until', uf: 'uf', vehicleCategoryId: 'vehicle_category_id', commercialProfile: 'commercial_profile', partnerCompanyId: 'partner_company_id', chargeNature: 'charge_nature', amountStatus: 'amount_status', paymentMode: 'payment_mode', isPublicFee: 'is_public_fee' }); if (!affected) return response.status(404).json({ error: 'BILLING_ITEM_NOT_FOUND' }); await writeAudit(actor(request), 'BILLING_ITEM_UPDATED', 'billing_item', request.params.itemId, { fields: Object.keys(d) }); response.json({ status: 'updated' }) })
  router.post('/service-versions/:versionId/billing-items', requireCsrf, async (request, response) => { const parsed = serviceBillingSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO service_billing_items (id, service_version_id, billing_item_id, billing_mode, quantity, quantity_expression, amount_override_cents, discount_allowed, visible_to_partner, visible_to_client, include_in_total, condition_expression, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [newId, request.params.versionId, d.billingItemId, d.billingMode, d.quantity, d.quantityExpression ? JSON.stringify(d.quantityExpression) : null, d.amountOverrideCents ?? null, d.discountAllowed, d.visibleToPartner, d.visibleToClient, d.includeInTotal, d.conditionExpression ? JSON.stringify(d.conditionExpression) : null, d.displayOrder]); await writeAudit(actor(request), 'SERVICE_BILLING_ITEM_CREATED', 'service_version', request.params.versionId, { itemId: newId }); response.status(201).json({ id: newId }) })
  router.patch('/service-billing-items/:itemId', requireCsrf, async (request, response) => { const parsed = serviceBillingSchema.partial().safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const [[link]] = await getDatabasePool().execute('SELECT sbi.id, v.status FROM service_billing_items sbi JOIN service_versions v ON v.id = sbi.service_version_id WHERE sbi.id = ? LIMIT 1', [request.params.itemId]); if (!link) return response.status(404).json({ error: 'SERVICE_BILLING_ITEM_NOT_FOUND' }); if (String(link.status).toUpperCase() === 'PUBLISHED') return response.status(409).json({ error: 'PUBLISHED_VERSION_READ_ONLY', details: [{ message: 'Crie ou selecione um rascunho antes de alterar valores comerciais.' }] }); const d = parsed.data; const values = { ...d, quantityExpression: d.quantityExpression === undefined ? undefined : d.quantityExpression ? JSON.stringify(d.quantityExpression) : null, amountOverrideCents: d.amountOverrideCents, conditionExpression: d.conditionExpression === undefined ? undefined : d.conditionExpression ? JSON.stringify(d.conditionExpression) : null }; const affected = await updateRow('service_billing_items', request.params.itemId, values, { billingMode: 'billing_mode', quantity: 'quantity', quantityExpression: 'quantity_expression', amountOverrideCents: 'amount_override_cents', discountAllowed: 'discount_allowed', visibleToPartner: 'visible_to_partner', visibleToClient: 'visible_to_client', includeInTotal: 'include_in_total', conditionExpression: 'condition_expression', displayOrder: 'display_order' }); if (!affected) return response.status(404).json({ error: 'SERVICE_BILLING_ITEM_NOT_FOUND' }); await writeAudit(actor(request), 'SERVICE_BILLING_ITEM_UPDATED', 'service_billing_item', request.params.itemId, { fields: Object.keys(d) }); response.json({ status: 'updated' }) })
  router.delete('/service-billing-items/:itemId', requireCsrf, async (request, response) => { const [result] = await getDatabasePool().execute('DELETE FROM service_billing_items WHERE id = ?', [request.params.itemId]); if (!result.affectedRows) return response.status(404).json({ error: 'SERVICE_BILLING_ITEM_NOT_FOUND' }); await writeAudit(actor(request), 'SERVICE_BILLING_ITEM_DELETED', 'service_billing_item', request.params.itemId, {}); response.status(204).send() })

  router.post('/rules', requireCsrf, async (request, response) => { const parsed = ruleSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO technical_rules (id, service_id, service_version_id, name, description, vehicle_category_id, uf, conditions, technical_limits, expected_result, reference_text, status, priority, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [newId, d.serviceId, d.serviceVersionId || null, d.name, d.description || null, d.vehicleCategoryId || null, d.uf || null, JSON.stringify(d.conditions), JSON.stringify(d.technicalLimits), d.expectedResult, d.referenceText || null, d.status, d.priority, actor(request), actor(request)]); await writeAudit(actor(request), 'TECHNICAL_RULE_CREATED', 'technical_rule', newId, { versionId: d.serviceVersionId }); response.status(201).json({ id: newId }) })
  router.post('/rules/:ruleId/actions', requireCsrf, async (request, response) => { const parsed = actionSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO technical_rule_actions (id, technical_rule_id, action_type, target_key, payload, display_order) VALUES (?, ?, ?, ?, ?, ?)', [newId, request.params.ruleId, d.actionType, d.targetKey || null, JSON.stringify(d.payload), d.displayOrder]); await writeAudit(actor(request), 'TECHNICAL_RULE_ACTION_CREATED', 'technical_rule', request.params.ruleId, { actionId: newId }); response.status(201).json({ id: newId }) })
  router.patch('/rules/:ruleId', requireCsrf, async (request, response) => { const parsed = ruleSchema.partial().safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const values = { ...d, description: d.description, conditions: d.conditions === undefined ? undefined : JSON.stringify(d.conditions), technicalLimits: d.technicalLimits === undefined ? undefined : JSON.stringify(d.technicalLimits), referenceText: d.referenceText }; const affected = await updateRow('technical_rules', request.params.ruleId, values, { name: 'name', description: 'description', conditions: 'conditions', technicalLimits: 'technical_limits', expectedResult: 'expected_result', status: 'status', priority: 'priority', referenceText: 'reference_text', vehicleCategoryId: 'vehicle_category_id', uf: 'uf' }); if (!affected) return response.status(404).json({ error: 'RULE_NOT_FOUND' }); await writeAudit(actor(request), 'TECHNICAL_RULE_UPDATED', 'technical_rule', request.params.ruleId, { fields: Object.keys(d) }); response.json({ status: 'updated' }) })
  router.delete('/rules/:ruleId', requireCsrf, async (request, response) => { const [result] = await getDatabasePool().execute("UPDATE technical_rules SET status = 'ARCHIVED', updated_at = UTC_TIMESTAMP() WHERE id = ?", [request.params.ruleId]); if (!result.affectedRows) return response.status(404).json({ error: 'RULE_NOT_FOUND' }); await writeAudit(actor(request), 'TECHNICAL_RULE_ARCHIVED', 'technical_rule', request.params.ruleId, {}); response.status(204).send() })
  router.post('/service-versions/:versionId/documents', requireCsrf, async (request, response) => { const parsed = documentSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO service_documents (id, service_version_id, document_code, name, description, requirement_type, condition_expression, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [newId, request.params.versionId, d.documentCode, d.name, d.description || null, d.requirementType, d.conditionExpression ? JSON.stringify(d.conditionExpression) : null, d.displayOrder]); await writeAudit(actor(request), 'SERVICE_DOCUMENT_CREATED', 'service_version', request.params.versionId, { documentId: newId }); response.status(201).json({ id: newId }) })
  router.get('/data-sources', async (_request, response) => { const [items] = await getDatabasePool().execute('SELECT id, code, name, provider_type, status, supported_fields FROM service_data_sources ORDER BY name'); response.json({ items: items.map((item) => ({ ...item, supported_fields: json(item.supported_fields) })) }) })
  router.post('/service-versions/:versionId/queries', requireCsrf, async (request, response) => { const parsed = externalQuerySchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO service_external_queries (id, service_version_id, source_id, query_key, label, context_key, plate_field_key, is_required, is_enabled) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [newId, request.params.versionId, d.sourceId, d.queryKey, d.label, d.contextKey, d.plateFieldKey || null, d.isRequired, d.isEnabled]); await writeAudit(actor(request), 'SERVICE_EXTERNAL_QUERY_CREATED', 'service_version', request.params.versionId, { queryId: newId }); response.status(201).json({ id: newId }) })
  router.post('/queries/:queryId/mappings', requireCsrf, async (request, response) => { const parsed = queryMappingSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO service_query_mappings (id, query_id, target_field_key, normalized_path, data_origin) VALUES (?, ?, ?, ?, ?)', [newId, request.params.queryId, d.targetFieldKey, d.normalizedPath, d.dataOrigin]); await writeAudit(actor(request), 'SERVICE_QUERY_MAPPING_CREATED', 'service_query', request.params.queryId, { mappingId: newId, targetFieldKey: d.targetFieldKey }); response.status(201).json({ id: newId }) })
  router.post('/service-versions/:versionId/messages', requireCsrf, async (request, response) => { const parsed = messageSchema.safeParse(request.body); if (!parsed.success) return bodyError(response, parsed); const d = parsed.data; const newId = id(); await getDatabasePool().execute('INSERT INTO service_messages (id, service_version_id, message_key, severity, content, condition_expression, display_order) VALUES (?, ?, ?, ?, ?, ?, ?)', [newId, request.params.versionId, d.messageKey, d.severity, d.content, d.conditionExpression ? JSON.stringify(d.conditionExpression) : null, d.displayOrder]); await writeAudit(actor(request), 'SERVICE_MESSAGE_CREATED', 'service_version', request.params.versionId, { messageId: newId }); response.status(201).json({ id: newId }) })

  router.post('/service-versions/:versionId/simulate', requireCsrf, async (request, response) => { const parsed = simulationRequestSchema.safeParse(request.body || {}); if (!parsed.success) return bodyError(response, parsed); const editor = await loadEditor(request.params.versionId, request.requestId); if (!editor) return response.status(404).json({ error: 'SERVICE_VERSION_NOT_FOUND' }); try { let modificationCatalog = []; try { modificationCatalog = await loadActiveModificationCatalog(getDatabasePool()) } catch (catalogError) { if (catalogError.code !== 'ER_NO_SUCH_TABLE') throw catalogError } const result = simulateLoadedService({ ...editor, modificationCatalog }, parsed.data); let manualContact = null; try { const [settings] = await getDatabasePool().execute('SELECT manual_whatsapp, manual_team_name, manual_message_template FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001']); manualContact = settings[0] || null } catch (settingsError) { if (settingsError.code !== 'ER_NO_SUCH_COLUMN' && settingsError.code !== 'ER_NO_SUCH_TABLE') throw settingsError } response.json({ ...result, manualContact }) } catch (error) { if (error.code === 'INVALID_SERVICE_CONFIGURATION' || error.code === 'INVALID_SIMULATION_INPUT') return response.status(422).json({ error: error.code, details: error.details }); console.error(JSON.stringify({ event: 'service_simulation_failed', versionId: request.params.versionId, code: error.code || 'SIMULATION_EVALUATION_FAILED' })); response.status(422).json({ error: 'SERVICE_SIMULATION_FAILED' }) } })

  return router
}

export async function clientVisibleService(serviceCode) {
    const [[service]] = await getDatabasePool().execute(`SELECT s.id, s.code, s.name, s.slug, s.short_description, s.detailed_description, s.category, s.service_type, s.display_order, v.id AS version_id FROM services s JOIN service_versions v ON v.service_id = s.id WHERE s.code = ? AND s.is_active = 1 AND s.available_to_client = 1 AND v.status = 'PUBLISHED' ORDER BY v.version_number DESC LIMIT 1`, [serviceCode])
    if (!service) return null
    const [billing] = await getDatabasePool().execute('SELECT sbi.amount_override_cents, sbi.include_in_total, sbi.visible_to_client, bi.code, bi.default_amount_cents, bi.amount_status, bi.charge_nature, bi.payment_mode, bi.valid_from, bi.valid_until, bi.status AS item_status FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = ? AND sbi.visible_to_client = 1 AND bi.status NOT IN (\'INACTIVE\', \'ARCHIVED\')', [service.version_id])
    const spec = HYBRID_SERVICES.find((item) => item.code === service.code)
    const ready = spec ? isCommercialBillingReady(spec, billing, new Date(), 'client') : isGenericCommercialBillingReady(billing, new Date(), 'client')
    return ready ? service : null
  }

export function createPublicServiceRouter({ databaseRequired }) {
  const publicRouter = express.Router()
  publicRouter.use(databaseRequired)
  const publicSimulationLimit = 60
  const publicSimulationWindowSeconds = 900
  const publicVersion = async (serviceCode) => {
    const service = await clientVisibleService(serviceCode)
    if (!service) return null
    const editor = await loadEditor(service.version_id)
    const publicEditor = {
      version: { id: editor.version.id, version_number: editor.version.version_number, service_name: service.name, code: service.code, slug: service.slug, short_description: service.short_description, detailed_description: service.detailed_description },
      sections: editor.sections.map(({ id, stable_key, label, display_order }) => ({ id, stable_key, label, display_order })),
      fields: editor.fields.map(({ id, field_key, label, description, field_type, is_required, display_order, visibility_condition, required_condition, editability_condition, default_value }) => ({ id, field_key, label, description, field_type, is_required, display_order, visibility_condition, required_condition, editability_condition, default_value })),
      options: editor.options.map(({ id, field_id, option_value, option_label, display_order }) => ({ id, field_id, option_value, option_label, display_order })),
      billingItems: editor.billingItems.map(({ id, code, name, default_amount_cents, amount_status, charge_nature, payment_mode, billing_mode, quantity, quantity_expression, amount_override_cents, visible_to_client, include_in_total, condition_expression, display_order }) => ({ id, code, name, default_amount_cents, amount_status, charge_nature, payment_mode, billing_mode, quantity, quantity_expression, amount_override_cents, visible_to_client, include_in_total, condition_expression, display_order })),
      rules: editor.rules.map(({ id, name, description, vehicle_category_code, conditions, expected_result, reference_text, priority, actions }) => ({ id, name, description, vehicle_category_code, conditions, expected_result, reference_text, priority, actions: Array.isArray(actions) ? actions.map(({ action_type, target_key, payload, display_order }) => ({ action_type, target_key, payload, display_order })) : [] })),
      documents: editor.documents.map(({ document_code, name, description, requirement_type, condition_expression, display_order }) => ({ document_code, name, description, requirement_type, condition_expression, display_order })),
      messages: editor.messages.map(({ message_key, severity, content, condition_expression, display_order }) => ({ message_key, severity, content, condition_expression, display_order })),
      queries: [],
      validationErrors: editor.validationErrors,
    }
    return { service, editor: publicEditor }
  }
  publicRouter.get('/catalog', async (_request, response) => {
    const [candidates] = await getDatabasePool().execute(`SELECT s.code FROM services s WHERE s.is_active = 1 AND s.available_to_client = 1 AND EXISTS (SELECT 1 FROM service_versions v WHERE v.service_id = s.id AND v.status = 'PUBLISHED') ORDER BY s.display_order, s.name`)
    const items = []
    for (const candidate of candidates) {
      const service = await clientVisibleService(candidate.code)
      if (service) items.push(service)
    }
    response.json({ items })
  })
  publicRouter.get('/:serviceCode/editor', asyncRoute(async (request, response) => {
    const loaded = await publicVersion(request.params.serviceCode)
    if (!loaded) return response.status(404).json({ error: 'SERVICE_NOT_AVAILABLE' })
    const { editor, service } = loaded
    response.json({ ...editor, version: { ...editor.version, service_name: service.name, code: service.code, slug: service.slug }, public: true })
  }))
  publicRouter.post('/:serviceCode/simulate', asyncRoute(async (request, response) => {
    const loaded = await publicVersion(request.params.serviceCode)
    if (!loaded) return response.status(404).json({ error: 'SERVICE_NOT_AVAILABLE' })
    const parsed = simulationRequestSchema.safeParse(request.body || {})
    if (!parsed.success) return bodyError(response, parsed)
    if (Object.keys(parsed.data.fixtureContext).length) return response.status(400).json({ error: 'FIXTURE_CONTEXT_NOT_ALLOWED' })
    const ip = String(request.ip || request.socket?.remoteAddress || 'unknown').slice(0, 120)
    const ipAllowed = await consumeRateLimit(`public-simulation:ip:${ip}`, publicSimulationLimit, publicSimulationWindowSeconds)
    const appAllowed = await consumeRateLimit('public-simulation:application', 5000, 86400)
    if (!ipAllowed || !appAllowed) return response.status(429).json({ error: 'PUBLIC_SIMULATION_LIMIT_REACHED' })
    try {
      const modificationCatalog = await loadActiveModificationCatalog(getDatabasePool()).catch((error) => error.code === 'ER_NO_SUCH_TABLE' ? [] : Promise.reject(error))
      const result = simulateLoadedService({ ...loaded.editor, modificationCatalog }, parsed.data)
      response.json({ ...result, public: true, externalCalls: 0, manualContact: null })
    } catch (error) {
      if (error.code === 'INVALID_SERVICE_CONFIGURATION' || error.code === 'INVALID_SIMULATION_INPUT') return response.status(422).json({ error: error.code, details: error.details })
      throw error
    }
  }))
  return publicRouter
}

export function createPartnerServiceRouter({ databaseRequired, activeAccount }) {
  const partnerRouter = express.Router()
  const partnerAsync = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
  partnerRouter.use(databaseRequired)
  partnerRouter.use(requireRole('PARTNER'))
  partnerRouter.use(activeAccount)
  partnerRouter.get('/services', partnerAsync(async (_request, response) => {
    const [items] = await getDatabasePool().execute(`SELECT s.id, s.code, s.name, s.slug, s.category, s.service_type, s.display_order FROM services s WHERE s.is_active = 1 AND s.available_to_partner = 1 ORDER BY s.display_order, s.name`)
    response.json({ items })
  }))
  partnerRouter.get('/services/:serviceId/editor', partnerAsync(async (request, response) => {
    const [[version]] = await getDatabasePool().execute(`SELECT v.id FROM service_versions v JOIN services s ON s.id = v.service_id WHERE s.id = ? AND s.is_active = 1 AND s.available_to_partner = 1 AND v.status = 'PUBLISHED' ORDER BY v.version_number DESC LIMIT 1`, [request.params.serviceId])
    if (!version) return response.status(404).json({ error: 'SERVICE_NOT_AVAILABLE' })
    const editor = await loadEditor(version.id, request.requestId)
    response.json(editor)
  }))
  partnerRouter.post('/service-versions/:versionId/simulate', requireCsrf, partnerAsync(async (request, response) => {
    const parsed = simulationRequestSchema.safeParse(request.body || {})
    if (!parsed.success) return bodyError(response, parsed)
    const [[allowed]] = await getDatabasePool().execute(`SELECT v.id FROM service_versions v JOIN services s ON s.id = v.service_id WHERE v.id = ? AND s.is_active = 1 AND s.available_to_partner = 1 AND v.status = 'PUBLISHED' LIMIT 1`, [request.params.versionId])
    if (!allowed) return response.status(404).json({ error: 'SERVICE_NOT_AVAILABLE' })
    try {
      const editor = await loadEditor(request.params.versionId, request.requestId)
      const modificationCatalog = await loadActiveModificationCatalog(getDatabasePool()).catch((error) => error.code === 'ER_NO_SUCH_TABLE' ? [] : Promise.reject(error))
      const result = simulateLoadedService({ ...editor, modificationCatalog }, parsed.data)
      response.json({ ...result, manualContact: null })
    } catch (error) {
      if (error.code === 'INVALID_SERVICE_CONFIGURATION' || error.code === 'INVALID_SIMULATION_INPUT') return response.status(422).json({ error: error.code, details: error.details })
      response.status(422).json({ error: 'SERVICE_SIMULATION_FAILED' })
    }
  }))
  return partnerRouter
}
