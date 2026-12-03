/* global process */

import nodemailer from 'nodemailer'
import { getDatabasePool } from '../database.js'
import { getCredentialMetadata, resolveIntegrationCredential } from './credentials.js'

export const SMTP_CREDENTIALS = ['HOST', 'PORT', 'SECURE', 'TLS_MODE', 'USER', 'PASSWORD', 'FROM', 'FROM_NAME']

export function normalizeTlsMode(value, { secure = false, port = 587 } = {}) {
  const normalized = String(value || '').toUpperCase()
  if (normalized === 'SSL_TLS' || normalized === 'STARTTLS') return normalized
  if (secure || Number(port) === 465) return 'SSL_TLS'
  return 'STARTTLS'
}

export async function readSmtpConfiguration(pool = getDatabasePool(), environment = process.env) {
  const configuration = {}
  for (const key of SMTP_CREDENTIALS) {
    const integrationCode = `SMTP_${key}`
    const stored = await resolveIntegrationCredential(integrationCode, { pool }).catch((error) => {
      if (['ER_NO_SUCH_TABLE', 'ER_NO_SUCH_COLUMN'].includes(error.code)) return null
      throw error
    })
    configuration[key.toLowerCase()] = stored || String(environment[integrationCode] || '').trim() || null
  }
  const port = Number(configuration.port || 587)
  const secure = String(configuration.secure || '').toLowerCase() === 'true'
  const tlsMode = normalizeTlsMode(configuration.tls_mode, { secure, port })
  const passwordMetadata = await getCredentialMetadata('SMTP_PASSWORD', { pool })
  const passwordSource = passwordMetadata.source || (configuration.password && String(environment.SMTP_PASSWORD || '').trim() ? 'environment' : null)
  return { host: configuration.host, port, secure: tlsMode === 'SSL_TLS', tlsMode, user: configuration.user, password: configuration.password, from: configuration.from, fromName: configuration.from_name, passwordSource, source: { password: passwordSource } }
}

export function isSmtpConfigured(configuration) {
  return Boolean(configuration?.host && configuration?.from && configuration?.user && configuration?.password)
}

export function smtpFrom(configuration) {
  return configuration.fromName ? `${configuration.fromName} <${configuration.from}>` : configuration.from
}

export function smtpTransportOptions(configuration) {
  return { host: configuration.host, port: configuration.port, secure: configuration.tlsMode === 'SSL_TLS', requireTLS: configuration.tlsMode === 'STARTTLS', connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000, auth: { user: configuration.user, pass: configuration.password } }
}

export function createSmtpTransport(configuration) {
  return nodemailer.createTransport(smtpTransportOptions(configuration))
}

export function classifySmtpError(error) {
  const code = String(error?.code || '').toUpperCase()
  const command = String(error?.command || '').toUpperCase()
  const responseCode = Number(error?.responseCode || 0)
  if (code === 'SMTP_CONFIGURATION_INCOMPLETE') return 'SMTP_CONFIGURATION_INCOMPLETE'
  if (code === 'INTEGRATION_CREDENTIAL_INVALID' || code.includes('CREDENTIAL')) return 'SMTP_CREDENTIAL_INVALID'
  if (['EAUTH', 'AUTH'].includes(code) || responseCode === 535) return 'SMTP_AUTH_FAILED'
  if (['ENOTFOUND', 'EAI_AGAIN'].includes(code)) return 'SMTP_DNS_FAILED'
  if (['ECONNREFUSED', 'ECONNRESET', 'EHOSTUNREACH', 'ENETUNREACH'].includes(code)) return 'SMTP_CONNECTION_FAILED'
  if (['ETIMEDOUT', 'ESOCKETTIMEDOUT', 'TIMEOUT'].includes(code)) return 'SMTP_TIMEOUT'
  if (code.includes('TLS') || code === 'CERT_HAS_EXPIRED' || code === 'DEPTH_ZERO_SELF_SIGNED_CERT') return 'SMTP_TLS_FAILED'
  if (command === 'MAIL' || (responseCode >= 500 && responseCode < 550)) return 'SMTP_SENDER_REJECTED'
  if (command === 'RCPT' || (responseCode >= 550 && responseCode < 560)) return 'SMTP_RECIPIENT_REJECTED'
  return 'SMTP_CONNECTION_FAILED'
}

export function smtpErrorLog(error) {
  return { code: classifySmtpError(error), providerCode: String(error?.code || 'UNKNOWN').slice(0, 40), responseCode: Number(error?.responseCode || 0) || null }
}
