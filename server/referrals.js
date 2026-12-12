import { createHash, randomUUID } from 'node:crypto'
import { getDatabasePool } from './database.js'

export const REFERRAL_COOKIE = 'doc_motor_referral_visitor'
const PROTECTION_DAYS = 15
export const REFERRAL_VISITOR_MAX_AGE_SECONDS = 180 * 86400

const visitorHash = (value) => createHash('sha256').update(String(value)).digest('hex')

export function readReferralVisitor(request) {
  const cookieHeader = request && request.headers ? request.headers.cookie : ''
  const raw = String(cookieHeader || '').split(';').map((item) => item.trim()).find((item) => item.startsWith(`${REFERRAL_COOKIE}=`))
  if (!raw) return null
  try { return decodeURIComponent(raw.slice(REFERRAL_COOKIE.length + 1)) || null } catch { return null }
}

export function newReferralVisitor() { return randomUUID() }

export function referralCode(sequence = 101) {
  const value = Number(sequence)
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('REFERRAL_CODE_SEQUENCE_INVALID')
  return String(value).padStart(4, '0')
}

export async function ensurePartnerReferral(connection, partnerCompanyId) {
  const [[existing]] = await connection.execute("SELECT referral_code AS referralCode, status FROM partner_referrals WHERE partner_company_id = ? LIMIT 1 FOR UPDATE", [partnerCompanyId])
  if (existing) return existing
  const [[maximum]] = await connection.execute("SELECT MAX(CAST(referral_code AS UNSIGNED)) AS maximum FROM partner_referrals WHERE referral_code REGEXP '^[0-9]+$'")
  const firstSequence = Math.max(101, Number(maximum?.maximum || 100) + 1)
  for (let attempt = 0; attempt < 24; attempt += 1) {
    try {
      const code = referralCode(firstSequence + attempt)
      await connection.execute('INSERT INTO partner_referrals (id, partner_company_id, referral_code, status) VALUES (?, ?, ?, \'ACTIVE\')', [randomUUID(), partnerCompanyId, code])
      return { referralCode: code, status: 'ACTIVE' }
    } catch (error) {
      if (error.code !== 'ER_DUP_ENTRY') throw error
      const [[created]] = await connection.execute("SELECT referral_code AS referralCode, status FROM partner_referrals WHERE partner_company_id = ? LIMIT 1", [partnerCompanyId])
      if (created) return created
    }
  }
  throw Object.assign(new Error('REFERRAL_CODE_UNAVAILABLE'), { code: 'REFERRAL_CODE_UNAVAILABLE' })
}

export async function recordReferralVisit({ pool = getDatabasePool(), code, visitorId, clientUserId = null, now = new Date() }) {
  const normalizedCode = String(code || '').replace(/^ref/i, '').trim().toUpperCase()
  if (!/^[A-Z0-9]{4,16}$/.test(normalizedCode)) return { accepted: false, reason: 'INVALID_CODE' }
  const run = async (connection) => {
    const [[partner]] = await connection.execute("SELECT partner_company_id AS partnerCompanyId, referral_code AS referralCode FROM partner_referrals r JOIN partner_companies c ON c.id = r.partner_company_id WHERE r.referral_code = ? AND r.status = 'ACTIVE' AND c.status = 'ACTIVE' LIMIT 1", [normalizedCode])
    if (!partner) return { accepted: false, reason: 'REFERRAL_NOT_AVAILABLE' }
    const hash = visitorHash(visitorId)
    if (clientUserId) {
      await connection.execute('SELECT id FROM users WHERE id=? FOR UPDATE',[clientUserId])
      const [[direct]] = await connection.execute('SELECT id FROM representative_client_referrals WHERE client_user_id=? LIMIT 1 FOR UPDATE',[clientUserId])
      if (direct) return {accepted:false, reason:'REFERRAL_ACCOUNT_ALREADY_ASSIGNED'}
    }
    const [[accountAttribution]] = clientUserId ? await connection.execute('SELECT partner_company_id AS partnerCompanyId, referral_code AS referralCode, protected_until AS protectedUntil FROM referral_attributions WHERE client_user_id = ? ORDER BY protected_until DESC, last_indication_at DESC LIMIT 1 FOR UPDATE', [clientUserId]) : [[]]
    const [[visitorAttribution]] = await connection.execute('SELECT partner_company_id AS partnerCompanyId, referral_code AS referralCode, client_user_id AS clientUserId, protected_until AS protectedUntil FROM referral_attributions WHERE visitor_hash = ? LIMIT 1 FOR UPDATE', [hash])
    const current = accountAttribution || (visitorAttribution && (!visitorAttribution.clientUserId || visitorAttribution.clientUserId === clientUserId) ? visitorAttribution : null)
    const nowTime = now.getTime()
    const protectedUntil = current?.protectedUntil ? new Date(current.protectedUntil).getTime() : 0
    if (current && protectedUntil > nowTime) {
      await connection.execute('INSERT INTO referral_events (id, visitor_hash, client_user_id, partner_company_id, referral_code, event_type, accepted, protected_until) VALUES (?, ?, ?, ?, ?, \'PROTECTED_RETAINED\', 0, ?)', [randomUUID(), hash, clientUserId || visitorAttribution?.clientUserId || null, current.partnerCompanyId, current.referralCode, new Date(protectedUntil)])
      return { accepted: true, partnerCompanyId: current.partnerCompanyId, protectedUntil: new Date(protectedUntil), retained: true }
    }
    const nextProtection = new Date(nowTime + PROTECTION_DAYS * 86400000)
    if (visitorAttribution && visitorAttribution.clientUserId && visitorAttribution.clientUserId !== clientUserId) return { accepted: false, reason: 'REFERRAL_ACCOUNT_CONFLICT' }
    await connection.execute(`INSERT INTO referral_attributions (id, visitor_hash, client_user_id, partner_company_id, referral_code, first_indication_at, last_indication_at, protected_until)
      VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP(), ?)
      ON DUPLICATE KEY UPDATE client_user_id = COALESCE(client_user_id, VALUES(client_user_id)), partner_company_id = VALUES(partner_company_id), referral_code = VALUES(referral_code), last_indication_at = UTC_TIMESTAMP(), protected_until = VALUES(protected_until)`, [randomUUID(), hash, clientUserId, partner.partnerCompanyId, partner.referralCode, nextProtection])
    await connection.execute('INSERT INTO referral_events (id, visitor_hash, client_user_id, partner_company_id, referral_code, event_type, accepted, protected_until) VALUES (?, ?, ?, ?, ?, \'ATTRIBUTED\', 1, ?)', [randomUUID(), hash, clientUserId, partner.partnerCompanyId, partner.referralCode, nextProtection])
    return { accepted: true, partnerCompanyId: partner.partnerCompanyId, protectedUntil: nextProtection, retained: false }
  }
  if (typeof pool.getConnection !== 'function') return run(pool)
  const connection = await pool.getConnection()
  try { await connection.beginTransaction(); const result = await run(connection); await connection.commit(); return result } catch (error) { await connection.rollback(); throw error } finally { connection.release() }
}

export async function currentReferralAttribution(pool, { visitorId, clientUserId = null }) {
  if (!visitorId && !clientUserId) return null
  const hash = visitorId ? visitorHash(visitorId) : ''
  const [[row]] = await pool.execute(`SELECT a.partner_company_id AS partnerCompanyId, a.referral_code AS referralCode, a.protected_until AS protectedUntil, a.last_indication_at AS lastIndicationAt
    FROM referral_attributions a JOIN partner_companies c ON c.id = a.partner_company_id AND c.status = 'ACTIVE'
    WHERE a.client_user_id = ? OR (a.visitor_hash = ? AND a.client_user_id IS NULL AND ? IS NULL)
    ORDER BY a.protected_until > UTC_TIMESTAMP() DESC, a.last_indication_at DESC LIMIT 1`, [clientUserId, hash, clientUserId])
  if (!row) return null
  return row
}

export async function associateReferralVisitor(pool, { visitorId, clientUserId }) {
  if (!visitorId || !clientUserId) return { associated: false }
  const run = async (connection) => {
    const hash = visitorHash(visitorId)
    const [[account]] = await connection.execute('SELECT partner_company_id AS partnerCompanyId, referral_code AS referralCode, protected_until AS protectedUntil FROM referral_attributions WHERE client_user_id = ? ORDER BY protected_until DESC, last_indication_at DESC LIMIT 1 FOR UPDATE', [clientUserId])
    const [[anonymous]] = await connection.execute('SELECT partner_company_id AS partnerCompanyId, referral_code AS referralCode, protected_until AS protectedUntil FROM referral_attributions WHERE visitor_hash = ? AND client_user_id IS NULL LIMIT 1 FOR UPDATE', [hash])
    if (!anonymous) return { associated: false }
    const accountUntil = account?.protectedUntil ? new Date(account.protectedUntil).getTime() : 0
    const anonymousUntil = anonymous.protectedUntil ? new Date(anonymous.protectedUntil).getTime() : 0
    if (account && accountUntil > Date.now() && account.partnerCompanyId !== anonymous.partnerCompanyId) {
      return { associated: false, retained: true, partnerCompanyId: account.partnerCompanyId, protectedUntil: account.protectedUntil }
    }
    const [result] = await connection.execute('UPDATE referral_attributions SET client_user_id = ? WHERE visitor_hash = ? AND client_user_id IS NULL', [clientUserId, hash])
    if (result.affectedRows > 0) await connection.execute(`INSERT INTO referral_events
      (id,visitor_hash,client_user_id,partner_company_id,referral_code,event_type,accepted,protected_until)
      VALUES (?,?,?,?,?,'CLIENT_ASSOCIATED',1,?)`, [randomUUID(), hash, clientUserId, anonymous.partnerCompanyId, anonymous.referralCode, new Date(Math.max(accountUntil, anonymousUntil))])
    return { associated: result.affectedRows > 0, partnerCompanyId: anonymous.partnerCompanyId, protectedUntil: new Date(Math.max(accountUntil, anonymousUntil)) }
  }
  if (typeof pool.getConnection !== 'function') return run(pool)
  const connection = await pool.getConnection()
  try { await connection.beginTransaction(); const result = await run(connection); await connection.commit(); return result } catch (error) { await connection.rollback(); throw error } finally { connection.release() }
}

export async function recordRepresentativeVisit({ pool = getDatabasePool(), code, visitorId, clientUserId = null, now = new Date() }) {
  const normalizedCode = String(code || '').trim().toUpperCase()
  if (!/^[A-Z0-9]{4,32}$/.test(normalizedCode) || !visitorId) return { accepted: false, reason: 'INVALID_CODE' }
  const run = async (connection) => {
    const [[representative]] = await connection.execute("SELECT p.user_id AS representativeUserId, p.referral_code AS referralCode FROM representative_profiles p JOIN users u ON u.id = p.user_id WHERE p.referral_code = ? AND u.role = 'REPRESENTATIVE' AND u.status = 'ACTIVE' LIMIT 1", [normalizedCode])
    if (!representative) return { accepted: false, reason: 'REFERRAL_NOT_AVAILABLE' }
    const hash = visitorHash(visitorId)
    if (clientUserId) await connection.execute('SELECT id FROM users WHERE id=? FOR UPDATE',[clientUserId])
    const [[partnerAccount]] = clientUserId ? await connection.execute('SELECT partner_company_id AS partnerCompanyId, protected_until AS protectedUntil FROM referral_attributions WHERE client_user_id = ? ORDER BY protected_until DESC LIMIT 1 FOR UPDATE', [clientUserId]) : [[]]
    const [[partnerVisitor]] = await connection.execute('SELECT partner_company_id AS partnerCompanyId, client_user_id AS clientUserId, protected_until AS protectedUntil FROM referral_attributions WHERE visitor_hash = ? LIMIT 1 FOR UPDATE', [hash])
    if (partnerAccount || (partnerVisitor && (!partnerVisitor.clientUserId || partnerVisitor.clientUserId === clientUserId))) return { accepted: false, reason: 'REFERRAL_ACCOUNT_ALREADY_ASSIGNED', partnerCompanyId: partnerAccount?.partnerCompanyId || partnerVisitor?.partnerCompanyId }
    const [[account]] = clientUserId ? await connection.execute('SELECT representative_user_id AS representativeUserId, protected_until AS protectedUntil FROM representative_client_referrals WHERE client_user_id = ? LIMIT 1 FOR UPDATE', [clientUserId]) : [[]]
    const [[visitor]] = await connection.execute('SELECT representative_user_id AS representativeUserId, client_user_id AS clientUserId, protected_until AS protectedUntil FROM representative_client_referrals WHERE visitor_hash = ? LIMIT 1 FOR UPDATE', [hash])
    const current = account || (visitor && (!visitor.clientUserId || visitor.clientUserId === clientUserId) ? visitor : null)
    const protectedUntil = current?.protectedUntil ? new Date(current.protectedUntil).getTime() : 0
    if (current && protectedUntil > now.getTime()) return { accepted: current.representativeUserId === representative.representativeUserId, retained: true, representativeUserId: current.representativeUserId, protectedUntil: new Date(protectedUntil) }
    if (account && account.representativeUserId !== representative.representativeUserId) return { accepted: false, reason: 'REFERRAL_ACCOUNT_CONFLICT', representativeUserId: account.representativeUserId }
    if (visitor?.clientUserId && visitor.clientUserId !== clientUserId) return { accepted: false, reason: 'REFERRAL_ACCOUNT_CONFLICT' }
    const nextProtection = new Date(now.getTime() + PROTECTION_DAYS * 86400000)
    await connection.execute(`INSERT INTO representative_client_referrals
      (id, representative_user_id, client_user_id, visitor_hash, referral_code, source, first_indication_at, last_indication_at, protected_until)
      VALUES (?, ?, ?, ?, ?, 'DIRECT_LINK', UTC_TIMESTAMP(), UTC_TIMESTAMP(), ?)
      ON DUPLICATE KEY UPDATE representative_user_id = VALUES(representative_user_id), client_user_id = COALESCE(client_user_id, VALUES(client_user_id)), referral_code = VALUES(referral_code), last_indication_at = UTC_TIMESTAMP(), protected_until = VALUES(protected_until)`, [randomUUID(), representative.representativeUserId, clientUserId, hash, representative.referralCode, nextProtection])
    return { accepted: true, representativeUserId: representative.representativeUserId, protectedUntil: nextProtection, retained: false }
  }
  if (typeof pool.getConnection !== 'function') return run(pool)
  const connection = await pool.getConnection()
  try { await connection.beginTransaction(); const result = await run(connection); await connection.commit(); return result } catch (error) { await connection.rollback(); throw error } finally { connection.release() }
}

export async function currentRepresentativeAttribution(pool, { visitorId, clientUserId = null }) {
  if (!visitorId && !clientUserId) return null
  const hash = visitorId ? visitorHash(visitorId) : ''
  const [[row]] = await pool.execute(`SELECT r.representative_user_id AS representativeUserId, r.referral_code AS referralCode, r.protected_until AS protectedUntil
    FROM representative_client_referrals r JOIN users u ON u.id = r.representative_user_id AND u.role = 'REPRESENTATIVE' AND u.status = 'ACTIVE'
    WHERE r.client_user_id = ? OR (r.visitor_hash = ? AND r.client_user_id IS NULL AND ? IS NULL)
    ORDER BY r.protected_until > UTC_TIMESTAMP() DESC, r.last_indication_at DESC LIMIT 1`, [clientUserId, hash, clientUserId])
  return row || null
}

export async function associateRepresentativeVisitor(pool, { visitorId, clientUserId }) {
  if (!visitorId || !clientUserId) return { associated: false }
  const run = async (connection) => {
    const hash = visitorHash(visitorId)
    const [[account]] = await connection.execute('SELECT representative_user_id AS representativeUserId, protected_until AS protectedUntil FROM representative_client_referrals WHERE client_user_id = ? LIMIT 1 FOR UPDATE', [clientUserId])
    const [[anonymous]] = await connection.execute('SELECT representative_user_id AS representativeUserId, referral_code AS referralCode, protected_until AS protectedUntil FROM representative_client_referrals WHERE visitor_hash = ? AND client_user_id IS NULL LIMIT 1 FOR UPDATE', [hash])
    if (!anonymous) return { associated: false, retained: Boolean(account) }
    if (account && account.representativeUserId !== anonymous.representativeUserId) return { associated: false, retained: true, representativeUserId: account.representativeUserId }
    const [result] = await connection.execute('UPDATE representative_client_referrals SET client_user_id = ? WHERE visitor_hash = ? AND client_user_id IS NULL', [clientUserId, hash])
    return { associated: result.affectedRows > 0, representativeUserId: anonymous.representativeUserId, protectedUntil: anonymous.protectedUntil }
  }
  if (typeof pool.getConnection !== 'function') return run(pool)
  const connection = await pool.getConnection()
  try { await connection.beginTransaction(); const result = await run(connection); await connection.commit(); return result } catch (error) { await connection.rollback(); throw error } finally { connection.release() }
}
