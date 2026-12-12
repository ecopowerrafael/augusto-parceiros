/* global process, console */
import express from 'express'
import { randomUUID } from 'node:crypto'
import { getDatabasePool, withTransaction } from './database.js'
import { config } from './config.js'
import { consumeRateLimit, hashPassword, inferDocumentType, isCnpj, isCpf, normalizeDocument, requireAuth, requireCsrf, requireRole, writeAuditWithExecutor } from './auth.js'
import { validateWithdrawalRequest } from './withdrawal-validation.js'
import { listWithdrawalHistory } from './withdrawal-history.js'

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const activeAccount = (request, response, next) => request.auth?.user.status === 'ACTIVE' ? next() : response.status(403).json({ error: 'ACCOUNT_NOT_ACTIVE' })
const adminActive = (request, response, next) => request.auth?.user.status === 'ACTIVE' ? next() : response.status(403).json({ error: 'ACCOUNT_NOT_ACTIVE' })
export const parseRepresentativeAmount = (value) => { const amount = Number(value); return Number.isSafeInteger(amount) && amount >= 0 && amount <= 100000000 ? amount : null }
export const isValidRepresentativeDocument = (value) => { const document = normalizeDocument(value); const type = inferDocumentType(document); return type === 'PF' ? isCpf(document) : type === 'PJ' ? isCnpj(document) : false }
export const normalizeRepresentativePeriod = (value) => ['7', '30', '90', '365'].includes(String(value || '')) ? String(value) : 'all'
const parseAmount = parseRepresentativeAmount
const validRepresentativeDocument = isValidRepresentativeDocument

export const buildRepresentativeReferralUrl = (publicBaseUrl, code) => {
  const baseUrl = String(publicBaseUrl || '').replace(/\/+$/, '')
  return code && baseUrl ? `${baseUrl}/parceiros/cadastro?ref=${encodeURIComponent(String(code))}` : null
}
export const buildRepresentativeShortReferralUrl = (publicBaseUrl, publicNumber) => {
  const baseUrl = String(publicBaseUrl || '').replace(/\/+$/, '')
  const number = Number(publicNumber)
  return baseUrl && Number.isSafeInteger(number) && number >= 1001 ? `${baseUrl}/rep${number}` : null
}

export async function ensureRepresentativePublicNumber(connection, userId) {
  try {
    const [[profile]] = await connection.execute('SELECT public_referral_number FROM representative_profiles WHERE user_id = ? FOR UPDATE', [userId])
    if (!profile) return null
    if (profile.public_referral_number !== null && profile.public_referral_number !== undefined) return Number(profile.public_referral_number)
    const [[sequence]] = await connection.execute('SELECT next_number FROM representative_referral_sequences WHERE id = 1 FOR UPDATE')
    const nextNumber = Number(sequence?.next_number)
    if (!Number.isSafeInteger(nextNumber) || nextNumber < 1001) throw Object.assign(new Error('REPRESENTATIVE_REFERRAL_SEQUENCE_INVALID'), { code: 'REPRESENTATIVE_REFERRAL_SEQUENCE_INVALID' })
    const [result] = await connection.execute('UPDATE representative_profiles SET public_referral_number = ? WHERE user_id = ? AND public_referral_number IS NULL', [nextNumber, userId])
    if (result.affectedRows === 1) {
      await connection.execute('UPDATE representative_referral_sequences SET next_number = next_number + 1, updated_at = UTC_TIMESTAMP() WHERE id = 1')
      return nextNumber
    }
    const [[assigned]] = await connection.execute('SELECT public_referral_number FROM representative_profiles WHERE user_id = ? LIMIT 1', [userId])
    return assigned?.public_referral_number === null || assigned?.public_referral_number === undefined ? null : Number(assigned.public_referral_number)
  } catch (error) {
    if (['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR'].includes(error?.code)) return null
    throw error
  }
}

export function createRepresentativeRouter({ databaseRequired }) {
  const router = express.Router()
  router.use(['/api/representative', '/api/admin/representatives', '/api/admin/representative-commission-default'], databaseRequired)
  router.get('/api/admin/representatives/invite', requireAuth, requireRole('ADMINISTRATOR'), adminActive, asyncRoute(async (_request, response) => {
    response.json({ inviteUrl: `${config.publicBaseUrl}/cadastro-representante` })
  }))
  router.get('/api/representative/dashboard', requireAuth, requireRole('REPRESENTATIVE'), activeAccount, asyncRoute(async (request, response) => {
    const period = normalizeRepresentativePeriod(request.query?.period)
    const periodStart = period === 'all' ? null : new Date(Date.now() - Number(period) * 86400000).toISOString().slice(0, 19).replace('T', ' ')
    const pool = getDatabasePool(); const [profileRows] = await pool.execute('SELECT user_id, cpf_cnpj, city, state, referral_code, commission_amount_cents, commission_enabled FROM representative_profiles WHERE user_id = ? LIMIT 1', [request.auth.user.id])
    if (!profileRows[0]) return response.status(404).json({ error: 'REPRESENTATIVE_PROFILE_NOT_FOUND' })
    const [partners] = await pool.execute(`SELECT c.id, c.legal_name, c.trade_name, c.city, c.state, c.status, c.created_at,
      (SELECT MAX(o.created_at) FROM service_orders o WHERE o.partner_company_id = c.id) AS last_activity,
      (SELECT COUNT(*) FROM service_orders o WHERE o.partner_company_id = c.id AND o.operational_status = 'COMPLETED') AS completed_services
      FROM partner_companies c JOIN representative_partner_links l ON l.partner_company_id = c.id
      WHERE l.representative_user_id = ? AND l.status = 'ACTIVE' ORDER BY c.created_at DESC`, [request.auth.user.id])
    let directClients = []; let directStats = { clients: 0, services: 0, completedServices: 0 }
    try {
      const [rows] = await pool.execute(`SELECT r.client_user_id AS id, CONCAT(LEFT(u.name, 1), '***') AS display_name, r.first_indication_at AS indicated_at,
        COUNT(DISTINCT o.id) AS services, COUNT(DISTINCT CASE WHEN o.operational_status = 'COMPLETED' THEN o.id END) AS completed_services
        FROM representative_client_referrals r JOIN users u ON u.id = r.client_user_id
        LEFT JOIN service_orders o ON o.client_user_id = r.client_user_id
        WHERE r.representative_user_id = ? AND r.client_user_id IS NOT NULL
        GROUP BY r.client_user_id, u.name, r.first_indication_at ORDER BY r.first_indication_at DESC LIMIT 100`, [request.auth.user.id])
      directClients = rows
      directStats = { clients: rows.length, services: rows.reduce((total, row) => total + Number(row.services || 0), 0), completedServices: rows.reduce((total, row) => total + Number(row.completed_services || 0), 0) }
    } catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error }
    const periodOrderClause = periodStart ? ' AND o.created_at >= ?' : ''
    const periodLedgerClause = periodStart ? ' AND wl2.created_at >= ?' : ''
    const statsSql = `SELECT COUNT(DISTINCT l.partner_company_id) AS partners,
      COUNT(DISTINCT CASE WHEN c.status = 'ACTIVE' THEN c.id END) AS active_partners,
      COUNT(DISTINCT CASE WHEN o.operational_status IN ('IN_ANALYSIS', 'IN_PROCESSING')${periodOrderClause} THEN o.id END) AS services_in_progress,
      COUNT(DISTINCT CASE WHEN o.operational_status = 'COMPLETED'${periodOrderClause} THEN o.id END) AS completed_services,
      COALESCE(MAX((SELECT COALESCE(SUM(wl2.amount_cents), 0) FROM wallet_ledger wl2 WHERE wl2.beneficiary_user_id = l.representative_user_id AND wl2.entry_type = 'COMMISSION_CREDIT'${periodLedgerClause})), 0) AS credited_cents
      FROM representative_partner_links l JOIN partner_companies c ON c.id = l.partner_company_id
      LEFT JOIN service_orders o ON o.partner_company_id = c.id
      WHERE l.representative_user_id = ? AND l.status = 'ACTIVE'`
    const statsParams = periodStart ? [periodStart, periodStart, periodStart, request.auth.user.id] : [request.auth.user.id]
    const [[stats]] = await pool.execute(statsSql, statsParams)
    const publicNumber = await withTransaction((connection) => ensureRepresentativePublicNumber(connection, request.auth.user.id))
    response.json({ profile: profileRows[0], referralUrl: buildRepresentativeShortReferralUrl(config.publicBaseUrl, publicNumber) || buildRepresentativeReferralUrl(config.publicBaseUrl, profileRows[0].referral_code), partners, directClients, period, stats: { partners: Number(stats?.partners || 0), activePartners: Number(stats?.active_partners || 0), directClients: directStats.clients, servicesFromDirectClients: directStats.services, servicesInProgress: Number(stats?.services_in_progress || 0), completedServices: Number(stats?.completed_services || 0) + directStats.completedServices, creditedCents: Number(stats?.credited_cents || 0) } })
  }))
  router.get('/api/representative/wallet', requireAuth, requireRole('REPRESENTATIVE'), activeAccount, asyncRoute(async (request, response) => {
    const environment = process.env.APP_ENV === 'production' ? 'PRODUCTION' : 'TEST'; const pool = getDatabasePool(); const [[wallet]] = await pool.execute('SELECT available_cents, reserved_cents FROM partner_wallet_balances WHERE beneficiary_user_id = ? AND financial_environment = ? LIMIT 1', [request.auth.user.id, environment]); const [items] = await pool.execute('SELECT entry_type, amount_cents, description, order_id, created_at FROM wallet_ledger WHERE beneficiary_user_id = ? AND financial_environment = ? ORDER BY created_at DESC LIMIT 100', [request.auth.user.id, environment]); response.json({ environment, wallet: { available_cents: Number(wallet?.available_cents || 0), reserved_cents: Number(wallet?.reserved_cents || 0) }, items })
  }))
  router.get('/api/representative/withdrawals', requireAuth, requireRole('REPRESENTATIVE'), activeAccount, asyncRoute(async (request, response) => {
    const environment = process.env.APP_ENV === 'production' ? 'PRODUCTION' : 'TEST'; const history = await listWithdrawalHistory(getDatabasePool(), { ownerColumn: 'beneficiary_user_id', ownerId: request.auth.user.id, environment, query: request.query }); response.json({ ...history, environment })
  }))
  router.get('/api/representative/partner-document-check', requireAuth, requireRole('REPRESENTATIVE'), activeAccount, asyncRoute(async (request, response) => {
    const document = normalizeDocument(request.query?.cpfCnpj)
    const type = inferDocumentType(document)
    if (!type || (type === 'PF' && !isCpf(document)) || (type === 'PJ' && !isCnpj(document))) return response.status(400).json({ available: false, code: 'INVALID_DOCUMENT', message: 'Informe um CPF ou CNPJ válido.' })
    if (!await consumeRateLimit(`representative-document-check:${request.auth.user.id}:${document}`, 10, 900)) return response.status(429).json({ available: false, code: 'TOO_MANY_REQUESTS', message: 'Não foi possível verificar o cadastro. Tente novamente.' })
    const pool = getDatabasePool(); const [[company]] = await pool.execute('SELECT id FROM partner_companies WHERE cpf_cnpj = ? LIMIT 1', [document])
    if (!company) return response.json({ available: true, code: 'AVAILABLE', message: 'CPF/CNPJ disponível. Continue o cadastro do parceiro.' })
    const [[ownLink]] = await pool.execute("SELECT id FROM representative_partner_links WHERE representative_user_id = ? AND partner_company_id = ? AND status = 'ACTIVE' LIMIT 1", [request.auth.user.id, company.id])
    if (ownLink) return response.json({ available: false, code: 'OWN_PORTFOLIO', message: 'Este parceiro já faz parte da sua carteira comercial.' })
    return response.json({ available: false, code: 'REGISTERED', message: 'Este CPF/CNPJ já possui cadastro na plataforma. Entre em contato com a administração caso necessite de ajuda.' })
  }))
  router.post('/api/representative/links', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const representativeUserId = String(request.body?.representativeUserId || ''); const partnerCompanyId = String(request.body?.partnerCompanyId || ''); if (!representativeUserId || !partnerCompanyId) return response.status(400).json({ error: 'REPRESENTATIVE_LINK_DATA_INVALID' })
    const result = await withTransaction(async (connection) => { const [[rep]] = await connection.execute("SELECT id FROM users WHERE id = ? AND role = 'REPRESENTATIVE' LIMIT 1 FOR UPDATE", [representativeUserId]); const [[partner]] = await connection.execute('SELECT id FROM partner_companies WHERE id = ? LIMIT 1 FOR UPDATE', [partnerCompanyId]); if (!rep || !partner) throw Object.assign(new Error('REPRESENTATIVE_LINK_TARGET_NOT_FOUND'), { code: 'REPRESENTATIVE_LINK_TARGET_NOT_FOUND' }); await connection.execute("UPDATE representative_partner_links SET status = 'ENDED', ended_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP() WHERE partner_company_id = ? AND status = 'ACTIVE'", [partnerCompanyId]); const id = randomUUID(); await connection.execute("INSERT INTO representative_partner_links (id, representative_user_id, partner_company_id, status, source, assigned_by) VALUES (?, ?, ?, 'ACTIVE', 'ADMIN', ?)", [id, representativeUserId, partnerCompanyId, request.auth.user.id]); await writeAuditWithExecutor(connection, request.auth.user.id, 'REPRESENTATIVE_PARTNER_LINKED', 'representative_partner_link', id, { representativeUserId, partnerCompanyId }); return { id, representativeUserId, partnerCompanyId, status: 'ACTIVE' } }); response.status(201).json(result)
  }))
  router.get('/api/admin/representatives', requireAuth, requireRole('ADMINISTRATOR'), adminActive, asyncRoute(async (request, response) => {
    const search = String(request.query?.search || '').trim(); const requestedStatus = String(request.query?.status || '').toUpperCase(); const conditions = ["u.role = 'REPRESENTATIVE'"]; const params = []
    if (search) { conditions.push("(u.name LIKE CONCAT('%', ?, '%') OR u.email LIKE CONCAT('%', ?, '%') OR p.cpf_cnpj LIKE CONCAT('%', ?, '%'))"); params.push(search, search, search) }
    if (['PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED'].includes(requestedStatus)) { conditions.push('u.status = ?'); params.push(requestedStatus) }
    try { const [items] = await getDatabasePool().execute(`SELECT u.id, u.name, u.email, u.whatsapp, u.status, u.created_at, p.cpf_cnpj, p.city, p.state, p.referral_code, p.commission_amount_cents, p.commission_enabled, (SELECT COUNT(*) FROM representative_partner_links AS l WHERE l.representative_user_id = u.id AND l.status = 'ACTIVE') AS linked_partners FROM users AS u LEFT JOIN representative_profiles AS p ON p.user_id = u.id WHERE ${conditions.join(' AND ')} ORDER BY u.created_at DESC`, params); response.json({ items }) } catch (error) { console.error(JSON.stringify({ event: 'admin_representatives_list_failed', requestId: request.requestId || null, endpoint: request.originalUrl, stage: 'list_representatives', code: error?.code || 'UNKNOWN', sqlState: error?.sqlState || null })); response.status(500).json({ error: 'REPRESENTATIVE_LIST_UNAVAILABLE', requestId: request.requestId }) }
  }))
  router.post('/api/admin/representatives', requireAuth, requireRole('ADMINISTRATOR'), adminActive, requireCsrf, asyncRoute(async (request, response) => {
    const body = request.body || {}; const name = String(body.name || '').trim().slice(0, 180); const email = String(body.email || '').trim().toLowerCase(); const whatsapp = String(body.whatsapp || '').trim().slice(0, 30); const document = normalizeDocument(body.cpfCnpj); const state = String(body.state || '').trim().toUpperCase(); const city = String(body.city || '').trim().slice(0, 120) || null; const password = String(body.password || ''); const amountCents = parseAmount(body.amountCents); const status = body.status === 'ACTIVE' ? 'ACTIVE' : 'PENDING'
    if (name.length < 3 || !email.includes('@') || whatsapp.length < 8 || !validRepresentativeDocument(document) || !/^[A-Z]{2}$/.test(state) || password.length < 8 || amountCents === null) return response.status(400).json({ error: 'REPRESENTATIVE_DATA_INVALID' })
    try { const result = await withTransaction(async (connection) => { const [[duplicate]] = await connection.execute('SELECT id FROM users WHERE email = ? OR cpf = ? LIMIT 1 FOR UPDATE', [email, document]); if (duplicate) throw Object.assign(new Error('REPRESENTATIVE_ALREADY_EXISTS'), { code: 'REPRESENTATIVE_ALREADY_EXISTS' }); const userId = randomUUID(); const referralCode = `REP${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`; await connection.execute("INSERT INTO users (id, role, status, name, cpf, email, whatsapp, password_hash, approved_at, approved_by, terms_accepted_at, privacy_acknowledged_at) VALUES (?, 'REPRESENTATIVE', ?, ?, ?, ?, ?, ?, IF(? = 'ACTIVE', UTC_TIMESTAMP(), NULL), IF(? = 'ACTIVE', ?, NULL), UTC_TIMESTAMP(), UTC_TIMESTAMP())", [userId, status, name, document, email, whatsapp, await hashPassword(password), status, status, request.auth.user.id]); await connection.execute('INSERT INTO representative_profiles (user_id, cpf_cnpj, city, state, referral_code, commission_amount_cents) VALUES (?, ?, ?, ?, ?, ?)', [userId, document, city, state, referralCode, amountCents]); await writeAuditWithExecutor(connection, request.auth.user.id, 'REPRESENTATIVE_CREATED_ADMIN', 'user', userId, { status, commissionAmountCents: amountCents }); return { id: userId, status, referralCode } }); response.status(201).json(result) } catch (error) { if (error.code === 'REPRESENTATIVE_ALREADY_EXISTS' || error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'REPRESENTATIVE_ALREADY_EXISTS' }); throw error }
  }))
  router.get('/api/admin/representatives/partners', requireAuth, requireRole('ADMINISTRATOR'), adminActive, asyncRoute(async (_request, response) => { const [items] = await getDatabasePool().execute(`SELECT c.id, c.legal_name, c.trade_name, c.status, l.representative_user_id FROM partner_companies c LEFT JOIN representative_partner_links l ON l.partner_company_id = c.id AND l.status = 'ACTIVE' ORDER BY c.legal_name`); response.json({ items }) }))
  router.get('/api/admin/representatives/:id', requireAuth, requireRole('ADMINISTRATOR'), adminActive, asyncRoute(async (request, response) => { const pool = getDatabasePool(); const [[representative]] = await pool.execute(`SELECT u.id, u.name, u.email, u.whatsapp, u.status, u.created_at, p.cpf_cnpj, p.city, p.state, p.referral_code, p.commission_amount_cents, p.commission_enabled FROM users u JOIN representative_profiles p ON p.user_id = u.id WHERE u.id = ? AND u.role = 'REPRESENTATIVE' LIMIT 1`, [request.params.id]); if (!representative) return response.status(404).json({ error: 'REPRESENTATIVE_NOT_FOUND' }); const [partners] = await pool.execute(`SELECT l.id AS link_id, l.status AS link_status, l.started_at, l.ended_at, c.id, c.legal_name, c.trade_name, c.status FROM representative_partner_links l JOIN partner_companies c ON c.id = l.partner_company_id WHERE l.representative_user_id = ? ORDER BY l.started_at DESC`, [request.params.id]); const [[wallet]] = await pool.execute('SELECT available_cents, reserved_cents FROM partner_wallet_balances WHERE beneficiary_user_id = ? AND financial_environment = ? LIMIT 1', [request.params.id, process.env.APP_ENV === 'production' ? 'PRODUCTION' : 'TEST']); const [ledger] = await pool.execute('SELECT entry_type, amount_cents, description, order_id, created_at FROM wallet_ledger WHERE beneficiary_user_id = ? ORDER BY created_at DESC LIMIT 100', [request.params.id]); const [[performance]] = await pool.execute(`SELECT COUNT(DISTINCT o.id) AS total_orders, COUNT(DISTINCT CASE WHEN o.operational_status = 'COMPLETED' THEN o.id END) AS completed_orders, COALESCE(SUM(CASE WHEN wl.entry_type = 'COMMISSION_CREDIT' THEN wl.amount_cents ELSE 0 END), 0) AS credited_cents, COALESCE(SUM(CASE WHEN wl.entry_type = 'COMMISSION_REVERSAL' THEN ABS(wl.amount_cents) ELSE 0 END), 0) AS reversed_cents FROM representative_partner_links l JOIN service_orders o ON o.partner_company_id = l.partner_company_id LEFT JOIN wallet_ledger wl ON wl.beneficiary_user_id = ? WHERE l.representative_user_id = ?`, [request.params.id, request.params.id]); response.json({ representative, partners, wallet: wallet || { available_cents: 0, reserved_cents: 0 }, ledger, performance }) }))
  router.patch('/api/admin/representatives/:id', requireAuth, requireRole('ADMINISTRATOR'), adminActive, requireCsrf, asyncRoute(async (request, response) => { const name = String(request.body?.name || '').trim().slice(0, 180); const email = String(request.body?.email || '').trim().toLowerCase(); const whatsapp = String(request.body?.whatsapp || '').trim().slice(0, 30); const city = String(request.body?.city || '').trim().slice(0, 120) || null; const state = String(request.body?.state || '').trim().toUpperCase(); if (name.length < 3 || !email.includes('@') || whatsapp.length < 8 || !/^[A-Z]{2}$/.test(state)) return response.status(400).json({ error: 'REPRESENTATIVE_DATA_INVALID' }); const [result] = await getDatabasePool().execute("UPDATE users u JOIN representative_profiles p ON p.user_id = u.id SET u.name = ?, u.email = ?, u.whatsapp = ?, p.city = ?, p.state = ?, u.updated_at = UTC_TIMESTAMP(), p.updated_at = UTC_TIMESTAMP() WHERE u.id = ? AND u.role = 'REPRESENTATIVE'", [name, email, whatsapp, city, state, request.params.id]); if (!result.affectedRows) return response.status(404).json({ error: 'REPRESENTATIVE_NOT_FOUND' }); await writeAuditWithExecutor(getDatabasePool(), request.auth.user.id, 'REPRESENTATIVE_UPDATED_ADMIN', 'user', request.params.id, { fields: ['name', 'email', 'whatsapp', 'city', 'state'] }); response.json({ id: request.params.id }) }))
  router.get('/api/admin/representative-commission-default', requireAuth, requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => { const [[row]] = await getDatabasePool().execute('SELECT representative_default_amount_cents FROM commission_settings WHERE id = ? LIMIT 1', ['45000000-0000-4000-8000-000000000001']); response.json({ amountCents: Number(row?.representative_default_amount_cents || 7500) }) }))
  router.patch('/api/admin/representative-commission-default', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => { const amountCents = Number(request.body?.amountCents); if (!Number.isSafeInteger(amountCents) || amountCents < 0 || amountCents > 100000000) return response.status(400).json({ error: 'REPRESENTATIVE_COMMISSION_INVALID' }); await getDatabasePool().execute('UPDATE commission_settings SET representative_default_amount_cents = ?, updated_by = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [amountCents, request.auth.user.id, '45000000-0000-4000-8000-000000000001']); await writeAuditWithExecutor(getDatabasePool(), request.auth.user.id, 'REPRESENTATIVE_DEFAULT_COMMISSION_UPDATED', 'commission_settings', '45000000-0000-4000-8000-000000000001', { amountCents }); response.json({ amountCents }) }))
  router.patch('/api/admin/representatives/:id/status', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const status = String(request.body?.status || '').toUpperCase(); if (!['ACTIVE', 'REJECTED', 'SUSPENDED'].includes(status)) return response.status(400).json({ error: 'REPRESENTATIVE_STATUS_INVALID' })
    await withTransaction(async (connection) => { const [result] = await connection.execute("UPDATE users SET status = ?, approved_at = IF(? = 'ACTIVE', COALESCE(approved_at, UTC_TIMESTAMP()), approved_at), approved_by = IF(? = 'ACTIVE', ?, approved_by), updated_at = UTC_TIMESTAMP() WHERE id = ? AND role = 'REPRESENTATIVE'", [status, status, status, request.auth.user.id, request.params.id]); if (result.affectedRows !== 1) throw Object.assign(new Error('REPRESENTATIVE_NOT_FOUND'), { code: 'REPRESENTATIVE_NOT_FOUND' }); await writeAuditWithExecutor(connection, request.auth.user.id, `REPRESENTATIVE_${status}`, 'user', request.params.id, {}) })
    response.json({ id: request.params.id, status })
  }))
  router.patch('/api/admin/representatives/:id/commission', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const amountCents = Number(request.body?.amountCents); const enabled = request.body?.enabled !== false; if (!Number.isSafeInteger(amountCents) || amountCents < 0 || amountCents > 100000000) return response.status(400).json({ error: 'REPRESENTATIVE_COMMISSION_INVALID' })
    const [result] = await getDatabasePool().execute("UPDATE representative_profiles SET commission_amount_cents = ?, commission_enabled = ?, updated_at = UTC_TIMESTAMP() WHERE user_id = ?", [amountCents, enabled ? 1 : 0, request.params.id]); if (result.affectedRows !== 1) return response.status(404).json({ error: 'REPRESENTATIVE_NOT_FOUND' }); await writeAuditWithExecutor(getDatabasePool(), request.auth.user.id, 'REPRESENTATIVE_COMMISSION_UPDATED', 'user', request.params.id, { enabled }); response.json({ id: request.params.id, amountCents, enabled })
  }))
  router.post('/api/representative/withdrawals', requireAuth, requireRole('REPRESENTATIVE'), activeAccount, requireCsrf, validateWithdrawalRequest, asyncRoute(async (request, response) => {
    const environment = process.env.APP_ENV === 'production' ? 'PRODUCTION' : 'TEST'; const amount = Number(request.body?.amountCents); const pixKey = String(request.body?.pixKey || '').trim().slice(0, 180); const beneficiary = String(request.body?.beneficiaryName || '').trim().slice(0, 180); if (!Number.isSafeInteger(amount) || amount <= 0 || !pixKey || !beneficiary) return response.status(400).json({ error: 'WITHDRAWAL_DATA_INVALID' })
    const pixKeyType = String(request.body?.pixKeyType || '').trim().slice(0, 40) || null
    const result = await withTransaction(async (connection) => { const [[wallet]] = await connection.execute('SELECT available_cents, reserved_cents FROM partner_wallet_balances WHERE beneficiary_user_id = ? AND financial_environment = ? FOR UPDATE', [request.auth.user.id, environment]); const available = Number(wallet?.available_cents || 0) - Number(wallet?.reserved_cents || 0); if (amount > available) throw Object.assign(new Error('WITHDRAWAL_BALANCE_INSUFFICIENT'), { code: 'WITHDRAWAL_BALANCE_INSUFFICIENT' }); const [[existing]] = await connection.execute("SELECT id, status FROM withdrawal_requests WHERE beneficiary_user_id = ? AND partner_company_id IS NULL AND financial_environment = ? AND amount_cents = ? AND pix_key = ? AND beneficiary_name = ? AND status IN ('REQUESTED', 'APPROVED') ORDER BY created_at DESC LIMIT 1 FOR UPDATE", [request.auth.user.id, environment, amount, pixKey, beneficiary]); if (existing) return { id: existing.id, status: existing.status, environment, reused: true }; const id = randomUUID(); await connection.execute('INSERT INTO withdrawal_requests (id, partner_company_id, beneficiary_user_id, financial_environment, amount_cents, pix_key, beneficiary_name) VALUES (?, NULL, ?, ?, ?, ?, ?)', [id, request.auth.user.id, environment, amount, pixKey, beneficiary]); await connection.execute('UPDATE partner_wallet_balances SET reserved_cents = reserved_cents + ?, updated_at = UTC_TIMESTAMP() WHERE beneficiary_user_id = ? AND financial_environment = ?', [amount, request.auth.user.id, environment]); await writeAuditWithExecutor(connection, request.auth.user.id, 'REPRESENTATIVE_WITHDRAWAL_REQUESTED', 'withdrawal_request', id, { amountCents: amount, environment, pixKeyType }); return { id, status: 'REQUESTED', environment } }); response.status(201).json(result)
  }))
  return router
}
