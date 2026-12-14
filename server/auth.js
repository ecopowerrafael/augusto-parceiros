/* global process */
import bcrypt from 'bcryptjs'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { z } from 'zod'
import { getDatabasePool } from './database.js'
import { isValidCpf } from './cpf.js'
import { config } from './config.js'

export const SESSION_COOKIE = 'doc_motor_session'
const SESSION_TTL_HOURS = 8
const PASSWORD_RESET_TTL_MINUTES = 30

const commonPasswords = new Set(['123456', '12345678', '123456789', '1234567890', '111111', '000000', 'senha', 'password', 'qwerty', 'admin', 'letmein'])
const basePasswordSchema = z.string().max(128, 'A senha deve ter no máximo 128 caracteres.')
const clientPasswordSchema = basePasswordSchema.min(6, 'A senha do cliente deve ter pelo menos 6 caracteres.').refine((value) => !isCommonPassword(value), 'Escolha uma senha menos comum.')
const partnerPasswordSchema = basePasswordSchema.min(8, 'A senha do parceiro deve ter pelo menos 8 caracteres.').refine((value) => !isCommonPassword(value), 'Escolha uma senha menos comum.')
const adminPasswordSchema = basePasswordSchema.min(12, 'A senha administrativa deve ter pelo menos 12 caracteres.').regex(/[a-z]/, 'A senha deve conter letra minúscula.').regex(/[A-Z]/, 'A senha deve conter letra maiúscula.').regex(/[0-9]/, 'A senha deve conter número.')

export function isCommonPassword(value) {
  const normalized = String(value || '').trim().toLowerCase()
  return commonPasswords.has(normalized) || (/^(.)\1+$/.test(normalized) && normalized.length >= 6)
}

export function passwordPolicyError(value, role) {
  const password = String(value || '')
  if (role === 'ADMINISTRATOR') {
    if (password.length < 12) return 'A senha administrativa deve ter pelo menos 12 caracteres.'
    if (!/[a-z]/.test(password)) return 'A senha deve conter letra minúscula.'
    if (!/[A-Z]/.test(password)) return 'A senha deve conter letra maiúscula.'
    if (!/[0-9]/.test(password)) return 'A senha deve conter número.'
    return null
  }
  const minimum = role === 'PARTNER' || role === 'COLLABORATOR' ? 8 : 6
  if (password.length < minimum) return `A senha deve ter pelo menos ${minimum} caracteres.`
  if (isCommonPassword(password)) return 'Escolha uma senha menos comum.'
  return null
}

export function passwordSchemaForRole(role) {
  if (role === 'ADMINISTRATOR') return adminPasswordSchema
  if (role === 'PARTNER' || role === 'COLLABORATOR') return partnerPasswordSchema
  return clientPasswordSchema
}

const basePersonSchema = (passwordSchema) => z.object({
  name: z.string().trim().min(3).max(180),
  email: z.string().trim().email().max(255),
  password: passwordSchema,
  passwordConfirmation: z.string(),
  acceptTerms: z.literal(true),
  privacyAcknowledgement: z.literal(true),
})

const matchingPasswords = (schema) => schema.refine((data) => data.password === data.passwordConfirmation, { path: ['passwordConfirmation'], message: 'As senhas não conferem.' })

export const contactFields = {
  cpf: z.string().trim().max(14).regex(/^[\d.-]+$/).refine(isCpf, 'CPF inválido.').transform(digits).optional(),
  whatsapp: z.string().trim().max(30).regex(/^[+\d() -]+$/).refine(value=>digits(value).length>=8,'Telefone inválido.').optional(),
}
const clientFields = basePersonSchema(clientPasswordSchema).extend(contactFields)
export const clientRegistrationSchema = matchingPasswords(clientFields)

const partnerFields = z.object({
  email: z.string().trim().email().max(255),
  whatsapp: z.string().trim().min(8).max(30),
  password: partnerPasswordSchema,
  passwordConfirmation: z.string(),
  acceptTerms: z.literal(true),
  privacyAcknowledgement: z.literal(true),
  personType: z.enum(['PF', 'PJ']).optional(),
  legalName: z.string().trim().min(3).max(180),
  tradeName: z.string().trim().max(180).optional().or(z.literal('')),
  cpfCnpj: z.string().trim().min(1, 'Informe o CPF ou CNPJ.').max(32),
  responsibleName: z.string().trim().min(3).max(180),
  zipCode: z.string().trim().max(10).optional().or(z.literal('')),
  address: z.string().trim().max(180).optional().or(z.literal('')),
  addressNumber: z.string().trim().max(20).optional().or(z.literal('')),
  complement: z.string().trim().max(120).optional().or(z.literal('')),
  neighborhood: z.string().trim().max(120).optional().or(z.literal('')),
  city: z.string().trim().max(120).optional().or(z.literal('')),
  state: z.string().trim().length(2).toUpperCase(),
  segment: z.enum(['Desmanche', 'Revenda de motores', 'Autopeças', 'Oficina mecânica', 'Centro automotivo', 'Revenda de veículos', 'Prestador de serviços', 'Outros']),
  representativeReferralCode: z.string().trim().max(32).optional().or(z.literal('')),
})
const checkCompanyDocument = (data, context) => {
  const document = normalizeDocument(data.cpfCnpj)
  const type = inferDocumentType(document)
  if (!type) context.addIssue({ code: z.ZodIssueCode.custom, path: ['cpfCnpj'], message: 'CPF ou CNPJ inválido.' })
  else if (type === 'PF' && !isCpf(document)) context.addIssue({ code: z.ZodIssueCode.custom, path: ['cpfCnpj'], message: 'CPF inválido. Confira os números digitados.' })
  else if (type === 'PJ' && !isCnpj(document)) context.addIssue({ code: z.ZodIssueCode.custom, path: ['cpfCnpj'], message: 'CNPJ inválido. Confira os dados digitados.' })
}
const checkOptionalDocument = (data, context) => {
  if (String(data.cpfCnpj || '').trim()) checkCompanyDocument(data, context)
}
export const partnerRegistrationSchema = matchingPasswords(partnerFields).superRefine(checkCompanyDocument)

export const collaboratorRegistrationSchema = matchingPasswords(z.object({
  name: z.string().trim().min(3).max(180),
  email: z.string().trim().email().max(255),
  whatsapp: z.string().trim().max(30).optional().or(z.literal('')),
  password: partnerPasswordSchema,
  passwordConfirmation: z.string(),
}))

const representativeFields = z.object({
  name: z.string().trim().min(3).max(180),
  email: z.string().trim().email().max(255),
  whatsapp: z.string().trim().min(8).max(30),
  cpfCnpj: z.string().trim().max(32).optional().or(z.literal('')),
  city: z.string().trim().max(120).optional().or(z.literal('')),
  state: z.string().trim().length(2).toUpperCase(),
  password: partnerPasswordSchema,
  passwordConfirmation: z.string(),
  acceptTerms: z.literal(true),
  privacyAcknowledgement: z.literal(true),
})
export const representativeRegistrationSchema = matchingPasswords(representativeFields).superRefine(checkOptionalDocument)

const socialFields = fields => fields.omit({password:true,passwordConfirmation:true})
export const googleRegistrationSchemas = {
  client: socialFields(clientFields),
  partner: socialFields(partnerFields).superRefine(checkCompanyDocument),
  representative: socialFields(representativeFields).superRefine(checkOptionalDocument),
}

export const loginSchema = z.object({ email: z.string().trim().email().max(255), password: z.string().min(1).max(128) })
export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().max(255).optional().or(z.literal('')),
  email: z.string().trim().max(255).optional().or(z.literal('')),
  document: z.string().trim().max(32).optional().or(z.literal('')),
}).superRefine((data, context) => {
  const identifier = data.identifier || data.email || data.document || ''
  if (!identifier) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['identifier'], message: 'Informe o e-mail ou CPF/CNPJ.' })
    return
  }
  if (!normalizeRecoveryIdentifier(identifier)) context.addIssue({ code: z.ZodIssueCode.custom, path: ['identifier'], message: 'Informe um e-mail, CPF ou CNPJ válido.' })
})
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: basePasswordSchema, newPasswordConfirmation: z.string() }).refine((data) => data.newPassword === data.newPasswordConfirmation, { path: ['newPasswordConfirmation'], message: 'As senhas não conferem.' })
export const resetPasswordSchema = z.object({ token: z.string().min(32), password: basePasswordSchema, passwordConfirmation: z.string() }).refine((data) => data.password === data.passwordConfirmation, { path: ['passwordConfirmation'], message: 'As senhas não conferem.' })

export function digits(value) {
  return String(value || '').replace(/\D/g, '')
}

export function normalizeDocument(value) {
  return String(value || '').toUpperCase().replace(/[^0-9A-Z]/g, '')
}

export function inferDocumentType(value) {
  const normalized = normalizeDocument(value)
  if (/^[0-9]{11}$/.test(normalized)) return 'PF'
  if (/^[A-Z0-9]{14}$/.test(normalized)) return 'PJ'
  return null
}

export function isCpf(value) {
  return isValidCpf(value)
}

export function isCnpj(value) {
  const cnpj = normalizeDocument(value)
  if (!/^[A-Z0-9]{14}$/.test(cnpj) || /^([A-Z0-9])\1+$/.test(cnpj) || !/[0-9]{2}$/.test(cnpj)) return false
  const valueOf = (character) => /[0-9]/.test(character) ? Number(character) : character.charCodeAt(0) - 55
  const calculate = (length) => {
    let weight = length - 7
    let total = 0
    for (let index = 0; index < length; index += 1) {
      total += valueOf(cnpj[index]) * weight
      weight -= 1
      if (weight < 2) weight = 9
    }
    const remainder = total % 11
    return remainder < 2 ? 0 : 11 - remainder
  }
  return calculate(12) === Number(cnpj[12]) && calculate(13) === Number(cnpj[13])
}

export function normalizeRecoveryIdentifier(value) {
  const candidate = String(value || '').trim()
  if (!candidate) return null
  if (candidate.includes('@')) {
    const parsed = z.string().email().max(255).safeParse(candidate)
    return parsed.success ? { kind: 'EMAIL', value: candidate.toLowerCase() } : null
  }
  const document = normalizeDocument(candidate)
  if (isCpf(document) || isCnpj(document)) return { kind: 'DOCUMENT', value: document }
  return null
}

export async function findPasswordRecoveryAccounts(executor, identifier) {
  if (identifier.kind === 'EMAIL') {
    const [rows] = await executor.execute('SELECT DISTINCT u.id, u.email, u.name FROM users u WHERE u.status NOT IN (\'DISABLED\', \'SUSPENDED\') AND LOWER(u.email) = ? LIMIT 2', [identifier.value])
    return rows
  }
  const [rows] = await executor.execute(`SELECT DISTINCT u.id, u.email, u.name
    FROM users u
    JOIN company_members cm ON cm.user_id = u.id AND cm.company_role = 'OWNER'
    JOIN partner_companies pc ON pc.id = cm.company_id
    WHERE u.status NOT IN ('DISABLED', 'SUSPENDED')
      AND pc.status NOT IN ('REJECTED', 'SUSPENDED')
      AND pc.cpf_cnpj = ?
    LIMIT 2`, [identifier.value])
  const [userRows] = await executor.execute('SELECT id, email, name FROM users WHERE status NOT IN (\'DISABLED\', \'SUSPENDED\') AND cpf = ? LIMIT 2', [identifier.value])
  return [...rows, ...userRows].filter((row, index, list) => list.findIndex((candidate) => candidate.id === row.id) === index)
}

export function hashToken(value) {
  return createHash('sha256').update(value).digest('hex')
}

export function publicUser(user) {
  return { id: user.id, role: user.role, status: user.status, name: user.name, email: user.email, cpf: user.cpf, whatsapp: user.whatsapp }
}

export function parseCookies(request) {
  const header = request.headers.cookie || ''
  return Object.fromEntries(header.split(';').filter(Boolean).map((part) => {
    const index = part.indexOf('=')
    return [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())]
  }))
}

function cookieOptions(maxAge) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

function setSessionCookie(response, value) {
  response.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(value)}; ${cookieOptions(SESSION_TTL_HOURS * 3600)}`)
}

export function clearSessionCookie(response) {
  response.setHeader('Set-Cookie', `${SESSION_COOKIE}=; ${cookieOptions(0)}`)
}

export function assertSameOrigin(request) {
  const origin = request.headers.origin
  if (!origin) return true
  const expected = `${request.protocol}://${request.get('host')}`
  return origin === expected || origin === config.publicBaseUrl
}

export async function createSession(user, request, response) {
  const pool = getDatabasePool()
  if (!pool) throw new Error('DATABASE_NOT_CONFIGURED')
  const rawToken = randomBytes(32).toString('base64url')
  const csrfToken = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000)
  await pool.execute(
    `INSERT INTO sessions (id, user_id, token_hash, csrf_token_hash, expires_at, user_agent) VALUES (?, ?, ?, ?, ?, ?)`,
    [randomUUID(), user.id, hashToken(rawToken), hashToken(csrfToken), expiresAt, String(request.headers['user-agent'] || '').slice(0, 500)],
  )
  setSessionCookie(response, rawToken)
  return csrfToken
}

export async function loadSession(request) {
  const rawToken = parseCookies(request)[SESSION_COOKIE]
  if (!rawToken) return null
  const pool = getDatabasePool()
  if (!pool) return null
  const [rows] = await pool.execute(
    `SELECT s.id AS session_id, s.user_id, s.csrf_token_hash, u.id, u.role, u.status, u.name, u.email, u.cpf, u.whatsapp
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > UTC_TIMESTAMP() LIMIT 1`,
    [hashToken(rawToken)],
  )
  if (rows.length === 0 || ['SUSPENDED', 'DISABLED'].includes(rows[0].status)) return null
  return { sessionId: rows[0].session_id, csrfTokenHash: rows[0].csrf_token_hash, user: publicUser(rows[0]) }
}

export async function revokeSession(request) {
  const rawToken = parseCookies(request)[SESSION_COOKIE]
  const pool = getDatabasePool()
  if (rawToken && pool) await pool.execute('UPDATE sessions SET revoked_at = UTC_TIMESTAMP() WHERE token_hash = ?', [hashToken(rawToken)])
}

export async function requireCsrf(request, response, next) {
  if (!assertSameOrigin(request)) return response.status(403).json({ error: 'ORIGIN_NOT_ALLOWED' })
  if (!request.auth) return response.status(401).json({ error: 'AUTHENTICATION_REQUIRED' })
  const csrf = request.headers['x-csrf-token']
  if (!csrf || hashToken(csrf) !== request.auth.csrfTokenHash) return response.status(403).json({ error: 'CSRF_INVALID' })
  return next()
}

export function requireAuth(request, response, next) {
  if (!request.auth) return response.status(401).json({ error: 'AUTHENTICATION_REQUIRED' })
  return next()
}

export function requireRole(...roles) {
  return (request, response, next) => {
    if (!request.auth) return response.status(401).json({ error: 'AUTHENTICATION_REQUIRED' })
    if (!roles.includes(request.auth.user.role)) return response.status(403).json({ error: 'FORBIDDEN' })
    return next()
  }
}

export async function consumeRateLimit(bucketKey, limit = 5, windowSeconds = 900, pool = getDatabasePool()) {
  if (!pool) return true
  const windowStart = new Date(Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000)
  const sqlDate = windowStart.toISOString().slice(0, 19).replace('T', ' ')
  await pool.execute(`INSERT INTO rate_limit_events (bucket_key, window_started_at, attempts) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE attempts = attempts + 1`, [bucketKey, sqlDate])
  const [rows] = await pool.execute('SELECT attempts FROM rate_limit_events WHERE bucket_key = ? AND window_started_at = ?', [bucketKey, sqlDate])
  return rows[0]?.attempts <= limit
}

export async function writeAudit(actorUserId, action, entityType, entityId, metadata = {}) {
  const pool = getDatabasePool()
  if (!pool) return
  await pool.execute('INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, metadata) VALUES (?, ?, ?, ?, ?)', [actorUserId || null, action, entityType, entityId || null, JSON.stringify(metadata)])
}

export async function writeAuditWithExecutor(executor, actorUserId, action, entityType, entityId, metadata = {}) {
  await executor.execute('INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, metadata) VALUES (?, ?, ?, ?, ?)', [actorUserId || null, action, entityType, entityId || null, JSON.stringify(metadata)])
}

export function validationError(error) {
  return { error: 'VALIDATION_ERROR', fields: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) }
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password, hash) {
  return Boolean(hash) && bcrypt.compare(password, hash)
}

export function createPasswordResetToken() {
  return randomBytes(32).toString('base64url')
}

export async function issuePasswordReset(userId) {
  const pool = getDatabasePool()
  if (!pool) throw new Error('DATABASE_NOT_CONFIGURED')
  const rawToken = createPasswordResetToken()
  const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MINUTES * 60 * 1000)
  await pool.execute('INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)', [randomUUID(), userId, hashToken(rawToken), expiresAt])
  return rawToken
}

export { bcrypt, setSessionCookie }
