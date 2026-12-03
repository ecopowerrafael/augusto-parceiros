import express from 'express'
import { z } from 'zod'
import { getDatabasePool } from './database.js'
import { consumeRateLimit, requireCsrf, requireRole, writeAudit } from './auth.js'
import { evaluateService, normalizePlate } from './service-config.js'
import { normalizeSimulationAnswers } from './simulator-normalizers.js'
import { findValidCachedVehicle, formatVehicleLookupResponse, lookupVehicleByPlate, normalizeVehiclePlate, readLookupSettings } from './integrations/vehicle-lookup.js'
import { resolveIntegrationCredential, SIMPLES_API_INTEGRATION } from './integrations/credentials.js'
import { isCommercialBillingReady } from './commercial-rules.js'
import { HYBRID_SERVICES } from './commercial-config.js'

export const MOTOR_IMPLEMENTATION = 'MOTOR_V1'
export const MOTOR_RULES_VERSION = 'motor-v1'

function validLookupLimits(settings) { return [settings.userDailyLimit, settings.partnerDailyLimit, settings.appDailyLimit].every((value) => Number.isSafeInteger(value) && value > 0) }

const condition = (field, operator, value, extra = {}) => ({ field, operator, ...(value === undefined ? {} : { value }), ...extra })

export const MOTOR_FIELDS = [
  { field_key: 'vehicle_target.plate', label: 'Placa do veículo', field_type: 'VEHICLE_PLATE', is_required: true, display_order: 10 },
  { field_key: 'vehicle_target.category', label: 'Categoria veicular', field_type: 'SINGLE_SELECT', is_required: true, display_order: 20 },
  { field_key: 'vehicle_target.state', label: 'UF do veículo', field_type: 'SINGLE_SELECT', is_required: true, display_order: 30 },
  { field_key: 'vehicle_target.power_cv', label: 'Potência original (CV)', field_type: 'DECIMAL', is_required: true, display_order: 40, visibility_condition: { field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' } },
  { field_key: 'vehicle_target.engine_cc', label: 'Cilindrada original (cm³)', field_type: 'INTEGER', is_required: true, display_order: 50, visibility_condition: { field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' } },
  { field_key: 'vehicle_target.fuel', label: 'Combustível original', field_type: 'SINGLE_SELECT', is_required: true, display_order: 60, visibility_condition: { field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' } },
  { field_key: 'engine.has_invoice', label: 'O motor possui nota fiscal?', field_type: 'YES_NO', is_required: true, display_order: 70 },
  { field_key: 'engine.identification_mode', label: 'Como identificar o motor de origem?', field_type: 'SINGLE_SELECT', is_required: true, display_order: 80, visibility_condition: { field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' } },
  { field_key: 'vehicle_donor.plate', label: 'Placa do veículo de origem', field_type: 'VEHICLE_PLATE', is_required: true, display_order: 90, visibility_condition: { all: [condition('vehicle_target.category', 'NOT_EQUALS', 'MOTORCYCLE'), condition('engine.identification_mode', 'EQUALS', 'PLATE')] } },
  { field_key: 'vehicle_donor.power_cv', label: 'Potência do motor (CV)', field_type: 'DECIMAL', is_required: true, display_order: 100, visibility_condition: { all: [condition('vehicle_target.category', 'NOT_EQUALS', 'MOTORCYCLE'), { any: [condition('engine.identification_mode', 'EQUALS', 'PLATE'), condition('engine.identification_mode', 'EQUALS', 'MANUAL')] }] } },
  { field_key: 'vehicle_donor.engine_cc', label: 'Cilindrada do motor (cm³)', field_type: 'INTEGER', is_required: true, display_order: 110, visibility_condition: { all: [condition('vehicle_target.category', 'NOT_EQUALS', 'MOTORCYCLE'), { any: [condition('engine.identification_mode', 'EQUALS', 'PLATE'), condition('engine.identification_mode', 'EQUALS', 'MANUAL')] }] } },
  { field_key: 'vehicle_donor.fuel', label: 'Combustível do motor', field_type: 'SINGLE_SELECT', is_required: true, display_order: 120, visibility_condition: { all: [condition('vehicle_target.category', 'NOT_EQUALS', 'MOTORCYCLE'), { any: [condition('engine.identification_mode', 'EQUALS', 'PLATE'), condition('engine.identification_mode', 'EQUALS', 'MANUAL')] }] } },
  { field_key: 'engine.additional_fuel_change', label: 'Incluir a alteração de combustível no mesmo pedido?', field_type: 'SINGLE_SELECT', is_required: false, display_order: 125, visibility_condition: { field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' } },
  { field_key: 'modifications.additional', label: 'Modificações complementares', field_type: 'REPEATABLE_MODIFICATIONS', is_required: false, display_order: 126, visibility_condition: { field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' } },
  { field_key: 'motorcycle.compatibility_declaration', label: 'Declaro que o motor possui a mesma cilindrada da motocicleta original.', description: 'Esta declaração permite uma análise preliminar e não garante aprovação oficial.', field_type: 'CHECKBOX', is_required: true, display_order: 130, visibility_condition: condition('vehicle_target.category', 'EQUALS', 'MOTORCYCLE') },
]

export const MOTOR_OPTIONS = {
  'vehicle_target.category': [{ value: 'MOTORCYCLE', label: 'Motocicleta' }, { value: 'AUTOMOBILE', label: 'Automóvel' }, { value: 'TRUCK', label: 'Caminhão' }, { value: 'BUS', label: 'Ônibus' }, { value: 'OTHER', label: 'Outra categoria' }],
  'vehicle_target.state': [{ value: 'SP', label: 'São Paulo' }, { value: 'OTHER_STATE', label: 'Outros estados' }],
  'engine.has_invoice': [{ value: 'YES', label: 'Sim' }, { value: 'NO', label: 'Não' }, { value: 'NOT_PURCHASED', label: 'Ainda não comprei o motor' }],
  'engine.identification_mode': [{ value: 'PLATE', label: 'Consultar pela placa' }, { value: 'MANUAL', label: 'Informar dados manualmente' }, { value: 'UNKNOWN', label: 'Não sei informar' }],
  'vehicle_target.fuel': [{ value: 'ALCOHOL', label: 'Álcool' }, { value: 'GASOLINE', label: 'Gasolina' }, { value: 'DIESEL', label: 'Diesel' }, { value: 'FLEX', label: 'Flex' }],
  'vehicle_donor.fuel': [{ value: 'ALCOHOL', label: 'Álcool' }, { value: 'GASOLINE', label: 'Gasolina' }, { value: 'DIESEL', label: 'Diesel' }, { value: 'FLEX', label: 'Flex' }],
  'engine.additional_fuel_change': [{ value: 'YES', label: 'Sim' }, { value: 'NO', label: 'Não' }],
}

const MOTOR_RULES = [
  { name: 'Veículo fora de São Paulo', description: 'O veículo está registrado fora de São Paulo e precisa de análise individual.', conditions: condition('vehicle_target.state', 'NOT_EQUALS', 'SP'), expected_result: 'MANUAL_REVIEW', priority: 1 },
  { name: 'Motocicleta sem declaração de compatibilidade', description: 'A compatibilidade da cilindrada da motocicleta não foi confirmada.', vehicle_category_code: 'MOTORCYCLE', conditions: condition('motorcycle.compatibility_declaration', 'FALSE'), expected_result: 'MANUAL_REVIEW', priority: 2 },
  { name: 'Dados técnicos insuficientes', description: 'Os dados técnicos não foram informados em quantidade suficiente para análise automática.', conditions: { all: [condition('vehicle_target.category', 'IN_LIST', undefined, { values: ['AUTOMOBILE', 'TRUCK', 'BUS'] }), { any: [condition('vehicle_target.power_cv', 'EMPTY'), condition('vehicle_target.engine_cc', 'EMPTY'), condition('vehicle_target.fuel', 'EMPTY'), condition('vehicle_donor.power_cv', 'EMPTY'), condition('vehicle_donor.engine_cc', 'EMPTY'), condition('vehicle_donor.fuel', 'EMPTY')] }] }, expected_result: 'MANUAL_REVIEW', priority: 3 },
  { name: 'Motocicleta com compatibilidade declarada', description: 'Compatibilidade declarada para orçamento preliminar, sujeita à conferência documental.', vehicle_category_code: 'MOTORCYCLE', conditions: condition('motorcycle.compatibility_declaration', 'TRUE'), expected_result: 'VIABLE', priority: 10 },
  { name: 'Automóvel sem alteração', description: 'Mesma potência, cilindrada e combustível.', vehicle_category_code: 'AUTOMOBILE', conditions: { all: [condition('engine.power_variation_percent', 'EQUALS', 0), condition('engine.cylinder_variation_percent', 'EQUALS', 0), condition('vehicle_target.fuel', 'EQUALS', undefined, { valueField: 'vehicle_donor.fuel' })] }, expected_result: 'VIABLE', priority: 10 },
  { name: 'Caminhões e ônibus sem alteração', description: 'Mesma potência, cilindrada e combustível.', conditions: { all: [condition('vehicle_target.category', 'IN_LIST', undefined, { values: ['TRUCK', 'BUS'] }), condition('engine.power_variation_percent', 'EQUALS', 0), condition('engine.cylinder_variation_percent', 'EQUALS', 0), condition('vehicle_target.fuel', 'EQUALS', undefined, { valueField: 'vehicle_donor.fuel' })] }, expected_result: 'VIABLE', priority: 10 },
  { name: 'Automóvel com alteração dentro do limite', description: 'A alteração está dentro do limite operacional e exige solicitação de modificação.', vehicle_category_code: 'AUTOMOBILE', conditions: { all: [{ any: [condition('engine.power_variation_percent', 'NOT_EQUALS', 0), condition('engine.cylinder_variation_percent', 'NOT_EQUALS', 0), condition('vehicle_target.fuel', 'NOT_EQUALS', undefined, { valueField: 'vehicle_donor.fuel' })] }, { any: [condition('engine.power_variation_percent', 'EMPTY'), condition('engine.power_variation_percent', 'LESS_OR_EQUAL', 10)] }, { any: [condition('engine.cylinder_variation_percent', 'EMPTY'), condition('engine.cylinder_variation_percent', 'LESS_OR_EQUAL', 10)] }] }, expected_result: 'VIABLE_WITH_REQUIREMENTS', priority: 20 },
  { name: 'Caminhões e ônibus com alteração técnica', description: 'A alteração técnica será encaminhada com exigências para análise administrativa.', conditions: { all: [condition('vehicle_target.category', 'IN_LIST', undefined, { values: ['TRUCK', 'BUS'] }), { any: [condition('engine.power_variation_percent', 'NOT_EQUALS', 0), condition('engine.cylinder_variation_percent', 'NOT_EQUALS', 0), condition('vehicle_target.fuel', 'NOT_EQUALS', undefined, { valueField: 'vehicle_donor.fuel' })] }] }, expected_result: 'VIABLE_WITH_REQUIREMENTS', priority: 20 },
  { name: 'Cilindrada acima de 10%', description: 'Aumento de cilindrada superior a 10% está fora dos critérios automáticos.', vehicle_category_code: 'AUTOMOBILE', conditions: condition('engine.cylinder_variation_percent', 'GREATER_THAN', 10), expected_result: 'OUT_OF_CRITERIA', priority: 25 },
  { name: 'Potência acima de 10%', description: 'Aumento de potência superior a 10% está fora dos critérios automáticos.', vehicle_category_code: 'AUTOMOBILE', conditions: condition('engine.power_variation_percent', 'GREATER_THAN', 10), expected_result: 'OUT_OF_CRITERIA', priority: 25 },
  { name: 'Categoria sem regra específica', description: 'A categoria informada ainda precisa de análise manual.', conditions: condition('vehicle_target.category', 'NOT_IN_LIST', undefined, { values: ['AUTOMOBILE', 'MOTORCYCLE', 'TRUCK', 'BUS'] }), expected_result: 'MANUAL_REVIEW', priority: 90 },
]

const MOTOR_DOCUMENTS = [
  { document_code: 'VEHICLE_REGISTRATION', name: 'CRLV (Documento do veículo)', requirement_type: 'REQUIRED' },
  { document_code: 'OWNER_IDENTIFICATION', name: 'Documento de identificação do proprietário', requirement_type: 'REQUIRED' },
  { document_code: 'ENGINE_INVOICE', name: 'Nota fiscal do motor', requirement_type: 'CONDITIONAL', condition_expression: condition('engine.has_invoice', 'EQUALS', 'YES') },
]
const MOTOR_MESSAGES = [{ message_key: 'DISCLAIMER', severity: 'INFO', content: 'Este resultado é orientativo e não representa garantia de aprovação pelo Detran.' }]

const motorRequestSchema = z.object({ answers: z.record(z.unknown()).default({}), fixtureContext: z.record(z.unknown()).default({}) }).strict()
const vehicleLookupRequestSchema = z.object({ plate: z.string().trim().min(1).max(12), category: z.enum(['AUTOMOBILE', 'TRUCK', 'BUS', 'MOTORCYCLE', 'OTHER']) }).strict()

export function motorFormDefinition() { return { implementation: MOTOR_IMPLEMENTATION, rulesVersion: MOTOR_RULES_VERSION, version: 1, service: { code: 'ENGINE_REGISTRATION', name: 'Cadastro de motor' }, fields: MOTOR_FIELDS, options: MOTOR_OPTIONS, externalCalls: 0 } }

function invalidMotorInput(details) { const error = new Error('INVALID_SIMULATION_INPUT'); error.code = 'INVALID_SIMULATION_INPUT'; error.details = details; return error }
function normalizePower(value, field) {
  if (value === undefined || value === null || String(value).trim() === '') return value
  const normalized = Number(String(value).replace(',', '.').trim())
  if (!Number.isFinite(normalized) || normalized <= 0) throw invalidMotorInput([{ field, code: 'INVALID_POWER', message: 'Informe uma potência positiva em CV.' }])
  return normalized
}

export function normalizeMotorAnswers(answers) {
  const input = { ...answers }
  delete input['engine.power_variation_percent']; delete input['engine.cylinder_variation_percent']; delete input['vehicle_target.plate_pattern']; delete input['vehicle_donor.plate_pattern']
  const category = String(input['vehicle_target.category'] || '').toUpperCase()
  const mode = String(input['engine.identification_mode'] || '').toUpperCase()
  if (category === 'MOTORCYCLE') {
    delete input['vehicle_target.power_cv']; delete input['vehicle_target.engine_cc']; delete input['vehicle_target.fuel']; delete input['engine.identification_mode']
    for (const key of Object.keys(input)) if (key.startsWith('vehicle_donor.')) delete input[key]
  } else if (mode === 'UNKNOWN') {
    for (const key of Object.keys(input)) if (key.startsWith('vehicle_donor.')) delete input[key]
  } else if (mode === 'MANUAL') delete input['vehicle_donor.plate']
  input['vehicle_target.power_cv'] = normalizePower(input['vehicle_target.power_cv'], 'vehicle_target.power_cv')
  input['vehicle_donor.power_cv'] = normalizePower(input['vehicle_donor.power_cv'], 'vehicle_donor.power_cv')
  const options = Object.entries(MOTOR_OPTIONS).flatMap(([fieldKey, values]) => values.map((option, index) => ({ id: `${fieldKey}-${index}`, field_id: fieldKey, field_key: fieldKey, option_value: option.value, option_label: option.label })))
  const normalized = normalizeSimulationAnswers(MOTOR_FIELDS, options, input)
  if (normalized.errors.length) throw invalidMotorInput(normalized.errors)
  return normalized.values
}

export async function loadMotorCommercialConfig(pool = getDatabasePool(), role = 'ADMINISTRATOR') {
  const publishedOnly = role === 'PARTNER' || role === 'PUBLIC'; const mainVersionFilter = publishedOnly ? "AND v.status = 'PUBLISHED'" : ''; const latestVersionFilter = publishedOnly ? "AND latest.status = 'PUBLISHED'" : ''
  const [rows] = await pool.execute(`SELECT sbi.*, bi.code, bi.name, bi.description, bi.default_amount_cents, bi.amount_status, bi.charge_nature, bi.payment_mode, bi.status AS item_status FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id JOIN service_versions v ON v.id = sbi.service_version_id JOIN services s ON s.id = v.service_id WHERE s.code = 'ENGINE_REGISTRATION' AND sbi.visible_to_client = 1 AND bi.status NOT IN ('INACTIVE', 'ARCHIVED') ${mainVersionFilter} AND v.version_number = (SELECT MAX(latest.version_number) FROM service_versions latest WHERE latest.service_id = s.id ${latestVersionFilter}) ORDER BY sbi.display_order, bi.name`)
  return rows
}

export function evaluateMotor({ answers, billingItems = [] }) {
  const input = normalizeMotorAnswers(answers)
  const targetFuel = String(input['vehicle_target.fuel'] || '').toUpperCase()
  const donorFuel = String(input['vehicle_donor.fuel'] || '').toUpperCase()
  const includeFuelChange = input['engine.additional_fuel_change'] === 'YES' && targetFuel && donorFuel && targetFuel !== donorFuel
  const modificationCatalog = includeFuelChange ? [{ code: 'FUEL_CHANGE', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: false, vehicle_category_codes: [] }] : []
  if (includeFuelChange) input['modifications.additional'] = [{ code: 'FUEL_CHANGE', compliance: 'YES', description: 'Alteração de combustível', details: { current_fuel: targetFuel, new_fuel: donorFuel, engine_replaced: 'YES', engine_registered: 'YES', included_in_parent_service: true } }]
  const pendingEstimatedCc = new Set()
  for (const prefix of ['vehicle_target', 'vehicle_donor']) if (input[`${prefix}.engine_cc_estimated`] === true && input[`${prefix}.engine_cc_estimated_confirmation`] !== true) { delete input[`${prefix}.engine_cc`]; pendingEstimatedCc.add(`${prefix}.engine_cc`) }
  const category = String(input['vehicle_target.category'] || '').toUpperCase()
  if (category === 'MOTORCYCLE') input['motorcycle.compatibility_declaration'] = input['motorcycle.compatibility_declaration'] === true
  const normalized = normalizePlate(input['vehicle_target.plate'])
  if (normalized.pattern !== 'UNKNOWN') input['vehicle_target.plate_pattern'] = normalized.pattern
  const targetPower = Number(input['vehicle_target.power_cv']); const donorPower = Number(input['vehicle_donor.power_cv']); const targetCc = Number(input['vehicle_target.engine_cc']); const donorCc = Number(input['vehicle_donor.engine_cc'])
  if (Number.isFinite(targetPower) && Number.isFinite(donorPower) && targetPower !== 0) input['engine.power_variation_percent'] = (donorPower - targetPower) / targetPower * 100
  if (Number.isFinite(targetCc) && Number.isFinite(donorCc) && targetCc !== 0) input['engine.cylinder_variation_percent'] = (donorCc - targetCc) / targetCc * 100
  const fields = MOTOR_FIELDS.map((field) => ({ ...field, id: field.field_key, field_type: field.field_type, is_required: pendingEstimatedCc.has(field.field_key) ? false : field.is_required }))
  const options = Object.entries(MOTOR_OPTIONS).flatMap(([fieldKey, values]) => values.map((option, index) => ({ id: `${fieldKey}-${index}`, field_id: fieldKey, field_key: fieldKey, option_value: option.value, option_label: option.label })))
  const rules = MOTOR_RULES.map((rule) => ({ ...rule, expected_result: rule.expected_result, vehicle_category_code: rule.vehicle_category_code }))
  return evaluateService({ fields, options, billingItems, rules, documents: MOTOR_DOCUMENTS, messages: MOTOR_MESSAGES, answers: input, modificationCatalog })
}

async function manualContact(pool) { try { const [rows] = await pool.execute('SELECT manual_whatsapp, manual_team_name, manual_message_template FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001']); return rows[0] || null } catch (error) { if (['ER_NO_SUCH_COLUMN', 'ER_NO_SUCH_TABLE'].includes(error.code)) return null; throw error } }

export function createMotorRouter({ databaseRequired, activeAccount, role }) {
  const router = express.Router(); router.use(databaseRequired); router.use(requireRole(role)); if (role === 'PARTNER') router.use(activeAccount)
  const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
  const authorizedService = async () => { const pool = getDatabasePool(); const [rows] = await pool.execute(`SELECT s.id FROM services s WHERE s.code = 'ENGINE_REGISTRATION' AND s.is_active = 1 ${role === 'PARTNER' ? "AND s.available_to_partner = 1 AND EXISTS (SELECT 1 FROM service_versions v WHERE v.service_id = s.id AND v.status = 'PUBLISHED')" : ''} LIMIT 1`); return rows[0] }
  router.get('/definition', asyncRoute(async (_request, response) => { if (!(await authorizedService())) return response.status(404).json({ error: 'SERVICE_NOT_AVAILABLE' }); response.json(motorFormDefinition()) }))
  router.post('/lookup', requireCsrf, asyncRoute(async (request, response) => {
    const parsed = vehicleLookupRequestSchema.safeParse(request.body || {})
    if (!parsed.success) return response.status(422).json({ error: 'INVALID_PLATE' })
    if (!['AUTOMOBILE', 'TRUCK', 'BUS'].includes(parsed.data.category)) return response.status(422).json({ error: 'VEHICLE_LOOKUP_CATEGORY_NOT_SUPPORTED' })
    if (!(await authorizedService())) return response.status(404).json({ error: 'SERVICE_NOT_AVAILABLE' })
    const pool = getDatabasePool(); const settings = await readLookupSettings(pool)
    if (!settings) return response.status(409).json({ error: 'VEHICLE_LOOKUP_MIGRATION_REQUIRED' })
    const normalized = normalizeVehiclePlate(parsed.data.plate)
    if (!normalized.valid || !normalized.value) return response.status(422).json({ error: 'INVALID_PLATE' })
    const cached = await findValidCachedVehicle(pool, normalized.value)
    if (cached) { await writeAudit(request.auth.user.id, 'VEHICLE_LOOKUP_CACHE_HIT', 'vehicle_lookup_cache', cached.id, { provider: 'SIMPLES_API', status: cached.status, lookupType: 'PLATE' }); if (cached.status === 'NOT_FOUND') return response.status(404).json({ error: 'VEHICLE_NOT_FOUND' }); return response.json(formatVehicleLookupResponse({ status: cached.status, data: cached.normalized_data, provenance: cached.provenance })) }
    if (!settings.enabled) return response.status(409).json({ error: 'SIMPLES_API_DISABLED' })
    if (!validLookupLimits(settings)) return response.status(503).json({ error: 'VEHICLE_LOOKUP_UNAVAILABLE' })
    const limitChecks = [[`simples-vehicle:user:${request.auth.user.id}`, settings.userDailyLimit]]
    if (role === 'PARTNER') {
      const [companyRows] = await pool.execute('SELECT company_id FROM company_members WHERE user_id = ? LIMIT 1', [request.auth.user.id])
      if (companyRows[0]?.company_id) limitChecks.push([`simples-vehicle:partner:${companyRows[0].company_id}`, settings.partnerDailyLimit])
    }
    limitChecks.push(['simples-vehicle:application', settings.appDailyLimit])
    for (const [bucket, limit] of limitChecks) if (!(await consumeRateLimit(bucket, Math.max(1, limit), 86400))) return response.status(429).json({ error: 'VEHICLE_LOOKUP_LIMIT_REACHED' })
    try {
      const apiKey = await resolveIntegrationCredential(SIMPLES_API_INTEGRATION, { pool })
      const result = await lookupVehicleByPlate(normalized.value, { category: parsed.data.category, pool, apiKey, settings })
      await writeAudit(request.auth.user.id, 'VEHICLE_LOOKUP_COMPLETED', 'vehicle_lookup_cache', null, { provider: 'SIMPLES_API', cached: false, status: result.status, lookupType: 'PLATE' })
      response.json(formatVehicleLookupResponse(result))
    } catch (error) {
      const publicCodes = new Set(['VEHICLE_NOT_FOUND', 'INVALID_PLATE', 'SIMPLES_API_PLATE_MISMATCH', 'VEHICLE_LOOKUP_CATEGORY_NOT_SUPPORTED', 'SIMPLES_API_DISABLED', 'VEHICLE_LOOKUP_IN_PROGRESS', 'VEHICLE_LOOKUP_MIGRATION_REQUIRED', 'VEHICLE_LOOKUP_LIMIT_REACHED'])
      const code = publicCodes.has(error.code) ? error.code : role === 'ADMINISTRATOR' ? error.code || 'SIMPLES_API_ERROR' : 'VEHICLE_LOOKUP_UNAVAILABLE'
      const status = error.code === 'VEHICLE_NOT_FOUND' ? 404 : error.code === 'VEHICLE_LOOKUP_IN_PROGRESS' ? 409 : error.code === 'INVALID_PLATE' ? 422 : [401, 402, 403, 429, 503].includes(error.status) ? error.status : 503
      await writeAudit(request.auth.user.id, 'VEHICLE_LOOKUP_FAILED', 'vehicle_lookup_cache', null, { provider: 'SIMPLES_API', code, charged: Boolean(error.charged), status })
      response.status(status).json({ error: code, charged: role === 'ADMINISTRATOR' ? Boolean(error.charged) : undefined })
    }
  }))
  router.post('/simulate', requireCsrf, asyncRoute(async (request, response) => { const parsed = motorRequestSchema.safeParse(request.body || {}); if (!parsed.success) return response.status(400).json({ error: 'INVALID_SIMULATION_INPUT' }); if (Object.keys(parsed.data.fixtureContext).length) return response.status(400).json({ error: 'FIXTURE_CONTEXT_NOT_ALLOWED' }); if (!(await authorizedService())) return response.status(404).json({ error: 'SERVICE_NOT_AVAILABLE' }); try { const pool = getDatabasePool(); const billingItems = await loadMotorCommercialConfig(pool, role); if (role === 'PUBLIC' && !isCommercialBillingReady(HYBRID_SERVICES.find((item) => item.code === 'ENGINE_REGISTRATION'), billingItems, new Date(), 'client')) return response.status(503).json({ error: 'SERVICE_COMMERCIAL_UNAVAILABLE' }); const result = evaluateMotor({ answers: parsed.data.answers, billingItems }); response.json({ result, implementation: MOTOR_IMPLEMENTATION, rulesVersion: MOTOR_RULES_VERSION, externalCalls: 0, manualContact: role === 'ADMINISTRATOR' ? await manualContact(pool) : null }) } catch (error) { if (error.code === 'INVALID_SIMULATION_INPUT') return response.status(422).json({ error: error.code, details: error.details }); throw error } }))
  return router
}

export function createPublicMotorRouter({ databaseRequired }) {
  const router = express.Router(); router.use(databaseRequired)
  const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
  const authorizedService = async () => { const [rows] = await getDatabasePool().execute("SELECT s.id FROM services s WHERE s.code = 'ENGINE_REGISTRATION' AND s.is_active = 1 AND s.available_to_client = 1 AND EXISTS (SELECT 1 FROM service_versions v WHERE v.service_id = s.id AND v.status = 'PUBLISHED') LIMIT 1"); return rows[0] }
  router.get('/definition', asyncRoute(async (_request, response) => { if (!(await authorizedService())) return response.status(404).json({ error: 'SERVICE_NOT_AVAILABLE' }); response.json(motorFormDefinition()) }))
  router.post('/lookup', asyncRoute(async (request, response) => {
    const parsed = vehicleLookupRequestSchema.safeParse(request.body || {})
    if (!parsed.success) return response.status(422).json({ error: 'INVALID_PLATE' })
    if (!['AUTOMOBILE', 'TRUCK', 'BUS'].includes(parsed.data.category)) return response.status(422).json({ error: 'VEHICLE_LOOKUP_CATEGORY_NOT_SUPPORTED' })
    if (!(await authorizedService())) return response.status(404).json({ error: 'SERVICE_NOT_AVAILABLE' })
    const pool = getDatabasePool(); const settings = await readLookupSettings(pool)
    if (!settings) return response.status(409).json({ error: 'VEHICLE_LOOKUP_MIGRATION_REQUIRED' })
    const normalized = normalizeVehiclePlate(parsed.data.plate)
    if (!normalized.valid || !normalized.value) return response.status(422).json({ error: 'INVALID_PLATE' })
    const cached = await findValidCachedVehicle(pool, normalized.value)
    if (cached) {
      await writeAudit(null, 'VEHICLE_LOOKUP_CACHE_HIT', 'vehicle_lookup_cache', cached.id, { provider: 'SIMPLES_API', status: cached.status, lookupType: 'PUBLIC_PLATE' })
      if (cached.status === 'NOT_FOUND') return response.status(404).json({ error: 'VEHICLE_NOT_FOUND' })
      return response.json(formatVehicleLookupResponse({ status: cached.status, data: cached.normalized_data, provenance: cached.provenance }))
    }
    if (!settings.enabled) return response.status(409).json({ error: 'PUBLIC_VEHICLE_LOOKUP_DISABLED' })
    if (!validLookupLimits(settings)) return response.status(503).json({ error: 'VEHICLE_LOOKUP_UNAVAILABLE' })
    // Sem migration adicional, o limite persistido por usuário também define o teto por visitante/IP.
    if (!(await consumeRateLimit(`simples-vehicle:public-ip:${request.ip}`, settings.userDailyLimit, 86400))) return response.status(429).json({ error: 'VEHICLE_LOOKUP_LIMIT_REACHED' })
    if (!(await consumeRateLimit('simples-vehicle:application', settings.appDailyLimit, 86400))) return response.status(503).json({ error: 'VEHICLE_LOOKUP_UNAVAILABLE' })
    try {
      const apiKey = await resolveIntegrationCredential(SIMPLES_API_INTEGRATION, { pool })
      const result = await lookupVehicleByPlate(normalized.value, { category: parsed.data.category, pool, apiKey, settings })
      await writeAudit(null, 'VEHICLE_LOOKUP_COMPLETED', 'vehicle_lookup_cache', null, { provider: 'SIMPLES_API', cached: false, status: result.status, lookupType: 'PUBLIC_PLATE' })
      return response.json(formatVehicleLookupResponse(result))
    } catch (error) {
      const publicCodes = new Set(['VEHICLE_NOT_FOUND', 'INVALID_PLATE', 'SIMPLES_API_PLATE_MISMATCH', 'VEHICLE_LOOKUP_CATEGORY_NOT_SUPPORTED', 'SIMPLES_API_DISABLED', 'VEHICLE_LOOKUP_IN_PROGRESS', 'VEHICLE_LOOKUP_MIGRATION_REQUIRED', 'VEHICLE_LOOKUP_LIMIT_REACHED'])
      const code = publicCodes.has(error.code) ? error.code : 'VEHICLE_LOOKUP_UNAVAILABLE'
      const status = error.code === 'VEHICLE_NOT_FOUND' ? 404 : error.code === 'VEHICLE_LOOKUP_IN_PROGRESS' ? 409 : error.code === 'INVALID_PLATE' ? 422 : error.code === 'VEHICLE_LOOKUP_LIMIT_REACHED' ? 429 : 503
      await writeAudit(null, 'VEHICLE_LOOKUP_FAILED', 'vehicle_lookup_cache', null, { provider: 'SIMPLES_API', code, charged: false, status, lookupType: 'PUBLIC_PLATE' })
      return response.status(status).json({ error: code })
    }
  }))
  router.post('/simulate', asyncRoute(async (request, response) => {
    const parsed = motorRequestSchema.safeParse(request.body || {})
    if (!parsed.success) return response.status(400).json({ error: 'INVALID_SIMULATION_INPUT' })
    if (Object.keys(parsed.data.fixtureContext).length) return response.status(400).json({ error: 'FIXTURE_CONTEXT_NOT_ALLOWED' })
    if (!(await authorizedService())) return response.status(404).json({ error: 'SERVICE_NOT_AVAILABLE' })
    try { const billingItems = await loadMotorCommercialConfig(getDatabasePool(), 'PUBLIC'); if (!isCommercialBillingReady(HYBRID_SERVICES.find((item) => item.code === 'ENGINE_REGISTRATION'), billingItems, new Date(), 'client')) return response.status(503).json({ error: 'SERVICE_COMMERCIAL_UNAVAILABLE' }); const result = evaluateMotor({ answers: parsed.data.answers, billingItems }); response.json({ result, implementation: MOTOR_IMPLEMENTATION, rulesVersion: MOTOR_RULES_VERSION, externalCalls: 0, public: true, manualContact: null }) } catch (error) { if (error.code === 'INVALID_SIMULATION_INPUT') return response.status(422).json({ error: error.code, details: error.details }); throw error }
  }))
  return router
}
