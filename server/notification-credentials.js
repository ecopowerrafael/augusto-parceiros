/* global process, Buffer, URL */
import { randomBytes } from 'node:crypto'
import webPush from 'web-push'
import { config } from './config.js'
import { getDatabasePool, withTransaction } from './database.js'
import { decryptCredential, encryptCredential } from './integrations/credentials.js'
import { readSmtpConfiguration } from './integrations/smtp.js'

export const NOTIFICATION_CREDENTIAL_CODES = ['VAPID_SUBJECT', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'NOTIFICATIONS_UNSUBSCRIBE_SECRET']
let cached
let generationPromise

const validSubject = (value) => /^mailto:[^\s@]+@[^\s@]+$/.test(String(value || ''))
const validPublic = (value) => /^[A-Za-z0-9_-]{87}$/.test(String(value || ''))
const validPrivate = (value) => /^[A-Za-z0-9_-]{43}$/.test(String(value || ''))
const validSecret = (value) => typeof value === 'string' && Buffer.byteLength(value, 'utf8') >= 32

function environmentValues() {
  return Object.fromEntries(NOTIFICATION_CREDENTIAL_CODES.map((code) => [code, String(process.env[code] || '').trim() || null]))
}

function fromRows(rows) {
  const values = {}
  for (const row of rows) {
    try { values[row.integration_code] = decryptCredential(row) } catch { values[row.integration_code] = null }
  }
  return values
}

function complete(values) {
  return validSubject(values.VAPID_SUBJECT) && validPublic(values.VAPID_PUBLIC_KEY) && validPrivate(values.VAPID_PRIVATE_KEY) && validSecret(values.NOTIFICATIONS_UNSUBSCRIBE_SECRET)
}

function vapidComplete(values) { return validSubject(values.VAPID_SUBJECT) && validPublic(values.VAPID_PUBLIC_KEY) && validPrivate(values.VAPID_PRIVATE_KEY) }

function toResult(values, source) {
  return { source, subject: values.VAPID_SUBJECT, vapid: { subject: values.VAPID_SUBJECT, publicKey: values.VAPID_PUBLIC_KEY, privateKey: values.VAPID_PRIVATE_KEY }, unsubscribeSecret: values.NOTIFICATIONS_UNSUBSCRIBE_SECRET }
}

async function storedValues(pool, { lock = false } = {}) {
  const [rows] = await pool.execute(`SELECT integration_code, encrypted_secret, iv, auth_tag, encryption_version
    FROM integration_credentials WHERE integration_code IN (?,?,?,?)${lock ? ' FOR UPDATE' : ''}`, NOTIFICATION_CREDENTIAL_CODES)
  return fromRows(rows)
}

export async function readNotificationCredentials(pool = getDatabasePool()) {
  if (!pool) {
    const env = environmentValues()
    return complete(env) ? toResult(env, 'environment') : null
  }
  const env = environmentValues()
  if (complete(env)) return toResult(env, 'environment')
  const stored = await storedValues(pool)
  const merged = Object.fromEntries(NOTIFICATION_CREDENTIAL_CODES.map((code) => [code, env[code] || stored[code] || null]))
  if (complete(merged)) return toResult(merged, Object.values(env).every(Boolean) ? 'environment' : 'database')
  return null
}

export async function notificationCredentialStatus(pool = getDatabasePool()) {
  const env = environmentValues()
  if (complete(env)) return { configured: true, source: 'environment', subject: env.VAPID_SUBJECT, unsubscribeConfigured: true, partial: false }
  if (!pool) return { configured: false, source: null, subject: env.VAPID_SUBJECT || null, unsubscribeConfigured: validSecret(env.NOTIFICATIONS_UNSUBSCRIBE_SECRET), partial: NOTIFICATION_CREDENTIAL_CODES.some((code) => Boolean(env[code])) }
  const stored = await storedValues(pool)
  const merged = Object.fromEntries(NOTIFICATION_CREDENTIAL_CODES.map((code) => [code, env[code] || stored[code] || null]))
  if (complete(merged)) return { configured: true, source: 'database', subject: merged.VAPID_SUBJECT, unsubscribeConfigured: true, partial: false }
  const anyVapid = ['VAPID_SUBJECT', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY'].some((code) => Boolean(env[code] || stored[code]))
  const partialVapid = anyVapid && !vapidComplete(merged)
  return { configured: false, source: null, subject: merged.VAPID_SUBJECT || null, unsubscribeConfigured: validSecret(merged.NOTIFICATIONS_UNSUBSCRIBE_SECRET), partial: partialVapid }
}

function defaultSubject(smtp) {
  const configured = String(process.env.VAPID_SUBJECT || '').trim()
  if (validSubject(configured)) return configured
  const from = String(smtp?.from || '').trim()
  if (from.includes('@')) return `mailto:${from}`
  return `mailto:notificacoes@${new URL(config.publicBaseUrl).hostname}`
}

export async function ensureNotificationCredentials(pool = getDatabasePool(), { subject } = {}) {
  if (cached) return cached
  if (generationPromise) return generationPromise
  generationPromise = (async () => {
    const existing = await readNotificationCredentials(pool)
    if (existing) { cached = existing; return existing }
    if (!pool) throw Object.assign(new Error('DATABASE_NOT_CONFIGURED'), { code: 'DATABASE_NOT_CONFIGURED' })
    const env = environmentValues()
    const status = await notificationCredentialStatus(pool)
    if (status.partial) throw Object.assign(new Error('NOTIFICATION_CREDENTIALS_PARTIAL'), { code: 'NOTIFICATION_CREDENTIALS_PARTIAL' })
    const smtp = await readSmtpConfiguration(pool).catch(() => null)
    const generated = await withTransaction(async (connection) => {
      const current = await storedValues(connection, { lock: true })
      const merged = Object.fromEntries(NOTIFICATION_CREDENTIAL_CODES.map((code) => [code, env[code] || current[code] || null]))
      if (complete(merged)) return toResult(merged, 'database')
      if (status.partial) throw Object.assign(new Error('NOTIFICATION_CREDENTIALS_PARTIAL'), { code: 'NOTIFICATION_CREDENTIALS_PARTIAL' })
      const keys = vapidComplete(merged) ? null : webPush.generateVAPIDKeys()
      const values = {
        VAPID_SUBJECT: validSubject(subject) ? subject : (merged.VAPID_SUBJECT || defaultSubject(smtp)),
        VAPID_PUBLIC_KEY: merged.VAPID_PUBLIC_KEY || keys.publicKey,
        VAPID_PRIVATE_KEY: merged.VAPID_PRIVATE_KEY || keys.privateKey,
        NOTIFICATIONS_UNSUBSCRIBE_SECRET: validSecret(merged.NOTIFICATIONS_UNSUBSCRIBE_SECRET) ? merged.NOTIFICATIONS_UNSUBSCRIBE_SECRET : randomBytes(32).toString('base64url'),
      }
      for (const code of NOTIFICATION_CREDENTIAL_CODES) {
        if (env[code] || current[code]) continue
        const encrypted = encryptCredential(values[code])
        await connection.execute(`INSERT INTO integration_credentials (integration_code, encrypted_secret, iv, auth_tag, encryption_version)
          VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE integration_code=VALUES(integration_code)`, [code, encrypted.encrypted, encrypted.iv, encrypted.tag, encrypted.version])
      }
      const storedFinal = await storedValues(connection)
      const finalValues = Object.fromEntries(NOTIFICATION_CREDENTIAL_CODES.map((code) => [code, env[code] || storedFinal[code] || values[code]]))
      if (!complete(finalValues)) throw Object.assign(new Error('NOTIFICATION_CREDENTIALS_PERSISTENCE_FAILED'), { code: 'NOTIFICATION_CREDENTIALS_PERSISTENCE_FAILED' })
      return toResult(finalValues, 'database')
    })
    cached = generated
    return generated
  })().finally(() => { generationPromise = undefined })
  return generationPromise
}

export async function updateNotificationSubject(pool = getDatabasePool(), subject) {
  if (!validSubject(subject)) throw Object.assign(new Error('VAPID_SUBJECT_INVALID'), { code: 'VAPID_SUBJECT_INVALID' })
  if (validSubject(process.env.VAPID_SUBJECT)) throw Object.assign(new Error('VAPID_SUBJECT_MANAGED_BY_ENVIRONMENT'), { code: 'VAPID_SUBJECT_MANAGED_BY_ENVIRONMENT' })
  await withTransaction(async (connection) => {
    const current = await storedValues(connection, { lock: true })
    if (!vapidComplete(current)) throw Object.assign(new Error('VAPID_CONFIGURATION_INCOMPLETE'), { code: 'VAPID_CONFIGURATION_INCOMPLETE' })
    const encrypted = encryptCredential(subject)
    await connection.execute(`INSERT INTO integration_credentials (integration_code, encrypted_secret, iv, auth_tag, encryption_version)
      VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE encrypted_secret=VALUES(encrypted_secret),iv=VALUES(iv),auth_tag=VALUES(auth_tag),encryption_version=VALUES(encryption_version),updated_at=UTC_TIMESTAMP()`,
    ['VAPID_SUBJECT', encrypted.encrypted, encrypted.iv, encrypted.tag, encrypted.version])
  })
  clearNotificationCredentialCache()
  return ensureNotificationCredentials(pool)
}

export function activeVapidConfiguration() { return cached?.vapid || null }
export function activeUnsubscribeSecret() { return cached?.unsubscribeSecret || null }
export function clearNotificationCredentialCache() { cached = undefined; generationPromise = undefined }
