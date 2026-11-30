import express from 'express'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { z } from 'zod'
import { getDatabasePool, withTransaction } from './database.js'
import { consumeRateLimit, requireAuth, requireCsrf, requireRole, writeAuditWithExecutor } from './auth.js'
import { loadActiveModificationCatalog, loadEditor, simulateLoadedService } from './services.js'
import { HYBRID_SERVICES, isCommercialBillingReady } from './commercial-config.js'
import { simulationRequestSchema } from './service-config.js'

const publicBudgetSchema = z.object({
  serviceCode: z.enum(['ENGINE_REGISTRATION', 'LOWERED_SUSPENSION', 'OTHER_MODIFICATIONS']),
  answers: z.record(z.unknown()).default({}),
}).strict()

const id = () => randomUUID()
const publicToken = () => randomBytes(32).toString('base64url')
const tokenHash = (value) => createHash('sha256').update(String(value)).digest('hex')
const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const jsonParse = (value, fallback = null) => {
  if (value === null || value === undefined) return fallback
  if (typeof value !== 'string') return value
  try { return JSON.parse(value) } catch { return fallback }
}

async function loadPublicVersion(pool, serviceCode, role = 'PUBLIC') {
  const availability = role === 'PUBLIC' ? 's.available_to_client = 1' : role === 'PARTNER' ? 's.available_to_partner = 1' : '1 = 1'
  const [[service]] = await pool.execute(`SELECT s.id, s.code, s.name, s.slug, s.short_description, s.detailed_description, v.id AS version_id
    FROM services s JOIN service_versions v ON v.service_id = s.id
    WHERE s.code = ? AND s.is_active = 1 AND ${availability} AND v.status = 'PUBLISHED'
    ORDER BY v.version_number DESC LIMIT 1`, [serviceCode])
  if (!service) return null
  const [billing] = await pool.execute(`SELECT sbi.amount_override_cents, sbi.include_in_total, sbi.visible_to_client, bi.code, bi.default_amount_cents, bi.amount_status, bi.charge_nature, bi.payment_mode, bi.valid_from, bi.valid_until, bi.status AS item_status
    FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id
    WHERE sbi.service_version_id = ? AND sbi.visible_to_client = 1 AND bi.status NOT IN ('INACTIVE', 'ARCHIVED')`, [service.version_id])
  const spec = HYBRID_SERVICES.find((item) => item.code === service.code)
  if (spec && !isCommercialBillingReady(spec, billing, new Date(), role === 'PARTNER' ? 'partner' : 'client')) return null
  const editor = await loadEditor(service.version_id)
  return { service, editor }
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
  return {
    ...result,
    source: row.source,
    vehiclePlate: row.vehicle_plate,
    clientUserId: row.client_user_id,
    partnerCompanyId: row.partner_company_id,
    partnerUserId: row.partner_user_id,
    revisedFromId: row.revised_from_id,
    inputSnapshot: input,
    pricingSnapshot: pricing,
    documentsSnapshot: jsonParse(row.documents_snapshot, []),
    observations: row.observations ? jsonParse(row.observations, row.observations) : [],
    commissionSnapshot: role === 'ADMINISTRATOR' || role === 'PARTNER' ? jsonParse(row.commission_snapshot, null) : undefined,
  }
}

async function partnerCompanyId(pool, userId) {
  const [[row]] = await pool.execute('SELECT company_id FROM company_members WHERE user_id = ? LIMIT 1', [userId])
  return row?.company_id || null
}

async function createBudget({ pool, serviceCode, answers, request, revisedFromId = null }) {
  const parsed = simulationRequestSchema.safeParse({ answers, fixtureContext: {} })
  if (!parsed.success) throw Object.assign(new Error('INVALID_SIMULATION_INPUT'), { code: 'INVALID_SIMULATION_INPUT', details: parsed.error.issues })
  const loaded = await loadPublicVersion(pool, serviceCode, request.auth?.user?.role || 'PUBLIC')
  if (!loaded) throw Object.assign(new Error('SERVICE_NOT_AVAILABLE'), { code: 'SERVICE_NOT_AVAILABLE' })
  const modificationCatalog = await loadActiveModificationCatalog(pool).catch((error) => error.code === 'ER_NO_SUCH_TABLE' ? [] : Promise.reject(error))
  const simulation = simulateLoadedService({ ...loaded.editor, modificationCatalog }, parsed.data)
  const result = simulation.result
  const settings = await loadBudgetSettings(pool)
  if (!settings.public_budget_enabled) throw Object.assign(new Error('PUBLIC_BUDGETS_DISABLED'), { code: 'PUBLIC_BUDGETS_DISABLED' })
  const rawToken = publicToken()
  const now = new Date()
  const validUntil = new Date(now.getTime() + settings.budget_validity_days * 86400000)
  const user = request.auth?.user || null
  const source = user?.role === 'PARTNER' ? 'PARTNER' : user?.role === 'ADMINISTRATOR' ? 'ADMIN' : 'PUBLIC'
  const companyId = user?.role === 'PARTNER' ? await partnerCompanyId(pool, user.id) : null
  let commissionSnapshot = null
  try {
    const [[globalCommission]] = await pool.execute('SELECT default_model AS model, default_percentage AS percentage, default_fixed_amount_cents AS fixedAmountCents, honorarium_only FROM commission_settings WHERE id = ? LIMIT 1', ['45000000-0000-4000-8000-000000000001'])
    commissionSnapshot = globalCommission || null
    if (companyId) { const [[override]] = await pool.execute('SELECT model, percentage, fixed_amount_cents AS fixedAmountCents, honorarium_only FROM partner_commission_overrides WHERE partner_company_id = ? LIMIT 1', [companyId]); if (override?.model) commissionSnapshot = override }
  } catch (error) { if (!['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR'].includes(error.code)) throw error }
  const budgetId = id()
  const commercialNumber = await withTransaction(async (connection) => {
    const [[sequence]] = await connection.execute('SELECT next_number FROM budget_sequences WHERE id = 1 FOR UPDATE')
    if (!sequence) throw Object.assign(new Error('BUDGET_SEQUENCE_MISSING'), { code: 'BUDGET_SEQUENCE_MISSING' })
    const number = Number(sequence.next_number)
    await connection.execute('UPDATE budget_sequences SET next_number = next_number + 1, updated_at = UTC_TIMESTAMP() WHERE id = 1')
    const formatted = `DM-${now.getUTCFullYear()}-${String(number).padStart(6, '0')}`
    const pricing = { items: result.display_items || result.items || [], total_cents: result.total_cents, currency: 'BRL' }
    await connection.execute(`INSERT INTO budgets
      (id, commercial_number, public_token_hash, service_id, service_version_id, service_code, service_name, source, client_user_id, partner_company_id, partner_user_id, issued_at, valid_until, status, technical_status, vehicle_plate, input_snapshot, result_snapshot, pricing_snapshot, commission_snapshot, documents_snapshot, observations, total_cents, rules_version, revised_from_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)` , [
      budgetId, formatted, tokenHash(rawToken), loaded.service.id, loaded.service.version_id, serviceCode, loaded.service.name, source,
      user?.role === 'CLIENT' ? user.id : null, companyId, user?.role === 'PARTNER' ? user.id : null, now, validUntil,
      result.commercial_available ? 'AVAILABLE' : 'ANALYSIS_REQUIRED', technicalStatus(result), answers['vehicle_target.plate'] ? String(answers['vehicle_target.plate']).slice(0, 16) : null,
      JSON.stringify(parsed.data.answers), JSON.stringify({ ...result, fields: loaded.editor.fields }), JSON.stringify(pricing), JSON.stringify(commissionSnapshot), JSON.stringify(result.documents || []), JSON.stringify(result.reasons || []), result.total_cents, String(simulation.version || ''), revisedFromId,
    ])
    await writeAuditWithExecutor(connection, user?.id || null, 'BUDGET_CREATED', 'budget', budgetId, { source, serviceCode, commercialNumber: formatted, technicalStatus: technicalStatus(result) })
    return formatted
  })
  return {
    budgetId, commercialNumber, publicToken: rawToken, validUntil,
    status: result.commercial_available ? 'AVAILABLE' : 'ANALYSIS_REQUIRED',
    result,
    budget: { id: budgetId, commercialNumber, serviceCode, serviceName: loaded.service.name, issuedAt: now, validUntil, status: result.commercial_available ? 'AVAILABLE' : 'ANALYSIS_REQUIRED', technicalStatus: technicalStatus(result), totalCents: result.total_cents },
  }
}

export { createBudget }

async function findByToken(pool, token) {
  const [[row]] = await pool.execute('SELECT * FROM budgets WHERE public_token_hash = ? LIMIT 1', [tokenHash(token)])
  return row || null
}

async function listForUser(pool, user) {
  if (user.role === 'ADMINISTRATOR') {
    const [rows] = await pool.execute('SELECT * FROM budgets ORDER BY created_at DESC LIMIT 200')
    return rows.map((row) => privateView(row, user.role))
  }
  if (user.role === 'CLIENT') {
    const [rows] = await pool.execute('SELECT * FROM budgets WHERE client_user_id = ? ORDER BY created_at DESC LIMIT 200', [user.id])
    return rows.map((row) => privateView(row, user.role))
  }
  const companyId = await partnerCompanyId(pool, user.id)
  if (!companyId) return []
  const [rows] = await pool.execute('SELECT * FROM budgets WHERE partner_company_id = ? ORDER BY created_at DESC LIMIT 200', [companyId])
  return rows.map((row) => privateView(row, user.role))
}

export function createBudgetRouter({ databaseRequired }) {
  const router = express.Router()
  router.use(databaseRequired)
  const csrfWhenAuthenticated = (request, response, next) => request.auth ? requireCsrf(request, response, next) : next()
  router.post('/public', csrfWhenAuthenticated, asyncRoute(async (request, response) => {
    const parsed = publicBudgetSchema.safeParse(request.body || {})
    if (!parsed.success) return response.status(400).json({ error: 'INVALID_BUDGET_INPUT', details: parsed.error.issues })
    const ip = String(request.ip || request.socket?.remoteAddress || 'unknown').slice(0, 120)
    if (!(await consumeRateLimit(`public-budget:ip:${ip}`, 20, 900)) || !(await consumeRateLimit('public-budget:application', 1000, 86400))) return response.status(429).json({ error: 'PUBLIC_BUDGET_LIMIT_REACHED' })
    try { return response.status(201).json(await createBudget({ pool: getDatabasePool(), ...parsed.data, request })) } catch (error) { if (['SERVICE_NOT_AVAILABLE', 'PUBLIC_BUDGETS_DISABLED'].includes(error.code)) return response.status(404).json({ error: error.code }); if (error.code === 'INVALID_SIMULATION_INPUT') return response.status(422).json({ error: error.code, details: error.details }); throw error }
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
    response.json({ budget: publicView(row) })
  }))
  router.post('/:token/claim', requireAuth, requireCsrf, asyncRoute(async (request, response) => {
    const row = await findByToken(getDatabasePool(), request.params.token)
    if (!row || row.revoked_at || row.cancelled_at) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    if (row.client_user_id && row.client_user_id !== request.auth.user.id) return response.status(409).json({ error: 'BUDGET_ALREADY_CLAIMED' })
    if (request.auth.user.role !== 'CLIENT') return response.status(403).json({ error: 'CLIENT_ACCOUNT_REQUIRED' })
    await getDatabasePool().execute('UPDATE budgets SET client_user_id = ?, updated_at = UTC_TIMESTAMP() WHERE id = ? AND (client_user_id IS NULL OR client_user_id = ?)', [request.auth.user.id, row.id, request.auth.user.id])
    response.json({ status: 'claimed', budgetId: row.id })
  }))
  router.get('/', requireAuth, asyncRoute(async (request, response) => response.json({ items: await listForUser(getDatabasePool(), request.auth.user) })))
  router.get('/id/:id', requireAuth, asyncRoute(async (request, response) => {
    const items = await listForUser(getDatabasePool(), request.auth.user)
    const item = items.find((candidate) => candidate.id === request.params.id)
    if (!item) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    response.json({ budget: item })
  }))
  router.post('/id/:id/share', requireAuth, requireCsrf, asyncRoute(async (request, response) => {
    const items = await listForUser(getDatabasePool(), request.auth.user)
    if (!items.some((candidate) => candidate.id === request.params.id)) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    const rawToken = publicToken()
    const [result] = await getDatabasePool().execute('UPDATE budgets SET public_token_hash = ?, updated_at = UTC_TIMESTAMP() WHERE id = ? AND revoked_at IS NULL AND cancelled_at IS NULL', [tokenHash(rawToken), request.params.id])
    if (!result.affectedRows) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    response.json({ recoveryUrl: `/orcamento/recuperar/${encodeURIComponent(rawToken)}` })
  }))
  router.post('/id/:id/revise', requireRole('ADMINISTRATOR', 'PARTNER'), requireCsrf, asyncRoute(async (request, response) => {
    const visible = await listForUser(getDatabasePool(), request.auth.user)
    if (!visible.some((candidate) => candidate.id === request.params.id)) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    const [[original]] = await getDatabasePool().execute('SELECT service_code, input_snapshot FROM budgets WHERE id = ? LIMIT 1', [request.params.id])
    if (!original) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    const answers = request.body?.answers && typeof request.body.answers === 'object' ? request.body.answers : jsonParse(original.input_snapshot, {})
    try { response.status(201).json(await createBudget({ pool: getDatabasePool(), serviceCode: original.service_code, answers, request, revisedFromId: original.id })) } catch (error) { if (error.code === 'INVALID_SIMULATION_INPUT') return response.status(422).json({ error: error.code, details: error.details }); throw error }
  }))
  router.post('/id/:id/cancel', requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const [result] = await getDatabasePool().execute("UPDATE budgets SET status = 'CANCELLED', cancelled_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP() WHERE id = ? AND status NOT IN ('CANCELLED', 'CONVERTED')", [request.params.id])
    if (!result.affectedRows) return response.status(404).json({ error: 'BUDGET_NOT_FOUND' })
    response.json({ status: 'cancelled' })
  }))
  return router
}
