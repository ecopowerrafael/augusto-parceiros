import express from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { getDatabasePool, withTransaction } from './database.js'
import { requireAuth, requireCsrf, requireRole, writeAuditWithExecutor } from './auth.js'
import { buildMercadoPagoOrderPayload, resolveMercadoPagoAccessToken, verifyMercadoPagoSignature } from './integrations/mercado-pago.js'
import { resolveIntegrationCredential } from './integrations/credentials.js'

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const contractSchema = z.object({ acceptTerms: z.literal(true), idempotencyKey: z.string().min(16).max(180).optional() }).strict()
const paymentSchema = z.object({ method: z.enum(['PIX', 'CARD']), idempotencyKey: z.string().min(16).max(180) }).strict()

function orderView(row) {
  return { id: row.id, commercialNumber: row.commercial_number, budgetId: row.budget_id, serviceCode: row.service_code, serviceName: row.service_name, vehiclePlate: row.vehicle_plate, totalCents: Number(row.total_cents), operationalStatus: row.operational_status, financialStatus: row.financial_status, acceptedAt: row.accepted_at, createdAt: row.created_at }
}

async function createFromBudget({ budgetId, user }) {
  return withTransaction(async (connection) => {
    const [[budget]] = await connection.execute(`SELECT b.*, s.is_active, s.available_to_client
      FROM budgets b JOIN services s ON s.code = b.service_code WHERE b.id = ? FOR UPDATE`, [budgetId])
    if (!budget) throw Object.assign(new Error('BUDGET_NOT_FOUND'), { code: 'BUDGET_NOT_FOUND' })
    if (budget.client_user_id !== user.id) throw Object.assign(new Error('BUDGET_NOT_FOUND'), { code: 'BUDGET_NOT_FOUND' })
    if (budget.status !== 'AVAILABLE') throw Object.assign(new Error('BUDGET_NOT_CONTRACTABLE'), { code: 'BUDGET_NOT_CONTRACTABLE' })
    if (!budget.is_active || !budget.available_to_client) throw Object.assign(new Error('SERVICE_NOT_AVAILABLE'), { code: 'SERVICE_NOT_AVAILABLE' })
    if (new Date(budget.valid_until).getTime() < Date.now()) throw Object.assign(new Error('BUDGET_EXPIRED'), { code: 'BUDGET_EXPIRED' })
    const [[existing]] = await connection.execute('SELECT * FROM service_orders WHERE budget_id = ? LIMIT 1', [budgetId])
    if (existing) return { order: orderView(existing), reused: true }
    const [[sequence]] = await connection.execute('SELECT next_number FROM order_sequences WHERE id = 1 FOR UPDATE')
    if (!sequence) throw Object.assign(new Error('ORDER_SEQUENCE_MISSING'), { code: 'ORDER_SEQUENCE_MISSING' })
    const orderId = randomUUID(); const number = Number(sequence.next_number); const year = new Date().getUTCFullYear(); const commercialNumber = `OS-${year}-${String(number).padStart(6, '0')}`
    await connection.execute('UPDATE order_sequences SET next_number = next_number + 1, updated_at = UTC_TIMESTAMP() WHERE id = 1')
    await connection.execute(`INSERT INTO service_orders (id, commercial_number, budget_id, client_user_id, partner_company_id, partner_user_id, service_code, service_name, vehicle_plate, technical_snapshot, pricing_snapshot, commission_snapshot, total_cents, operational_status, financial_status, terms_version, accepted_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'AWAITING_PAYMENT', 'PENDING', '2026-11-30', UTC_TIMESTAMP())`, [orderId, commercialNumber, budget.id, user.id, budget.partner_company_id, budget.partner_user_id, budget.service_code, budget.service_name, budget.vehicle_plate, budget.result_snapshot, budget.pricing_snapshot, budget.commission_snapshot, budget.total_cents])
    await connection.execute("UPDATE budgets SET status = 'CONVERTED', converted_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP() WHERE id = ? AND status = 'AVAILABLE'", [budget.id])
    await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, ?, ?)', [randomUUID(), orderId, 'ORDER_CREATED', user.id, JSON.stringify({ budgetId: budget.id })])
    await writeAuditWithExecutor(connection, user.id, 'ORDER_CREATED', 'service_order', orderId, { budgetId: budget.id, commercialNumber })
    const [[created]] = await connection.execute('SELECT * FROM service_orders WHERE id = ?', [orderId])
    return { order: orderView(created), reused: false }
  })
}

export function createOrderRouter({ databaseRequired }) {
  const router = express.Router()
  router.use(databaseRequired)
  router.post('/from-budget/:budgetId', requireAuth, requireCsrf, asyncRoute(async (request, response) => {
    if (request.auth.user.role !== 'CLIENT' || request.auth.user.status !== 'ACTIVE') return response.status(403).json({ error: 'CLIENT_ACCOUNT_REQUIRED' })
    const parsed = contractSchema.safeParse(request.body || {})
    if (!parsed.success) return response.status(400).json({ error: 'TERMS_CONFIRMATION_REQUIRED' })
    try { return response.status(201).json(await createFromBudget({ budgetId: request.params.budgetId, user: request.auth.user })) } catch (error) {
      if (['BUDGET_NOT_FOUND', 'SERVICE_NOT_AVAILABLE'].includes(error.code)) return response.status(404).json({ error: error.code })
      if (['BUDGET_NOT_CONTRACTABLE', 'BUDGET_EXPIRED'].includes(error.code)) return response.status(409).json({ error: error.code })
      throw error
    }
  }))
  router.get('/admin/list', requireAuth, requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
    const page = Math.min(1000, Math.max(1, Number.parseInt(String(request.query.page || '1'), 10) || 1)); const pageSize = Math.min(100, Math.max(1, Number.parseInt(String(request.query.pageSize || '25'), 10) || 25)); const q = String(request.query.q || '').trim().slice(0, 80); const params = []; const filters = []
    if (q) { filters.push('(o.commercial_number LIKE ? OR o.service_name LIKE ? OR o.vehicle_plate LIKE ? OR u.name LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`) }
    if (request.query.financialStatus) { filters.push('o.financial_status = ?'); params.push(String(request.query.financialStatus).slice(0, 32)) }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : ''; const [items] = await getDatabasePool().execute(`SELECT o.id, o.commercial_number, o.service_name, o.vehicle_plate, o.total_cents, o.operational_status, o.financial_status, o.created_at, u.name AS client_name FROM service_orders o LEFT JOIN users u ON u.id = o.client_user_id ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]); const [[count]] = await getDatabasePool().execute(`SELECT COUNT(*) AS total FROM service_orders o LEFT JOIN users u ON u.id = o.client_user_id ${where}`, params); response.json({ items, total: Number(count?.total || 0), page, pageSize })
  }))
  router.get('/:id', requireAuth, asyncRoute(async (request, response) => {
    const scope = request.auth.user.role === 'ADMINISTRATOR' ? 'id = ?' : 'id = ? AND client_user_id = ?'; const params = request.auth.user.role === 'ADMINISTRATOR' ? [request.params.id] : [request.params.id, request.auth.user.id]; const [[row]] = await getDatabasePool().execute(`SELECT * FROM service_orders WHERE ${scope} LIMIT 1`, params)
    if (!row) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    response.json({ order: orderView(row) })
  }))
  router.post('/:id/payment', requireAuth, requireCsrf, asyncRoute(async (request, response) => {
    const parsed = paymentSchema.safeParse(request.body || {})
    if (!parsed.success) return response.status(400).json({ error: 'INVALID_PAYMENT_REQUEST' })
    const [[order]] = await getDatabasePool().execute('SELECT * FROM service_orders WHERE id = ? AND client_user_id = ? LIMIT 1', [request.params.id, request.auth.user.id])
    if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    const pool = getDatabasePool(); const [[existing]] = await pool.execute('SELECT * FROM order_payments WHERE provider = ? AND environment = ? AND idempotency_key = ? LIMIT 1', ['MERCADO_PAGO', 'TEST', parsed.data.idempotencyKey])
    if (existing) return response.json({ payment: existing, reused: true })
    const paymentId = randomUUID()
    await pool.execute('INSERT INTO order_payments (id, order_id, environment, method, idempotency_key, amount_cents) VALUES (?, ?, ?, ?, ?, ?)', [paymentId, order.id, 'TEST', parsed.data.method, parsed.data.idempotencyKey, order.total_cents])
    const [[payment]] = await pool.execute('SELECT * FROM order_payments WHERE id = ?', [paymentId])
    const token = await resolveMercadoPagoAccessToken({ pool, environment: 'TEST' }).catch(() => null)
    if (!token) return response.status(202).json({ payment: { id: payment?.id, status: 'PENDING', method: parsed.data.method }, message: 'Pagamento online ainda não habilitado.' })
    void buildMercadoPagoOrderPayload
    response.status(202).json({ payment: payment || { status: 'PENDING' }, message: 'Pagamento criado em ambiente de teste.' })
  }))
  router.post('/webhooks/mercado-pago', asyncRoute(async (request, response) => {
    const signature = request.header('x-signature'); const requestId = request.header('x-request-id'); const dataId = request.body?.data?.id
    const secret = await resolveIntegrationCredential('MERCADO_PAGO_WEBHOOK_SECRET_TEST', { pool: getDatabasePool() }).catch(() => null)
    if (!secret || !verifyMercadoPagoSignature({ signature, requestId, dataId, secret })) return response.status(401).json({ error: 'INVALID_WEBHOOK_SIGNATURE' })
    const eventId = String(request.body?.id || dataId || '').slice(0, 180); if (!eventId) return response.status(400).json({ error: 'INVALID_WEBHOOK_EVENT' })
    await getDatabasePool().execute(`INSERT IGNORE INTO payment_events (id, provider, environment, external_event_id, external_order_id, event_type, status, status_detail, payload_snapshot)
      VALUES (?, 'MERCADO_PAGO', 'TEST', ?, ?, ?, ?, ?, ?)`, [randomUUID(), eventId, String(dataId || '').slice(0, 120) || null, String(request.body?.type || request.body?.action || 'ORDER_UPDATED').slice(0, 64), null, null, JSON.stringify({ id: request.body?.id, action: request.body?.action, data: request.body?.data })])
    response.status(202).json({ received: true })
  }))
  return router
}

