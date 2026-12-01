import { createHash, randomInt, randomUUID } from 'node:crypto'
import { getDatabasePool } from './database.js'

export const REFERRAL_COOKIE = 'doc_motor_referral_visitor'
const PROTECTION_DAYS = 15

const visitorHash = (value) => createHash('sha256').update(String(value)).digest('hex')

export function readReferralVisitor(request) {
  const cookieHeader = request && request.headers ? request.headers.cookie : ''
  const raw = String(cookieHeader || '').split(';').map((item) => item.trim()).find((item) => item.startsWith(`${REFERRAL_COOKIE}=`))
  return raw ? decodeURIComponent(raw.slice(REFERRAL_COOKIE.length + 1)) : null
}

export function newReferralVisitor() { return randomUUID() }

export function referralCode() {
  return String(randomInt(1000, 10000))
}

export async function ensurePartnerReferral(connection, partnerCompanyId) {
  const [[existing]] = await connection.execute("SELECT referral_code AS referralCode, status FROM partner_referrals WHERE partner_company_id = ? LIMIT 1", [partnerCompanyId])
  if (existing) return existing
  for (let attempt = 0; attempt < 12; attempt += 1) {
    try {
      const code = referralCode()
      await connection.execute('INSERT INTO partner_referrals (id, partner_company_id, referral_code, status) VALUES (?, ?, ?, \'ACTIVE\')', [randomUUID(), partnerCompanyId, code])
      return { referralCode: code, status: 'ACTIVE' }
    } catch (error) {
      if (error.code !== 'ER_DUP_ENTRY') throw error
    }
  }
  throw Object.assign(new Error('REFERRAL_CODE_UNAVAILABLE'), { code: 'REFERRAL_CODE_UNAVAILABLE' })
}

export async function recordReferralVisit({ pool = getDatabasePool(), code, visitorId, clientUserId = null, now = new Date() }) {
  const normalizedCode = String(code || '').replace(/^ref/i, '').trim()
  if (!/^\d{4,8}$/.test(normalizedCode)) return { accepted: false, reason: 'INVALID_CODE' }
  const [[partner]] = await pool.execute("SELECT partner_company_id AS partnerCompanyId, referral_code AS referralCode FROM partner_referrals r JOIN partner_companies c ON c.id = r.partner_company_id WHERE r.referral_code = ? AND r.status = 'ACTIVE' AND c.status = 'ACTIVE' LIMIT 1", [normalizedCode])
  if (!partner) return { accepted: false, reason: 'REFERRAL_NOT_AVAILABLE' }
  const hash = visitorHash(visitorId)
  const [[current]] = await pool.execute('SELECT partner_company_id AS partnerCompanyId, protected_until AS protectedUntil FROM referral_attributions WHERE visitor_hash = ? LIMIT 1', [hash])
  const nowTime = now.getTime()
  const protectedUntil = current?.protectedUntil ? new Date(current.protectedUntil).getTime() : 0
  if (current && protectedUntil > nowTime) {
    await pool.execute('INSERT INTO referral_events (id, visitor_hash, client_user_id, partner_company_id, referral_code, event_type, accepted, protected_until) VALUES (?, ?, ?, ?, ?, \'PROTECTED_RETAINED\', 0, ?)', [randomUUID(), hash, clientUserId, partner.partnerCompanyId, partner.referralCode, new Date(protectedUntil)])
    return { accepted: true, partnerCompanyId: current.partnerCompanyId, protectedUntil: new Date(protectedUntil), retained: true }
  }
  const nextProtection = new Date(nowTime + PROTECTION_DAYS * 86400000)
  await pool.execute(`INSERT INTO referral_attributions (id, visitor_hash, client_user_id, partner_company_id, referral_code, first_indication_at, last_indication_at, protected_until)
    VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP(), ?)
    ON DUPLICATE KEY UPDATE client_user_id = COALESCE(VALUES(client_user_id), client_user_id), partner_company_id = VALUES(partner_company_id), referral_code = VALUES(referral_code), last_indication_at = UTC_TIMESTAMP(), protected_until = VALUES(protected_until)`, [randomUUID(), hash, clientUserId, partner.partnerCompanyId, partner.referralCode, nextProtection])
  await pool.execute('INSERT INTO referral_events (id, visitor_hash, client_user_id, partner_company_id, referral_code, event_type, accepted, protected_until) VALUES (?, ?, ?, ?, ?, \'ATTRIBUTED\', 1, ?)', [randomUUID(), hash, clientUserId, partner.partnerCompanyId, partner.referralCode, nextProtection])
  return { accepted: true, partnerCompanyId: partner.partnerCompanyId, protectedUntil: nextProtection, retained: false }
}

export async function currentReferralAttribution(pool, { visitorId, clientUserId = null }) {
  if (!visitorId && !clientUserId) return null
  const hash = visitorId ? visitorHash(visitorId) : ''
  const [[row]] = await pool.execute(`SELECT partner_company_id AS partnerCompanyId, referral_code AS referralCode, protected_until AS protectedUntil, last_indication_at AS lastIndicationAt
    FROM referral_attributions WHERE (visitor_hash = ? OR (? IS NOT NULL AND client_user_id = ?)) ORDER BY protected_until DESC LIMIT 1`, [hash, clientUserId, clientUserId])
  if (!row) return null
  return row
}

export async function associateReferralVisitor(pool, { visitorId, clientUserId }) {
  if (!visitorId || !clientUserId) return { associated: false }
  const [result] = await pool.execute(
    'UPDATE referral_attributions SET client_user_id = COALESCE(client_user_id, ?) WHERE visitor_hash = ? AND client_user_id IS NULL',
    [clientUserId, visitorHash(visitorId)],
  )
  return { associated: result.affectedRows > 0 }
}
