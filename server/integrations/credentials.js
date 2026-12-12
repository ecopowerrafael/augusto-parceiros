/* global process, Buffer */
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { getDatabasePool } from '../database.js'

export const SIMPLES_API_INTEGRATION = 'SIMPLES_API'
const CREDENTIALS_VERSION = 'aes-256-gcm-v1'

export function maskCredential(value, { concealAll = false } = {}) {
  if (!value) return null
  return concealAll ? '********' : `${String(value).slice(0, 4)}****************`
}

function masterKey() {
  const value = String(process.env.API_CREDENTIALS_ENCRYPTION_KEY || '').trim()
  if (!value) { const error = new Error('API_CREDENTIALS_ENCRYPTION_KEY_MISSING'); error.code = 'API_CREDENTIALS_ENCRYPTION_KEY_MISSING'; throw error }
  const key = /^[0-9a-f]{64}$/i.test(value) ? Buffer.from(value, 'hex') : Buffer.from(value, 'base64')
  if (key.length !== 32) { const error = new Error('API_CREDENTIALS_ENCRYPTION_KEY_INVALID'); error.code = 'API_CREDENTIALS_ENCRYPTION_KEY_INVALID'; throw error }
  return key
}

export function encryptCredential(secret) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', masterKey(), iv)
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()])
  return { encrypted: encrypted.toString('base64'), iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), version: CREDENTIALS_VERSION }
}

export function decryptCredential(record) {
  try {
    if (record.encryption_version !== CREDENTIALS_VERSION) throw new Error('unsupported encryption version')
    const decipher = createDecipheriv('aes-256-gcm', masterKey(), Buffer.from(record.iv, 'base64'))
    decipher.setAuthTag(Buffer.from(record.auth_tag, 'base64'))
    return Buffer.concat([decipher.update(Buffer.from(record.encrypted_secret, 'base64')), decipher.final()]).toString('utf8')
  } catch (cause) {
    const error = new Error('INTEGRATION_CREDENTIAL_INVALID', { cause }); error.code = 'INTEGRATION_CREDENTIAL_INVALID'; throw error
  }
}

function environmentCredential(integrationCode) {
  if (integrationCode === SIMPLES_API_INTEGRATION) return String(process.env.SIMPLES_API_KEY || '').trim() || null
  if (integrationCode === 'SMTP_PASSWORD') return String(process.env.SMTP_PASSWORD || '').trim() || null
  if (integrationCode === 'VAPID_SUBJECT') return String(process.env.VAPID_SUBJECT || '').trim() || null
  if (integrationCode === 'VAPID_PUBLIC_KEY') return String(process.env.VAPID_PUBLIC_KEY || '').trim() || null
  if (integrationCode === 'VAPID_PRIVATE_KEY') return String(process.env.VAPID_PRIVATE_KEY || '').trim() || null
  if (integrationCode === 'NOTIFICATIONS_UNSUBSCRIBE_SECRET') return String(process.env.NOTIFICATIONS_UNSUBSCRIBE_SECRET || '').trim() || null
  return null
}

export async function resolveIntegrationCredential(integrationCode, { pool = getDatabasePool() } = {}) {
  if (!pool) return environmentCredential(integrationCode)
  try {
    const [rows] = await pool.execute('SELECT integration_code, encrypted_secret, iv, auth_tag, encryption_version FROM integration_credentials WHERE integration_code = ? LIMIT 1', [integrationCode])
    if (rows[0]) return decryptCredential(rows[0])
  } catch (error) {
    if (!['ER_NO_SUCH_TABLE', 'ER_NO_SUCH_COLUMN'].includes(error.code)) throw error
  }
  return environmentCredential(integrationCode)
}

export async function getCredentialMetadata(integrationCode, { pool = getDatabasePool() } = {}) {
  const fallbackConfigured = Boolean(environmentCredential(integrationCode))
  const fallback = fallbackConfigured ? { masked: maskCredential(environmentCredential(integrationCode), { concealAll: integrationCode.includes('PASSWORD') }) } : { masked: null }
  if (!pool) return { configured: fallbackConfigured, source: fallbackConfigured ? 'environment' : null, updatedAt: null, migrationRequired: false, ...fallback }
  try {
    const [rows] = await pool.execute('SELECT integration_code, encrypted_secret, iv, auth_tag, encryption_version, updated_at FROM integration_credentials WHERE integration_code = ? LIMIT 1', [integrationCode])
    if (rows[0]) {
      const secret = decryptCredential(rows[0])
      return { configured: true, source: 'database', updatedAt: rows[0].updated_at, migrationRequired: false, masked: maskCredential(secret, { concealAll: integrationCode.includes('PASSWORD') }) }
    }
    return { configured: fallbackConfigured, source: fallbackConfigured ? 'environment' : null, updatedAt: null, migrationRequired: false, ...fallback }
  } catch (error) {
    if (['ER_NO_SUCH_TABLE', 'ER_NO_SUCH_COLUMN'].includes(error.code)) return { configured: fallbackConfigured, source: fallbackConfigured ? 'environment' : null, updatedAt: null, migrationRequired: true, ...fallback }
    throw error
  }
}

export async function saveIntegrationCredential(integrationCode, secret, { pool = getDatabasePool(), actorUserId } = {}) {
  if (!pool) throw new Error('DATABASE_NOT_CONFIGURED')
  const encrypted = encryptCredential(secret)
  await pool.execute(`INSERT INTO integration_credentials (integration_code, encrypted_secret, iv, auth_tag, encryption_version, created_by, updated_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE encrypted_secret = VALUES(encrypted_secret), iv = VALUES(iv), auth_tag = VALUES(auth_tag), encryption_version = VALUES(encryption_version), updated_by = VALUES(updated_by), updated_at = UTC_TIMESTAMP()`, [integrationCode, encrypted.encrypted, encrypted.iv, encrypted.tag, encrypted.version, actorUserId, actorUserId])
}

export async function removeIntegrationCredential(integrationCode, { pool = getDatabasePool() } = {}) {
  if (!pool) throw new Error('DATABASE_NOT_CONFIGURED')
  await pool.execute('DELETE FROM integration_credentials WHERE integration_code = ?', [integrationCode])
}

