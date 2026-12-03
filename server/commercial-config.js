import express from 'express'
import { randomUUID } from 'node:crypto'
import { getDatabasePool, withTransaction } from './database.js'
import { requireCsrf, requireRole, writeAuditWithExecutor } from './auth.js'
import { billingAmountIsMissing, isCommercialBillingReady, isDocMotorCharge } from './commercial-rules.js'
import { isAutomaticModificationPath } from './modification-details.js'

export { billingAmountIsMissing, effectiveBillingAmount, isCommercialBillingReady, isDocMotorCharge } from './commercial-rules.js'

export const HYBRID_SERVICES = Object.freeze([
  { code: 'ENGINE_REGISTRATION', name: 'Regularização de motor', requiredBilling: ['TRANSFER_FEE', 'SERVICE_FEE', 'ENGINE_REGISTRATION', 'MERCOSUR_PLATE_AUTHORIZATION'] },
  { code: 'LOWERED_SUSPENSION', name: 'Regularização de suspensão', requiredBilling: ['TRANSFER_FEE', 'SERVICE_FEE', 'SUSPENSION_REGULARIZATION', 'MERCOSUR_PLATE_AUTHORIZATION'] },
  { code: 'OTHER_MODIFICATIONS', name: 'Outras modificações', requiredBilling: ['TRANSFER_FEE', 'SERVICE_FEE', 'MODIFICATION_REQUEST', 'MERCOSUR_PLATE_AUTHORIZATION'] },
])

const id = () => randomUUID()
const serviceSpec = (code) => HYBRID_SERVICES.find((item) => item.code === code)
const diagnostic = (code, message, severity = 'WARNING') => ({ code, message, severity })
export const LEGACY_COMMERCIAL_CODES = Object.freeze(['TRANSFER_FEE', 'SERVICE_FEE', 'ENGINE_REGISTRATION', 'ENGINE_NO_INVOICE', 'MERCOSUR_PLATE_AUTHORIZATION', 'MODIFICATION_REQUEST', 'SUSPENSION_REGULARIZATION', 'WHEELS_TIRES_REGULARIZATION', 'ADDITIONAL_MODIFICATION'])
const LEGACY_DOC_MOTOR_CODES = new Set(['TRANSFER_FEE', 'MERCOSUR_PLATE_AUTHORIZATION'])

export function diagnoseService(service, version, billing, commission, catalogPending, spec) {
  const issues = []
  if (!service) issues.push(diagnostic('SERVICE_MISSING', 'Serviço ainda não cadastrado.'))
  else {
    if (!service.is_active) issues.push(diagnostic('SERVICE_INACTIVE', 'Serviço inativo.'))
    if (!service.available_to_client && !service.available_to_partner) issues.push(diagnostic('SERVICE_UNAVAILABLE', 'Serviço indisponível para clientes e parceiros.'))
  }
  if (!version) issues.push(diagnostic('VERSION_MISSING', 'Nenhuma versão comercial cadastrada.'))
  else if (version.status !== 'PUBLISHED') issues.push(diagnostic('VERSION_NOT_PUBLISHED', 'Não existe versão publicada para uso operacional.'))
  const codes = new Set(billing.map((item) => item.code))
  for (const code of spec.requiredBilling) if (!codes.has(code)) issues.push(diagnostic('BILLING_LINK_MISSING', `Cobrança ${code} não está vinculada à versão analisada.`))
  for (const item of billing) {
    if (!isDocMotorCharge(item)) continue
    if (String(item.item_status || '').toUpperCase() && String(item.item_status).toUpperCase() !== 'PUBLISHED') issues.push(diagnostic('BILLING_ITEM_NOT_PUBLISHED', `${item.code} está com status ${item.item_status}.`))
    if (item.visible_to_client !== undefined && item.visible_to_partner !== undefined && Number(item.visible_to_client) !== 1 && Number(item.visible_to_partner) !== 1) issues.push(diagnostic('BILLING_NOT_VISIBLE', `${item.code} não está visível para clientes ou parceiros.`))
    if (item.valid_from && new Date(item.valid_from).getTime() > Date.now()) issues.push(diagnostic('BILLING_NOT_YET_VALID', `${item.code} ainda não está vigente.`))
    if (item.valid_until && new Date(item.valid_until).getTime() < Date.now()) issues.push(diagnostic('BILLING_EXPIRED', `${item.code} está fora da vigência.`))
    if (billingAmountIsMissing(item)) issues.push(diagnostic('BILLING_AMOUNT_MISSING', `Valor não definido para ${item.code}.`))
  }
  if (!commission) issues.push(diagnostic('COMMISSION_MISSING', 'Configuração padrão de comissão não encontrada.'))
  if (catalogPending > 0 && spec.code === 'OTHER_MODIFICATIONS') issues.push(diagnostic('CATALOG_MANUAL_PATHS', `${catalogPending} modalidade(s) permanecem disponíveis para análise individual.`, 'INFO'))
  return issues
}

export async function readCommercialServices(pool = getDatabasePool()) {
  const [services] = await pool.execute("SELECT id, code, name, slug, is_active, available_to_client, available_to_partner FROM services WHERE code IN ('ENGINE_REGISTRATION', 'LOWERED_SUSPENSION', 'OTHER_MODIFICATIONS') ORDER BY display_order, name")
  const [versions] = await pool.execute("SELECT v.id, v.service_id, v.version_number, v.status, v.published_at FROM service_versions v JOIN services s ON s.id = v.service_id WHERE s.code IN ('ENGINE_REGISTRATION', 'LOWERED_SUSPENSION', 'OTHER_MODIFICATIONS') ORDER BY v.service_id, v.version_number DESC")
  const [billing] = await pool.execute("SELECT s.code AS service_code, v.id AS version_id, v.version_number, v.status AS version_status, sbi.id AS link_id, sbi.amount_override_cents, sbi.include_in_total, sbi.visible_to_client, sbi.visible_to_partner, bi.id AS billing_item_id, bi.code, bi.name, bi.default_amount_cents, bi.amount_status, bi.charge_nature, bi.payment_mode, bi.is_public_fee, bi.valid_from, bi.valid_until, bi.status AS item_status FROM service_billing_items sbi JOIN service_versions v ON v.id = sbi.service_version_id JOIN services s ON s.id = v.service_id JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE s.code IN ('ENGINE_REGISTRATION', 'LOWERED_SUSPENSION', 'OTHER_MODIFICATIONS') ORDER BY s.code, v.version_number DESC, sbi.display_order")
  const [[commission]] = await pool.execute('SELECT default_model, default_percentage, default_fixed_amount_cents, honorarium_only FROM commission_settings WHERE id = ? LIMIT 1', ['45000000-0000-4000-8000-000000000001'])
  let catalogPending = 0
  try {
    const [rows] = await pool.execute("SELECT code, legal_status, requires_manual_review FROM vehicle_modifications WHERE status = 'ACTIVE'")
    catalogPending = rows.filter((item) => !isAutomaticModificationPath(item.code) && (item.legal_status !== 'CONFIRMED' || item.requires_manual_review)).length
  } catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error }
  return HYBRID_SERVICES.map((spec) => {
    const service = services.find((item) => item.code === spec.code) || null
    const serviceVersions = versions.filter((item) => item.service_id === service?.id)
    const publishedVersion = serviceVersions.find((item) => item.status === 'PUBLISHED') || null
    const draftVersion = serviceVersions.find((item) => item.status === 'DRAFT') || null
    const operationalVersion = publishedVersion || draftVersion || serviceVersions[0] || null
    const versionBilling = operationalVersion ? billing.filter((item) => item.version_id === operationalVersion.id) : []
    const publishedBilling = publishedVersion ? billing.filter((item) => item.version_id === publishedVersion.id) : []
    const draftBilling = draftVersion ? billing.filter((item) => item.version_id === draftVersion.id) : []
    const diagnosticVersion = publishedVersion || draftVersion
    const diagnosticBilling = publishedVersion ? publishedBilling : draftBilling
    return { ...spec, service, version: operationalVersion, publishedVersion, draftVersion, operationalVersion, versions: serviceVersions, billing: versionBilling, publishedBilling, draftBilling, commission: commission || null, diagnostics: diagnoseService(service, diagnosticVersion, diagnosticBilling, commission, catalogPending, spec) }
  })
}

export async function validateHybridPublication(pool = getDatabasePool(), versionId) {
  const [[service]] = await pool.execute('SELECT s.id, s.code, s.is_active, s.available_to_partner, s.available_to_client FROM service_versions v JOIN services s ON s.id = v.service_id WHERE v.id = ? LIMIT 1', [versionId])
  const spec = serviceSpec(service?.code)
  if (!spec) return null
  const [billing] = await pool.execute('SELECT bi.code, bi.default_amount_cents, bi.amount_status, bi.charge_nature, bi.payment_mode, bi.valid_from, bi.valid_until, sbi.amount_override_cents, sbi.include_in_total, sbi.visible_to_client, sbi.visible_to_partner, bi.status AS item_status FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = ?', [versionId])
  const issues = []
  if (!service.is_active) issues.push({ code: 'SERVICE_INACTIVE', message: 'Ative o serviço antes da publicação comercial.' })
  if (!service.available_to_client && !service.available_to_partner) issues.push({ code: 'SERVICE_UNAVAILABLE', message: 'Habilite o serviço para clientes ou parceiros antes da publicação comercial.' })
  const codes = new Set(billing.map((item) => item.code))
  for (const code of spec.requiredBilling) if (!codes.has(code)) issues.push({ code: 'BILLING_LINK_MISSING', message: `Vincule a cobrança ${code} à versão.` })
  for (const code of spec.requiredBilling) {
    const item = billing.find((candidate) => candidate.code === code)
    if (!item) continue
    if (String(item.item_status).toUpperCase() !== 'PUBLISHED') issues.push({ code: 'BILLING_ITEM_NOT_PUBLISHED', item: code, message: `${code} está com status ${item.item_status || 'não definido'}; publique a cobrança antes de publicar a versão.` })
    if (Number(item.visible_to_client) !== 1) issues.push({ code: 'BILLING_NOT_VISIBLE_TO_CLIENT', item: code, message: `${code} não está visível para o cliente.` })
    if (item.valid_from && new Date(item.valid_from).getTime() > Date.now()) issues.push({ code: 'BILLING_NOT_YET_VALID', item: code, message: `${code} ainda não está vigente.` })
    if (item.valid_until && new Date(item.valid_until).getTime() < Date.now()) issues.push({ code: 'BILLING_EXPIRED', item: code, message: `${code} está fora da vigência.` })
    if (billingAmountIsMissing(item)) issues.push({ code: 'BILLING_AMOUNT_MISSING', item: code, message: `Defina o valor efetivo de ${code} antes da publicação.` })
    if (!isDocMotorCharge(item)) issues.push({ code: 'BILLING_CLASSIFICATION_INCOMPATIBLE', item: code, message: `${code} está classificada como despesa externa, mas integra o orçamento Doc Motor.` })
  }
  if (!isCommercialBillingReady(spec, billing, new Date(), 'client') && issues.length === 0) issues.push({ code: 'BILLING_CONFIGURATION_INCOMPLETE', message: 'A configuração comercial não atende aos critérios do catálogo público.' })
  return { service, issues }
}

async function readLegacyCommercialRepair(pool) {
  const placeholders = LEGACY_COMMERCIAL_CODES.map(() => '?').join(', ')
  const [items] = await pool.execute(`SELECT id, code, name, default_amount_cents, status, charge_nature, amount_status, payment_mode FROM billing_items WHERE code IN (${placeholders}) ORDER BY FIELD(code, ${placeholders})`, [...LEGACY_COMMERCIAL_CODES, ...LEGACY_COMMERCIAL_CODES])
  const [links] = await pool.execute(`SELECT bi.code, s.code AS service_code, v.version_number, v.status AS version_status, sbi.visible_to_client, sbi.visible_to_partner, sbi.include_in_total, sbi.amount_override_cents FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id JOIN service_versions v ON v.id = sbi.service_version_id JOIN services s ON s.id = v.service_id WHERE bi.code IN (${placeholders})`, LEGACY_COMMERCIAL_CODES)
  const byCode = new Map(items.map((item) => [item.code, item]))
  const operations = LEGACY_COMMERCIAL_CODES.map((code) => {
    const item = byCode.get(code)
    if (!item) return { code, type: 'MISSING', current: null, proposed: null, affectedServices: [] }
    const proposed = { status: 'PUBLISHED', amount_status: 'FIXED', charge_nature: item.charge_nature, payment_mode: LEGACY_DOC_MOTOR_CODES.has(code) ? 'DOC_MOTOR' : item.payment_mode, name: code === 'TRANSFER_FEE' ? 'Taxa de modificação' : item.name }
    const affectedServices = links.filter((link) => link.code === code).map((link) => ({ code: link.service_code, version: link.version_number, status: link.version_status }))
    const changed = Object.entries(proposed).some(([key, value]) => String(item[key]) !== String(value))
    return { code, type: changed ? 'UPDATE' : 'ALREADY_NORMALIZED', current: { name: item.name, status: item.status, charge_nature: item.charge_nature, amount_status: item.amount_status, payment_mode: item.payment_mode, amount_cents: item.default_amount_cents }, proposed: { ...proposed, amount_cents: item.default_amount_cents }, affectedServices }
  })
  return { codes: LEGACY_COMMERCIAL_CODES, operations, missing: operations.filter((item) => item.type === 'MISSING').map((item) => item.code), canExecute: operations.every((item) => item.type !== 'MISSING') }
}

export async function previewLegacyCommercialRepair(pool = getDatabasePool()) { return readLegacyCommercialRepair(pool) }

export async function repairLegacyCommercial(actorId) {
  return repairKnownLegacyCommercial(actorId)
}

export function isKnownLegacyCommercialState(item) {
  if (String(item.status).toUpperCase() !== 'DRAFT' || String(item.amount_status).toUpperCase() !== 'INFORMED') return false
  if (billingAmountIsMissing(item)) return false
  const expectedPaymentMode = LEGACY_DOC_MOTOR_CODES.has(item.code) ? 'CLIENT_DIRECT' : 'DOC_MOTOR'
  if (String(item.payment_mode).toUpperCase() !== expectedPaymentMode) return false
  if (item.code === 'TRANSFER_FEE') return String(item.charge_nature).toUpperCase() === 'PUBLIC_FEE'
  if (item.code === 'MERCOSUR_PLATE_AUTHORIZATION') return String(item.charge_nature).toUpperCase() === 'ADDITIONAL_EXPENSE'
  return ['OWN_SERVICE', 'HONORARY'].includes(String(item.charge_nature).toUpperCase())
}

/**
 * Corrects only the exact legacy shape created by the application's old seeds.
 * A later administrative decision (ARCHIVED, INACTIVE, custom payment mode, etc.) is never changed.
 */
export async function repairKnownLegacyCommercial(actorId = null, executor = null) {
  const execute = async (connection) => {
    const placeholders = LEGACY_COMMERCIAL_CODES.map(() => '?').join(', ')
    const [rows] = await connection.execute(`SELECT id, code, name, default_amount_cents, status, charge_nature, amount_status, payment_mode FROM billing_items WHERE code IN (${placeholders}) FOR UPDATE`, LEGACY_COMMERCIAL_CODES)
    const updatedCodes = []
    for (const item of rows) {
      if (!isKnownLegacyCommercialState(item)) continue
      await connection.execute("UPDATE billing_items SET name = ?, status = 'PUBLISHED', amount_status = 'FIXED', payment_mode = ?, updated_by = ?, updated_at = UTC_TIMESTAMP() WHERE id = ? AND status = 'DRAFT' AND amount_status = 'INFORMED'", [item.code === 'TRANSFER_FEE' ? 'Taxa de modificação' : item.name, LEGACY_DOC_MOTOR_CODES.has(item.code) ? 'DOC_MOTOR' : item.payment_mode, actorId, item.id])
      updatedCodes.push(item.code)
    }
    if (updatedCodes.length) await writeAuditWithExecutor(connection, actorId, 'LEGACY_COMMERCIAL_CONFIGURATION_AUTO_REPAIRED', 'billing_items', null, { codes: updatedCodes, preservedValues: true, automated: true })
    return { updatedCodes, preservedValues: true, publishedServices: false, automated: true }
  }
  return executor ? execute(executor) : withTransaction(execute)
}

const preparationBilling = [
  { code: 'TRANSFER_FEE', mode: 'REQUIRED', condition: null, quantity: null, order: 10 },
  { code: 'SERVICE_FEE', mode: 'REQUIRED', condition: null, quantity: null, order: 20 },
  { code: 'MODIFICATION_REQUEST', mode: 'CONDITIONAL', condition: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, quantity: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, order: 30 },
  { code: 'MERCOSUR_PLATE_AUTHORIZATION', mode: 'CONDITIONAL', condition: { field: 'vehicle_target.plate_pattern', operator: 'EQUALS', value: 'OLD' }, quantity: null, order: 40 },
]

export async function previewOtherModifications(pool = getDatabasePool()) {
  const [[service]] = await pool.execute("SELECT id, code, name, is_active, available_to_partner, available_to_client FROM services WHERE code = 'OTHER_MODIFICATIONS' LIMIT 1")
  const [items] = await pool.execute("SELECT id, code, name, default_amount_cents, status, amount_status FROM billing_items WHERE code IN ('TRANSFER_FEE', 'SERVICE_FEE', 'MODIFICATION_REQUEST', 'MERCOSUR_PLATE_AUTHORIZATION') ORDER BY code")
  let version = null
  let links = []
  if (service) {
    const [[latest]] = await pool.execute('SELECT id, version_number, status FROM service_versions WHERE service_id = ? ORDER BY version_number DESC LIMIT 1', [service.id])
    version = latest || null
    if (version) [links] = await pool.execute('SELECT sbi.id, bi.code FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = ?', [version.id])
  }
  const linked = new Set(links.map((item) => item.code))
  const operations = []
  if (!service) operations.push({ type: 'CREATE_SERVICE', label: 'Criar serviço OTHER_MODIFICATIONS' })
  if (!version) operations.push({ type: 'CREATE_DRAFT_VERSION', label: 'Criar versão comercial DRAFT' })
  for (const item of preparationBilling) {
    const existing = items.find((candidate) => candidate.code === item.code)
    if (!existing) operations.push({ type: 'MISSING_BILLING_ITEM', code: item.code, label: `Cobrança ${item.code} não encontrada` })
    else if (!linked.has(item.code)) operations.push({ type: 'LINK_BILLING_ITEM', code: item.code, amountCents: existing.default_amount_cents, label: `Vincular ${existing.name}` })
  }
  return { service, version, items, links, operations, canExecute: operations.every((item) => item.type !== 'MISSING_BILLING_ITEM') }
}

export async function prepareOtherModificationsForActor(actorId, { initialOnly = false, executor = null } = {}) {
  const execute = async (connection) => {
    const [[existingService]] = await connection.execute("SELECT id, code, name, is_active, available_to_partner, available_to_client FROM services WHERE code = 'OTHER_MODIFICATIONS' LIMIT 1 FOR UPDATE")
    let serviceId = existingService?.id
    if (existingService && !Number(existingService.is_active)) return { serviceId, versionId: null, createdService: false, createdVersion: false, linkedCount: 0, skipped: 'SERVICE_DISABLED' }
    let createdService = false
    if (!serviceId) {
      serviceId = id(); createdService = true
      await connection.execute("INSERT INTO services (id, code, name, slug, short_description, category, service_type, availability_mode, available_to_client, available_to_partner, display_order, created_by, updated_by) VALUES (?, 'OTHER_MODIFICATIONS', 'Outras modificações', 'outras-modificacoes', 'Análise de outras modificações veiculares.', 'Modificações veiculares', 'MAIN', 'ALL', 1, 1, 30, ?, ?)", [serviceId, actorId, actorId])
    }
    const [[latest]] = await connection.execute('SELECT id, version_number, status FROM service_versions WHERE service_id = ? ORDER BY version_number DESC LIMIT 1 FOR UPDATE', [serviceId])
    if (initialOnly && latest) return { serviceId, versionId: latest.id, createdService, createdVersion: false, linkedCount: 0, skipped: latest.status === 'PUBLISHED' ? 'ALREADY_PUBLISHED' : 'EXISTING_VERSION_PRESERVED' }
    let versionId = latest?.id
    let createdVersion = false
    if (!versionId || latest.status === 'PUBLISHED') { versionId = id(); createdVersion = true; await connection.execute('INSERT INTO service_versions (id, service_id, version_number, status, change_summary, created_by, updated_by) SELECT ?, ?, COALESCE(MAX(version_number), 0) + 1, \'DRAFT\', \'Configuração comercial híbrida\', ?, ? FROM service_versions WHERE service_id = ?', [versionId, serviceId, actorId, actorId, serviceId]) }
    const [items] = await connection.execute("SELECT id, code, name, default_amount_cents, status, amount_status FROM billing_items WHERE code IN ('TRANSFER_FEE', 'SERVICE_FEE', 'MODIFICATION_REQUEST', 'MERCOSUR_PLATE_AUTHORIZATION')")
    const missing = preparationBilling.filter((spec) => !items.some((item) => item.code === spec.code && String(item.status).toUpperCase() === 'PUBLISHED' && String(item.amount_status).toUpperCase() === 'FIXED' && !billingAmountIsMissing(item)))
    if (missing.length) { const error = new Error('COMMERCIAL_PREREQUISITES_MISSING'); error.code = 'COMMERCIAL_PREREQUISITES_MISSING'; error.details = missing.map((item) => item.code); throw error }
    const [existingLinks] = await connection.execute('SELECT bi.code FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = ?', [versionId])
    const linked = new Set(existingLinks.map((item) => item.code))
    let linkedCount = 0
    for (const spec of preparationBilling) if (!linked.has(spec.code)) { const item = items.find((candidate) => candidate.code === spec.code); await connection.execute('INSERT INTO service_billing_items (id, service_version_id, billing_item_id, billing_mode, quantity, quantity_expression, visible_to_partner, visible_to_client, include_in_total, condition_expression, display_order) VALUES (?, ?, ?, ?, 1, ?, 1, 1, 1, ?, ?)', [id(), versionId, item.id, spec.mode, spec.quantity ? JSON.stringify(spec.quantity) : null, spec.condition ? JSON.stringify(spec.condition) : null, spec.order]); linkedCount++ }
    const result = { serviceId, versionId, createdService, createdVersion, linkedCount }
    await writeAuditWithExecutor(connection, actorId, 'COMMERCIAL_CONFIGURATION_PREPARED', 'service', serviceId, { versionId, createdService, createdVersion, linkedCount, automated: initialOnly })
    return result
  }
  const result = await (executor ? execute(executor) : withTransaction(execute))
  return result
}

async function prepareOtherModifications(request) { return prepareOtherModificationsForActor(request.auth.user.id) }

export function createCommercialConfigRouter({ databaseRequired, activeAccount }) {
  const router = express.Router(); router.use(databaseRequired, requireRole('ADMINISTRATOR'), activeAccount)
  router.get('/', async (_request, response) => response.json({ services: await readCommercialServices() }))
  router.get('/other-modifications/preview', async (_request, response) => response.json(await previewOtherModifications()))
  router.get('/legacy-repair/preview', async (_request, response) => response.json(await previewLegacyCommercialRepair()))
  router.post('/legacy-repair/confirm', requireCsrf, async (request, response) => { if (request.body?.confirm !== true) return response.status(400).json({ error: 'EXPLICIT_CONFIRMATION_REQUIRED' }); try { response.json(await repairLegacyCommercial(request.auth.user.id)) } catch (error) { if (error.code === 'LEGACY_COMMERCIAL_ITEMS_MISSING') return response.status(409).json({ error: error.code, details: error.details }); throw error } })
  router.post('/other-modifications/prepare', requireCsrf, async (request, response) => { if (request.body?.confirm !== true) return response.status(400).json({ error: 'EXPLICIT_CONFIRMATION_REQUIRED' }); try { response.status(201).json(await prepareOtherModifications(request)) } catch (error) { if (error.code === 'COMMERCIAL_PREREQUISITES_MISSING') return response.status(409).json({ error: error.code, details: error.details }); throw error } })
  return router
}
