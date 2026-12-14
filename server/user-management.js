/* Central administrativa de usuários e conversões de perfil.
 *
 * Esta camada não substitui os fluxos comerciais existentes. Ela oferece uma
 * visão administrativa unificada e coordena somente mudanças de identidade do
 * usuário, preservando perfis históricos, carteiras e snapshots.
 */
import express from 'express'
import { randomUUID } from 'node:crypto'
import { getDatabasePool, withTransaction } from './database.js'
import { config } from './config.js'
import { ensureRepresentativePublicNumber } from './representatives.js'
import { DEFAULT_BRAND_CONFIG, readPublishedBrandConfig } from './brand-config.js'
import { createSmtpTransport, readSmtpConfiguration, smtpFrom } from './integrations/smtp.js'
import { passwordNotificationEmail } from './notification-transports.js'
import { hashPassword, isCnpj, isCpf, issuePasswordReset, normalizeDocument, passwordPolicyError, requireAuth, requireCsrf, requireRole, writeAuditWithExecutor } from './auth.js'

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const adminActive = (request, response, next) => request.auth?.user.status === 'ACTIVE' ? next() : response.status(403).json({ error: 'ACCOUNT_NOT_ACTIVE' })
const allowedRoles = new Set(['CLIENT', 'PARTNER', 'REPRESENTATIVE'])
const allowedStatuses = new Set(['ACTIVE', 'PENDING', 'SUSPENDED', 'DISABLED'])
const linkPolicies = new Set(['END', 'TRANSFER'])
const sortColumns = { newest: 'u.created_at DESC, u.id DESC', oldest: 'u.created_at ASC, u.id ASC', name: 'u.name ASC, u.id ASC', email: 'u.email ASC, u.id ASC', status: 'u.status ASC, u.created_at DESC' }

const error = (code, statusCode = 400, details = undefined) => Object.assign(new Error(code), { code, statusCode, details })
const asText = (value, max = 180) => String(value ?? '').trim().slice(0, max)
const asDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || '')) ? String(value) : null
const asAmountCents = (value) => {
  if (value === undefined || value === null || value === '') return null
  const amount = Number(value)
  return Number.isSafeInteger(amount) && amount >= 0 && amount <= 100000000 ? amount : null
}
const validCompanyDocument = (personType, value) => {
  const document = normalizeDocument(value)
  if (personType === 'PF') return isCpf(document) ? document : null
  if (personType === 'PJ') return isCnpj(document) ? document : null
  return null
}

async function createAdministrativeUser(actorId, body) {
  const role = asText(body.role, 24).toUpperCase()
  if (!allowedRoles.has(role)) throw error('TARGET_ROLE_INVALID')
  const name = asText(body.name); const email = asText(body.email, 255).toLowerCase(); const whatsapp = asText(body.whatsapp, 30)
  if (name.length < 3 || !email.includes('@')) throw error('USER_DATA_INVALID')
  const status = allowedStatuses.has(String(body.status || '').toUpperCase()) ? String(body.status).toUpperCase() : 'PENDING'
  const password = asText(body.password, 128)
  if (password && passwordPolicyError(password, role)) throw error('PASSWORD_POLICY_INVALID')
  const user = await withTransaction(async (connection) => {
    const userId = randomUUID(); const current = { id: userId, role, status, name, email, whatsapp, cpf: normalizeDocument(body.cpfCnpj || body.cpf || '') || null }
    await connection.execute("INSERT INTO users (id,role,status,name,email,cpf,whatsapp,password_hash,approved_at,approved_by,terms_accepted_at,privacy_acknowledged_at) VALUES (?,?,?,?,?,?,?, ?,IF(?='ACTIVE',UTC_TIMESTAMP(),NULL),IF(?='ACTIVE',?,NULL),UTC_TIMESTAMP(),UTC_TIMESTAMP())", [userId, role, status, name, email, current.cpf, whatsapp || null, password ? await hashPassword(password) : await hashPassword(randomUUID()), status, status, actorId])
    if (role === 'CLIENT') await connection.execute('INSERT INTO client_profiles (user_id) VALUES (?)', [userId])
    if (role === 'REPRESENTATIVE') await ensureRepresentativeProfile(connection, current, { commissionAmountCents: body.commissionAmountCents })
    if (role === 'PARTNER') await ensurePartnerCompany(connection, current, { company: body.company, partnerCompanyId: body.partnerCompanyId }, actorId)
    await writeAuditWithExecutor(connection, actorId, 'USER_CREATED_ADMIN', 'user', userId, { role, status, passwordDelivery: password ? 'ADMIN_DEFINED' : 'RECOVERY_REQUIRED' })
    return { id: userId, role, status, name, email, cpf: current.cpf, whatsapp: whatsapp || null }
  })
  if (!password) await issuePasswordReset(user.id).catch(() => null)
  return { user, recoveryRequired: !password }
}

export function filtersFromQuery(query) {
  const filters = ['u.role <> \'ADMINISTRATOR\'']
  const params = []
  const role = String(query.role || '').toUpperCase()
  const status = String(query.status || '').toUpperCase()
  if (allowedRoles.has(role)) { filters.push('u.role = ?'); params.push(role) }
  if (allowedStatuses.has(status)) { filters.push('u.status = ?'); params.push(status) }
  const q = asText(query.q, 100)
  if (q) {
    const like = `%${q}%`
    filters.push(`(u.name LIKE ? OR u.email LIKE ? OR u.cpf LIKE ? OR u.whatsapp LIKE ?
      OR EXISTS (SELECT 1 FROM company_members sqm JOIN partner_companies sqc ON sqc.id = sqm.company_id WHERE sqm.user_id = u.id AND (sqc.legal_name LIKE ? OR sqc.trade_name LIKE ? OR sqc.cpf_cnpj LIKE ?))
      OR EXISTS (SELECT 1 FROM representative_profiles sqr WHERE sqr.user_id = u.id AND (sqr.cpf_cnpj LIKE ? OR sqr.referral_code LIKE ?)))`)
    params.push(like, like, like, like, like, like, like, like, like)
  }
  const from = asDate(query.createdFrom)
  const to = asDate(query.createdTo)
  if (from) { filters.push('u.created_at >= ?'); params.push(`${from} 00:00:00`) }
  if (to) { filters.push('u.created_at < DATE_ADD(?, INTERVAL 1 DAY)'); params.push(`${to} 00:00:00`) }
  return { where: filters.join(' AND '), params }
}

async function listUsers(request) {
  const page = Math.max(1, Number.parseInt(String(request.query.page || '1'), 10) || 1)
  const pageSize = Math.min(50, Math.max(10, Number.parseInt(String(request.query.pageSize || '20'), 10) || 20))
  const { where, params } = filtersFromQuery(request.query)
  const order = sortColumns[String(request.query.sort || 'newest')] || sortColumns.newest
  const pool = getDatabasePool()
  const [items] = await pool.execute(`
    SELECT u.id, u.role, u.status, u.name, u.email, u.cpf, u.whatsapp, u.created_at, u.last_login_at,
      pc.company_id, pc.company_name, pc.company_status,
      rp.referral_code, rp.public_referral_number,
      (SELECT COUNT(*) FROM representative_partner_links rpl WHERE rpl.representative_user_id = u.id AND rpl.status = 'ACTIVE') AS linked_partners
    FROM users u
    LEFT JOIN (
      SELECT cm.user_id, MIN(c.id) AS company_id,
        MIN(COALESCE(NULLIF(c.trade_name, ''), c.legal_name)) AS company_name,
        MIN(c.status) AS company_status
      FROM company_members cm JOIN partner_companies c ON c.id = cm.company_id
      GROUP BY cm.user_id
    ) pc ON pc.user_id = u.id
    LEFT JOIN representative_profiles rp ON rp.user_id = u.id
    WHERE ${where}
    ORDER BY ${order}
    LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize])
  const [[count]] = await pool.execute(`SELECT COUNT(*) AS total FROM users u WHERE ${where}`, params)
  const [[metrics]] = await pool.execute(`SELECT
    COUNT(*) AS total,
    SUM(u.role = 'CLIENT') AS clients,
    SUM(u.role = 'PARTNER') AS partners,
    SUM(u.role = 'REPRESENTATIVE') AS representatives,
    SUM(u.status = 'ACTIVE') AS active,
    SUM(u.status = 'PENDING') AS pending,
    SUM(u.status = 'SUSPENDED') AS suspended
    FROM users u WHERE ${where}`, params)
  return { items, page, pageSize, total: Number(count?.total || 0), metrics: Object.fromEntries(Object.entries(metrics || {}).map(([key, value]) => [key, Number(value || 0)])) }
}

async function fetchUserDetail(userId) {
  const pool = getDatabasePool()
  const [[user]] = await pool.execute(`SELECT u.id,u.role,u.status,u.name,u.email,u.cpf,u.whatsapp,u.terms_accepted_at,
    u.privacy_acknowledged_at,u.approved_at,u.last_login_at,u.created_at,u.updated_at,
    EXISTS (SELECT 1 FROM google_identities gi WHERE gi.user_id=u.id) AS google_linked
    FROM users u WHERE u.id = ? AND u.role <> 'ADMINISTRATOR' LIMIT 1`, [userId])
  if (!user) throw error('USER_NOT_FOUND', 404)
  const [companies] = await pool.execute(`SELECT c.id,c.person_type,c.legal_name,c.trade_name,c.cpf_cnpj,c.responsible_name,c.email,c.whatsapp,c.segment,c.status,cm.company_role,cm.created_at AS membership_created_at
    FROM company_members cm JOIN partner_companies c ON c.id=cm.company_id WHERE cm.user_id=? ORDER BY cm.created_at`, [userId])
  const [[representative]] = await pool.execute(`SELECT user_id,cpf_cnpj,city,state,referral_code,public_referral_number,commission_amount_cents,commission_enabled,created_at,updated_at
    FROM representative_profiles WHERE user_id=? LIMIT 1`, [userId])
  const [links] = await pool.execute(`SELECT l.id,l.status,l.source,l.started_at,l.ended_at,c.id AS partner_company_id,COALESCE(NULLIF(c.trade_name,''),c.legal_name) AS company_name,c.status AS company_status
    FROM representative_partner_links l JOIN partner_companies c ON c.id=l.partner_company_id WHERE l.representative_user_id=? ORDER BY l.started_at DESC LIMIT 100`, [userId])
  const companyIds = companies.map((item) => item.id)
  const companyPlaceholders = companyIds.map(() => '?').join(',')
  const beneficiaryWhere = companyIds.length ? `(beneficiary_user_id = ? OR partner_company_id IN (${companyPlaceholders}))` : 'beneficiary_user_id = ?'
  const beneficiaryParams = [userId, ...companyIds]
  const [wallets] = await pool.execute(`SELECT partner_company_id,beneficiary_user_id,financial_environment,available_cents,reserved_cents,updated_at FROM partner_wallet_balances WHERE ${beneficiaryWhere} ORDER BY financial_environment`, beneficiaryParams)
  const [ledger] = await pool.execute(`SELECT id,partner_company_id,beneficiary_user_id,entry_type,amount_cents,financial_environment,description,order_id,created_at FROM wallet_ledger WHERE ${beneficiaryWhere} ORDER BY created_at DESC LIMIT 50`, beneficiaryParams)
  const [withdrawals] = await pool.execute(`SELECT id,partner_company_id,beneficiary_user_id,amount_cents,status,financial_environment,created_at,updated_at FROM withdrawal_requests WHERE ${beneficiaryWhere} ORDER BY created_at DESC LIMIT 50`, beneficiaryParams)
  const [[counts]] = await pool.execute(`SELECT
    (SELECT COUNT(*) FROM budgets WHERE client_user_id = ?) AS budgets,
    (SELECT COUNT(*) FROM service_orders WHERE client_user_id = ?) AS orders,
    (SELECT COUNT(*) FROM representative_client_referrals WHERE client_user_id = ?) AS direct_referrals`, [userId, userId, userId]).catch(() => [[{}]])
  const [audit] = await pool.execute(`SELECT action,entity_type,entity_id,metadata,created_at FROM audit_logs WHERE entity_type='user' AND entity_id=? ORDER BY created_at DESC LIMIT 50`, [userId])
  return { user: { ...user, google_linked: Boolean(user.google_linked) }, companies, representative: representative || null, links, wallets, ledger, withdrawals, counts: Object.fromEntries(Object.entries(counts || {}).map(([key, value]) => [key, Number(value || 0)])), audit }
}

async function roleImpact(userId, targetRole, executor = getDatabasePool()) {
  if (!allowedRoles.has(targetRole)) throw error('TARGET_ROLE_INVALID')
  const [[user]] = await executor.execute('SELECT id,role,status FROM users WHERE id=? AND role<>\'ADMINISTRATOR\' LIMIT 1 FOR UPDATE', [userId])
  if (!user) throw error('USER_NOT_FOUND', 404)
  const [[links]] = await executor.execute("SELECT COUNT(*) AS total FROM representative_partner_links WHERE representative_user_id=? AND status='ACTIVE' FOR UPDATE", [userId])
  const [[memberships]] = await executor.execute('SELECT COUNT(*) AS total, SUM(company_role=\'OWNER\') AS owners FROM company_members WHERE user_id=? FOR UPDATE', [userId])
  const [[ownedCompanies]] = await executor.execute("SELECT COUNT(*) AS total FROM company_members WHERE user_id=? AND company_role='OWNER'", [userId])
  const [[uncoveredCompanies]] = await executor.execute(`SELECT COUNT(*) AS total
    FROM company_members cm
    WHERE cm.user_id=? AND cm.company_role='OWNER'
      AND NOT EXISTS (
        SELECT 1 FROM company_members replacement
        JOIN users replacement_user ON replacement_user.id=replacement.user_id
        WHERE replacement.company_id=cm.company_id AND replacement.user_id<>?
          AND replacement.company_role='OWNER' AND replacement_user.role='PARTNER' AND replacement_user.status='ACTIVE'
      )`, [userId, userId])
  const [[withdrawals]] = await executor.execute("SELECT COUNT(*) AS total FROM withdrawal_requests WHERE (beneficiary_user_id=? OR partner_company_id IN (SELECT company_id FROM company_members WHERE user_id=?)) AND status IN ('REQUESTED','APPROVED') FOR UPDATE", [userId, userId])
  const [environments] = await executor.execute(`SELECT DISTINCT financial_environment FROM wallet_ledger WHERE beneficiary_user_id=?
    UNION SELECT DISTINCT financial_environment FROM partner_wallet_balances WHERE beneficiary_user_id=?`, [userId, userId])
  const activeLinks = Number(links?.total || 0)
  return {
    currentRole: user.role,
    targetRole,
    currentStatus: user.status,
    impacts: { activeRepresentativeLinks: activeLinks, companyMemberships: Number(memberships?.total || 0), ownedCompanies: Number(ownedCompanies?.total || 0), companiesWithoutAlternativeResponsible: Number(uncoveredCompanies?.total || 0), pendingWithdrawals: Number(withdrawals?.total || 0), financialEnvironments: environments.map((item) => item.financial_environment).filter(Boolean) },
    requiresRepresentativeLinkPolicy: activeLinks > 0 && user.role === 'REPRESENTATIVE' && targetRole !== 'REPRESENTATIVE',
    requiresPartnerResponsibilityPolicy: Number(ownedCompanies?.total || 0) > 0 && user.role === 'PARTNER' && targetRole !== 'PARTNER',
    preserved: ['user_id', 'pedidos', 'orçamentos', 'carteiras', 'ledger', 'saques', 'indicações', 'snapshots'],
  }
}

async function ensurePartnerCompany(connection, user, body, actorId) {
  const [memberships] = await connection.execute('SELECT company_id,company_role FROM company_members WHERE user_id=? ORDER BY created_at FOR UPDATE', [user.id])
  let companyId = asText(body.partnerCompanyId, 80) || memberships[0]?.company_id
  let companyStatus = null
  if (companyId) {
    const [[company]] = await connection.execute('SELECT id,status FROM partner_companies WHERE id=? FOR UPDATE', [companyId])
    if (!company) throw error('PARTNER_COMPANY_NOT_FOUND', 404)
    companyStatus = company.status
  } else {
    const company = body.company && typeof body.company === 'object' ? body.company : null
    const personType = asText(company?.personType, 2).toUpperCase()
    const legalName = asText(company?.legalName)
    const cpfCnpj = validCompanyDocument(personType, company?.cpfCnpj)
    const responsibleName = asText(company?.responsibleName || user.name)
    const email = asText(company?.email || user.email, 255).toLowerCase()
    const whatsapp = asText(company?.whatsapp || user.whatsapp, 30)
    const segment = asText(company?.segment, 80)
    companyStatus = ['PENDING', 'ACTIVE'].includes(String(company?.status || '').toUpperCase()) ? String(company.status).toUpperCase() : 'PENDING'
    if (!['PF', 'PJ'].includes(personType) || legalName.length < 3 || !cpfCnpj || !email.includes('@') || whatsapp.length < 8 || !segment) throw error('PARTNER_COMPANY_DATA_INVALID')
    companyId = randomUUID()
    await connection.execute(`INSERT INTO partner_companies (id,person_type,legal_name,trade_name,cpf_cnpj,responsible_name,email,whatsapp,zip_code,address,address_number,complement,neighborhood,city,state,segment,status)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [companyId, personType, legalName, asText(company?.tradeName) || null, cpfCnpj, responsibleName, email, whatsapp, asText(company?.zipCode, 10) || null, asText(company?.address) || null, asText(company?.addressNumber, 20) || null, asText(company?.complement, 120) || null, asText(company?.neighborhood, 120) || null, asText(company?.city, 120) || null, asText(company?.state, 2).toUpperCase() || null, segment, companyStatus])
  }
  await connection.execute(`UPDATE partner_companies
    SET status=?, approved_at=IF(?='ACTIVE',COALESCE(approved_at,UTC_TIMESTAMP()),NULL), approved_by=IF(?='ACTIVE',COALESCE(approved_by,?),NULL), rejection_reason=IF(?='ACTIVE',NULL,rejection_reason), updated_at=UTC_TIMESTAMP()
    WHERE id=?`, [companyStatus, companyStatus, companyStatus, actorId, companyStatus, companyId])
  if (!memberships.some((item) => item.company_id === companyId)) {
    const [[owner]] = await connection.execute("SELECT user_id FROM company_members WHERE company_id=? AND company_role='OWNER' LIMIT 1 FOR UPDATE", [companyId])
    await connection.execute('INSERT INTO company_members (company_id,user_id,company_role) VALUES (?,?,?)', [companyId, user.id, owner ? 'COLLABORATOR' : 'OWNER'])
  }
  return { companyId, companyStatus }
}

async function ensureRepresentativeProfile(connection, user, body) {
  const [[existing]] = await connection.execute('SELECT user_id,referral_code,commission_amount_cents FROM representative_profiles WHERE user_id=? FOR UPDATE', [user.id])
  const requestedAmount = asAmountCents(body.commissionAmountCents)
  if (body.commissionAmountCents !== undefined && requestedAmount === null) throw error('REPRESENTATIVE_COMMISSION_INVALID')
  let amountCents = requestedAmount
  if (!existing) {
    const [[settings]] = await connection.execute('SELECT representative_default_amount_cents FROM commission_settings WHERE id=? LIMIT 1', ['45000000-0000-4000-8000-000000000001'])
    amountCents = amountCents ?? asAmountCents(settings?.representative_default_amount_cents)
    if (amountCents === null) throw error('REPRESENTATIVE_COMMISSION_CONFIGURATION_MISSING', 503)
    const referralCode = `REP${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`
    await connection.execute(`INSERT INTO representative_profiles (user_id,cpf_cnpj,city,state,referral_code,commission_amount_cents)
      VALUES (?,?,?,?,?,?)`, [user.id, normalizeDocument(user.cpf || '') || null, asText(body.city, 120) || null, asText(body.state, 2).toUpperCase() || null, referralCode, amountCents])
  } else if (requestedAmount !== null) {
    await connection.execute('UPDATE representative_profiles SET commission_amount_cents=?, updated_at=UTC_TIMESTAMP() WHERE user_id=?', [requestedAmount, user.id])
  }
  return ensureRepresentativePublicNumber(connection, user.id)
}

async function reconcileRepresentativeLinks(connection, user, targetRole, body, actorId) {
  if (user.role !== 'REPRESENTATIVE' || targetRole === 'REPRESENTATIVE') return { policy: null, transferred: 0, ended: 0 }
  const [links] = await connection.execute("SELECT id,partner_company_id FROM representative_partner_links WHERE representative_user_id=? AND status='ACTIVE' ORDER BY started_at FOR UPDATE", [user.id])
  if (!links.length) return { policy: null, transferred: 0, ended: 0 }
  const policy = asText(body.linkPolicy, 24).toUpperCase()
  if (!linkPolicies.has(policy)) throw error('ACTIVE_REPRESENTATIVE_LINKS_REQUIRE_DECISION', 409)
  if (policy === 'END') {
    await connection.execute("UPDATE representative_partner_links SET status='ENDED', ended_at=COALESCE(ended_at,UTC_TIMESTAMP()), updated_at=UTC_TIMESTAMP() WHERE representative_user_id=? AND status='ACTIVE'", [user.id])
    await writeAuditWithExecutor(connection, actorId, 'REPRESENTATIVE_LINKS_ENDED_ROLE_CHANGE', 'user', user.id, { count: links.length, targetRole })
    return { policy, transferred: 0, ended: links.length }
  }
  const replacementId = asText(body.replacementRepresentativeUserId, 80)
  const [[replacement]] = await connection.execute("SELECT id FROM users WHERE id=? AND id<>? AND role='REPRESENTATIVE' AND status='ACTIVE' FOR UPDATE", [replacementId, user.id])
  if (!replacement) throw error('REPRESENTATIVE_TRANSFER_TARGET_INVALID', 409)
  let transferred = 0
  for (const link of links) {
    const [[existing]] = await connection.execute("SELECT id FROM representative_partner_links WHERE representative_user_id=? AND partner_company_id=? AND status='ACTIVE' LIMIT 1 FOR UPDATE", [replacementId, link.partner_company_id])
    await connection.execute("UPDATE representative_partner_links SET status='ENDED', ended_at=COALESCE(ended_at,UTC_TIMESTAMP()), updated_at=UTC_TIMESTAMP() WHERE id=? AND status='ACTIVE'", [link.id])
    if (!existing) {
      await connection.execute("INSERT INTO representative_partner_links (id,representative_user_id,partner_company_id,status,source,assigned_by) VALUES (?,?,?,'ACTIVE','ADMIN_TRANSFER',?)", [randomUUID(), replacementId, link.partner_company_id, actorId])
    }
    transferred += 1
  }
  await writeAuditWithExecutor(connection, actorId, 'REPRESENTATIVE_LINKS_TRANSFERRED_ROLE_CHANGE', 'user', user.id, { count: transferred, replacementRepresentativeUserId: replacementId, targetRole })
  return { policy, transferred, ended: links.length }
}

async function reconcilePartnerOwnership(connection, user, targetRole, body, actorId) {
  if (user.role !== 'PARTNER' || targetRole === 'PARTNER') return { policy: null, transferred: 0, demoted: 0 }
  const [ownedCompanies] = await connection.execute("SELECT cm.company_id,c.status FROM company_members cm JOIN partner_companies c ON c.id=cm.company_id WHERE cm.user_id=? AND cm.company_role='OWNER' ORDER BY cm.company_id FOR UPDATE", [user.id])
  if (!ownedCompanies.length) return { policy: null, transferred: 0, demoted: 0 }
  const policy = asText(body.partnerPolicy, 24).toUpperCase()
  if (!linkPolicies.has(policy)) throw error('PARTNER_COMPANY_RESPONSIBILITY_REQUIRE_DECISION', 409)
  const replacementId = asText(body.replacementPartnerUserId, 80)
  if (policy === 'TRANSFER') {
    const [[replacement]] = await connection.execute("SELECT id FROM users WHERE id=? AND id<>? AND role='PARTNER' AND status='ACTIVE' FOR UPDATE", [replacementId, user.id])
    if (!replacement) throw error('PARTNER_TRANSFER_TARGET_INVALID', 409)
  }
  let transferred = 0
  let demoted = 0
  for (const company of ownedCompanies) {
    const [owners] = await connection.execute("SELECT cm.user_id,u.role,u.status FROM company_members cm JOIN users u ON u.id=cm.user_id WHERE cm.company_id=? AND cm.company_role='OWNER' FOR UPDATE", [company.company_id])
    const alternative = owners.some((owner) => owner.user_id !== user.id && owner.role === 'PARTNER' && owner.status === 'ACTIVE')
    if (policy === 'END' && !alternative) throw error('COMPANY_RESPONSIBLE_REQUIRED', 409, { companyId: company.company_id })
    if (policy === 'TRANSFER') {
      const [[membership]] = await connection.execute('SELECT company_role FROM company_members WHERE company_id=? AND user_id=? FOR UPDATE', [company.company_id, replacementId])
      if (membership?.company_role !== 'OWNER') {
        if (membership) await connection.execute("UPDATE company_members SET company_role='OWNER' WHERE company_id=? AND user_id=?", [company.company_id, replacementId])
        else await connection.execute("INSERT INTO company_members (company_id,user_id,company_role) VALUES (?,?,'OWNER')", [company.company_id, replacementId])
      }
      await connection.execute("UPDATE company_members SET company_role='COLLABORATOR' WHERE company_id=? AND user_id=? AND company_role='OWNER'", [company.company_id, user.id])
      transferred += 1
    } else {
      await connection.execute("UPDATE company_members SET company_role='COLLABORATOR' WHERE company_id=? AND user_id=? AND company_role='OWNER'", [company.company_id, user.id])
      demoted += 1
    }
  }
  await writeAuditWithExecutor(connection, actorId, policy === 'TRANSFER' ? 'PARTNER_COMPANY_RESPONSIBILITY_TRANSFERRED' : 'PARTNER_COMPANY_RESPONSIBILITY_ENDED', 'user', user.id, { count: ownedCompanies.length, replacementPartnerUserId: policy === 'TRANSFER' ? replacementId : null, targetRole })
  return { policy, transferred, demoted }
}

export async function convertUser(userId, actorId, body) {
  const targetRole = asText(body.targetRole, 24).toUpperCase()
  if (!allowedRoles.has(targetRole)) throw error('TARGET_ROLE_INVALID')
  const expectedRole = asText(body.expectedRole, 24).toUpperCase()
  if (!allowedRoles.has(expectedRole)) throw error('EXPECTED_ROLE_REQUIRED')
  if (body.confirm !== true) throw error('ROLE_CHANGE_CONFIRMATION_REQUIRED')
  const reason = asText(body.reason, 500)
  if (reason.length < 10) throw error('ROLE_CHANGE_REASON_REQUIRED')
  return withTransaction(async (connection) => {
    const [[user]] = await connection.execute("SELECT id,role,status,name,email,cpf,whatsapp FROM users WHERE id=? AND role<>'ADMINISTRATOR' FOR UPDATE", [userId])
    if (!user) throw error('USER_NOT_FOUND', 404)
    if (user.role !== expectedRole) throw error('ROLE_CHANGED_CONCURRENTLY', 409, { currentRole: user.role })
    const impacts = await roleImpact(userId, targetRole, connection)
    const representativeLinks = await reconcileRepresentativeLinks(connection, user, targetRole, body, actorId)
    const partnerOwnership = await reconcilePartnerOwnership(connection, user, targetRole, body, actorId)
    let companyId = null
    let companyStatus = null
    if (targetRole === 'PARTNER') {
      const company = await ensurePartnerCompany(connection, user, body, actorId)
      companyId = company.companyId
      companyStatus = company.companyStatus
    }
    if (targetRole === 'REPRESENTATIVE') await ensureRepresentativeProfile(connection, user, body)
    if (targetRole === 'CLIENT') await connection.execute('INSERT INTO client_profiles (user_id) VALUES (?) ON DUPLICATE KEY UPDATE updated_at=UTC_TIMESTAMP()', [userId])
    const nextStatus = targetRole === 'PARTNER' && companyStatus === 'PENDING' && user.status === 'ACTIVE' ? 'PENDING' : targetRole === 'PARTNER' && companyStatus === 'ACTIVE' && user.status === 'PENDING' ? 'ACTIVE' : user.status
    await connection.execute("UPDATE users SET role=?, status=?, approved_at=IF(?='ACTIVE',COALESCE(approved_at,UTC_TIMESTAMP()),approved_at), approved_by=IF(?='ACTIVE',COALESCE(approved_by,?),approved_by), updated_at=UTC_TIMESTAMP() WHERE id=?", [targetRole, nextStatus, nextStatus, nextStatus, actorId, userId])
    await connection.execute('UPDATE sessions SET revoked_at=COALESCE(revoked_at,UTC_TIMESTAMP()) WHERE user_id=?', [userId])
    await writeAuditWithExecutor(connection, actorId, 'USER_ROLE_CHANGED', 'user', userId, { previousRole: user.role, expectedRole, targetRole, reason, linkPolicy: body.linkPolicy || null, partnerPolicy: body.partnerPolicy || null, companyId, companyStatus, representativeLinks, partnerOwnership, impacts: impacts.impacts })
    return { id: userId, previousRole: user.role, role: targetRole, status: nextStatus, companyId, companyStatus, representativeLinks, partnerOwnership, preserved: impacts.preserved }
  })
}

function errorResponse(response, caught) {
  const status = Number(caught?.statusCode || (caught?.code === 'ER_DUP_ENTRY' ? 409 : 500))
  if (status >= 500) throw caught
  return response.status(status).json({ error: caught.code || 'USER_MANAGEMENT_FAILED', details: caught.details })
}

export function createUserManagementRouter({ databaseRequired }) {
  const router = express.Router()
  const admin = [databaseRequired, requireAuth, requireRole('ADMINISTRATOR'), adminActive]
  router.post('/api/admin/user-management/users', ...admin, requireCsrf, asyncRoute(async (request, response) => {
    try { return response.status(201).json(await createAdministrativeUser(request.auth.user.id, request.body || {})) } catch (caught) { return errorResponse(response, caught) }
  }))
  router.get('/api/admin/user-management', ...admin, asyncRoute(async (request, response) => response.json(await listUsers(request))))
  router.get('/api/admin/user-management/users/:id', ...admin, asyncRoute(async (request, response) => response.json(await fetchUserDetail(request.params.id))))
  router.get('/api/admin/user-management/users/:id/role-impact', ...admin, asyncRoute(async (request, response) => response.json(await roleImpact(request.params.id, asText(request.query.targetRole, 24).toUpperCase()))))
  router.patch('/api/admin/user-management/users/:id', ...admin, requireCsrf, asyncRoute(async (request, response) => {
    const fields = []; const values = []
    const allowed = { name: 180, email: 255, cpf: 14, whatsapp: 30 }
    for (const [key, max] of Object.entries(allowed)) if (Object.prototype.hasOwnProperty.call(request.body || {}, key)) { fields.push(key); values.push(key === 'cpf' ? (normalizeDocument(asText(request.body[key], max)) || null) : (key === 'email' ? asText(request.body[key], max).toLowerCase() : asText(request.body[key], max))) }
    if (!fields.length) return response.status(400).json({ error: 'NO_EDITABLE_FIELDS' })
    if (fields.includes('name') && values[fields.indexOf('name')].length < 3) return response.status(400).json({ error: 'USER_NAME_INVALID' })
    if (fields.includes('email') && !values[fields.indexOf('email')].includes('@')) return response.status(400).json({ error: 'USER_EMAIL_INVALID' })
    const assignments = fields.map((field) => `\`${field}\`=?`).join(', ')
    try {
      const [result] = await getDatabasePool().execute(`UPDATE users SET ${assignments},updated_at=UTC_TIMESTAMP() WHERE id=? AND role<>'ADMINISTRATOR'`, [...values, request.params.id])
      if (!result.affectedRows) return response.status(404).json({ error: 'USER_NOT_FOUND' })
      await writeAuditWithExecutor(getDatabasePool(), request.auth.user.id, 'USER_PROFILE_UPDATED_ADMIN', 'user', request.params.id, { fields })
      return response.json({ id: request.params.id, fields })
    } catch (caught) { if (caught.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'USER_DATA_ALREADY_EXISTS' }); throw caught }
  }))
  router.patch('/api/admin/user-management/users/:id/status', ...admin, requireCsrf, asyncRoute(async (request, response) => {
    const status = asText(request.body?.status, 24).toUpperCase()
    if (!['ACTIVE', 'SUSPENDED', 'DISABLED'].includes(status)) return response.status(400).json({ error: 'USER_STATUS_INVALID' })
    const result = await withTransaction(async (connection) => {
      const [[user]] = await connection.execute("SELECT id,role FROM users WHERE id=? AND role<>'ADMINISTRATOR' FOR UPDATE", [request.params.id])
      if (!user) throw error('USER_NOT_FOUND', 404)
      await connection.execute('UPDATE users SET status=?, approved_at=IF(?=\'ACTIVE\',COALESCE(approved_at,UTC_TIMESTAMP()),approved_at), approved_by=IF(?=\'ACTIVE\',?,approved_by), updated_at=UTC_TIMESTAMP() WHERE id=?', [status, status, status, request.auth.user.id, request.params.id])
      await writeAuditWithExecutor(connection, request.auth.user.id, `USER_${status}`, 'user', request.params.id, { reason: asText(request.body?.reason, 500) || null })
      return { id: request.params.id, status }
    })
    response.json(result)
  }))
  router.post('/api/admin/user-management/users/:id/role', ...admin, requireCsrf, asyncRoute(async (request, response) => {
    try { return response.json(await convertUser(request.params.id, request.auth.user.id, request.body || {})) } catch (caught) { return errorResponse(response, caught) }
  }))
  router.post('/api/admin/user-management/users/:id/password-recovery', ...admin, requireCsrf, asyncRoute(async (request, response) => {
    const [[user]] = await getDatabasePool().execute("SELECT id,name,email FROM users WHERE id=? AND role<>'ADMINISTRATOR' LIMIT 1", [request.params.id])
    if (!user) return response.status(404).json({ error: 'USER_NOT_FOUND' })
    if (config.appEnv !== 'production') { await writeAuditWithExecutor(getDatabasePool(), request.auth.user.id, 'USER_PASSWORD_RECOVERY_REQUESTED', 'user', user.id, { delivery: 'SIMULATED' }); return response.json({ status: 'SIMULATED', message: 'A recuperação foi registrada. O envio externo permanece desativado neste ambiente.' }) }
    const smtp = await readSmtpConfiguration()
    if (!smtp?.host || !smtp?.from || !smtp?.user || !smtp?.password) return response.status(503).json({ error: 'SMTP_CONFIGURATION_INCOMPLETE' })
    const token = await issuePasswordReset(user.id)
    const brand = await readPublishedBrandConfig().catch(() => DEFAULT_BRAND_CONFIG)
    const email = await passwordNotificationEmail(getDatabasePool(), user, brand, `${config.publicBaseUrl}/redefinir-senha?token=${encodeURIComponent(token)}`)
    await createSmtpTransport(smtp).sendMail({ from: smtpFrom(smtp), to: user.email, ...email })
    await writeAuditWithExecutor(getDatabasePool(), request.auth.user.id, 'USER_PASSWORD_RECOVERY_REQUESTED', 'user', user.id, { delivery: 'SMTP' })
    response.json({ status: 'SENT', message: 'Link de recuperação enviado pelo SMTP administrativo.' })
  }))
  return router
}
