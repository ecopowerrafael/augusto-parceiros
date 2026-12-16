/* global console */
import express from 'express'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import { getDatabasePool, withTransaction } from './database.js'
import { isCpf, isCnpj, requireAuth, requireCsrf, requireRole, writeAuditWithExecutor } from './auth.js'
import { buildDocumentValues, checkDocumentEligibility, generateDocumentPdf, isLegalEntityData, newGenerationId, writeGeneratedDocument } from './document-generation.js'
import { assertPrivateStoragePath, privateDocumentsRoot } from './private-storage.js'
import { formatCpf } from './cpf.js'
import { isPartnerOperationalOrder } from './operational-access.js'
import { documentGenerationAvailability, normalizeOperationalData, operationalDocumentJourney } from './operational-documents.js'
import { PDF_FORM_FORMAT, parsePdfTemplateConfig } from './official-document-templates.js'
import { validateInstalledEngineNumber } from '../shared/document-field-rules.js'
import { buildDocumentTemplateDiagnostic } from './document-template-diagnostics.js'

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const parseJson = (value, fallback = {}) => { try { return typeof value === 'string' ? JSON.parse(value) : value ?? fallback } catch { return fallback } }
const sameValues = (left, right) => JSON.stringify(left || {}) === JSON.stringify(right || {})
const digits = (value) => String(value || '').replace(/\D/g, '')
const documentFieldValid = (key, value) => {
  const normalized = String(value || '').trim()
  if (!normalized) return false
  if (key === 'requerente.cpf') return isCpf(normalized)
  if (key === 'requerente.cnpj') return isCnpj(normalized)
  if (key === 'veiculo.placa') return /^[A-Z]{3}\s*\d[A-Z0-9]\s*\d{2}$/i.test(normalized)
  if (key === 'veiculo.renavam') return /^\d{9,11}$/.test(digits(normalized))
  if (key === 'veiculo.chassi') return /^[A-HJ-NPR-Z0-9]{17}$/i.test(normalized.replace(/\s/g, ''))
  if (['veiculo.ano_fabricacao', 'veiculo.ano_modelo'].includes(key)) return /^(19|20)\d{2}$/.test(normalized)
  if (key === 'requerente.nome') return normalized.split(/\s+/).length >= 2 && normalized.length >= 5
  if (key === 'motor.numero_instalado') return validateInstalledEngineNumber(normalized).valid
  if (key === 'requerente.rg') return /^[A-Z0-9][A-Z0-9.\-/ ]{4,17}$/i.test(normalized)
  if (key === 'veiculo.marca_modelo') return normalized.length >= 3
  return true
}
const templateView = (row) => { const pdfConfig = parsePdfTemplateConfig(row.variables_json); return { id: row.id, code: row.code, name: row.name, documentType: row.document_type, serviceCodes: parseJson(row.service_codes_json, []), ufCode: row.uf_code, requiredFields: parseJson(row.required_fields_json, []), variables: Array.isArray(pdfConfig?.variables) ? pdfConfig.variables : parseJson(row.variables_json, []), pdfFields: Array.isArray(pdfConfig?.fields) ? pdfConfig.fields : [], format: pdfConfig?.format || (row.base_file_storage_key ? PDF_FORM_FORMAT : 'TEXT'), coordinateSystem: pdfConfig?.coordinateSystem || null, contentText: row.content_text, pdfSource: pdfConfig?.source || null, baseFileStorageKey: row.base_file_storage_key, version: Number(row.version_no), status: row.status } }

const runGenerationDbStep = async (request, stage, operation) => {
  request.documentGenerationStage = stage
  try {
    return await operation()
  } catch (error) {
    console.error(JSON.stringify({ event: 'power_of_attorney_database_failed', requestId: request.requestId || null, endpoint: `${request.method} ${request.path}`, stage, code: error?.code || null, errno: error?.errno || null, sqlState: error?.sqlState || null }))
    throw error
  }
}

async function loadAuthorizedRecipients(pool, order) {
  const [rows] = await pool.execute(`SELECT u.id, u.name, u.role FROM users u WHERE u.id = ? OR (u.status = 'ACTIVE' AND EXISTS (SELECT 1 FROM company_members cm JOIN partner_companies pc ON pc.id = cm.company_id WHERE cm.user_id = u.id AND cm.company_id = ? AND cm.company_role IN ('OWNER', 'COLLABORATOR') AND pc.status = 'ACTIVE'))`, [order.client_user_id, order.partner_company_id])
  return rows
}

async function hasAcceptedEcv(pool, orderId) {
  const [[row]] = await pool.execute("SELECT d.id FROM service_order_documents d LEFT JOIN service_order_document_requests r ON r.id = d.request_id WHERE d.order_id = ? AND d.document_code IN ('ECV_REPORT', 'INSPECTION_REPORT') AND d.direction = 'CLIENT_TO_TEAM' AND d.status IN ('RECEIVED', 'APPROVED') AND (r.id IS NULL OR r.status IN ('RECEIVED', 'APPROVED')) ORDER BY d.created_at DESC LIMIT 1", [orderId])
  return Boolean(row)
}

async function loadOperationalDocumentJourney(pool, order) {
  const [requests] = await pool.execute('SELECT document_code, requirement_type, status FROM service_order_document_requests WHERE order_id = ?', [order.id])
  const [documents] = await pool.execute('SELECT document_code, status, direction FROM service_order_documents WHERE order_id = ?', [order.id])
  return operationalDocumentJourney({ order, requests, documents })
}

async function loadAuthorizedClientOrder(pool, request, orderId) {
  if (request.auth.user.role === 'CLIENT') {
    const [[row]] = await pool.execute('SELECT * FROM service_orders WHERE id = ? AND client_user_id = ? LIMIT 1', [orderId, request.auth.user.id])
    return row
  }
  if (request.auth.user.role === 'PARTNER') {
    const [[row]] = await pool.execute(`SELECT o.* FROM service_orders o JOIN company_members cm ON cm.company_id = o.partner_company_id JOIN users u ON u.id = cm.user_id WHERE o.id = ? AND cm.user_id = ? AND u.status = 'ACTIVE' AND o.contracting_mode IN ('PARTNER_NET_PAYMENT', 'PARTNER_CUSTOMER_PAYMENT_LINK') AND EXISTS (SELECT 1 FROM partner_companies pc WHERE pc.id = o.partner_company_id AND pc.status = 'ACTIVE') LIMIT 1`, [orderId, request.auth.user.id])
    return row
  }
  return null
}

async function loadGenerationContext(pool, orderId, templateId) {
  const [[order]] = await pool.execute('SELECT * FROM service_orders WHERE id = ? LIMIT 1', [orderId])
  if (!order) throw Object.assign(new Error('ORDER_NOT_FOUND'), { code: 'ORDER_NOT_FOUND' })
  const [[template]] = await pool.execute("SELECT * FROM document_templates WHERE id = ? AND status = 'PUBLISHED' LIMIT 1", [templateId])
  if (!template) throw Object.assign(new Error('DOCUMENT_TEMPLATE_NOT_PUBLISHED'), { code: 'DOCUMENT_TEMPLATE_NOT_PUBLISHED' })
  const serviceCodes = parseJson(template.service_codes_json, [])
  if (serviceCodes.length && !serviceCodes.includes(order.service_code)) throw Object.assign(new Error('DOCUMENT_TEMPLATE_SERVICE_NOT_ELIGIBLE'), { code: 'DOCUMENT_TEMPLATE_SERVICE_NOT_ELIGIBLE' })
  const [[budget]] = await pool.execute('SELECT input_snapshot, result_snapshot FROM budgets WHERE id = ? LIMIT 1', [order.budget_id])
  const [[operational]] = await pool.execute('SELECT data_json, source_metadata_json, human_review_status FROM service_order_operational_data WHERE order_id = ? LIMIT 1', [order.id])
  const [[representative]] = await pool.execute('SELECT * FROM document_representatives WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1')
  const operationalData = parseJson(operational?.data_json, {})
  const values = buildDocumentValues({ order, operationalData, representative: representative || {} })
  const eligibility = checkDocumentEligibility({ template: templateView(template), order, budget, operationalData, humanReviewStatus: operational?.human_review_status, values, ecvUploaded: await hasAcceptedEcv(pool, order.id) })
  if (!eligibility.eligible) throw Object.assign(new Error(eligibility.code), { code: eligibility.code, missing: eligibility.missing })
  return { order, template, budget, operationalData, representative, values, humanReviewStatus: operational?.human_review_status, recipients: await loadAuthorizedRecipients(pool, order) }
}

async function readBaseFile(template) {
  if (!template.base_file_storage_key) return null
  const root = privateDocumentsRoot(); const filePath = await assertPrivateStoragePath({ root, storageKey: template.base_file_storage_key }); return fs.readFile(filePath)
}

export function createDocumentGenerationRouter({ databaseRequired }) {
  const router = express.Router()
  router.get('/:id/document-generation', databaseRequired, requireAuth, requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const [[order]] = await pool.execute('SELECT id, client_user_id, partner_company_id, service_code, service_name, financial_status, operational_status FROM service_orders WHERE id = ? LIMIT 1', [request.params.id]); if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    const [templates] = await pool.execute("SELECT * FROM document_templates WHERE status = 'PUBLISHED' ORDER BY code, version_no DESC")
    const applicable = templates.filter((item) => { const codes = parseJson(item.service_codes_json, []); return !codes.length || codes.includes(order.service_code) }).map(templateView)
    const [[representative]] = await pool.execute('SELECT id, full_name, cpf, rg, address, profession, marital_status, is_active, updated_at FROM document_representatives WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1')
    response.json({ order: { id: order.id, serviceCode: order.service_code, serviceName: order.service_name, financialStatus: order.financial_status, operationalStatus: order.operational_status }, templates: applicable, representative: representative || null, recipients: await loadAuthorizedRecipients(pool, order) })
  }))
  const generate = async (request, response, persist) => {
    const pool = getDatabasePool(); const context = await loadGenerationContext(pool, request.params.id, String(request.body?.templateId || '')); const template = templateView(context.template); let diagnostic = buildDocumentTemplateDiagnostic({ row: context.template, template }); if (persist) { const [[previous]] = await pool.execute('SELECT dgr.id AS generation_id, dgr.template_code, dgr.template_version, dgr.file_sha256, dgr.document_id, dgr.values_json, sod.document_code, sod.document_name, sod.content_type, sod.status, sod.purpose, sod.request_id FROM document_generation_records dgr JOIN service_order_documents sod ON sod.id = dgr.document_id WHERE dgr.order_id = ? AND dgr.template_id = ? ORDER BY dgr.created_at DESC LIMIT 1', [context.order.id, context.template.id]); if (previous && sameValues(parseJson(previous.values_json, {}), context.values)) return response.status(200).json({ document: { id: previous.document_id, documentCode: previous.document_code, documentName: previous.document_name, contentType: previous.content_type, status: previous.status, purpose: previous.purpose, requestId: previous.request_id }, generation: { id: previous.generation_id, templateCode: previous.template_code, templateVersion: Number(previous.template_version), sha256: previous.file_sha256 }, diagnostic, idempotent: true }) } const baseBytes = await readBaseFile(context.template); diagnostic = buildDocumentTemplateDiagnostic({ row: context.template, template, baseBytes }); const buffer = await generateDocumentPdf({ template, values: context.values, baseBytes })
    if (!persist) return response.json({ contentType: 'application/pdf', fileName: `${context.template.code}-preview.pdf`, contentBase64: buffer.toString('base64'), template, values: context.values, diagnostic })
    const generationId = newGenerationId(); const storage = await writeGeneratedDocument({ orderId: context.order.id, generationId, buffer }); const documentId = randomUUID(); const sendForSignature = Boolean(request.body?.sendForSignature); const recipientUserId = String(request.body?.recipientUserId || context.order.client_user_id || ''); if (!context.recipients.some((recipient) => recipient.id === recipientUserId)) { await fs.rm(storage.filePath, { force: true }); throw Object.assign(new Error('DOCUMENT_RECIPIENT_NOT_AUTHORIZED'), { code: 'DOCUMENT_RECIPIENT_NOT_AUTHORIZED' }) }; let requestId = null
    try {
      await withTransaction(async (connection) => {
        if (sendForSignature) { requestId = randomUUID(); await connection.execute("INSERT INTO service_order_document_requests (id, order_id, document_code, document_name, description, requirement_type, purpose, requested_by, recipient_user_id, requires_signature) VALUES (?, ?, ?, ?, ?, 'REQUIRED', 'FOR_SIGNATURE', ?, ?, 1)", [requestId, context.order.id, `GENERATED_${context.template.code}`.slice(0, 80), context.template.name, 'Documento gerado aguardando assinatura e devolução.', request.auth.user.id, recipientUserId]) }
        await connection.execute("INSERT INTO service_order_documents (id, order_id, request_id, document_code, document_name, description, content_type, storage_key, file_size, sha256, status, direction, purpose, uploaded_by, recipient_user_id, requires_signature, due_at) VALUES (?, ?, ?, ?, ?, ?, 'application/pdf', ?, ?, ?, 'RECEIVED', 'ADMIN_TO_USER', ?, ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 30 DAY))", [documentId, context.order.id, requestId, `GENERATED_${context.template.code}`.slice(0, 80), context.template.name, `Gerado a partir do modelo ${context.template.code} v${context.template.version_no}.`, storage.storageKey, storage.size, storage.sha256, sendForSignature ? 'FOR_SIGNATURE' : 'INFORMATIONAL', request.auth.user.id, recipientUserId, sendForSignature ? 1 : 0])
        await connection.execute('INSERT INTO document_generation_records (id, order_id, template_id, template_code, template_version, values_json, document_id, file_sha256, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [generationId, context.order.id, context.template.id, context.template.code, context.template.version_no, JSON.stringify(context.values), documentId, storage.sha256, request.auth.user.id])
        await connection.execute('INSERT INTO service_order_document_events (id, document_id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, \'DOCUMENT_GENERATED\', ?, ?)', [randomUUID(), documentId, context.order.id, request.auth.user.id, JSON.stringify({ generationId, templateCode: context.template.code, templateVersion: context.template.version_no, sendForSignature, diagnostic: { coordinateSystem: diagnostic.coordinateSystem, configHash: diagnostic.configHash, basePdfHash: diagnostic.basePdfHash } })])
        await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, \'DOCUMENT_GENERATED\', ?, ?)', [randomUUID(), context.order.id, request.auth.user.id, JSON.stringify({ generationId, documentId, templateCode: context.template.code, templateVersion: context.template.version_no })])
        await writeAuditWithExecutor(connection, request.auth.user.id, 'DOCUMENT_GENERATED', 'service_order_document', documentId, { orderId: context.order.id, generationId, templateCode: context.template.code, templateVersion: context.template.version_no })
      })
    } catch (error) { await fs.rm(storage.filePath, { force: true }); throw error }
    response.status(201).json({ document: { id: documentId, documentCode: `GENERATED_${context.template.code}`, documentName: context.template.name, contentType: 'application/pdf', status: 'RECEIVED', purpose: sendForSignature ? 'FOR_SIGNATURE' : 'INFORMATIONAL', requestId }, generation: { id: generationId, templateCode: context.template.code, templateVersion: Number(context.template.version_no), sha256: storage.sha256 }, diagnostic })
  }
  router.post('/:id/document-generation/preview', databaseRequired, requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute((request, response) => generate(request, response, false)))
  router.post('/:id/document-generation', databaseRequired, requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute((request, response) => generate(request, response, true)))
  return router
}

const POWER_OF_ATTORNEY_SERVICES = new Set(['ENGINE_REGISTRATION', 'ENGINE_NO_INVOICE', 'LOWERED_SUSPENSION', 'SUSPENSION_V1', 'OTHER_MODIFICATIONS', 'MODIFICATIONS_V1', 'VEHICLE_TRANSFER'])
const ORIGIN_DECLARATION_SERVICES = new Set(['ENGINE_REGISTRATION', 'ENGINE_NO_INVOICE'])

function mergeConfirmedFields(data, fields) {
  const next = { ...(data && typeof data === 'object' ? data : {}) }
  const vehicle = { ...(next.veiculo && typeof next.veiculo === 'object' ? next.veiculo : {}) }
  const parts = { ...(next.partes && typeof next.partes === 'object' ? next.partes : {}) }
  const motor = { ...(next.motor && typeof next.motor === 'object' ? next.motor : {}) }
  const address = { ...(next.endereco && typeof next.endereco === 'object' ? next.endereco : {}) }
  if (fields?.placa) vehicle.placa = fields.placa
  if (fields?.renavam) vehicle.renavam = fields.renavam
  if (fields?.chassi) vehicle.chassi = fields.chassi
  if (fields?.marca_modelo) vehicle.marca_modelo = fields.marca_modelo
  if (fields?.ano_fabricacao) vehicle.ano_fabricacao = fields.ano_fabricacao
  if (fields?.ano_modelo) vehicle.ano_modelo = fields.ano_modelo
  if (fields?.nome) parts.nome = fields.nome
  if (Object.prototype.hasOwnProperty.call(fields || {}, 'possuiNomeSocial')) parts.possui_nome_social = Boolean(fields.possuiNomeSocial)
  if (fields?.nomeSocial) parts.nome_social = fields.nomeSocial
  if (Object.prototype.hasOwnProperty.call(fields || {}, 'possuiNomeSocial') && !fields.possuiNomeSocial) delete parts.nome_social
  if (fields?.cpf) parts.cpf = fields.cpf
  if (fields?.rg) parts.rg = fields.rg
  if (fields?.orgaoExpedidor) parts.orgao_expedidor = fields.orgaoExpedidor
  if (fields?.ufExpedicao) parts.uf_expedicao = fields.ufExpedicao
  if (Object.prototype.hasOwnProperty.call(fields || {}, 'pessoaJuridica')) parts.pessoa_juridica = Boolean(fields.pessoaJuridica)
  if (fields?.cnpj) parts.cnpj = fields.cnpj
  if (fields?.razaoSocial) parts.razao_social = fields.razaoSocial
  if (Object.prototype.hasOwnProperty.call(fields || {}, 'pessoaJuridicaAdmin')) parts.pessoa_juridica_admin = Boolean(fields.pessoaJuridicaAdmin)
  if (Object.prototype.hasOwnProperty.call(fields || {}, 'pessoaJuridica') && !fields.pessoaJuridica) { delete parts.cnpj; delete parts.razao_social; delete parts.pessoa_juridica_admin }
  if (fields?.numeroMotor) motor.numero_instalado = fields.numeroMotor
  if (fields?.marca_modelo) vehicle.marca_modelo = fields.marca_modelo
  if (fields?.enderecoLogradouro) address.logradouro = fields.enderecoLogradouro
  if (fields?.enderecoNumero) address.numero = fields.enderecoNumero
  if (fields?.enderecoComplemento) address.complemento = fields.enderecoComplemento
  if (fields?.enderecoBairro) address.bairro = fields.enderecoBairro
  if (fields?.enderecoMunicipio) address.municipio = fields.enderecoMunicipio
  if (fields?.enderecoCep) address.cep = fields.enderecoCep
  if (fields?.endereco) address.completo = fields.endereco
  return { ...next, veiculo: vehicle, partes: parts, motor, endereco: address }
}

const confirmedFieldPaths = {
  nome: ['partes', 'nome'], nomeSocial: ['partes', 'nome_social'], cpf: ['partes', 'cpf'], rg: ['partes', 'rg'], orgaoExpedidor: ['partes', 'orgao_expedidor'], ufExpedicao: ['partes', 'uf_expedicao'], cnpj: ['partes', 'cnpj'], razaoSocial: ['partes', 'razao_social'], pessoaJuridica: ['partes', 'pessoa_juridica'], pessoaJuridicaAdmin: ['partes', 'pessoa_juridica_admin'], possuiNomeSocial: ['partes', 'possui_nome_social'], enderecoLogradouro: ['endereco', 'logradouro'], enderecoNumero: ['endereco', 'numero'], enderecoComplemento: ['endereco', 'complemento'], enderecoBairro: ['endereco', 'bairro'], enderecoMunicipio: ['endereco', 'municipio'], enderecoCep: ['endereco', 'cep'], placa: ['veiculo', 'placa'], renavam: ['veiculo', 'renavam'], chassi: ['veiculo', 'chassi'], marca_modelo: ['veiculo', 'marca_modelo'], ano_fabricacao: ['veiculo', 'ano_fabricacao'], ano_modelo: ['veiculo', 'ano_modelo'], numeroMotor: ['motor', 'numero_instalado']
}

function markConfirmedSources(sourceMetadata, fields) {
  const next = sourceMetadata && typeof sourceMetadata === 'object' ? JSON.parse(JSON.stringify(sourceMetadata)) : {}
  const confirmedAt = new Date().toISOString()
  for (const [field] of Object.entries(fields || {})) {
    const path = confirmedFieldPaths[field]
    if (!path) continue
    const [group, key] = path
    const groupMetadata = next[group] && typeof next[group] === 'object' ? next[group] : {}
    const fieldSources = groupMetadata.fields && typeof groupMetadata.fields === 'object' ? groupMetadata.fields : {}
    next[group] = { ...groupMetadata, source: 'USER_CONFIRMED', confirmedAt, fields: { ...fieldSources, [key]: { source: 'USER_CONFIRMED', confirmedAt } } }
  }
  return next
}

async function persistConfirmedOperationalData(connection, { orderId, data, sourceMetadata, userId }) {
  const normalized = normalizeOperationalData({ data, sourceMetadata })
  await connection.execute(`INSERT INTO service_order_operational_data (id, order_id, data_json, source_metadata_json, human_review_status, updated_by) VALUES (?, ?, ?, ?, 'CONFIRMED', ?) ON DUPLICATE KEY UPDATE data_json = VALUES(data_json), source_metadata_json = VALUES(source_metadata_json), human_review_status = 'CONFIRMED', updated_by = VALUES(updated_by), updated_at = UTC_TIMESTAMP()`, [randomUUID(), orderId, JSON.stringify(normalized.data), JSON.stringify(normalized.sourceMetadata), userId])
  await writeAuditWithExecutor(connection, userId, 'OPERATIONAL_DATA_CONFIRMED', 'service_order', orderId, { groups: Object.keys(normalized.data) })
}

async function loadClientGeneratedState(pool, orderId, documentCode, signedCode) {
  const [[generated]] = await pool.execute('SELECT id, request_id, document_name, status, created_at FROM service_order_documents WHERE order_id = ? AND document_code = ? AND direction = \'ADMIN_TO_USER\' ORDER BY created_at DESC LIMIT 1', [orderId, documentCode])
  const [[signed]] = await pool.execute("SELECT id, status, uploaded_at FROM service_order_documents WHERE order_id = ? AND document_code = ? AND direction <> 'ADMIN_TO_USER' AND status <> 'CANCELLED' ORDER BY created_at DESC LIMIT 1", [orderId, signedCode])
  return { generated: generated || null, signed: signed || null }
}

async function ensureSignatureRequest(connection, { orderId, code, name, recipientUserId }) {
  const [[existing]] = await connection.execute("SELECT id FROM service_order_document_requests WHERE order_id = ? AND document_code = ? AND status IN ('PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED') ORDER BY created_at DESC LIMIT 1", [orderId, code])
  if (existing) {
    await connection.execute("UPDATE service_order_document_requests SET status = 'PENDING', return_document_id = NULL, updated_at = UTC_TIMESTAMP() WHERE id = ?", [existing.id])
    return existing.id
  }
  const requestId = randomUUID()
  await connection.execute("INSERT INTO service_order_document_requests (id, order_id, document_code, document_name, description, requirement_type, purpose, requested_by, recipient_user_id, requires_signature) VALUES (?, ?, ?, ?, 'Documento gerado aguardando assinatura e devolução.', 'REQUIRED', 'FOR_SIGNATURE', NULL, ?, 1)", [requestId, orderId, code, name, recipientUserId])
  return requestId
}

const booleanConfirmedFields = new Set(['pessoaJuridica', 'pessoaJuridicaAdmin', 'possuiNomeSocial'])
const normalizeConfirmedFields = (bodyFields, allowedFields) => Object.fromEntries(allowedFields.map((key) => {
  if (booleanConfirmedFields.has(key)) return Object.prototype.hasOwnProperty.call(bodyFields || {}, key) ? [key, ['true', '1', 'yes', 'sim'].includes(String(bodyFields[key]).trim().toLowerCase())] : [key, undefined]
  const value = key === 'cpf' ? formatCpf(bodyFields[key]) : String(bodyFields[key] || '').trim().slice(0, 180)
  return [key, value]
}).filter(([, value]) => value !== undefined && value !== ''))

export function createClientDocumentGenerationRouter({ databaseRequired }) {
  const router = express.Router()
  router.post('/:id/power-of-attorney', databaseRequired, requireAuth, requireRole('CLIENT', 'PARTNER'), requireCsrf, asyncRoute(async (request, response) => {
    const pool = getDatabasePool()
    const order = await runGenerationDbStep(request, 'load_order', () => loadAuthorizedClientOrder(pool, request, request.params.id))
    if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    if (order.financial_status !== 'PAID' || ['COMPLETED', 'CANCELLED'].includes(String(order.operational_status || '').toUpperCase())) return response.status(409).json({ error: 'POWER_OF_ATTORNEY_NOT_AVAILABLE' })
    if (!POWER_OF_ATTORNEY_SERVICES.has(String(order.service_code || '').toUpperCase())) return response.status(422).json({ error: 'POWER_OF_ATTORNEY_SERVICE_NOT_ELIGIBLE' })
    const journey = await runGenerationDbStep(request, 'check_document_dependencies', () => loadOperationalDocumentJourney(pool, order))
    const dependency = documentGenerationAvailability({ documentType: 'POWER_OF_ATTORNEY', journey })
    if (!dependency.available) return response.status(409).json({ error: 'POWER_OF_ATTORNEY_DEPENDENCIES_PENDING', missing: dependency.missing, message: 'Envie o CRLV e o documento de identificação antes de gerar a procuração.' })
    const generatedState = await runGenerationDbStep(request, 'check_signed_document_lock', () => loadClientGeneratedState(pool, order.id, 'POWER_OF_ATTORNEY', 'POWER_OF_ATTORNEY_SIGNED'))
    if (generatedState.signed) return response.status(409).json({ error: 'DOCUMENT_SIGNED_LOCKED', message: 'Este documento já foi enviado assinado e não pode mais ser alterado por este fluxo.' })
    const [publishedTemplates] = await runGenerationDbStep(request, 'load_published_template', () => pool.execute("SELECT * FROM document_templates WHERE document_type = 'POWER_OF_ATTORNEY' AND status = 'PUBLISHED' ORDER BY version_no DESC, published_at DESC"))
    const template = publishedTemplates.find((candidate) => { const serviceCodes = parseJson(candidate.service_codes_json, []); return !serviceCodes.length || serviceCodes.includes(order.service_code) })
    if (!template) return response.status(409).json({ error: 'POWER_OF_ATTORNEY_TEMPLATE_NOT_CONFIGURED', message: 'Nossa equipe ainda precisa disponibilizar um modelo publicado compatível com este serviço.' })
    const bodyFields = request.body?.confirmedFields && typeof request.body.confirmedFields === 'object' ? request.body.confirmedFields : {}
    const allowedFields = ['placa', 'renavam', 'chassi', 'marca_modelo', 'ano_fabricacao', 'ano_modelo', 'nome', 'nomeSocial', 'cpf', 'rg', 'orgaoExpedidor', 'ufExpedicao', 'cnpj', 'razaoSocial', 'pessoaJuridica', 'pessoaJuridicaAdmin', 'possuiNomeSocial', 'numeroMotor', 'endereco', 'enderecoLogradouro', 'enderecoNumero', 'enderecoComplemento', 'enderecoBairro', 'enderecoMunicipio', 'enderecoCep']
    const confirmedFields = normalizeConfirmedFields(bodyFields, allowedFields)
    const [[operational]] = await runGenerationDbStep(request, 'load_operational_data', () => pool.execute('SELECT data_json, source_metadata_json, human_review_status FROM service_order_operational_data WHERE order_id = ? LIMIT 1', [order.id]))
    const operationalData = mergeConfirmedFields(parseJson(operational?.data_json, {}), confirmedFields)
    const confirmedSourceMetadata = markConfirmedSources(parseJson(operational?.source_metadata_json, {}), confirmedFields)
    const [[representative]] = await runGenerationDbStep(request, 'load_representative', () => pool.execute('SELECT * FROM document_representatives WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1'))
    if (!representative) return response.status(409).json({ error: 'DOCUMENT_REPRESENTATIVE_NOT_CONFIGURED', message: 'Nossa equipe ainda precisa configurar os dados do representante.' })
    const values = buildDocumentValues({ order, operationalData, representative })
    const requiredValueKeys = templateView(template).requiredFields || []
    const invalidFields = requiredValueKeys.filter((key) => values[key] && !documentFieldValid(key, values[key]))
    if (isLegalEntityData(operationalData?.partes || {}) && values['requerente.cnpj'] && !documentFieldValid('requerente.cnpj', values['requerente.cnpj'])) invalidFields.push('requerente.cnpj')
    if (invalidFields.length) return response.status(422).json({ error: 'POWER_OF_ATTORNEY_DATA_INVALID', fields: invalidFields, message: 'Confira os dados do proprietário e do veículo antes de gerar a procuração.' })
    const eligibility = checkDocumentEligibility({ template: templateView(template), order, operationalData, humanReviewStatus: 'CONFIRMED', values })
    if (!eligibility.eligible) return response.status(422).json({ error: eligibility.code || 'POWER_OF_ATTORNEY_DATA_INCOMPLETE', missing: eligibility.missing || [], conflicts: eligibility.conflicts || [], message: eligibility.code === 'DOCUMENT_DATA_CONFLICT' ? 'Há uma divergência material entre os dados confirmados e o pedido. Corrija os dados ou solicite análise administrativa.' : 'Confira os dados extraídos antes de gerar sua procuração.' })
    const [[previous]] = await runGenerationDbStep(request, 'load_previous_generation', () => pool.execute("SELECT dgr.id AS generation_id, dgr.file_sha256, dgr.document_id, dgr.values_json, sod.request_id FROM document_generation_records dgr JOIN service_order_documents sod ON sod.id = dgr.document_id WHERE dgr.order_id = ? AND dgr.template_id = ? ORDER BY dgr.created_at DESC LIMIT 1", [order.id, template.id]))
    if (previous && sameValues(parseJson(previous.values_json, {}), values)) return response.json({ idempotent: true, document: { id: previous.document_id, requestId: previous.request_id }, generation: { id: previous.generation_id, sha256: previous.file_sha256 } })
    const baseBytes = await readBaseFile(template); const buffer = await generateDocumentPdf({ template: templateView(template), values, baseBytes }); const generationId = newGenerationId(); const storage = await writeGeneratedDocument({ orderId: order.id, generationId, buffer }); const documentId = randomUUID(); let requestId = null
    let reusedGeneration = null
    const recipientUserId = request.auth.user.role === 'PARTNER' && isPartnerOperationalOrder(order) ? null : request.auth.user.id
    try {
      await withTransaction(async (connection) => {
        await runGenerationDbStep(request, 'lock_order_for_generation', () => connection.execute('SELECT id FROM service_orders WHERE id = ? FOR UPDATE', [order.id]))
        if (Object.keys(confirmedFields).length) await runGenerationDbStep(request, 'persist_confirmed_operational_data', () => persistConfirmedOperationalData(connection, { orderId: order.id, data: operationalData, sourceMetadata: confirmedSourceMetadata, userId: request.auth.user.id }))
        const [[concurrent]] = await runGenerationDbStep(request, 'recheck_previous_generation', () => connection.execute("SELECT dgr.id AS generation_id, dgr.file_sha256, dgr.document_id, dgr.values_json, sod.request_id FROM document_generation_records dgr JOIN service_order_documents sod ON sod.id = dgr.document_id WHERE dgr.order_id = ? AND dgr.template_id = ? ORDER BY dgr.created_at DESC LIMIT 1", [order.id, template.id]))
        if (concurrent && sameValues(parseJson(concurrent.values_json, {}), values)) {
          reusedGeneration = concurrent
          return
        }
        requestId = await runGenerationDbStep(request, 'ensure_signature_request', () => ensureSignatureRequest(connection, { orderId: order.id, code: 'POWER_OF_ATTORNEY_SIGNED', name: 'Procuração assinada', recipientUserId }))
        await runGenerationDbStep(request, 'insert_generated_document', () => connection.execute("INSERT INTO service_order_documents (id, order_id, request_id, document_code, document_name, description, content_type, storage_key, file_size, sha256, status, direction, purpose, uploaded_by, recipient_user_id, requires_signature) VALUES (?, ?, ?, 'POWER_OF_ATTORNEY', 'Procuração para regularização veicular', 'Leia, assine e devolva este documento.', 'application/pdf', ?, ?, ?, 'RECEIVED', 'ADMIN_TO_USER', 'FOR_SIGNATURE', ?, NULL, 1)", [documentId, order.id, requestId, storage.storageKey, storage.size, storage.sha256, request.auth.user.id]))
        await runGenerationDbStep(request, 'update_signature_request', () => connection.execute("UPDATE service_order_document_requests SET status = 'RECEIVED', return_document_id = ? WHERE order_id = ? AND document_code = 'POWER_OF_ATTORNEY' AND status IN ('PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED')", [documentId, order.id]))
        await runGenerationDbStep(request, 'insert_generation_record', () => connection.execute('INSERT INTO document_generation_records (id, order_id, template_id, template_code, template_version, values_json, document_id, file_sha256, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [generationId, order.id, template.id, template.code, template.version_no, JSON.stringify(values), documentId, storage.sha256, request.auth.user.id]))
        await runGenerationDbStep(request, 'insert_document_event', () => connection.execute("INSERT INTO service_order_document_events (id, document_id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, 'DOCUMENT_GENERATED', ?, ?)", [randomUUID(), documentId, order.id, request.auth.user.id, JSON.stringify({ generationId, source: 'CLIENT_CONFIRMED_OCR', templateCode: template.code, templateVersion: template.version_no })]))
        await runGenerationDbStep(request, 'insert_order_event', () => connection.execute("INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, 'DOCUMENT_GENERATED', ?, ?)", [randomUUID(), order.id, request.auth.user.id, JSON.stringify({ generationId, documentId, source: 'CLIENT_CONFIRMED_OCR' })]))
        await runGenerationDbStep(request, 'write_audit', () => writeAuditWithExecutor(connection, request.auth.user.id, 'DOCUMENT_GENERATED_BY_CLIENT', 'service_order_document', documentId, { orderId: order.id, generationId, templateCode: template.code }))
      })
    } catch (error) { await fs.rm(storage.filePath, { force: true }); throw error }
    if (reusedGeneration) {
      await fs.rm(storage.filePath, { force: true })
      return response.json({ idempotent: true, document: { id: reusedGeneration.document_id, requestId: reusedGeneration.request_id }, generation: { id: reusedGeneration.generation_id, sha256: reusedGeneration.file_sha256 } })
    }
    return response.status(201).json({ document: { id: documentId, requestId, documentCode: 'POWER_OF_ATTORNEY', documentName: 'Procuração para regularização veicular', status: 'RECEIVED', purpose: 'FOR_SIGNATURE' }, generation: { id: generationId, templateCode: template.code, templateVersion: Number(template.version_no), sha256: storage.sha256 } })
  }))
  router.post('/:id/legal-declaration', databaseRequired, requireAuth, requireRole('CLIENT', 'PARTNER'), requireCsrf, asyncRoute(async (request, response) => {
    const pool = getDatabasePool()
    const order = await runGenerationDbStep(request, 'load_order', () => loadAuthorizedClientOrder(pool, request, request.params.id))
    if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    if (order.financial_status !== 'PAID' || ['COMPLETED', 'CANCELLED'].includes(String(order.operational_status || '').toUpperCase())) return response.status(409).json({ error: 'LEGAL_DECLARATION_NOT_AVAILABLE' })
    if (!ORIGIN_DECLARATION_SERVICES.has(String(order.service_code || '').toUpperCase())) return response.status(422).json({ error: 'LEGAL_DECLARATION_SERVICE_NOT_ELIGIBLE' })
    const journey = await runGenerationDbStep(request, 'check_document_dependencies', () => loadOperationalDocumentJourney(pool, order))
    const dependency = documentGenerationAvailability({ documentType: 'LEGAL_DECLARATION', journey })
    if (!dependency.available) return response.status(409).json({ error: 'LEGAL_DECLARATION_DEPENDENCIES_PENDING', missing: dependency.missing, message: 'Envie o CRLV, o documento de identificação e o laudo ECV antes de gerar a declaração.' })
    const generatedState = await runGenerationDbStep(request, 'check_signed_document_lock', () => loadClientGeneratedState(pool, order.id, 'ENGINE_ORIGIN_DECLARATION', 'ENGINE_ORIGIN_DECLARATION_SIGNED'))
    if (generatedState.signed) return response.status(409).json({ error: 'DOCUMENT_SIGNED_LOCKED', message: 'Este documento já foi enviado assinado e não pode mais ser alterado por este fluxo.' })
    const [publishedTemplates] = await runGenerationDbStep(request, 'load_published_template', () => pool.execute("SELECT * FROM document_templates WHERE document_type = 'LEGAL_DECLARATION' AND status = 'PUBLISHED' ORDER BY version_no DESC, published_at DESC"))
    const template = publishedTemplates.find((candidate) => { const serviceCodes = parseJson(candidate.service_codes_json, []); return !serviceCodes.length || serviceCodes.includes(order.service_code) })
    if (!template) return response.status(409).json({ error: 'LEGAL_DECLARATION_TEMPLATE_NOT_CONFIGURED', message: 'Nossa equipe ainda precisa disponibilizar um modelo publicado de declaração de procedência lícita compatível com este serviço.' })
    const bodyFields = request.body?.confirmedFields && typeof request.body.confirmedFields === 'object' ? request.body.confirmedFields : {}
    const allowedFields = ['placa', 'renavam', 'chassi', 'marca_modelo', 'ano_fabricacao', 'ano_modelo', 'nome', 'nomeSocial', 'cpf', 'rg', 'orgaoExpedidor', 'ufExpedicao', 'cnpj', 'razaoSocial', 'pessoaJuridica', 'pessoaJuridicaAdmin', 'possuiNomeSocial', 'numeroMotor', 'endereco', 'enderecoLogradouro', 'enderecoNumero', 'enderecoComplemento', 'enderecoBairro', 'enderecoMunicipio', 'enderecoCep']
    const confirmedFields = normalizeConfirmedFields(bodyFields, allowedFields)
    const [[operational]] = await runGenerationDbStep(request, 'load_operational_data', () => pool.execute('SELECT data_json, source_metadata_json, human_review_status FROM service_order_operational_data WHERE order_id = ? LIMIT 1', [order.id]))
    const [[budget]] = await runGenerationDbStep(request, 'load_budget_snapshot', () => pool.execute('SELECT input_snapshot, result_snapshot FROM budgets WHERE id = ? LIMIT 1', [order.budget_id]))
    const operationalData = mergeConfirmedFields(parseJson(operational?.data_json, {}), confirmedFields)
    const confirmedSourceMetadata = markConfirmedSources(parseJson(operational?.source_metadata_json, {}), confirmedFields)
    const ecvUploaded = await runGenerationDbStep(request, 'check_ecv_document', () => hasAcceptedEcv(pool, order.id))
    const [[representative]] = await runGenerationDbStep(request, 'load_representative', () => pool.execute('SELECT * FROM document_representatives WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1'))
    const values = buildDocumentValues({ order, operationalData, representative: representative || {} })
    const templateData = templateView(template)
    const requiredValueKeys = templateData.requiredFields || []
    const invalidFields = requiredValueKeys.filter((key) => values[key] && !documentFieldValid(key, values[key]))
    if (invalidFields.length) return response.status(422).json({ error: 'LEGAL_DECLARATION_DATA_INVALID', fields: invalidFields, message: 'Confira os dados do proprietário e do veículo antes de gerar a declaração.' })
    const eligibility = checkDocumentEligibility({ template: templateData, order, budget, operationalData, humanReviewStatus: 'CONFIRMED', values, ecvUploaded })
    if (!eligibility.eligible) return response.status(422).json({ error: eligibility.code || 'LEGAL_DECLARATION_DATA_INCOMPLETE', missing: eligibility.missing || [], conflicts: eligibility.conflicts || [], message: eligibility.code === 'LEGAL_DECLARATION_ECV_REQUIRED' ? 'Envie o laudo de vistoria veicular antes de gerar a declaração.' : eligibility.code === 'DOCUMENT_DECLARATION_NOT_ELIGIBLE' ? 'A declaração só pode ser gerada quando o pedido registra que não há nota fiscal do motor.' : eligibility.code === 'DOCUMENT_DATA_CONFLICT' ? 'Há uma divergência material entre os dados confirmados e o pedido. Corrija os dados ou solicite análise administrativa.' : 'Confira os dados extraídos antes de gerar a declaração.' })
    const [[previous]] = await runGenerationDbStep(request, 'load_previous_generation', () => pool.execute("SELECT dgr.id AS generation_id, dgr.file_sha256, dgr.document_id, dgr.values_json, sod.request_id FROM document_generation_records dgr JOIN service_order_documents sod ON sod.id = dgr.document_id WHERE dgr.order_id = ? AND dgr.template_id = ? ORDER BY dgr.created_at DESC LIMIT 1", [order.id, template.id]))
    if (previous && sameValues(parseJson(previous.values_json, {}), values)) return response.json({ idempotent: true, document: { id: previous.document_id, requestId: previous.request_id }, generation: { id: previous.generation_id, sha256: previous.file_sha256 } })
    const baseBytes = await readBaseFile(template); const buffer = await generateDocumentPdf({ template: templateData, values, baseBytes }); const generationId = newGenerationId(); const storage = await writeGeneratedDocument({ orderId: order.id, generationId, buffer }); const documentId = randomUUID(); let requestId = null
    let reusedGeneration = null
    const recipientUserId = request.auth.user.role === 'PARTNER' && isPartnerOperationalOrder(order) ? null : request.auth.user.id
    try {
      await withTransaction(async (connection) => {
        await runGenerationDbStep(request, 'lock_order_for_generation', () => connection.execute('SELECT id FROM service_orders WHERE id = ? FOR UPDATE', [order.id]))
        if (Object.keys(confirmedFields).length) await runGenerationDbStep(request, 'persist_confirmed_operational_data', () => persistConfirmedOperationalData(connection, { orderId: order.id, data: operationalData, sourceMetadata: confirmedSourceMetadata, userId: request.auth.user.id }))
        const [[concurrent]] = await runGenerationDbStep(request, 'recheck_previous_generation', () => connection.execute("SELECT dgr.id AS generation_id, dgr.file_sha256, dgr.document_id, dgr.values_json, sod.request_id FROM document_generation_records dgr JOIN service_order_documents sod ON sod.id = dgr.document_id WHERE dgr.order_id = ? AND dgr.template_id = ? ORDER BY dgr.created_at DESC LIMIT 1", [order.id, template.id]))
        if (concurrent && sameValues(parseJson(concurrent.values_json, {}), values)) { reusedGeneration = concurrent; return }
        requestId = await runGenerationDbStep(request, 'ensure_signature_request', () => ensureSignatureRequest(connection, { orderId: order.id, code: 'ENGINE_ORIGIN_DECLARATION_SIGNED', name: 'Declaração de procedência lícita assinada', recipientUserId }))
        await runGenerationDbStep(request, 'insert_generated_document', () => connection.execute("INSERT INTO service_order_documents (id, order_id, request_id, document_code, document_name, description, content_type, storage_key, file_size, sha256, status, direction, purpose, uploaded_by, recipient_user_id, requires_signature) VALUES (?, ?, ?, 'ENGINE_ORIGIN_DECLARATION', ?, 'Leia, assine e devolva este documento.', 'application/pdf', ?, ?, ?, 'RECEIVED', 'ADMIN_TO_USER', 'FOR_SIGNATURE', ?, NULL, 1)", [documentId, order.id, requestId, template.name, storage.storageKey, storage.size, storage.sha256, request.auth.user.id]))
        await runGenerationDbStep(request, 'update_declaration_request', () => connection.execute("UPDATE service_order_document_requests SET status = 'RECEIVED', return_document_id = ? WHERE order_id = ? AND document_code = 'ENGINE_ORIGIN_DECLARATION' AND status IN ('PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED')", [documentId, order.id]))
        await runGenerationDbStep(request, 'insert_generation_record', () => connection.execute('INSERT INTO document_generation_records (id, order_id, template_id, template_code, template_version, values_json, document_id, file_sha256, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [generationId, order.id, template.id, template.code, template.version_no, JSON.stringify(values), documentId, storage.sha256, request.auth.user.id]))
        await runGenerationDbStep(request, 'insert_document_event', () => connection.execute("INSERT INTO service_order_document_events (id, document_id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, 'DOCUMENT_GENERATED', ?, ?)", [randomUUID(), documentId, order.id, request.auth.user.id, JSON.stringify({ generationId, source: 'CLIENT_CONFIRMED_OCR', templateCode: template.code, templateVersion: template.version_no, documentType: 'LEGAL_DECLARATION' })]))
        await runGenerationDbStep(request, 'insert_order_event', () => connection.execute("INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, 'DOCUMENT_GENERATED', ?, ?)", [randomUUID(), order.id, request.auth.user.id, JSON.stringify({ generationId, documentId, source: 'CLIENT_CONFIRMED_OCR', documentType: 'LEGAL_DECLARATION' })]))
        await runGenerationDbStep(request, 'write_audit', () => writeAuditWithExecutor(connection, request.auth.user.id, 'LEGAL_DECLARATION_GENERATED_BY_CLIENT', 'service_order_document', documentId, { orderId: order.id, generationId, templateCode: template.code }))
      })
    } catch (error) { await fs.rm(storage.filePath, { force: true }); throw error }
    if (reusedGeneration) { await fs.rm(storage.filePath, { force: true }); return response.json({ idempotent: true, document: { id: reusedGeneration.document_id, requestId: reusedGeneration.request_id }, generation: { id: reusedGeneration.generation_id, sha256: reusedGeneration.file_sha256 } }) }
    return response.status(201).json({ document: { id: documentId, requestId, documentCode: 'ENGINE_ORIGIN_DECLARATION', documentName: template.name, status: 'RECEIVED', purpose: 'FOR_SIGNATURE' }, generation: { id: generationId, templateCode: template.code, templateVersion: Number(template.version_no), sha256: storage.sha256 } })
  }))
  return router
}
