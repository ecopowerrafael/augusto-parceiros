/* global process, URL */
import packageJson from '../package.json' with { type: 'json' }

const booleanFromEnv = (value, fallback) => {
  if (value === undefined) return fallback
  return value.toLowerCase() === 'true'
}

const allowedEnvironments = new Set(['development', 'staging', 'production'])
const requestedEnvironment = process.env.APP_ENV || 'development'
const appEnv = allowedEnvironments.has(requestedEnvironment) ? requestedEnvironment : 'development'

function resolvePublicBaseUrl(value, environment) {
  const candidate = String(value || 'https://docmotor.online').trim().replace(/\/+$/, '')
  let parsed
  try { parsed = new URL(candidate) } catch { throw new Error('PUBLIC_APP_URL_INVALID') }
  if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) throw new Error('PUBLIC_APP_URL_INVALID')
  if (['staging', 'production'].includes(environment) && parsed.protocol !== 'https:') throw new Error('PUBLIC_APP_URL_MUST_USE_HTTPS')
  return candidate
}

export const config = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  appEnv,
  allowIndexing: booleanFromEnv(process.env.ALLOW_INDEXING, false),
  debug: booleanFromEnv(process.env.APP_DEBUG, false),
  port: Number(process.env.PORT || 3000),
  version: packageJson.version,
  publicBaseUrl: resolvePublicBaseUrl(process.env.PUBLIC_APP_URL || process.env.APP_URL, appEnv),
  databaseConfigured: Boolean(process.env.DATABASE_URL),
})

export const databaseDiagnostics = Object.freeze({
  configured: config.databaseConfigured,
  check: 'reserved-for-phase-2',
})
