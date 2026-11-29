import express from 'express'
import { randomUUID } from 'node:crypto'
import { getDatabasePool, withTransaction } from './database.js'
import { requireCsrf, requireRole, writeAudit } from './auth.js'

export const HYBRID_SERVICES = Object.freeze([
  { code: 'ENGINE_REGISTRATION', name: 'Regularização de motor', requiredBilling: ['TRANSFER_FEE', 'SERVICE_FEE', 'ENGINE_REGISTRATION', 'MERCOSUR_PLATE_AUTHORIZATION'] },
  { code: 'LOWERED_SUSPENSION', name: 'Regularização de suspensão', requiredBilling: ['TRANSFER_FEE', 'SERVICE_FEE', 'SUSPENSION_REGULARIZATION', 'MERCOSUR_PLATE_AUTHORIZATION'] },
  { code: 'OTHER_MODIFICATIONS', name: 'Outras modificações', requiredBilling: ['TRANSFER_FEE', 'SERVICE_FEE', 'MODIFICATION_REQUEST', 'MERCOSUR_PLATE_AUTHORIZATION'] },
])

const id = () => randomUUID()
const serviceSpec = (code) => HYBRID_SERVICES.find((item) => item.code === code)
const diagnostic = (code, message, severity = 'WARNING') => ({ code, message, severity })

const THIRD_PARTY_NATURES = new Set(['THIRD_PARTY', 'CLIENT_DIRECT'])

export function effectiveBillingAmount(item) {
  return item?.amount_override_cents ?? item?.default_amount_cents ?? null
}

export function isDocMotorCharge(item) {
  if (Number(item?.include_in_total ?? 1) !== 1) return false
  if (THIRD_PARTY_NATURES.has(String(item?.charge_nature || '').toUpperCase())) return false
  if (String(item?.amount_status || '').toUpperCase() === 'CLIENT_DIRECT') return false
  if (String(item?.payment_mode || '').toUpperCase() === 'CLIENT_DIRECT') return false
  return true
}

export function billingAmountIsMissing(item) {
  return isDocMotorCharge(item) && (effectiveBillingAmount(item) === null || String(item?.amount_status || '').toUpperCase() === 'NOT_DEFINED')
}

export function isCommercialBillingReady(spec, billing) {
  const codes = new Set(billing.map((item) => item.code))
  return Boolean(spec) && spec.requiredBilling.every((code) => codes.has(code)) && billing.every((item) => !billingAmountIsMissing(item))
}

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
  for (const item of billing) if (billingAmountIsMissing(item)) issues.push(diagnostic('BILLING_AMOUNT_MISSING', `Valor não definido para ${item.code}.`))
  if (!commission) issues.push(diagnostic('COMMISSION_MISSING', 'Configuração padrão de comissão não encontrada.'))
  if (catalogPending > 0 && spec.code === 'OTHER_MODIFICATIONS') issues.push(diagnostic('CATALOG_PENDING', `${catalogPending} item(ns) do catálogo ainda exigem homologação ou análise manual.`, 'INFO'))
  return issues
}

export async function readCommercialServices(pool = getDatabasePool()) {
  const [services] = await pool.execute("SELECT id, code, name, slug, is_active, available_to_client, available_to_partner FROM services WHERE code IN ('ENGINE_REGISTRATION', 'LOWERED_SUSPENSION', 'OTHER_MODIFICATIONS') ORDER BY display_order, name")
  const [versions] = await pool.execute("SELECT v.id, v.service_id, v.version_number, v.status, v.published_at FROM service_versions v JOIN services s ON s.id = v.service_id WHERE s.code IN ('ENGINE_REGISTRATION', 'LOWERED_SUSPENSION', 'OTHER_MODIFICATIONS') ORDER BY v.service_id, v.version_number DESC")
  const [billing] = await pool.execute("SELECT s.code AS service_code, v.id AS version_id, v.version_number, v.status AS version_status, sbi.id AS link_id, sbi.amount_override_cents, sbi.include_in_total, sbi.visible_to_client, sbi.visible_to_partner, bi.id AS billing_item_id, bi.code, bi.name, bi.default_amount_cents, bi.amount_status, bi.charge_nature, bi.payment_mode, bi.is_public_fee, bi.valid_from, bi.valid_until, bi.status AS item_status FROM service_billing_items sbi JOIN service_versions v ON v.id = sbi.service_version_id JOIN services s ON s.id = v.service_id JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE s.code IN ('ENGINE_REGISTRATION', 'LOWERED_SUSPENSION', 'OTHER_MODIFICATIONS') ORDER BY s.code, v.version_number DESC, sbi.display_order")
  const [[commission]] = await pool.execute('SELECT default_model, default_percentage, default_fixed_amount_cents, honorarium_only FROM commission_settings WHERE id = ? LIMIT 1', ['45000000-0000-4000-8000-000000000001'])
  let catalogPending = 0
  try { const [[row]] = await pool.execute("SELECT COUNT(*) AS count FROM vehicle_modifications WHERE status = 'ACTIVE' AND (legal_status <> 'CONFIRMED' OR requires_manual_review = 1)"); catalogPending = Number(row?.count || 0) } catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error }
  return HYBRID_SERVICES.map((spec) => {
    const service = services.find((item) => item.code === spec.code) || null
    const serviceVersions = versions.filter((item) => item.service_id === service?.id)
    const version = serviceVersions[0] || null
    const versionBilling = version ? billing.filter((item) => item.version_id === version.id) : []
    return { ...spec, service, version, versions: serviceVersions, billing: versionBilling, commission: commission || null, diagnostics: diagnoseService(service, version, versionBilling, commission, catalogPending, spec) }
  })
}

export async function validateHybridPublication(pool = getDatabasePool(), versionId) {
  const [[service]] = await pool.execute('SELECT s.id, s.code, s.is_active, s.available_to_partner, s.available_to_client FROM service_versions v JOIN services s ON s.id = v.service_id WHERE v.id = ? LIMIT 1', [versionId])
  const spec = serviceSpec(service?.code)
  if (!spec) return null
  const [billing] = await pool.execute('SELECT bi.code, bi.default_amount_cents, bi.amount_status, bi.charge_nature, bi.payment_mode, sbi.amount_override_cents, sbi.include_in_total, sbi.visible_to_client, sbi.visible_to_partner, bi.status AS item_status FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = ?', [versionId])
  const issues = []
  if (!service.is_active) issues.push({ code: 'SERVICE_INACTIVE', message: 'Ative o serviço antes da publicação comercial.' })
  if (!service.available_to_client && !service.available_to_partner) issues.push({ code: 'SERVICE_UNAVAILABLE', message: 'Habilite o serviço para clientes ou parceiros antes da publicação comercial.' })
  const codes = new Set(billing.map((item) => item.code))
  for (const code of spec.requiredBilling) if (!codes.has(code)) issues.push({ code: 'BILLING_LINK_MISSING', message: `Vincule a cobrança ${code} à versão.` })
  for (const item of billing) if (billingAmountIsMissing(item)) issues.push({ code: 'BILLING_AMOUNT_MISSING', message: `Defina o valor de ${item.code} antes da publicação.` })
  return { service, issues }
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

async function prepareOtherModifications(request) {
  const result = await withTransaction(async (connection) => {
    const [[existingService]] = await connection.execute("SELECT id, code, name, is_active, available_to_partner, available_to_client FROM services WHERE code = 'OTHER_MODIFICATIONS' LIMIT 1 FOR UPDATE")
    let serviceId = existingService?.id
    let createdService = false
    if (!serviceId) {
      serviceId = id(); createdService = true
      await connection.execute("INSERT INTO services (id, code, name, slug, short_description, category, service_type, availability_mode, available_to_client, available_to_partner, display_order, created_by, updated_by) VALUES (?, 'OTHER_MODIFICATIONS', 'Outras modificações', 'outras-modificacoes', 'Análise de outras modificações veiculares.', 'Modificações veiculares', 'MAIN', 'ALL', 1, 1, 30, ?, ?)", [serviceId, request.auth.user.id, request.auth.user.id])
    }
    const [[latest]] = await connection.execute('SELECT id, version_number, status FROM service_versions WHERE service_id = ? ORDER BY version_number DESC LIMIT 1 FOR UPDATE', [serviceId])
    let versionId = latest?.id
    let createdVersion = false
    if (!versionId || latest.status === 'PUBLISHED') { versionId = id(); createdVersion = true; await connection.execute('INSERT INTO service_versions (id, service_id, version_number, status, change_summary, created_by, updated_by) SELECT ?, ?, COALESCE(MAX(version_number), 0) + 1, \'DRAFT\', \'Configuração comercial híbrida\', ?, ? FROM service_versions WHERE service_id = ?', [versionId, serviceId, request.auth.user.id, request.auth.user.id, serviceId]) }
    const [items] = await connection.execute("SELECT id, code, name, default_amount_cents, status, amount_status FROM billing_items WHERE code IN ('TRANSFER_FEE', 'SERVICE_FEE', 'MODIFICATION_REQUEST', 'MERCOSUR_PLATE_AUTHORIZATION')")
    const missing = preparationBilling.filter((spec) => !items.some((item) => item.code === spec.code))
    if (missing.length) { const error = new Error('COMMERCIAL_PREREQUISITES_MISSING'); error.code = 'COMMERCIAL_PREREQUISITES_MISSING'; error.details = missing.map((item) => item.code); throw error }
    const [existingLinks] = await connection.execute('SELECT bi.code FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = ?', [versionId])
    const linked = new Set(existingLinks.map((item) => item.code))
    let linkedCount = 0
    for (const spec of preparationBilling) if (!linked.has(spec.code)) { const item = items.find((candidate) => candidate.code === spec.code); await connection.execute('INSERT INTO service_billing_items (id, service_version_id, billing_item_id, billing_mode, quantity, quantity_expression, visible_to_partner, visible_to_client, include_in_total, condition_expression, display_order) VALUES (?, ?, ?, ?, 1, ?, 1, 1, 1, ?, ?)', [id(), versionId, item.id, spec.mode, spec.quantity ? JSON.stringify(spec.quantity) : null, spec.condition ? JSON.stringify(spec.condition) : null, spec.order]); linkedCount++ }
    return { serviceId, versionId, createdService, createdVersion, linkedCount }
  })
  await writeAudit(request.auth.user.id, 'COMMERCIAL_CONFIGURATION_PREPARED', 'service', result.serviceId, { versionId: result.versionId, createdService: result.createdService, createdVersion: result.createdVersion, linkedCount: result.linkedCount })
  return result
}

export function createCommercialConfigRouter({ databaseRequired, activeAccount }) {
  const router = express.Router(); router.use(databaseRequired, requireRole('ADMINISTRATOR'), activeAccount)
  router.get('/', async (_request, response) => response.json({ services: await readCommercialServices() }))
  router.get('/other-modifications/preview', async (_request, response) => response.json(await previewOtherModifications()))
  router.post('/other-modifications/prepare', requireCsrf, async (request, response) => { if (request.body?.confirm !== true) return response.status(400).json({ error: 'EXPLICIT_CONFIRMATION_REQUIRED' }); try { response.status(201).json(await prepareOtherModifications(request)) } catch (error) { if (error.code === 'COMMERCIAL_PREREQUISITES_MISSING') return response.status(409).json({ error: error.code, details: error.details }); throw error } })
  return router
}
