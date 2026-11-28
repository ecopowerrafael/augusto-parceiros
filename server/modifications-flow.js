import express from 'express'
import { getDatabasePool } from './database.js'
import { requireCsrf, requireRole } from './auth.js'
import { evaluateService, normalizePlate } from './service-config.js'
import { loadActiveModificationCatalog } from './services.js'
import { requiresModificationManualReview } from './modification-details.js'

export const MODIFICATIONS_IMPLEMENTATION = 'MODIFICATIONS_V1'
export const MODIFICATIONS_RULES_VERSION = '2026-11-28'
const categories = [{ value: 'AUTOMOBILE', label: 'Automóvel' }, { value: 'PICKUP', label: 'Picape' }, { value: 'MOTORCYCLE', label: 'Motocicleta' }, { value: 'TRUCK', label: 'Caminhão' }, { value: 'BUS', label: 'Ônibus' }]
const states = [{ value: 'SP', label: 'São Paulo' }, { value: 'OTHER_STATE', label: 'Outros estados' }]
const fields = [
  { field_key: 'vehicle_target.plate', label: 'Placa do veículo', field_type: 'VEHICLE_PLATE', is_required: true, display_order: 10 },
  { field_key: 'vehicle_target.category', label: 'Categoria veicular', field_type: 'SINGLE_SELECT', is_required: true, display_order: 20 },
  { field_key: 'vehicle_target.state', label: 'UF do veículo', field_type: 'SINGLE_SELECT', is_required: true, display_order: 30 },
  { field_key: 'modifications.additional', label: 'Modificações a regularizar', field_type: 'REPEATABLE_MODIFICATIONS', is_required: true, display_order: 40 },
]

export function modificationsFormDefinition(catalog = []) {
  return { implementation: MODIFICATIONS_IMPLEMENTATION, rulesVersion: MODIFICATIONS_RULES_VERSION, version: 1, service: { code: 'OTHER_MODIFICATIONS', name: 'Outras modificações' }, fields, options: { 'vehicle_target.category': categories, 'vehicle_target.state': states }, modificationCatalog: catalog, externalCalls: 0 }
}

async function loadCommercialConfig(pool, role) {
  const versionStatus = role === 'PARTNER' ? "AND v.status = 'PUBLISHED'" : ''
  const [rows] = await pool.execute(`SELECT sbi.*, bi.code, bi.name, bi.description, bi.default_amount_cents, bi.amount_status, bi.charge_nature, bi.payment_mode, bi.status AS item_status FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id JOIN service_versions v ON v.id = sbi.service_version_id JOIN services s ON s.id = v.service_id WHERE s.code = 'OTHER_MODIFICATIONS' AND sbi.visible_to_client = 1 AND bi.status NOT IN ('INACTIVE', 'ARCHIVED') ${versionStatus} AND v.version_number = (SELECT MAX(latest.version_number) FROM service_versions latest WHERE latest.service_id = s.id ${versionStatus}) ORDER BY sbi.display_order, bi.name`)
  return rows
}

export function evaluateModifications({ answers, billingItems = [], modificationCatalog = [] }) {
  const input = { ...answers, 'modifications.include': 'YES' }
  const plate = normalizePlate(input['vehicle_target.plate'])
  if (plate.pattern !== 'UNKNOWN') input['vehicle_target.plate_pattern'] = plate.pattern
  const result = evaluateService({ fields: fields.map((field) => ({ ...field, id: field.field_key })), options: [], billingItems, rules: [{ name: 'Modificação informada', conditions: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, expected_result: 'VIABLE', priority: 1 }], answers: input, modificationCatalog })
  const selectedCodes = new Set((Array.isArray(input['modifications.additional']) ? input['modifications.additional'] : []).map((entry) => String(entry?.code || '').toUpperCase()).filter(Boolean))
  const pendingCatalogItems = modificationCatalog.filter((item) => selectedCodes.has(String(item.code || '').toUpperCase()) && (item.legal_status !== 'CONFIRMED' || item.requires_manual_review))
  const additionalEntries = Array.isArray(input['modifications.additional']) ? input['modifications.additional'] : []
  const nonCompliant = additionalEntries.some((entry) => requiresModificationManualReview(entry))
  const manualReasons = [...(pendingCatalogItems.length ? ['A modificação ainda depende de confirmação técnica e documental.'] : []), ...(nonCompliant ? ['A conformidade declarada exige análise manual.'] : []), ...(input['vehicle_target.state'] === 'OTHER_STATE' ? ['Veículos de outros estados seguem para análise manual.'] : [])]
  if (manualReasons.length) { result.viability = 'MANUAL_REVIEW'; result.manual_review = true; result.commercial_available = false; result.total_cents = null; result.reasons = [...result.reasons, ...manualReasons] }
  else if (result.viability === 'UNCLASSIFIED') result.viability = 'VIABLE'
  if (!billingItems.length && result.viability === 'VIABLE') { result.commercial_available = false; result.total_cents = null; result.items = []; result.display_items = [] }
  return result
}

export function createModificationsRouter({ databaseRequired, activeAccount, role }) {
  const router = express.Router(); router.use(databaseRequired); router.use(requireRole(role)); if (role === 'PARTNER') router.use(activeAccount)
  const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
  router.get('/definition', asyncRoute(async (_request, response) => { response.json(modificationsFormDefinition(await loadActiveModificationCatalog(getDatabasePool()))) }))
  router.post('/simulate', requireCsrf, asyncRoute(async (request, response) => {
    const answers = request.body?.answers && typeof request.body.answers === 'object' ? request.body.answers : null
    if (!answers || Object.keys(request.body?.fixtureContext || {}).length) return response.status(400).json({ error: 'INVALID_SIMULATION_INPUT' })
    const result = evaluateModifications({ answers, billingItems: await loadCommercialConfig(getDatabasePool(), role), modificationCatalog: await loadActiveModificationCatalog(getDatabasePool()) })
    response.json({ result, implementation: MODIFICATIONS_IMPLEMENTATION, rulesVersion: MODIFICATIONS_RULES_VERSION, externalCalls: 0, manualContact: null })
  }))
  return router
}
