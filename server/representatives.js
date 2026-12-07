/* global process */
import express from 'express'
import { randomUUID } from 'node:crypto'
import { getDatabasePool, withTransaction } from './database.js'
import { requireAuth, requireCsrf, requireRole, writeAuditWithExecutor } from './auth.js'

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const activeAccount = (request, response, next) => request.auth?.user.status === 'ACTIVE' ? next() : response.status(403).json({ error: 'ACCOUNT_NOT_ACTIVE' })

export function createRepresentativeRouter({ databaseRequired }) {
  const router = express.Router(); router.use(databaseRequired)
  router.get('/api/representative/dashboard', requireAuth, requireRole('REPRESENTATIVE'), activeAccount, asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const [profileRows] = await pool.execute('SELECT user_id, cpf_cnpj, city, state, referral_code, commission_amount_cents, commission_enabled FROM representative_profiles WHERE user_id = ? LIMIT 1', [request.auth.user.id])
    if (!profileRows[0]) return response.status(404).json({ error: 'REPRESENTATIVE_PROFILE_NOT_FOUND' })
    const [partners] = await pool.execute(`SELECT c.id, c.legal_name, c.trade_name, c.city, c.state, c.status, c.created_at,
      (SELECT MAX(o.created_at) FROM service_orders o WHERE o.partner_company_id = c.id) AS last_activity,
      (SELECT COUNT(*) FROM service_orders o WHERE o.partner_company_id = c.id AND o.operational_status = 'COMPLETED') AS completed_services
      FROM partner_companies c JOIN representative_partner_links l ON l.partner_company_id = c.id
      WHERE l.representative_user_id = ? AND l.status = 'ACTIVE' ORDER BY c.created_at DESC`, [request.auth.user.id])
    const [[stats]] = await pool.execute(`SELECT COUNT(DISTINCT l.partner_company_id) AS partners,
      COUNT(DISTINCT CASE WHEN c.status = 'ACTIVE' THEN c.id END) AS active_partners,
      COUNT(DISTINCT CASE WHEN o.operational_status = 'COMPLETED' THEN o.id END) AS completed_services,
      COALESCE(SUM(CASE WHEN wl.entry_type = 'COMMISSION_CREDIT' THEN wl.amount_cents ELSE 0 END), 0) AS credited_cents
      FROM representative_partner_links l JOIN partner_companies c ON c.id = l.partner_company_id
      LEFT JOIN service_orders o ON o.partner_company_id = c.id
      LEFT JOIN wallet_ledger wl ON wl.beneficiary_user_id = l.representative_user_id
      WHERE l.representative_user_id = ? AND l.status = 'ACTIVE'`, [request.auth.user.id])
    response.json({ profile: profileRows[0], partners, stats: { partners: Number(stats?.partners || 0), activePartners: Number(stats?.active_partners || 0), completedServices: Number(stats?.completed_services || 0), creditedCents: Number(stats?.credited_cents || 0) } })
  }))
  router.get('/api/representative/wallet', requireAuth, requireRole('REPRESENTATIVE'), activeAccount, asyncRoute(async (request, response) => {
    const environment = process.env.APP_ENV === 'production' ? 'PRODUCTION' : 'TEST'; const pool = getDatabasePool(); const [[wallet]] = await pool.execute('SELECT available_cents, reserved_cents FROM partner_wallet_balances WHERE beneficiary_user_id = ? AND financial_environment = ? LIMIT 1', [request.auth.user.id, environment]); const [items] = await pool.execute('SELECT entry_type, amount_cents, description, order_id, created_at FROM wallet_ledger WHERE beneficiary_user_id = ? AND financial_environment = ? ORDER BY created_at DESC LIMIT 100', [request.auth.user.id, environment]); response.json({ environment, wallet: { available_cents: Number(wallet?.available_cents || 0), reserved_cents: Number(wallet?.reserved_cents || 0) }, items })
  }))
  router.post('/api/representative/links', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const representativeUserId = String(request.body?.representativeUserId || ''); const partnerCompanyId = String(request.body?.partnerCompanyId || ''); if (!representativeUserId || !partnerCompanyId) return response.status(400).json({ error: 'REPRESENTATIVE_LINK_DATA_INVALID' })
    const result = await withTransaction(async (connection) => { const [[rep]] = await connection.execute("SELECT id FROM users WHERE id = ? AND role = 'REPRESENTATIVE' LIMIT 1 FOR UPDATE", [representativeUserId]); const [[partner]] = await connection.execute('SELECT id FROM partner_companies WHERE id = ? LIMIT 1 FOR UPDATE', [partnerCompanyId]); if (!rep || !partner) throw Object.assign(new Error('REPRESENTATIVE_LINK_TARGET_NOT_FOUND'), { code: 'REPRESENTATIVE_LINK_TARGET_NOT_FOUND' }); await connection.execute("UPDATE representative_partner_links SET status = 'ENDED', ended_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP() WHERE partner_company_id = ? AND status = 'ACTIVE'", [partnerCompanyId]); const id = randomUUID(); await connection.execute("INSERT INTO representative_partner_links (id, representative_user_id, partner_company_id, status, source, assigned_by) VALUES (?, ?, ?, 'ACTIVE', 'ADMIN', ?)", [id, representativeUserId, partnerCompanyId, request.auth.user.id]); await writeAuditWithExecutor(connection, request.auth.user.id, 'REPRESENTATIVE_PARTNER_LINKED', 'representative_partner_link', id, { representativeUserId, partnerCompanyId }); return { id, representativeUserId, partnerCompanyId, status: 'ACTIVE' } }); response.status(201).json(result)
  }))
  router.get('/api/admin/representatives', requireAuth, requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => { const [items] = await getDatabasePool().execute(`SELECT u.id, u.name, u.email, u.status, u.created_at, p.cpf_cnpj, p.city, p.state, p.referral_code, p.commission_amount_cents, p.commission_enabled, (SELECT COUNT(*) FROM representative_partner_links l WHERE l.representative_user_id = u.id AND l.status = 'ACTIVE') AS linked_partners FROM users u LEFT JOIN representative_profiles p ON p.user_id = u.id WHERE u.role = 'REPRESENTATIVE' ORDER BY u.created_at DESC`); response.json({ items }) }))
  router.patch('/api/admin/representatives/:id/status', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const status = String(request.body?.status || '').toUpperCase(); if (!['ACTIVE', 'REJECTED', 'SUSPENDED'].includes(status)) return response.status(400).json({ error: 'REPRESENTATIVE_STATUS_INVALID' })
    await withTransaction(async (connection) => { const [result] = await connection.execute("UPDATE users SET status = ?, approved_at = IF(? = 'ACTIVE', COALESCE(approved_at, UTC_TIMESTAMP()), approved_at), approved_by = IF(? = 'ACTIVE', ?, approved_by), updated_at = UTC_TIMESTAMP() WHERE id = ? AND role = 'REPRESENTATIVE'", [status, status, status, request.auth.user.id, request.params.id]); if (result.affectedRows !== 1) throw Object.assign(new Error('REPRESENTATIVE_NOT_FOUND'), { code: 'REPRESENTATIVE_NOT_FOUND' }); await writeAuditWithExecutor(connection, request.auth.user.id, `REPRESENTATIVE_${status}`, 'user', request.params.id, {}) })
    response.json({ id: request.params.id, status })
  }))
  router.patch('/api/admin/representatives/:id/commission', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const amountCents = Number(request.body?.amountCents); const enabled = request.body?.enabled !== false; if (!Number.isSafeInteger(amountCents) || amountCents < 0 || amountCents > 100000000) return response.status(400).json({ error: 'REPRESENTATIVE_COMMISSION_INVALID' })
    const [result] = await getDatabasePool().execute("UPDATE representative_profiles SET commission_amount_cents = ?, commission_enabled = ?, updated_at = UTC_TIMESTAMP() WHERE user_id = ?", [amountCents, enabled ? 1 : 0, request.params.id]); if (result.affectedRows !== 1) return response.status(404).json({ error: 'REPRESENTATIVE_NOT_FOUND' }); await writeAuditWithExecutor(getDatabasePool(), request.auth.user.id, 'REPRESENTATIVE_COMMISSION_UPDATED', 'user', request.params.id, { enabled }); response.json({ id: request.params.id, amountCents, enabled })
  }))
  router.post('/api/representative/withdrawals', requireAuth, requireRole('REPRESENTATIVE'), activeAccount, requireCsrf, asyncRoute(async (request, response) => {
    const environment = process.env.APP_ENV === 'production' ? 'PRODUCTION' : 'TEST'; if (environment !== 'PRODUCTION') return response.status(409).json({ error: 'TEST_FUNDS_NOT_WITHDRAWABLE' }); const amount = Number(request.body?.amountCents); const pixKey = String(request.body?.pixKey || '').trim().slice(0, 180); const beneficiary = String(request.body?.beneficiaryName || '').trim().slice(0, 180); if (!Number.isSafeInteger(amount) || amount <= 0 || !pixKey || !beneficiary) return response.status(400).json({ error: 'WITHDRAWAL_DATA_INVALID' })
    const result = await withTransaction(async (connection) => { const [[wallet]] = await connection.execute('SELECT available_cents, reserved_cents FROM partner_wallet_balances WHERE beneficiary_user_id = ? AND financial_environment = ? FOR UPDATE', [request.auth.user.id, environment]); const available = Number(wallet?.available_cents || 0) - Number(wallet?.reserved_cents || 0); if (amount > available) throw Object.assign(new Error('WITHDRAWAL_BALANCE_INSUFFICIENT'), { code: 'WITHDRAWAL_BALANCE_INSUFFICIENT' }); const id = randomUUID(); await connection.execute('INSERT INTO withdrawal_requests (id, partner_company_id, beneficiary_user_id, financial_environment, amount_cents, pix_key, beneficiary_name) VALUES (?, NULL, ?, ?, ?, ?, ?)', [id, request.auth.user.id, environment, amount, pixKey, beneficiary]); await connection.execute('UPDATE partner_wallet_balances SET reserved_cents = reserved_cents + ?, updated_at = UTC_TIMESTAMP() WHERE beneficiary_user_id = ? AND financial_environment = ?', [amount, request.auth.user.id, environment]); await writeAuditWithExecutor(connection, request.auth.user.id, 'REPRESENTATIVE_WITHDRAWAL_REQUESTED', 'withdrawal_request', id, { amountCents: amount, environment }); return { id, status: 'REQUESTED', environment } }); response.status(201).json(result)
  }))
  return router
}
