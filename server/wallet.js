import { randomUUID } from 'node:crypto'
import process from 'node:process'
import express from 'express'
import { getDatabasePool, withTransaction } from './database.js'
import { requireAuth, requireCsrf, requireRole, writeAuditWithExecutor } from './auth.js'
import { registerPartnerFinancialReporting } from './partner-financial-reporting.js'

export function commissionFromSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return 0
  const value = Number(snapshot.commissionCents ?? snapshot.commission_cents ?? 0)
  return Number.isSafeInteger(value) && value > 0 ? value : 0
}

function normalizeFinancialEnvironment(value) { return value === 'PRODUCTION' ? 'PRODUCTION' : 'TEST' }

async function orderFinancialEnvironment(connection, orderId) {
  const [rows] = await connection.execute("SELECT environment FROM order_payments WHERE order_id = ? AND status IN ('APPROVED', 'PROCESSED') ORDER BY updated_at DESC, created_at DESC LIMIT 1", [orderId])
  return normalizeFinancialEnvironment(rows?.[0]?.environment)
}

export async function creditPartnerForCompletedOrder(connection, { order, actorUserId }) {
  if (order.contracting_mode === 'PARTNER_NET_PAYMENT') return { credited: false, amountCents: 0, skipped: true, reason: 'EXTERNAL_HONORARIA' }
  const amount = commissionFromSnapshot(typeof order.commission_snapshot === 'string' ? JSON.parse(order.commission_snapshot) : order.commission_snapshot)
  if (!order.partner_company_id || amount <= 0) return { credited: false, amountCents: 0 }
  const environment = await orderFinancialEnvironment(connection, order.id)
  await connection.execute('INSERT INTO partner_wallet_balances (id, partner_company_id, financial_environment, available_cents, reserved_cents) VALUES (?, ?, ?, 0, 0) ON DUPLICATE KEY UPDATE partner_company_id = partner_company_id', [randomUUID(), order.partner_company_id, environment])
  const [insert] = await connection.execute('INSERT IGNORE INTO wallet_ledger (id, partner_company_id, financial_environment, order_id, entry_type, amount_cents, idempotency_key, description, created_by) VALUES (?, ?, ?, ?, \'COMMISSION_CREDIT\', ?, ?, ?, ?)', [randomUUID(), order.partner_company_id, environment, order.id, amount, `ORDER_COMPLETION:${order.id}`, `Comissão do pedido ${order.commercial_number}`, actorUserId])
  if (insert.affectedRows !== 1) {
    await connection.execute("UPDATE service_orders SET partner_remuneration_status = 'PLATFORM_PAID', updated_at = UTC_TIMESTAMP() WHERE id = ? AND contracting_mode <> 'PARTNER_NET_PAYMENT' AND partner_remuneration_status <> 'PLATFORM_PAID'", [order.id])
    return { credited: false, amountCents: amount, reused: true }
  }
  await connection.execute('UPDATE partner_wallet_balances SET available_cents = available_cents + ?, updated_at = UTC_TIMESTAMP() WHERE partner_company_id = ? AND financial_environment = ?', [amount, order.partner_company_id, environment])
  await connection.execute("UPDATE service_orders SET partner_remuneration_status = 'PLATFORM_PAID', updated_at = UTC_TIMESTAMP() WHERE id = ? AND contracting_mode <> 'PARTNER_NET_PAYMENT' AND partner_remuneration_status <> 'PLATFORM_PAID'", [order.id])
  return { credited: true, amountCents: amount, environment }
}

export async function creditRepresentativeForCompletedOrder(connection, { order, actorUserId }) {
  const snapshot = typeof order.commission_snapshot === 'string' ? JSON.parse(order.commission_snapshot) : order.commission_snapshot
  const representative = snapshot?.representative
  const amount = Number(representative?.amountCents || 0)
  if (!representative?.userId || !representative.enabled || !Number.isSafeInteger(amount) || amount <= 0) return { credited: false, amountCents: 0 }
  const environment = await orderFinancialEnvironment(connection, order.id)
  await connection.execute('INSERT INTO partner_wallet_balances (id, partner_company_id, beneficiary_user_id, financial_environment, available_cents, reserved_cents) VALUES (?, NULL, ?, ?, 0, 0) ON DUPLICATE KEY UPDATE beneficiary_user_id = beneficiary_user_id', [randomUUID(), representative.userId, environment])
  const idempotencyKey = `REPRESENTATIVE_ORDER_COMPLETION:${order.id}:${representative.userId}`
  const [insert] = await connection.execute("INSERT IGNORE INTO wallet_ledger (id, partner_company_id, beneficiary_user_id, financial_environment, order_id, entry_type, amount_cents, idempotency_key, description, created_by) VALUES (?, NULL, ?, ?, ?, 'COMMISSION_CREDIT', ?, ?, ?, ?)", [randomUUID(), representative.userId, environment, order.id, amount, idempotencyKey, `Comissão do representante no pedido ${order.commercial_number}`, actorUserId])
  if (insert.affectedRows !== 1) return { credited: false, amountCents: amount, reused: true }
  await connection.execute('UPDATE partner_wallet_balances SET available_cents = available_cents + ?, updated_at = UTC_TIMESTAMP() WHERE beneficiary_user_id = ? AND financial_environment = ?', [amount, representative.userId, environment])
  return { credited: true, amountCents: amount, environment }
}

export async function reverseRepresentativeCommissionForOrder(connection, { order, actorUserId }) {
  const snapshot = typeof order.commission_snapshot === 'string' ? JSON.parse(order.commission_snapshot) : order.commission_snapshot
  const representative = snapshot?.representative
  const amount = Number(representative?.amountCents || 0)
  if (!representative?.userId || !representative.enabled || !Number.isSafeInteger(amount) || amount <= 0) return { reversed: false, pending: false, amountCents: 0 }
  const originalKey = `REPRESENTATIVE_ORDER_COMPLETION:${order.id}:${representative.userId}`
  const [originalRows] = await connection.execute('SELECT id, financial_environment FROM wallet_ledger WHERE order_id = ? AND idempotency_key = ? AND entry_type = \'COMMISSION_CREDIT\' LIMIT 1', [order.id, originalKey])
  const originalCredit = originalRows?.[0]
  if (!originalCredit) return { reversed: false, pending: false, amountCents: 0, reason: 'ORIGINAL_CREDIT_NOT_FOUND' }
  const environment = normalizeFinancialEnvironment(originalCredit.financial_environment)
  const idempotencyKey = `REPRESENTATIVE_COMMISSION_REVERSAL:${order.id}:${representative.userId}`
  const [[existing]] = await connection.execute('SELECT id, entry_type FROM wallet_ledger WHERE idempotency_key = ? LIMIT 1', [idempotencyKey])
  if (existing) return { reversed: existing.entry_type === 'COMMISSION_REVERSAL', pending: existing.entry_type === 'COMMISSION_REVERSAL_PENDING', amountCents: amount, reused: true }
  const [[wallet]] = await connection.execute('SELECT available_cents, reserved_cents FROM partner_wallet_balances WHERE beneficiary_user_id = ? AND financial_environment = ? FOR UPDATE', [representative.userId, environment])
  const spendable = Number(wallet?.available_cents || 0) - Number(wallet?.reserved_cents || 0)
  if (spendable < amount) {
    await connection.execute("INSERT INTO wallet_ledger (id, partner_company_id, beneficiary_user_id, financial_environment, order_id, entry_type, amount_cents, idempotency_key, description, created_by) VALUES (?, NULL, ?, ?, ?, 'COMMISSION_REVERSAL_PENDING', 0, ?, ?, ?)", [randomUUID(), representative.userId, environment, order.id, idempotencyKey, `Estorno da comissão do representante exige ajuste manual do pedido ${order.commercial_number}`, actorUserId])
    return { reversed: false, pending: true, amountCents: amount }
  }
  await connection.execute('UPDATE partner_wallet_balances SET available_cents = available_cents - ?, updated_at = UTC_TIMESTAMP() WHERE beneficiary_user_id = ? AND financial_environment = ? AND available_cents - reserved_cents >= ?', [amount, representative.userId, environment, amount])
  await connection.execute("INSERT INTO wallet_ledger (id, partner_company_id, beneficiary_user_id, financial_environment, order_id, entry_type, amount_cents, idempotency_key, description, created_by) VALUES (?, NULL, ?, ?, ?, 'COMMISSION_REVERSAL', ?, ?, ?, ?)", [randomUUID(), representative.userId, environment, order.id, -amount, idempotencyKey, `Reversão da comissão do representante no pedido ${order.commercial_number}`, actorUserId])
  return { reversed: true, pending: false, amountCents: amount, environment }
}

export async function reversePartnerCommissionForOrder(connection, { order, actorUserId }) {
  if (order.contracting_mode === 'PARTNER_NET_PAYMENT') return { reversed: false, pending: false, amountCents: 0, skipped: true, reason: 'EXTERNAL_HONORARIA' }
  const amount = commissionFromSnapshot(typeof order.commission_snapshot === 'string' ? JSON.parse(order.commission_snapshot) : order.commission_snapshot)
  if (!order.partner_company_id || amount <= 0) return { reversed: false, pending: false, amountCents: 0 }
  const [originalRows] = await connection.execute('SELECT id, financial_environment FROM wallet_ledger WHERE order_id = ? AND idempotency_key = ? AND entry_type = \'COMMISSION_CREDIT\' LIMIT 1', [order.id, `ORDER_COMPLETION:${order.id}`])
  const originalCredit = originalRows?.[0]
  if (!originalCredit) return { reversed: false, pending: false, amountCents: 0, reason: 'ORIGINAL_CREDIT_NOT_FOUND' }
  const environment = normalizeFinancialEnvironment(originalCredit.financial_environment)
  await connection.execute('INSERT INTO partner_wallet_balances (id, partner_company_id, financial_environment, available_cents, reserved_cents) VALUES (?, ?, ?, 0, 0) ON DUPLICATE KEY UPDATE partner_company_id = partner_company_id', [randomUUID(), order.partner_company_id, environment])
  const idempotencyKey = `ORDER_COMMISSION_REVERSAL:${order.id}`
  const [[existing]] = await connection.execute('SELECT id, entry_type FROM wallet_ledger WHERE financial_environment = ? AND (idempotency_key = ? OR idempotency_key LIKE ?) LIMIT 1', [environment, idempotencyKey, `${idempotencyKey}:%`])
  if (existing) return { reversed: existing.entry_type === 'COMMISSION_REVERSAL', pending: existing.entry_type === 'COMMISSION_REVERSAL_PENDING', amountCents: amount, reused: true }
  const [[wallet]] = await connection.execute('SELECT available_cents, reserved_cents FROM partner_wallet_balances WHERE partner_company_id = ? AND financial_environment = ? FOR UPDATE', [order.partner_company_id, environment])
  const spendable = Number(wallet?.available_cents || 0) - Number(wallet?.reserved_cents || 0)
  if (spendable < amount) {
    await connection.execute('INSERT INTO wallet_ledger (id, partner_company_id, financial_environment, order_id, entry_type, amount_cents, idempotency_key, description, created_by) VALUES (?, ?, ?, ?, \'COMMISSION_REVERSAL_PENDING\', 0, ?, ?, ?)', [randomUUID(), order.partner_company_id, environment, order.id, idempotencyKey, `Estorno/contestação exige ajuste manual do pedido ${order.commercial_number}`, actorUserId])
    return { reversed: false, pending: true, amountCents: amount }
  }
  await connection.execute('UPDATE partner_wallet_balances SET available_cents = available_cents - ?, updated_at = UTC_TIMESTAMP() WHERE partner_company_id = ? AND financial_environment = ? AND available_cents - reserved_cents >= ?', [amount, order.partner_company_id, environment, amount])
  await connection.execute('INSERT INTO wallet_ledger (id, partner_company_id, financial_environment, order_id, entry_type, amount_cents, idempotency_key, description, created_by) VALUES (?, ?, ?, ?, \'COMMISSION_REVERSAL\', ?, ?, ?, ?)', [randomUUID(), order.partner_company_id, environment, order.id, -amount, idempotencyKey, `Reversão da comissão do pedido ${order.commercial_number}`, actorUserId])
  return { reversed: true, pending: false, amountCents: amount, environment }
}

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)

export function createWalletRouter({ databaseRequired, activeAccount }) {
  const router = express.Router(); router.use(databaseRequired)
  const environment = process.env.APP_ENV === 'production' ? 'PRODUCTION' : 'TEST'
  registerPartnerFinancialReporting(router, { activeAccount, environment })
  router.get('/', requireAuth, requireRole('PARTNER'), activeAccount, asyncRoute(async (request, response) => { const pool = getDatabasePool(); const [[company]] = await pool.execute("SELECT c.id FROM partner_companies c JOIN company_members cm ON cm.company_id = c.id WHERE cm.user_id = ? AND c.status = 'ACTIVE' LIMIT 1", [request.auth.user.id]); if (!company) return response.status(403).json({ error: 'PARTNER_COMPANY_REQUIRED' }); const [[wallet]] = await pool.execute('SELECT available_cents, reserved_cents FROM partner_wallet_balances WHERE partner_company_id = ? AND financial_environment = ? LIMIT 1', [company.id, environment]); response.json({ environment, wallet: { available_cents: Number(wallet?.available_cents || 0), reserved_cents: Number(wallet?.reserved_cents || 0) } }) }))
  router.get('/ledger', requireAuth, requireRole('PARTNER'), activeAccount, asyncRoute(async (request, response) => { const pool = getDatabasePool(); const [[company]] = await pool.execute("SELECT c.id FROM partner_companies c JOIN company_members cm ON cm.company_id = c.id WHERE cm.user_id = ? AND c.status = 'ACTIVE' LIMIT 1", [request.auth.user.id]); if (!company) return response.status(403).json({ error: 'PARTNER_COMPANY_REQUIRED' }); const [items] = await pool.execute('SELECT entry_type, financial_environment, amount_cents, description, created_at FROM wallet_ledger WHERE partner_company_id = ? ORDER BY created_at DESC LIMIT 100', [company.id]); response.json({ items }) }))
  router.post('/withdrawals', requireAuth, requireRole('PARTNER'), activeAccount, requireCsrf, asyncRoute(async (request, response) => { if (environment !== 'PRODUCTION') return response.status(409).json({ error: 'TEST_FUNDS_NOT_WITHDRAWABLE' }); const amount = Number(request.body?.amountCents); const pixKey = String(request.body?.pixKey || '').trim().slice(0, 180); const beneficiary = String(request.body?.beneficiaryName || '').trim().slice(0, 180); if (!Number.isSafeInteger(amount) || amount <= 0 || !pixKey || !beneficiary) return response.status(400).json({ error: 'WITHDRAWAL_DATA_INVALID' }); try { const result = await withTransaction(async (connection) => { const [[company]] = await connection.execute("SELECT c.id FROM partner_companies c JOIN company_members cm ON cm.company_id = c.id WHERE cm.user_id = ? AND c.status = 'ACTIVE' LIMIT 1 FOR UPDATE", [request.auth.user.id]); if (!company) throw Object.assign(new Error('PARTNER_COMPANY_REQUIRED'), { code: 'PARTNER_COMPANY_REQUIRED' }); const [[wallet]] = await connection.execute('SELECT available_cents, reserved_cents FROM partner_wallet_balances WHERE partner_company_id = ? AND financial_environment = ? FOR UPDATE', [company.id, environment]); const available = Number(wallet?.available_cents || 0) - Number(wallet?.reserved_cents || 0); if (amount > available) throw Object.assign(new Error('WITHDRAWAL_BALANCE_INSUFFICIENT'), { code: 'WITHDRAWAL_BALANCE_INSUFFICIENT' }); const id = randomUUID(); await connection.execute('INSERT INTO withdrawal_requests (id, partner_company_id, financial_environment, amount_cents, pix_key, beneficiary_name) VALUES (?, ?, ?, ?, ?, ?)', [id, company.id, environment, amount, pixKey, beneficiary]); await connection.execute('UPDATE partner_wallet_balances SET reserved_cents = reserved_cents + ?, updated_at = UTC_TIMESTAMP() WHERE partner_company_id = ? AND financial_environment = ?', [amount, company.id, environment]); await writeAuditWithExecutor(connection, request.auth.user.id, 'WITHDRAWAL_REQUESTED', 'withdrawal_request', id, { amountCents: amount, environment }); return { id, status: 'REQUESTED', environment } }); return response.status(201).json(result) } catch (error) { if (['PARTNER_COMPANY_REQUIRED', 'WITHDRAWAL_BALANCE_INSUFFICIENT'].includes(error.code)) return response.status(409).json({ error: error.code }); throw error } }))
  router.get('/admin/withdrawals', requireAuth, requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => { const [items] = await getDatabasePool().execute('SELECT w.*, c.legal_name, c.trade_name, u.name AS beneficiary_user_name, u.email AS beneficiary_user_email FROM withdrawal_requests w LEFT JOIN partner_companies c ON c.id = w.partner_company_id LEFT JOIN users u ON u.id = w.beneficiary_user_id ORDER BY w.created_at DESC LIMIT 200'); response.json({ items }) }))
  router.patch('/admin/withdrawals/:id', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response, next) => {
    const pool = getDatabasePool(); const [[candidate]] = await pool.execute('SELECT beneficiary_user_id FROM withdrawal_requests WHERE id = ? LIMIT 1', [request.params.id]); if (!candidate?.beneficiary_user_id) return next()
    const status = String(request.body?.status || '').toUpperCase(); const reason = String(request.body?.reason || '').trim().slice(0, 500) || null
    if (!['APPROVED', 'REJECTED', 'PAID'].includes(status)) return response.status(400).json({ error: 'WITHDRAWAL_STATUS_INVALID' })
    try {
      const result = await withTransaction(async (connection) => {
        const [[withdrawal]] = await connection.execute('SELECT * FROM withdrawal_requests WHERE id = ? FOR UPDATE', [request.params.id]); if (!withdrawal) throw Object.assign(new Error('WITHDRAWAL_NOT_FOUND'), { code: 'WITHDRAWAL_NOT_FOUND' }); if (withdrawal.financial_environment !== 'PRODUCTION') throw Object.assign(new Error('TEST_FUNDS_NOT_WITHDRAWABLE'), { code: 'TEST_FUNDS_NOT_WITHDRAWABLE' })
        if ((status === 'APPROVED' && withdrawal.status !== 'REQUESTED') || (status === 'PAID' && withdrawal.status !== 'APPROVED') || (status === 'REJECTED' && !['REQUESTED', 'APPROVED'].includes(withdrawal.status))) throw Object.assign(new Error('WITHDRAWAL_TRANSITION_INVALID'), { code: 'WITHDRAWAL_TRANSITION_INVALID' }); if (status === 'REJECTED' && !reason) throw Object.assign(new Error('WITHDRAWAL_REASON_REQUIRED'), { code: 'WITHDRAWAL_REASON_REQUIRED' })
        if (status === 'REJECTED') { const [released] = await connection.execute('UPDATE partner_wallet_balances SET reserved_cents = reserved_cents - ?, updated_at = UTC_TIMESTAMP() WHERE beneficiary_user_id = ? AND financial_environment = ? AND reserved_cents >= ?', [withdrawal.amount_cents, withdrawal.beneficiary_user_id, withdrawal.financial_environment, withdrawal.amount_cents]); if (released.affectedRows !== 1) throw Object.assign(new Error('WITHDRAWAL_RESERVE_INVALID'), { code: 'WITHDRAWAL_RESERVE_INVALID' }) }
        if (status === 'PAID') { const [released] = await connection.execute('UPDATE partner_wallet_balances SET reserved_cents = reserved_cents - ?, available_cents = available_cents - ?, updated_at = UTC_TIMESTAMP() WHERE beneficiary_user_id = ? AND financial_environment = ? AND reserved_cents >= ? AND available_cents >= ?', [withdrawal.amount_cents, withdrawal.amount_cents, withdrawal.beneficiary_user_id, withdrawal.financial_environment, withdrawal.amount_cents, withdrawal.amount_cents]); if (released.affectedRows !== 1) throw Object.assign(new Error('WITHDRAWAL_RESERVE_INVALID'), { code: 'WITHDRAWAL_RESERVE_INVALID' }); await connection.execute("INSERT INTO wallet_ledger (id, partner_company_id, beneficiary_user_id, financial_environment, entry_type, amount_cents, idempotency_key, description, created_by) VALUES (?, NULL, ?, ?, 'WITHDRAWAL_PAID', ?, ?, ?, ?)", [randomUUID(), withdrawal.beneficiary_user_id, withdrawal.financial_environment, -Number(withdrawal.amount_cents), `WITHDRAWAL_PAID:${withdrawal.id}`, `Saque ${withdrawal.id} pago manualmente`, request.auth.user.id]) }
        await connection.execute('UPDATE withdrawal_requests SET status = ?, rejection_reason = ?, reviewed_by = ?, reviewed_at = UTC_TIMESTAMP(), paid_at = IF(? = \'PAID\', UTC_TIMESTAMP(), paid_at), updated_at = UTC_TIMESTAMP() WHERE id = ?', [status, reason, request.auth.user.id, status, withdrawal.id]); await writeAuditWithExecutor(connection, request.auth.user.id, `WITHDRAWAL_${status}`, 'withdrawal_request', withdrawal.id, { reason, environment: withdrawal.financial_environment, beneficiaryUserId: withdrawal.beneficiary_user_id }); return { id: withdrawal.id, status, environment: withdrawal.financial_environment }
      }); return response.json(result)
    } catch (error) { if (['WITHDRAWAL_NOT_FOUND', 'WITHDRAWAL_NOT_APPROVED', 'WITHDRAWAL_REASON_REQUIRED', 'WITHDRAWAL_TRANSITION_INVALID', 'WITHDRAWAL_RESERVE_INVALID', 'TEST_FUNDS_NOT_WITHDRAWABLE'].includes(error.code)) return response.status(409).json({ error: error.code }); return next(error) }
  }))
  router.patch('/admin/withdrawals/:id', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => { const status = String(request.body?.status || '').toUpperCase(); const reason = String(request.body?.reason || '').trim().slice(0, 500) || null; if (!['APPROVED', 'REJECTED', 'PAID'].includes(status)) return response.status(400).json({ error: 'WITHDRAWAL_STATUS_INVALID' }); try { const result = await withTransaction(async (connection) => { const [[withdrawal]] = await connection.execute('SELECT * FROM withdrawal_requests WHERE id = ? FOR UPDATE', [request.params.id]); if (!withdrawal) throw Object.assign(new Error('WITHDRAWAL_NOT_FOUND'), { code: 'WITHDRAWAL_NOT_FOUND' }); if (withdrawal.financial_environment !== 'PRODUCTION') throw Object.assign(new Error('TEST_FUNDS_NOT_WITHDRAWABLE'), { code: 'TEST_FUNDS_NOT_WITHDRAWABLE' }); if (status === 'APPROVED' && withdrawal.status !== 'REQUESTED') throw Object.assign(new Error('WITHDRAWAL_TRANSITION_INVALID'), { code: 'WITHDRAWAL_TRANSITION_INVALID' }); if (status === 'PAID' && withdrawal.status !== 'APPROVED') throw Object.assign(new Error('WITHDRAWAL_NOT_APPROVED'), { code: 'WITHDRAWAL_NOT_APPROVED' }); if (status === 'REJECTED' && !['REQUESTED', 'APPROVED'].includes(withdrawal.status)) throw Object.assign(new Error('WITHDRAWAL_TRANSITION_INVALID'), { code: 'WITHDRAWAL_TRANSITION_INVALID' }); if (status === 'REJECTED' && !reason) throw Object.assign(new Error('WITHDRAWAL_REASON_REQUIRED'), { code: 'WITHDRAWAL_REASON_REQUIRED' }); if (status === 'REJECTED') { const [released] = await connection.execute('UPDATE partner_wallet_balances SET reserved_cents = reserved_cents - ?, updated_at = UTC_TIMESTAMP() WHERE partner_company_id = ? AND financial_environment = ? AND reserved_cents >= ?', [withdrawal.amount_cents, withdrawal.partner_company_id, withdrawal.financial_environment, withdrawal.amount_cents]); if (released.affectedRows !== 1) throw Object.assign(new Error('WITHDRAWAL_RESERVE_INVALID'), { code: 'WITHDRAWAL_RESERVE_INVALID' }) } if (status === 'PAID') { const [released] = await connection.execute('UPDATE partner_wallet_balances SET reserved_cents = reserved_cents - ?, available_cents = available_cents - ?, updated_at = UTC_TIMESTAMP() WHERE partner_company_id = ? AND financial_environment = ? AND reserved_cents >= ? AND available_cents >= ?', [withdrawal.amount_cents, withdrawal.amount_cents, withdrawal.partner_company_id, withdrawal.financial_environment, withdrawal.amount_cents, withdrawal.amount_cents]); if (released.affectedRows !== 1) throw Object.assign(new Error('WITHDRAWAL_RESERVE_INVALID'), { code: 'WITHDRAWAL_RESERVE_INVALID' }); await connection.execute('INSERT INTO wallet_ledger (id, partner_company_id, financial_environment, entry_type, amount_cents, idempotency_key, description, created_by) VALUES (?, ?, ?, \'WITHDRAWAL_PAID\', ?, ?, ?, ?)', [randomUUID(), withdrawal.partner_company_id, withdrawal.financial_environment, -Number(withdrawal.amount_cents), `WITHDRAWAL_PAID:${withdrawal.id}`, `Saque ${withdrawal.id} pago manualmente`, request.auth.user.id]) } await connection.execute('UPDATE withdrawal_requests SET status = ?, rejection_reason = ?, reviewed_by = ?, reviewed_at = UTC_TIMESTAMP(), paid_at = IF(? = \'PAID\', UTC_TIMESTAMP(), paid_at), updated_at = UTC_TIMESTAMP() WHERE id = ?', [status, reason, request.auth.user.id, status, withdrawal.id]); await writeAuditWithExecutor(connection, request.auth.user.id, `WITHDRAWAL_${status}`, 'withdrawal_request', withdrawal.id, { reason, environment: withdrawal.financial_environment }); return { id: withdrawal.id, status, environment: withdrawal.financial_environment } }); return response.json(result) } catch (error) { if (['WITHDRAWAL_NOT_FOUND', 'WITHDRAWAL_NOT_APPROVED', 'WITHDRAWAL_REASON_REQUIRED', 'WITHDRAWAL_TRANSITION_INVALID', 'WITHDRAWAL_RESERVE_INVALID', 'TEST_FUNDS_NOT_WITHDRAWABLE'].includes(error.code)) return response.status(409).json({ error: error.code }); throw error } }))
  return router
}
