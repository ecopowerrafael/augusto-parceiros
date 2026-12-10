import express from 'express'
import { z } from 'zod'
import { getDatabasePool } from './database.js'
import { consumeRateLimit, requireCsrf, requireRole } from './auth.js'
import { evaluateService, normalizePlate, SERVICE_CONTEXTS } from './service-config.js'
import { assessModificationRule, calculateWheelDiameterDifference, normalizeTireDetails } from './modification-details.js'
import { loadActiveModificationCatalog } from './services.js'
import { isCommercialBillingReady } from './commercial-rules.js'
import { HYBRID_SERVICES } from './commercial-config.js'

export const SUSPENSION_IMPLEMENTATION = 'SUSPENSION_V1'
export const SUSPENSION_RULES_VERSION = 'suspension-v1'
const eq = (field, value) => ({ field, operator: 'EQUALS', value })
const inList = (field, values) => ({ field, operator: 'IN_LIST', values })

export const SUSPENSION_FIELDS = [
  { field_key: 'vehicle_target.plate', label: 'Placa do veículo', field_type: 'VEHICLE_PLATE', is_required: true, display_order: 10 },
  { field_key: 'vehicle_target.category', label: 'Categoria veicular', field_type: 'SINGLE_SELECT', is_required: true, display_order: 20 },
  { field_key: 'vehicle_target.state', label: 'UF do veículo', field_type: 'SINGLE_SELECT', is_required: true, display_order: 30 },
  { field_key: 'suspension.change_type', label: 'Tipo de alteração', field_type: 'SINGLE_SELECT', is_required: true, display_order: 40 },
  { field_key: 'suspension.change_type_description', label: 'Descreva a outra alteração', field_type: 'TEXT', is_required: true, display_order: 45, visibility_condition: eq('suspension.change_type', 'OTHER'), required_condition: eq('suspension.change_type', 'OTHER') },
  { field_key: 'suspension.type', label: 'Tipo de suspensão', field_type: 'SINGLE_SELECT', is_required: true, display_order: 50 },
  { field_key: 'suspension.type_description', label: 'Descreva o outro tipo de suspensão', field_type: 'TEXT', is_required: true, display_order: 55, visibility_condition: eq('suspension.type', 'OTHER'), required_condition: eq('suspension.type', 'OTHER') },
  { field_key: 'suspension.already_done', label: 'A modificação já foi realizada?', field_type: 'YES_NO', is_required: true, display_order: 60 },
  { field_key: 'suspension.prior_authorization', label: 'Já possui autorização prévia do Detran?', field_type: 'SINGLE_SELECT', is_required: true, display_order: 70 },
  { field_key: 'suspension.compliance', label: 'A instalação da suspensão respeita as regras do Detran?', description: 'Não selecione automaticamente. A resposta é orientativa e não garante aprovação oficial.', field_type: 'SINGLE_SELECT', is_required: true, display_order: 80 },
  { field_key: 'suspension.clearance_check', label: 'O veículo possui a altura mínima exigida?', field_type: 'SINGLE_SELECT', is_required: true, display_order: 90, visibility_condition: eq('suspension.compliance', 'UNKNOWN') },
  { field_key: 'suspension.contact_check', label: 'Durante o funcionamento da suspensão, as rodas ou pneus encostam em alguma parte do veículo?', field_type: 'SINGLE_SELECT', is_required: true, display_order: 100, visibility_condition: eq('suspension.compliance', 'UNKNOWN') },
  { field_key: 'wheels.include', label: 'Também deseja regularizar rodas e pneus?', field_type: 'YES_NO', is_required: true, display_order: 110 },
  { field_key: 'wheels.compliance', label: 'A instalação das rodas e pneus respeita as regras do Detran?', field_type: 'SINGLE_SELECT', is_required: true, display_order: 120, visibility_condition: eq('wheels.include', 'YES') },
  { field_key: 'wheels.fender_check', label: 'Os pneus estão dentro dos limites dos para-lamas?', field_type: 'SINGLE_SELECT', is_required: true, display_order: 130, visibility_condition: { field: 'wheels.compliance', operator: 'EQUALS', value: 'UNKNOWN' } },
  { field_key: 'wheels.contact_check', label: 'Os pneus encostam na carroceria, suspensão ou em outros componentes do veículo?', field_type: 'SINGLE_SELECT', is_required: true, display_order: 140, visibility_condition: { field: 'wheels.compliance', operator: 'EQUALS', value: 'UNKNOWN' } },
  { field_key: 'wheels.diameter_check', label: 'O diâmetro externo respeita a tolerância aplicável ao veículo?', field_type: 'SINGLE_SELECT', is_required: true, display_order: 150, visibility_condition: { field: 'wheels.compliance', operator: 'EQUALS', value: 'UNKNOWN' } },
  { field_key: 'modifications.include', label: 'Deseja regularizar outras modificações no veículo?', field_type: 'YES_NO', is_required: true, display_order: 160 },
  { field_key: 'modifications.additional', label: 'Outras modificações', description: 'Adicione modificações distintas pelo catálogo oficial.', field_type: 'MULTI_SELECT', is_required: false, display_order: 170, visibility_condition: eq('modifications.include', 'YES') },
  { field_key: 'suspension.parts_invoice', label: 'Possui nota fiscal das peças?', field_type: 'SINGLE_SELECT', is_required: true, display_order: 180 },
  { field_key: 'suspension.installation_invoice', label: 'Possui nota fiscal da instalação?', field_type: 'SINGLE_SELECT', is_required: true, display_order: 190 },
]

export const SUSPENSION_OPTIONS = {
  'vehicle_target.category': [{ value: 'AUTOMOBILE', label: 'Automóvel' }, { value: 'PICKUP', label: 'Picape' }, { value: 'MOTORCYCLE', label: 'Motocicleta' }, { value: 'TRUCK', label: 'Caminhão' }, { value: 'BUS', label: 'Ônibus' }],
  'vehicle_target.state': [{ value: 'SP', label: 'São Paulo' }, { value: 'OTHER_STATE', label: 'Outros estados' }],
  'suspension.change_type': [{ value: 'LOWERING', label: 'Rebaixamento' }, { value: 'LIFTING', label: 'Elevação / Kit Lift' }, { value: 'OTHER', label: 'Outra alteração' }, { value: 'UNKNOWN', label: 'Não sei informar' }],
  'suspension.type': [{ value: 'FIXED', label: 'Fixa' }, { value: 'THREADOVER', label: 'Rosca' }, { value: 'AIR', label: 'A ar' }, { value: 'LIFT', label: 'Kit Lift' }, { value: 'OTHER', label: 'Outra' }, { value: 'UNKNOWN', label: 'Não sei informar' }],
  'suspension.already_done': [{ value: 'YES', label: 'Sim' }, { value: 'NO', label: 'Não' }],
  'suspension.prior_authorization': [{ value: 'YES', label: 'Sim' }, { value: 'NO', label: 'Não' }, { value: 'UNKNOWN', label: 'Não sei informar' }],
  'suspension.compliance': [{ value: 'YES', label: 'Sim, respeita as regras.' }, { value: 'NO', label: 'Não, não respeita as regras.' }, { value: 'UNKNOWN', label: 'Não sei informar.' }],
  'suspension.clearance_check': [{ value: 'YES', label: 'Sim, possui a altura mínima exigida.' }, { value: 'NO', label: 'Não, está abaixo da altura mínima exigida.' }, { value: 'UNKNOWN', label: 'Não sei informar.' }],
  'suspension.contact_check': [{ value: 'CONTACT_PRESENT', label: 'Sim, existe contato.' }, { value: 'NO_CONTACT', label: 'Não, não existe contato.' }, { value: 'UNKNOWN', label: 'Não sei informar.' }],
  'wheels.include': [{ value: 'YES', label: 'Sim' }, { value: 'NO', label: 'Não' }],
  'wheels.compliance': [{ value: 'YES', label: 'Sim, respeita as regras.' }, { value: 'NO', label: 'Não, não respeita as regras.' }, { value: 'UNKNOWN', label: 'Não sei informar.' }],
  'wheels.fender_check': [{ value: 'YES', label: 'Sim, os pneus estão dentro dos limites.' }, { value: 'NO', label: 'Não, os pneus ultrapassam os limites.' }, { value: 'UNKNOWN', label: 'Não sei informar.' }],
  'wheels.contact_check': [{ value: 'CONTACT_PRESENT', label: 'Sim, os pneus encostam.' }, { value: 'NO_CONTACT', label: 'Não, os pneus não encostam.' }, { value: 'UNKNOWN', label: 'Não sei informar.' }],
  'wheels.diameter_check': [{ value: 'YES', label: 'Sim, respeita a tolerância aplicável.' }, { value: 'NO', label: 'Não, está fora da tolerância aplicável.' }, { value: 'UNKNOWN', label: 'Não sei informar.' }],
  'modifications.include': [{ value: 'YES', label: 'Sim' }, { value: 'NO', label: 'Não' }],
  'suspension.parts_invoice': [{ value: 'YES', label: 'Sim' }, { value: 'NO', label: 'Não' }, { value: 'NOT_PURCHASED', label: 'Ainda não comprei' }],
  'suspension.installation_invoice': [{ value: 'YES', label: 'Sim' }, { value: 'NO', label: 'Não' }, { value: 'NOT_PERFORMED', label: 'A instalação ainda não foi realizada' }],
}

const rules = [
  { name: 'Veículo fora de São Paulo', description: 'Veículos de outros estados seguem para análise manual.', conditions: eq('vehicle_target.state', 'OTHER_STATE'), expected_result: 'MANUAL_REVIEW', priority: 1 },
  { name: 'Categoria fora do escopo automático', description: 'A categoria informada ainda precisa de análise manual.', conditions: { field: 'vehicle_target.category', operator: 'NOT_IN_LIST', values: ['AUTOMOBILE', 'PICKUP'] }, expected_result: 'MANUAL_REVIEW', priority: 2 },
  { name: 'Suspensão não conforme', description: 'A resposta negativa exige análise manual.', conditions: eq('suspension.compliance', 'NO'), expected_result: 'MANUAL_REVIEW', priority: 3 },
  { name: 'Rodas e pneus não conformes', description: 'A resposta negativa exige análise manual.', conditions: eq('wheels.compliance', 'NO'), expected_result: 'MANUAL_REVIEW', priority: 4 },
  { name: 'Checklist incompleto ou incompatível', description: 'Medidas fora do requisito, contato confirmado ou resposta desconhecida exigem análise manual.', conditions: { any: [inList('suspension.clearance_check', ['NO', 'UNKNOWN']), inList('suspension.contact_check', ['CONTACT_PRESENT', 'UNKNOWN']), inList('wheels.fender_check', ['NO', 'UNKNOWN']), inList('wheels.contact_check', ['CONTACT_PRESENT', 'UNKNOWN']), inList('wheels.diameter_check', ['NO', 'UNKNOWN'])] }, expected_result: 'MANUAL_REVIEW', priority: 5 },
  { name: 'Suspensão e rodas compatíveis', description: 'Suspensão e rodas declaradas compatíveis permitem uma análise preliminar.', conditions: { all: [inList('vehicle_target.category', ['AUTOMOBILE', 'PICKUP']), eq('vehicle_target.state', 'SP'), eq('suspension.compliance', 'YES'), eq('wheels.include', 'YES'), eq('wheels.compliance', 'YES')] }, expected_result: 'VIABLE', priority: 10 },
  { name: 'Suspensão compatível sem rodas', description: 'A suspensão foi declarada compatível; o resultado depende da conferência documental.', conditions: { all: [inList('vehicle_target.category', ['AUTOMOBILE', 'PICKUP']), eq('vehicle_target.state', 'SP'), eq('suspension.compliance', 'YES'), eq('wheels.include', 'NO')] }, expected_result: 'VIABLE', priority: 11 },
  { name: 'Checklist de rodas favorável', description: 'A suspensão foi declarada compatível e o checklist de rodas foi favorável.', conditions: { all: [inList('vehicle_target.category', ['AUTOMOBILE', 'PICKUP']), eq('vehicle_target.state', 'SP'), eq('suspension.compliance', 'YES'), eq('wheels.include', 'YES'), eq('wheels.compliance', 'UNKNOWN'), eq('wheels.fender_check', 'YES'), eq('wheels.contact_check', 'NO_CONTACT'), eq('wheels.diameter_check', 'YES')] }, expected_result: 'VIABLE_WITH_REQUIREMENTS', priority: 12 },
  { name: 'Checklist da suspensão favorável', description: 'O checklist da suspensão foi favorável e requer conferência documental.', conditions: { all: [inList('vehicle_target.category', ['AUTOMOBILE', 'PICKUP']), eq('vehicle_target.state', 'SP'), eq('suspension.compliance', 'UNKNOWN'), eq('suspension.clearance_check', 'YES'), eq('suspension.contact_check', 'NO_CONTACT'), { any: [eq('wheels.include', 'NO'), eq('wheels.compliance', 'YES')] }] }, expected_result: 'VIABLE_WITH_REQUIREMENTS', priority: 13 },
  { name: 'Ambos os checklists favoráveis', description: 'Os dois checklists foram favoráveis e requerem conferência documental.', conditions: { all: [inList('vehicle_target.category', ['AUTOMOBILE', 'PICKUP']), eq('vehicle_target.state', 'SP'), eq('suspension.compliance', 'UNKNOWN'), eq('suspension.clearance_check', 'YES'), eq('suspension.contact_check', 'NO_CONTACT'), eq('wheels.include', 'YES'), eq('wheels.compliance', 'UNKNOWN'), eq('wheels.fender_check', 'YES'), eq('wheels.contact_check', 'NO_CONTACT'), eq('wheels.diameter_check', 'YES')] }, expected_result: 'VIABLE_WITH_REQUIREMENTS', priority: 14 },
]
const DOCUMENTS = [{ document_code: 'VEHICLE_REGISTRATION', name: 'CRLV (Documento do veículo)', requirement_type: 'REQUIRED' }, { document_code: 'OWNER_IDENTIFICATION', name: 'Documento de identificação do proprietário', requirement_type: 'REQUIRED' }]
const MESSAGES = [{ message_key: 'EXTERNAL_COSTS_NOTE', severity: 'INFO', content: 'Valores de inspeções, certificados e vistorias eventualmente exigidos não estão inclusos neste orçamento.' }, { message_key: 'DOCUMENTARY_CONTRADICTION', severity: 'WARNING', content: 'Confirme as respostas documentais: a modificação foi informada como realizada, mas a instalação ainda não foi realizada.', condition_expression: { all: [eq('suspension.already_done', 'YES'), eq('suspension.installation_invoice', 'NOT_PERFORMED')] } }, { message_key: 'DISCLAIMER', severity: 'INFO', content: 'Este resultado é orientativo e não representa garantia de aprovação pelo Detran.' }]
const requestSchema = z.object({ answers: z.record(z.unknown()).default({}), fixtureContext: z.record(z.unknown()).default({}) }).strict()

export function suspensionFormDefinition(catalog = []) { return { implementation: SUSPENSION_IMPLEMENTATION, rulesVersion: SUSPENSION_RULES_VERSION, version: 1, service: { code: 'LOWERED_SUSPENSION', name: 'Regularização de suspensão' }, fields: SUSPENSION_FIELDS, options: SUSPENSION_OPTIONS, allowedAdditionalCodes: ['COLOR_CHANGE', 'WRAPPING', 'GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL', 'POWER_CHANGE', 'CYLINDER_CHANGE'], modificationCatalog: catalog, externalCalls: 0 } }
export async function loadSuspensionCommercialConfig(pool = getDatabasePool(), role = 'ADMINISTRATOR') { const published = role !== 'ADMINISTRATOR'; const mainVersionFilter = published ? "AND v.status = 'PUBLISHED'" : ''; const latestVersionFilter = published ? "AND latest.status = 'PUBLISHED'" : ''; const [rows] = await pool.execute(`SELECT sbi.*, bi.code, bi.name, bi.description, bi.default_amount_cents, bi.amount_status, bi.charge_nature, bi.payment_mode, bi.status AS item_status FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id JOIN service_versions v ON v.id = sbi.service_version_id JOIN services s ON s.id = v.service_id WHERE s.code = 'LOWERED_SUSPENSION' AND sbi.visible_to_client = 1 AND bi.status NOT IN ('INACTIVE', 'ARCHIVED') ${mainVersionFilter} AND v.version_number = (SELECT MAX(latest.version_number) FROM service_versions latest WHERE latest.service_id = s.id ${latestVersionFilter}) ORDER BY sbi.display_order, bi.name`); return rows }
export function evaluateSuspension({ answers, billingItems = [], modificationCatalog = [] }) {
  const input = { ...answers }
  if (input['modifications.include'] !== 'YES') delete input['modifications.additional']
  const plate = normalizePlate(input['vehicle_target.plate'])
  if (plate.pattern !== 'UNKNOWN') input['vehicle_target.plate_pattern'] = plate.pattern
  if (input['wheels.include'] !== 'YES') {
    delete input['wheels.compliance']; delete input['wheels.fender_check']; delete input['wheels.contact_check']; delete input['wheels.diameter_check']
  } else {
    const wheelDetails = normalizeTireDetails({ original_tire_measure: input['wheels.original_tire_measure'], intended_tire_measure: input['wheels.intended_tire_measure'], original_width_mm: input['wheels.original_width_mm'], original_aspect_ratio: input['wheels.original_aspect_ratio'], original_rim_inches: input['wheels.original_rim_inches'], intended_width_mm: input['wheels.intended_width_mm'], intended_aspect_ratio: input['wheels.intended_aspect_ratio'], intended_rim_inches: input['wheels.intended_rim_inches'] })
    const metrics = calculateWheelDiameterDifference(wheelDetails)
    if (input['wheels.compliance'] === 'UNKNOWN') {
      if (metrics.percentage !== null) input['wheels.diameter_check'] = Math.abs(metrics.percentage) <= 3 ? 'YES' : 'NO'
      else if (input['wheels.diameter_check'] === undefined) input['wheels.diameter_check'] = 'UNKNOWN'
    } else if (metrics.percentage !== null && Math.abs(metrics.percentage) > 3) input['wheels.diameter_check'] = 'NO'
  }
  if (input['suspension.compliance'] !== 'UNKNOWN') { delete input['suspension.clearance_check']; delete input['suspension.contact_check'] }
  const fields = SUSPENSION_FIELDS.map((field) => ({ ...field, id: field.field_key }))
  const options = Object.entries(SUSPENSION_OPTIONS).flatMap(([fieldKey, values]) => values.map((option, index) => ({ id: `${fieldKey}-${index}`, field_id: fieldKey, field_key: fieldKey, option_value: option.value, option_label: option.label })))
  const result = evaluateService({ fields, options, billingItems, rules, documents: DOCUMENTS, messages: MESSAGES, answers: input, modificationCatalog, serviceContext: SERVICE_CONTEXTS.SUSPENSION })
  if (input['wheels.include'] === 'YES') {
    const assessment = assessModificationRule({ code: 'WHEELS_TIRES', compliance: input['wheels.compliance'], details: { compliance: input['wheels.compliance'], original_tire_measure: input['wheels.original_tire_measure'], intended_tire_measure: input['wheels.intended_tire_measure'], original_width_mm: input['wheels.original_width_mm'], original_aspect_ratio: input['wheels.original_aspect_ratio'], original_rim_inches: input['wheels.original_rim_inches'], intended_width_mm: input['wheels.intended_width_mm'], intended_aspect_ratio: input['wheels.intended_aspect_ratio'], intended_rim_inches: input['wheels.intended_rim_inches'], fender_check: input['wheels.fender_check'], contact_check: input['wheels.contact_check'], diameter_check: input['wheels.diameter_check'] } }, input['vehicle_target.category'])
    if (assessment.manualReview && assessment.reason) {
      const genericRules = new Set(['Rodas e pneus não conformes', 'Checklist incompleto ou incompatível'])
      result.trace = result.trace.map((item) => genericRules.has(item.rule) && item.matched ? { ...item, description: assessment.reason } : item)
      result.reasons = [...new Set(result.reasons.map((reason) => reason === 'A resposta negativa exige análise manual.' || reason === 'Medidas fora do requisito, contato confirmado ou resposta desconhecida exigem análise manual.' ? assessment.reason : reason))]
    }
  }
  return result
}

async function manualContact(pool) { try { const [rows] = await pool.execute('SELECT manual_whatsapp, manual_team_name, manual_message_template FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001']); return rows[0] || null } catch (error) { if (['ER_NO_SUCH_COLUMN', 'ER_NO_SUCH_TABLE'].includes(error.code)) return null; throw error } }
export function createSuspensionRouter({ databaseRequired, activeAccount, role }) { const router = express.Router(); router.use(databaseRequired); if (role !== 'PUBLIC') { router.use(requireRole(role)); if (role === 'PARTNER') router.use(activeAccount) } const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next); const authorizedService = async () => { const publicFilter = role === 'PUBLIC' ? "AND s.available_to_client = 1 AND EXISTS (SELECT 1 FROM service_versions v WHERE v.service_id = s.id AND v.status = 'PUBLISHED')" : role === 'PARTNER' ? "AND s.available_to_partner = 1 AND EXISTS (SELECT 1 FROM service_versions v WHERE v.service_id = s.id AND v.status = 'PUBLISHED')" : ''; const [rows] = await getDatabasePool().execute(`SELECT s.id FROM services s WHERE s.code = 'LOWERED_SUSPENSION' AND s.is_active = 1 ${publicFilter} LIMIT 1`); return rows[0] }; router.get('/definition', asyncRoute(async (_request, response) => { if (!(await authorizedService())) return response.status(404).json({ error: 'SERVICE_NOT_AVAILABLE' }); const catalog = await loadActiveModificationCatalog(getDatabasePool()); response.json(suspensionFormDefinition(catalog)) })); router.post('/simulate', role === 'PUBLIC' ? asyncRoute(async (request, response, next) => { if (!(await consumeRateLimit(`public-suspension:ip:${request.ip}`, 60, 900)) || !(await consumeRateLimit('public-simulation:application', 5000, 86400))) return response.status(429).json({ error: 'TOO_MANY_REQUESTS' }); return next() }) : requireCsrf, asyncRoute(async (request, response) => { const parsed = requestSchema.safeParse(request.body || {}); if (!parsed.success) return response.status(400).json({ error: 'INVALID_SIMULATION_INPUT' }); if (Object.keys(parsed.data.fixtureContext).length) return response.status(400).json({ error: 'FIXTURE_CONTEXT_NOT_ALLOWED' }); if (!(await authorizedService())) return response.status(404).json({ error: 'SERVICE_NOT_AVAILABLE' }); try { const pool = getDatabasePool(); const [billingItems, catalog] = await Promise.all([loadSuspensionCommercialConfig(pool, role), loadActiveModificationCatalog(pool)]); if (role === 'PUBLIC' && !isCommercialBillingReady(HYBRID_SERVICES.find((item) => item.code === 'LOWERED_SUSPENSION'), billingItems, new Date(), 'client')) return response.status(503).json({ error: 'SERVICE_COMMERCIAL_UNAVAILABLE' }); const result = evaluateSuspension({ answers: parsed.data.answers, billingItems, modificationCatalog: catalog }); response.json({ result, implementation: SUSPENSION_IMPLEMENTATION, rulesVersion: SUSPENSION_RULES_VERSION, externalCalls: 0, manualContact: role === 'ADMINISTRATOR' || role === 'PUBLIC' ? await manualContact(pool) : null }) } catch (error) { if (error.code === 'INVALID_SIMULATION_INPUT') return response.status(422).json({ error: error.code, details: error.details }); throw error } })); return router }
