import express from 'express'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { z } from 'zod'
import { getDatabasePool, withTransaction } from './database.js'
import { consumeRateLimit, requireAuth, requireCsrf, requireRole, writeAudit, writeAuditWithExecutor } from './auth.js'
import { loadActiveModificationCatalog, loadEditor, simulateLoadedService } from './services.js'
import { evaluateMotor } from './motor-flow.js'
import { evaluateSuspension } from './suspension-flow.js'
import { evaluateModifications } from './modifications-flow.js'
import { HYBRID_SERVICES, isCommercialBillingReady } from './commercial-config.js'
import { simulationRequestSchema } from './service-config.js'
import { buildCommissionSnapshot, evaluateCommission, loadPartnerCommission } from './commissions.js'
import { currentReferralAttribution, currentRepresentativeAttribution, readReferralVisitor } from './referrals.js'

const publicBudgetSchema = z.object({
  serviceCode: z.enum(['ENGINE_REGISTRATION', 'LOWERED_SUSPENSION', 'OTHER_MODIFICATIONS', 'VEHICLE_TRANSFER']),
  answers: z.record(z.unknown()).default({}),
}).strict()

const id = () => randomUUID()
const publicToken = () => randomBytes(32).toString('base64url')
const tokenHash = (value) => createHash('sha256').update(String(value)).digest('hex')
const SUSPENSION_PRIOR_AUTHORIZATION = 'suspension.prior_authorization'
const canonicalBudgetAnswers = (serviceCode, answers) => String(serviceCode).toUpperCase() === 'LOWERED_SUSPENSION' ? { ...answers, [SUSPENSION_PRIOR_AUTHORIZATION]: 'NO' } : answers
const persistedBudgetAnswers = (serviceCode, answers) => {
  if (String(serviceCode).toUpperCase() !== 'LOWERED_SUSPENSION') return answers
  const persisted = { ...answers }
  delete persisted[SUSPENSION_PRIOR_AUTHORIZATION]
  return persisted
}
const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const jsonParse = (value, fallback = null) => {
  if (value === null || value === undefined) return fallback
  if (typeof value !== 'string') return value
  try { return JSON.parse(value) } catch { return fallback }
}

async function loadPublishedBudgetService(pool, serviceCode, role) {
  const availability = role === 'PARTNER' ? 's.available_to_partner = 1' : role === 'ADMINISTRATOR' ? '1 = 1' : 's.available_to_client = 1'
  const [[service]] = await pool.execute(`SELECT s.id, s.code, s.name, s.slug, s.short_description, s.detailed_description, v.id AS version_id
    FROM services s JOIN service_versions v ON v.service_id = s.id
    WHERE s.code = ? AND s.is_active = 1 AND ${availability} AND v.status = 'PUBLISHED'
    ORDER BY v.version_number DESC LIMIT 1`, [serviceCode])
  if (!service) return null
  const visibility = role === 'PARTNER' ? 'sbi.visible_to_partner = 1' : role === 'ADMINISTRATOR' ? '1 = 1' : 'sbi.visible_to_client = 1'
  const [billing] = await pool.execute(`SELECT sbi.*, bi.code, bi.name, bi.description, bi.default_amount_cents, bi.amount_status, bi.charge_nature, bi.payment_mode, bi.status AS item_status
    FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id
    WHERE sbi.service_version_id = ? AND ${visibility} AND bi.status NOT IN ('INACTIVE', 'ARCHIVED')`, [service.version_id])
  const spec = HYBRID_SERVICES.find((item) => item.code === service.code)
  const commercialReady = !spec || isCommercialBillingReady(spec, billing, new Date(), role === 'PARTNER' ? 'partner' : 'client')
  if (!commercialReady && service.code !== 'OTHER_MODIFICATIONS') return null
  return { service, billing, commercialReady }
}

async function loadPublicVersion(pool, serviceCode, role = 'PUBLIC') {
  const published = await loadPublishedBudgetService(pool, serviceCode, role)
  if (!published) return null
  return { ...published, editor: await loadEditor(published.service.version_id) }
}

export function simulateBudgetService({ serviceCode, loaded, answers, modificationCatalog }) {
  if (serviceCode === 'OTHER_MODIFICATIONS') {
    const result = evaluateModifications({ answers, billingItems: loaded.billing, modificationCatalog })
    if (loaded.commercialReady === false) {
      result.commercial_available = false
      result.commercial_configuration_status = 'MISSING'
      result.total_cents = null
      result.items = []
      result.display_items = []
      result.missing_amount_items = []
      result.reasons = [...(result.reasons || []), 'A configuração comercial deste serviço ainda não está disponível.']
    }
    return { version: loaded.editor.version?.version_number || 1, result }
  }
  return simulateLoadedService({ ...loaded.editor, modificationCatalog }, { answers, fixtureContext: {} })
}

const exampleVehicle = { 'vehicle_target.plate': 'ABC1D23', 'vehicle_target.category': 'AUTOMOBILE', 'vehicle_target.state': 'SP' }
const earningsScenarios = [
  {
    serviceCode: 'ENGINE_REGISTRATION',
    evaluate: evaluateMotor,
    scenario: 'Automóvel em SP, motor equivalente com nota fiscal',
    answers: {
      ...exampleVehicle, 'vehicle_target.power_cv': 100, 'vehicle_target.engine_cc': 1600, 'vehicle_target.fuel': 'FLEX',
      'engine.has_invoice': 'YES', 'engine.identification_mode': 'MANUAL',
      'vehicle_donor.power_cv': 100, 'vehicle_donor.engine_cc': 1600, 'vehicle_donor.fuel': 'FLEX',
    },
  },
  {
    serviceCode: 'LOWERED_SUSPENSION',
    evaluate: evaluateSuspension,
    scenario: 'Automóvel em SP, rebaixamento fixo instalado com notas fiscais',
    answers: {
      ...exampleVehicle, 'suspension.change_type': 'LOWERING', 'suspension.type': 'FIXED', 'suspension.already_done': 'YES',
      'suspension.compliance': 'YES', 'suspension.parts_invoice': 'YES', 'suspension.installation_invoice': 'YES',
      'wheels.include': 'NO', 'modifications.include': 'NO',
    },
  },
  {
    serviceCode: 'OTHER_MODIFICATIONS',
    evaluate: evaluateModifications,
    scenario: 'Automóvel em SP, mudança de cor por pintura',
    answers: {
      ...exampleVehicle, 'modifications.additional': [{
        code: 'COLOR_CHANGE', description: 'Mudança de cor', compliance: 'YES',
        details: { change_type: 'PAINTING', current_color: 'BLACK', new_color: 'WHITE', predominant_change: 'YES', coverage: 'YES', already_done: 'NO', prior_authorization: 'YES' },
      }],
    },
  },
]
const commissionCharges = (result) => (result.items || []).map((item) => ({ amountCents: item.total_cents, chargeNature: item.charge_nature, isPublicFee: item.is_public_fee }))

async function loadEarningsExamples(pool) {
  const settings = await loadPartnerCommission(pool)
  if (!settings) return []
  const modificationCatalog = await loadActiveModificationCatalog(pool).catch((error) => error.code === 'ER_NO_SUCH_TABLE' ? [] : Promise.reject(error))
  const examples = []
  for (const { serviceCode, scenario, answers, evaluate } of earningsScenarios) {
    const publicVersion = await loadPublishedBudgetService(pool, serviceCode, 'PUBLIC')
    if (!publicVersion) continue
    const partnerVersion = await loadPublishedBudgetService(pool, serviceCode, 'PARTNER')
    for (const [mode, loaded] of [['affiliate', publicVersion], ['commercial', partnerVersion]]) {
      if (!loaded?.commercialReady) continue
      try {
        const result = evaluate({ answers: canonicalBudgetAnswers(serviceCode, answers), billingItems: loaded.billing, modificationCatalog })
        if (!result.commercial_available || !Number.isSafeInteger(result.total_cents)) continue
        const { commissionCents } = evaluateCommission(settings, commissionCharges(result))
        examples.push({ serviceCode, serviceName: loaded.service.name, mode, scenario, commissionCents })
      } catch (error) {
        if (!['INVALID_SIMULATION_INPUT', 'INVALID_SERVICE_CONFIGURATION', 'UNDEFINED_CHARGE_AMOUNT', 'COMMISSION_EXCEEDS_BALANCE'].includes(error.code || error.message)) throw error
      }
    }
  }
  return examples
}

async function loadBudgetSettings(pool) {
  const [[settings]] = await pool.execute('SELECT company_name, support_whatsapp, budget_validity_days, public_budget_enabled FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001'])
  if (!settings) throw Object.assign(new Error('APPLICATION_SETTINGS_MISSING'), { code: 'APPLICATION_SETTINGS_MISSING' })
  return { ...settings, budget_validity_days: Math.min(90, Math.max(1, Number(settings.budget_validity_days || 7))) }
}

function technicalStatus(result) {
  return result.commercial_available ? 'COMMERCIAL_READY' : 'ANALYSIS_REQUIRED'
}

export const hashBudgetToken = tokenHash
export const budgetTechnicalStatus = technicalStatus

function publicView(row) {
  const result = jsonParse(row.result_snapshot, {})
  return {
    id: row.id,
    commercialNumber: row.commercial_number,
    serviceCode: row.service_code,
    serviceName: row.service_name,
    issuedAt: row.issued_at,
    validUntil: row.valid_until,
    status: row.status,
    technicalStatus: row.technical_status,
    totalCents: row.total_cents,
    result,
  }
}

export { publicView as publicBudgetView }

function privateView(row, role) {
  const result = publicView(row)
  const input = jsonParse(row.input_snapshot, {})
  const pricing = jsonParse(row.pricing_snapshot, {})
  const commissionSnapshot = role === 'ADMINISTRATOR' || role === 'PARTNER' ? jsonParse(row.commission_snapshot, null) : null
  const grossCommercialCents = Number(row.total_cents || 0)
  const partnerHonorariaCents = Number(commissionSnapshot?.commissionCents || 0)
  return {
    ...result,
    source: row.source,
    vehiclePlate: row.vehicle_plate,
    vehicleCategory: input['vehicle_target.category'] || input['vehicle.category'] || input.vehicle_target?.category || input.vehicle?.category || input.veiculo?.categoria || undefined,
    vehicleModel: input['vehicle_target.make_model'] || input['vehicle_target.model'] || input['vehicle.make_model'] || input.vehicle_target?.make_model || input.vehicle_target?.model || input.veiculo?.marca_modelo || [input.veiculo?.marca, input.veiculo?.modelo].filter(Boolean).join(' / ') || undefined,
    clientUserId: row.client_user_id,
    partnerCompanyId: row.partner_company_id,
    partnerUserId: row.partner_user_id,
    revisedFromId: row.revised_from_id,
    inputSnapshot: input,
    pricingSnapshot: pricing,
    documentsSnapshot: jsonParse(row.documents_snapshot, []),
    observations: row.observations ? jsonParse(row.observations, row.observations) : [],
    commissionSnapshot: commissionSnapshot || undefined,
    partnerFinancial: role === 'ADMINISTRATOR' || role === 'PARTNER' ? { grossCommercialCents, partnerHonorariaCents, platformDueCents: Math.max(0, grossCommercialCents - partnerHonorariaCents), externallyRetainedCents: partnerHonorariaCents } : undefined,
    linkedOrder: ['ADMINISTRATOR', 'CLIENT', 'PARTNER'].includes(role) && row.order_id ? { id: row.order_id, commercialNumber: row.order_commercial_number, financialStatus: row.order_financial_status, operationalStatus: row.order_operational_status, contractingMode: row.order_contracting_mode, paymentMethod: row.order_payment_method, partnerFinancial: role === 'ADMINISTRATOR' || role === 'PARTNER' ? jsonParse(row.order_financial_snapshot, null) : undefined, partnerRemunerationStatus: role === 'ADMINISTRATOR' || role === 'PARTNER' ? row.order_partner_remuneration_status : undefined } : undefined,
  }
}

async function partnerCompanyId(pool, userId) {
  const [[row]] = await pool.execute('SELECT company_id FROM company_members WHERE user_id = ? LIMIT 1', [userId])
  return row?.company_id || null
}

async function representativeCommissionForPartner(pool, partnerCompanyId, serviceCode) {
  if (!partnerCompanyId) return null
  try {
    const [[link]] = await pool.execute("SELECT l.representative_user_id FROM representative_partner_links l JOIN users u ON u.id = l.representative_user_id AND u.role = 'REPRESENTATIVE' AND u.status = 'ACTIVE' WHERE l.partner_company_id = ? AND l.status = 'ACTIVE' ORDER BY l.started_at DESC LIMIT 1", [partnerCompanyId])
    if (!link) return null
    const [[specific]] = await pool.execute('SELECT amount_cents, enabled FROM representative_service_commissions WHERE representative_user_id = ? AND service_code = ? LIMIT 1', [link.representative_user_id, serviceCode])
    const [[profile]] = await pool.execute('SELECT commission_amount_cents, commission_enabled FROM representative_profiles WHERE user_id = ? LIMIT 1', [link.representative_user_id])
    const amount = specific ? Number(specific.amount_cents) : Number(profile?.commission_amount_cents || 7500)
    const enabled = specific ? Boolean(specific.enabled) : Boolean(profile?.commission_enabled)
    return { userId: link.representative_user_id, serviceCode, amountCents: Number.isSafeInteger(amount) && amount >= 0 ? amount : 0, enabled }
  } catch (error) { if (['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR'].includes(error.code)) return null; throw error }
}

async function representativeCommissionForUser(pool, representativeUserId, serviceCode) {
  if (!representativeUserId) return null
  try {
    const [[specific]] = await pool.execute('SELECT amount_cents, enabled FROM representative_service_commissions WHERE representative_user_id = ? AND service_code = ? LIMIT 1', [representativeUserId, serviceCode])
    const [[profile]] = await pool.execute('SELECT commission_amount_cents, commission_enabled FROM representative_profiles WHERE user_id = ? LIMIT 1', [representativeUserId])
    const amount = specific ? Number(specific.amount_cents) : Number(profile?.commission_amount_cents || 0)
    const enabled = specific ? Boolean(specific.enabled) : Boolean(profile?.commission_enabled)
    return { userId: representativeUserId, serviceCode, amountCents: Number.isSafeInteger(amount) && amount >= 0 ? amount : 0, enabled }
  } catch (error) { if (['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR'].includes(error.code)) return null; throw error }
}

async function assertBudgetActor(pool, user) {
  if (!user || user.status !== 'ACTIVE') throw Object.assign(new Error('ACCOUNT_NOT_ACTIVE'), { code: 'ACCOUNT_NOT_ACTIVE' })
  if (user.role === 'PARTNER') {
    const [[company]] = await pool.execute(`SELECT c.id, c.status
      FROM partner_companies c JOIN company_members cm ON cm.company_id = c.id
      WHERE cm.user_id = ? LIMIT 1`, [user.id])
    if (!company || company.status !== 'ACTIVE') throw Object.assign(new Error('PARTNER_COMPANY_NOT_ACTIVE'), { code: 'PARTNER_COMPANY_NOT_ACTIVE' })
    return company.id
  }
  return null
}

async function createBudget({ pool, serviceCode, answers, request, revisedFromId = null }) {
  const effectiveAnswers = canonicalBudgetAnswers(serviceCode, answers)
  const parsed = simulationRequestSchema.safeParse({ answers: effectiveAnswers, fixtureContext: {} })
  if (!parsed.success) throw Object.assign(new Error('INVALID_SIMULATION_INPUT'), { code: 'INVALID_SIMULATION_INPUT', details: parsed.error.issues })
  const loaded = await loadPublicVersion(pool, serviceCode, request.auth?.user?.role || 'PUBLIC')
  if (!loaded) throw Object.assign(new Error('SERVICE_NOT_AVAILABLE'), { code: 'SERVICE_NOT_AVAILABLE' })
  const modificationCatalog = await loadActiveModificationCatalog(pool).catch((error) => error.code === 'ER_NO_SUCH_TABLE' ? [] : Promise.reject(error))
  const simulation = simulateBudgetService({ serviceCode, loaded, answers: parsed.data.answers, modificationCatalog })
  const result = simulation.result
  const settings = await loadBudgetSettings(pool)
  if (!settings.public_budget_enabled && !request.auth?.user) throw Object.assign(new Error('PUBLIC_BUDGETS_DISABLED'), { code: 'PUBLIC_BUDGETS_DISABLED' })
  const rawToken = publicToken()
  const now = new Date()
  const validUntil = new Date(now.getTime() + settings.budget_validity_days * 86400000)
  const user = request.auth?.user || null
  const source = user?.role === 'PARTNER' ? 'PARTNER' : user?.role === 'ADMINISTRATOR' ? 'ADMIN' : 'PUBLIC'
  let companyId = user?.role === 'PARTNER' ? await partnerCompanyId(pool, user.id) : null
  let commercialOrigin = source === 'PARTNER' ? 'PARTNER_QUOTE' : 'DIRECT'
  let directRepresentative = null
  if (!companyId && (user?.role === 'CLIENT' || !user)) {
    const attribution = await currentReferralAttribution(pool, { visitorId: readReferralVisitor(request), clientUserId: user?.role === 'CLIENT' ? user.id : null }).catch((error) => error.code === 'ER_NO_SUCH_TABLE' ? null : Promise.reject(error))
    if (attribution) { companyId = attribution.partnerCompanyId; commercialOrigin = 'AFFILIATE_REFERRAL' }
    if (!companyId) {
      const directAttribution = await currentRepresentativeAttribution(pool, { visitorId: readReferralVisitor(request), clientUserId: user?.role === 'CLIENT' ? user.id : null }).catch((error) => error.code === 'ER_NO_SUCH_TABLE' ? null : Promise.reject(error))
      directRepresentative = directAttribution ? await representativeCommissionForUser(pool, directAttribution.representativeUserId, serviceCode) : null
    }
  }
  const representativeCommission = directRepresentative || await representativeCommissionForPartner(pool, companyId, serviceCode)
  let commissionSnapshot = await loadPartnerCommission(pool, companyId)
  const budgetId = id()
  const commercialNumber = await withTransaction(async (connection) => {
    const [[sequence]] = await connection.execute('SELECT next_number FROM budget_sequences WHERE id = 1 FOR UPDATE')
    if (!sequence) throw Object.assign(new Error('BUDGET_SEQUENCE_MISSING'), { code: 'BUDGET_SEQUENCE_MISSING' })
    const number = Number(sequence.next_number)
    await connection.execute('UPDATE budget_sequences SET next_number = next_number + 1, updated_at = UTC_TIMESTAMP() WHERE id = 1')
    const formatted = `DM-${now.getUTCFullYear()}-${String(number).padStart(6, '0')}`
    const pricing = { items: result.display_items || result.items || [], total_cents: result.total_cents, currency: 'BRL' }
    if (commissionSnapshot) {
      commissionSnapshot = buildCommissionSnapshot(commissionSnapshot, commissionCharges(result), { beneficiaryCompanyId: companyId, origin: commercialOrigin })
      commissionSnapshot.representative = representativeCommission && representativeCommission.enabled ? representativeCommission : null
    }
    await connection.execute(`INSERT INTO budgets
      (id, commercial_number, public_token_hash, service_id, service_version_id, service_code, service_name, source, client_user_id, partner_company_id, partner_user_id, issued_at, valid_until, status, technical_status, vehicle_plate, input_snapshot, result_snapshot, pricing_snapshot, commission_snapshot, documents_snapshot, observations, total_cents, rules_version, revised_from_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)` , [
      budgetId, formatted, tokenHash(rawToken), loaded.service.id, loaded.service.version_id, serviceCode, loaded.service.name, source,
      user?.role === 'CLIENT' ? user.id : null, companyId, user?.role === 'PARTNER' ? user.id : null, now, validUntil,
      result.commercial_available ? 'AVAILABLE' : 'ANALYSIS_REQUIRED', technicalStatus(result), answers['vehicle_target.plate'] ? String(answers['vehicle_target.plate']).slice(0, 16) : null,
      JSON.stringify(persistedBudgetAnswers(serviceCode, parsed.data.answers)), JSON.stringify({ ...result, fields: loaded.editor.fields }), JSON.stringify(pricing), JSON.stringify(commissionSnapshot), JSON.stringify(result.documents || []), JSON.stringify(result.reasons || []), result.total_cents, String(simulation.version || ''), revisedFromId,
    ])
    await connection.execute('INSERT INTO budget_public_tokens (id, budget_id, token_hash) VALUES (?, ?, ?)', [id(), budgetId, tokenHash(rawToken)])
    await writeAuditWithExecutor(connection, user?.id || null, 'BUDGET_CREATED', 'budget', budgetId, { source, serviceCode, commercialNumber: formatted, technicalStatus: technicalStatus(result) })
    return formatted
  })
  const budgetView = {
    id: budgetId, commercialNumber, publicToken: rawToken, serviceCode, serviceName: loaded.service.name, issuedAt: now, validUntil, status: result.commercial_available ? 'AVAILABLE' : 'ANALYSIS_REQUIRED', technicalStatus: technicalStatus(result), totalCents: result.total_cents,
  }
  if (user?.role === 'PARTNER' && commissionSnapshot) {
    const grossCents = Number(result.total_cents)
    const partnerHonorariaCents = Number(commissionSnapshot.commissionCents || 0)
    budgetView.partnerFinancial = { grossCommercialCents: grossCents, partnerHonorariaCents, platformDueCents: Math.max(0, grossCents - partnerHonorariaCents), externallyRetainedCents: partnerHonorariaCents }
  }
  return {
    budgetId, commercialNumber, publicToken: rawToken, validUntil,
    status: result.commercial_available ? 'AVAILABLE' : 'ANALYSIS_REQUIRED',
    result,
    manualContact: { manual_whatsapp: String(settings.support_whatsapp || '') },
    budget: budgetView,
  }
}

export { createBudget }

async function findByToken(pool, token) {
  const [[row]] = await pool.execute(`SELECT b.* FROM budgets b
    JOIN budget_public_tokens t ON t.budget_id = b.id
    WHERE t.token_hash = ? AND t.revoked_at IS NULL LIMIT 1`, [tokenHash(token)])
  return row || null
}

async function budgetListQuery(pool, user, query = {}, tableAlias = '') {
  const conditions = []
  const params = []
  const column = (name) => tableAlias ? `${tableAlias}.${name}` : name
  if (user.role === 'CLIENT') { conditions.push(`${column('client_user_id')} = ?`); params.push(user.id) }
  if (user.role === 'PARTNER') { const companyId = await partnerCompanyId(pool, user.id); if (!companyId) return null; conditions.push(`${column('partner_company_id')} = ?`); params.push(companyId) }
  const search = String(query.q || '').trim().slice(0, 80)
  if (search) { conditions.push(`(${column('commercial_number')} LIKE ? OR ${column('service_name')} LIKE ? OR ${column('vehicle_plate')} LIKE ?)`); params.push(`%${search}%`, `%${search}%`, `%${search}%`) }
  if (query.status && /^[A-Z_]{3,32}$/.test(String(query.status))) { conditions.push(`${column('status')} = ?`); params.push(String(query.status)) }
  if (query.serviceCode && /^[A-Z0-9_]{3,60}$/.test(String(query.serviceCode))) { conditions.push(`${column('service_code')} = ?`); params.push(String(query.serviceCode)) }
  const financialStatus = String(query.financialStatus || '').trim().toUpperCase()
  if (['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'CHARGEBACK', 'CANCELLED'].includes(financialStatus)) { conditions.push(`(o.financial_status = ? OR (o.id IS NULL AND ? = 'PENDING'))`); params.push(financialStatus, financialStatus) }
  const page = Math.min(1000, Math.max(1, Number.parseInt(String(query.page || '1'), 10) || 1))
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(String(query.pageSize || '25'), 10) || 25))
  return { where: conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '', params, page, pageSize }
}

async function listForUser(pool, user, query = {}) {
  const scope = await budgetListQuery(pool, user, query, 'b')
  if (!scope) return []
  const [rows] = await pool.execute(`SELECT b.*, o.id AS order_id, o.commercial_number AS order_commercial_number, o.financial_status AS order_financial_status, o.operational_status AS order_operational_status, o.contracting_mode AS order_contracting_mode, o.financial_snapshot AS order_financial_snapshot, o.partner_remuneration_status AS order_partner_remuneration_status, p.method AS order_payment_method FROM budgets b LEFT JOIN service_orders o ON o.budget_id = b.id LEFT JOIN order_payments p ON p.id = (SELECT p2.id FROM order_payments p2 WHERE p2.order_id = o.id ORDER BY p2.created_at DESC LIMIT 1)${scope.where} ORDER BY b.created_at DESC LIMIT ? OFFSET ?`, [...scope.params, scope.pageSize, (scope.page - 1) * scope.pageSize])
  return rows.map((row) => privateView(row, user.role))
}

async function countForUser(pool, user, query = {}) {
  const scope = await budgetListQuery(pool, user, query, 'b')
  if (!scope) return 0
  const [[row]] = await pool.execute(`SELECT COUNT(*) AS total FROM budgets b LEFT JOIN service_orders o ON o.budget_id = b.id${scope.where}`, scope.params)
  return Number(row?.total || 0)
}

async function adminBudgetList(pool, query = {}) {
  const conditions = []; const params = []; const search = String(query.q || '').trim().slice(0, 80)
  if (search) { conditions.push('(b.commercial_number LIKE ? OR b.service_name LIKE ? OR b.vehicle_plate LIKE ? OR u.name LIKE ? OR pc.trade_name LIKE ?)'); params.push(...Array(5).fill(`%${search}%`)) }
  if (query.status) { conditions.push('b.status = ?'); params.push(String(query.status).slice(0, 32)) }
  if (query.serviceCode) { conditions.push('b.service_code = ?'); params.push(String(query.serviceCode).slice(0, 60)) }
  if (query.financialStatus) { conditions.push('(o.financial_status = ? OR (o.id IS NULL AND ? = \'PENDING\'))'); params.push(String(query.financialStatus).slice(0, 32), String(query.financialStatus).slice(0, 32)) }
  const page = Math.min(1000, Math.max(1, Number.parseInt(String(query.page || '1'), 10) || 1)); const pageSize = Math.min(100, Math.max(1, Number.parseInt(String(query.pageSize || '25'), 10) || 25)); const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : ''
  const [rows] = await pool.execute(`SELECT b.*, o.id AS order_id, o.commercial_number AS order_commercial_number, o.financial_status AS order_financial_status, o.operational_status AS order_operational_status, p.method AS order_payment_method FROM budgets b LEFT JOIN service_orders o ON o.budget_id = b.id LEFT JOIN users u ON u.id = b.client_user_id LEFT JOIN partner_companies pc ON pc.id = b.partner_company_id LEFT JOIN order_payments p ON p.id = (SELECT p2.id FROM order_payments p2 WHERE p2.order_id = o.id ORDER BY p2.created_at DESC LIMIT 1)${where} ORDER BY b.created_at DESC LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize])
  const [[count]] = await pool.execute(`SELECT COUNT(*) AS total FROM budgets b LEFT JOIN service_orders o ON o.budget_id = b.id LEFT JOIN users u ON u.id = b.client_user_id LEFT JOIN partner_companies pc ON pc.id = b.partner_company_id${where}`, params)
  return { items: rows.map((row) => privateView(row, 'ADMINISTRATOR')), total: Number(count?.total || 0), page, pageSize }
}

async function findAuthorizedBudget(pool, user, budgetId) {
  await assertBudgetActor(pool, user)
  if (user.role === 'ADMINISTRATOR') {
    const [[row]] = await pool.execute('SELECT * FROM budgets WHERE id = ? LIMIT 1', [budgetId])
    return row || null
  }
  if (user.role === 'CLIENT') {
    const [[row]] = await pool.execute('SELECT * FROM budgets WHERE id = ? AND client_user_id = ? LIMIT 1', [budgetId, user.id])
    return row || null
  }
  const [[row]] = await pool.execute(`SELECT b.* FROM budgets b
    JOIN company_members cm ON cm.company_id = b.partner_company_id
    JOIN partner_companies pc ON pc.id = cm.company_id
    WHERE b.id = ? AND cm.user_id = ? AND pc.status = 'ACTIVE' LIMIT 1`, [budgetId, user.id])
  return row || null
}

export function createBudgetRouter({ databaseRequired }) {
  const router = express.Router()
  router.use(databaseRequired)
  router.get('/partner-earnings', asyncRoute(async (request, response) => {
    response.setHeader('Cache-Control', 'no-store')
    if (!(await consumeRateLimit(`public-partner-earnings:ip:${request.ip}`, 60, 900))) return response.status(429).json({ error: 'TOO_MANY_REQUESTS' })
    response.json({ examples: await loadEarningsExamples(getDatabasePool()) })
  }))
  const csrfWhenAuthenticated = (request, response, next) => request.auth ? requireCsrf(request, response, next) : next()
  router.post('/public', csrfWhenAuthenticated, asyncRoute(async (request, response) => {
    const parsed = publicBudgetSchema.safeParse(request.body || {})
    if (!parsed.success) return response.status(400).json({ error: 'INVALID_BUDGET_INPUT', details: parsed.error.issues })
    const ip = String(request.ip || request.socket?.remoteAddress || 'unknown').slice(0, 120)
    if (!(await consumeRateLimit(`public-budget:ip:${ip}`, 20, 900)) || !(await consumeRateLimit('public-budget:application', 1000, 86400))) return response.status(429).json({ error: 'PUBLIC_BUDGET_LIMIT_REACHED' })
    try {
      if (request.auth) await assertBudgetActor(getDatabasePool(), request.auth.user)
      return response.status(201).json(await createBudget({ pool: getDatabasePool(), ...parsed.data, request }))
    } catch (error) {
      if (['SERVICE_NOT_AVAILABLE', 'PUBLIC_BUDGETS_DISABLED'].includes(error.code)) return response.status(404).json({ error: error.code })
      if (['ACCOUNT_NOT_ACTIVE', 'PARTNER_COMPANY_NOT_ACTIVE'].includes(error.code)) return response.status(403).json({ error: error.code })
      if (error.code === 'INVALID_SIMULATION_INPUT') return response.status(422).json({ error: error.code, details: error.details })
      throw error
    }
  }))
  router.get('/public/:token', asyncRoute(async (request, response) => {
    if (!/^[A-Za-z0-9_-]{40,60}$/.test(request.params.token)) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    if (!(await consumeRateLimit(`budget-recovery:ip:${request.ip}`, 30, 900))) return response.status(429).json({ error: 'TOO_MANY_REQUESTS' })
    const row = await findByToken(getDatabasePool(), request.params.token)
    if (!row || row.revoked_at || row.cancelled_at) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    if (new Date(row.valid_until).getTime() < Date.now() && ['AVAILABLE', 'ANALYSIS_REQUIRED'].includes(row.status)) {
      await getDatabasePool().execute("UPDATE budgets SET status = 'EXPIRED', updated_at = UTC_TIMESTAMP() WHERE id = ? AND status IN ('AVAILABLE', 'ANALYSIS_REQUIRED')", [row.id])
      return response.status(410).json({ error: 'BUDGET_EXPIRED' })
    }
    const settings = await loadBudgetSettings(getDatabasePool())
    response.json({ budget: publicView(row), manualContact: { manual_whatsapp: String(settings.support_whatsapp || '') } })
  }))
  router.get('/pending/:token', requireAuth, asyncRoute(async (request, response) => {
    if (request.auth.user.role !== 'CLIENT' || request.auth.user.status !== 'ACTIVE') return response.status(403).json({ error: 'CLIENT_ACCOUNT_REQUIRED' })
    if (!/^[A-Za-z0-9_-]{40,60}$/.test(request.params.token)) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    const row = await findByToken(getDatabasePool(), request.params.token)
    if (!row || row.revoked_at || row.cancelled_at) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    if (new Date(row.valid_until).getTime() < Date.now() || row.status === 'EXPIRED') return response.status(410).json({ error: 'BUDGET_EXPIRED' })
    if (!['AVAILABLE', 'ANALYSIS_REQUIRED'].includes(row.status)) return response.status(409).json({ error: 'BUDGET_NOT_CLAIMABLE' })
    if (row.client_user_id && row.client_user_id !== request.auth.user.id) return response.status(409).json({ error: 'BUDGET_ALREADY_CLAIMED' })
    response.json({ budget: publicView(row), alreadyClaimed: row.client_user_id === request.auth.user.id })
  }))
  router.post('/:token/claim', requireAuth, requireCsrf, asyncRoute(async (request, response) => {
    if (request.auth.user.role !== 'CLIENT') return response.status(403).json({ error: 'CLIENT_ACCOUNT_REQUIRED' })
    if (request.auth.user.status !== 'ACTIVE') return response.status(403).json({ error: 'ACCOUNT_NOT_ACTIVE' })
    if (request.body?.confirm !== true) return response.status(400).json({ error: 'BUDGET_CLAIM_CONFIRMATION_REQUIRED' })
    const result = await withTransaction(async (connection) => {
      const [[row]] = await connection.execute(`SELECT b.* FROM budgets b
        JOIN budget_public_tokens t ON t.budget_id = b.id
        WHERE t.token_hash = ? AND t.revoked_at IS NULL LIMIT 1 FOR UPDATE`, [tokenHash(request.params.token)])
      if (!row || row.revoked_at || row.cancelled_at) return { status: 404, body: { error: 'BUDGET_NOT_FOUND' } }
      if (new Date(row.valid_until).getTime() < Date.now() || row.status === 'EXPIRED') return { status: 410, body: { error: 'BUDGET_EXPIRED' } }
      if (!['AVAILABLE', 'ANALYSIS_REQUIRED'].includes(row.status)) return { status: 409, body: { error: 'BUDGET_NOT_CLAIMABLE' } }
      if (row.client_user_id && row.client_user_id !== request.auth.user.id) return { status: 409, body: { error: 'BUDGET_ALREADY_CLAIMED' } }
      if (row.client_user_id === request.auth.user.id) return { status: 200, body: { status: 'claimed', budgetId: row.id } }
      const [updated] = await connection.execute('UPDATE budgets SET client_user_id = ?, updated_at = UTC_TIMESTAMP() WHERE id = ? AND client_user_id IS NULL', [request.auth.user.id, row.id])
      if (updated.affectedRows !== 1) return { status: 409, body: { error: 'BUDGET_ALREADY_CLAIMED' } }
      await writeAuditWithExecutor(connection, request.auth.user.id, 'BUDGET_CLAIMED', 'budget', row.id, {})
      return { status: 200, body: { status: 'claimed', budgetId: row.id } }
    })
    response.status(result.status).json(result.body)
  }))
  router.get('/', requireAuth, asyncRoute(async (request, response) => {
    await assertBudgetActor(getDatabasePool(), request.auth.user)
    if (request.auth.user.role === 'ADMINISTRATOR') return response.json(await adminBudgetList(getDatabasePool(), request.query))
    const items = await listForUser(getDatabasePool(), request.auth.user, request.query)
    const total = await countForUser(getDatabasePool(), request.auth.user, request.query)
    const page = Math.min(1000, Math.max(1, Number.parseInt(String(request.query.page || '1'), 10) || 1))
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(String(request.query.pageSize || '25'), 10) || 25))
    response.json({ items, total, page, pageSize })
  }))
  router.get('/id/:id', requireAuth, asyncRoute(async (request, response) => {
    const item = await findAuthorizedBudget(getDatabasePool(), request.auth.user, request.params.id)
    if (!item) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    response.json({ budget: privateView(item, request.auth.user.role) })
  }))
  router.post('/id/:id/share', requireAuth, requireCsrf, asyncRoute(async (request, response) => {
    const authorized = await findAuthorizedBudget(getDatabasePool(), request.auth.user, request.params.id)
    if (!authorized) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    const rawToken = publicToken()
    const pool = getDatabasePool()
    const [result] = await pool.execute('INSERT INTO budget_public_tokens (id, budget_id, token_hash) SELECT ?, id, ? FROM budgets WHERE id = ? AND revoked_at IS NULL AND cancelled_at IS NULL', [id(), tokenHash(rawToken), request.params.id])
    if (result.affectedRows !== 1) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    await pool.execute('UPDATE budgets SET updated_at = UTC_TIMESTAMP() WHERE id = ?', [request.params.id])
    await writeAudit(request.auth.user.id, 'BUDGET_LINK_SHARED', 'budget', request.params.id, {})
    response.json({ recoveryUrl: `/orcamento/recuperar/${encodeURIComponent(rawToken)}` })
  }))
  router.post('/id/:id/revoke-links', requireRole('ADMINISTRATOR', 'PARTNER'), requireCsrf, asyncRoute(async (request, response) => {
    const authorized = await findAuthorizedBudget(getDatabasePool(), request.auth.user, request.params.id)
    if (!authorized) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    const [result] = await getDatabasePool().execute('UPDATE budget_public_tokens SET revoked_at = UTC_TIMESTAMP() WHERE budget_id = ? AND revoked_at IS NULL', [request.params.id])
    await writeAudit(request.auth.user.id, 'BUDGET_LINKS_REVOKED', 'budget', request.params.id, { revokedCount: result.affectedRows || 0 })
    response.json({ status: 'revoked', revokedCount: result.affectedRows || 0 })
  }))
  router.post('/id/:id/revise', requireRole('ADMINISTRATOR', 'PARTNER'), requireCsrf, asyncRoute(async (request, response) => {
    const original = await findAuthorizedBudget(getDatabasePool(), request.auth.user, request.params.id)
    if (!original) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    const answers = request.body?.answers && typeof request.body.answers === 'object' ? request.body.answers : jsonParse(original.input_snapshot, {})
    try { response.status(201).json(await createBudget({ pool: getDatabasePool(), serviceCode: original.service_code, answers, request, revisedFromId: original.id })) } catch (error) { if (error.code === 'INVALID_SIMULATION_INPUT') return response.status(422).json({ error: error.code, details: error.details }); throw error }
  }))
  router.post('/id/:id/cancel', requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const authorized = await findAuthorizedBudget(getDatabasePool(), request.auth.user, request.params.id)
    if (!authorized) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    const pool = getDatabasePool()
    const [result] = await pool.execute("UPDATE budgets SET status = 'CANCELLED', cancelled_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP() WHERE id = ? AND status NOT IN ('CANCELLED', 'CONVERTED')", [request.params.id])
    if (!result.affectedRows) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    await pool.execute('UPDATE budget_public_tokens SET revoked_at = UTC_TIMESTAMP() WHERE budget_id = ? AND revoked_at IS NULL', [request.params.id])
    await writeAudit(request.auth.user.id, 'BUDGET_CANCELLED', 'budget', request.params.id, {})
    response.json({ status: 'cancelled' })
  }))
  return router
}
