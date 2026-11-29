/* global AbortController, clearTimeout, setTimeout */

const API_BASE_URL = 'https://api.simplesapi.com.br'
export const SIMPLES_VEHICLE_URL = `${API_BASE_URL}/v1/vehicle/plate`
export const SIMPLES_BALANCE_URL = `${API_BASE_URL}/v1/billing/balance`

const STATUS_CODES = new Map([[401, 'INVALID_API_KEY'], [402, 'INSUFFICIENT_BALANCE'], [403, 'TERMS_NOT_ACCEPTED'], [404, 'VEHICLE_NOT_FOUND'], [422, 'VALIDATION_ERROR'], [429, 'RATE_LIMIT_EXCEEDED'], [503, 'VEHICLE_API_UNAVAILABLE']])
const PROVIDER_CODES = new Set(['INVALID_API_KEY', 'INSUFFICIENT_BALANCE', 'PLAN_QUOTA_EXCEEDED', 'PLAN_PAYMENT_FAILED', 'BONUS_NETWORK_IN_USE', 'TERMS_NOT_ACCEPTED', 'EMAIL_NOT_VERIFIED', 'VEHICLE_NOT_FOUND', 'VALIDATION_ERROR', 'RATE_LIMIT_EXCEEDED', 'VEHICLE_API_UNAVAILABLE'])

export class SimplesApiError extends Error {
  constructor(code, status, charged = false, requestId = null, providerCode = code) {
    super(code)
    this.name = 'SimplesApiError'
    this.code = code
    this.status = status
    this.charged = charged
    this.requestId = requestId
    this.providerCode = providerCode
  }
}

export function normalizeBalanceResponse(body) {
  const balanceCents = Number(body?.balance_cents)
  const thresholdCents = Number(body?.low_balance_threshold_cents)
  if (!Number.isInteger(balanceCents) || balanceCents < 0 || !Number.isInteger(thresholdCents) || thresholdCents < 0 || typeof body?.low_balance_alert_enabled !== 'boolean') {
    throw new SimplesApiError('SIMPLES_API_INVALID_BALANCE', 502, false)
  }
  return {
    balance_cents: balanceCents,
    balance_formatted: `R$ ${(balanceCents / 100).toFixed(2).replace('.', ',')}`,
    low_balance_threshold_cents: thresholdCents,
    low_balance_alert_enabled: body.low_balance_alert_enabled,
  }
}

async function readResponseBody(response) {
  try { return await response.json() } catch { return null }
}

function providerErrorCode(status, body) {
  const bodyCode = typeof body?.code === 'string' ? body.code.toUpperCase() : null
  return PROVIDER_CODES.has(bodyCode) ? bodyCode : STATUS_CODES.get(status) || 'SIMPLES_API_ERROR'
}

export async function fetchSimplesVehicle(plate, { apiKey, fetchImpl = globalThis.fetch, timeoutMs = 10000 } = {}) {
  if (!apiKey) throw new SimplesApiError('SIMPLES_API_NOT_CONFIGURED', 503, false)
  if (typeof fetchImpl !== 'function') throw new SimplesApiError('HTTP_CLIENT_UNAVAILABLE', 503, false)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(SIMPLES_VEHICLE_URL, { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ plate }), signal: controller.signal })
    const body = await readResponseBody(response)
    const requestId = response.headers?.get?.('x-request-id') || body?.request_id || null
    if (!response.ok) { const code = providerErrorCode(response.status, body); throw new SimplesApiError(code, response.status, response.status === 404, requestId, code) }
    return { body, requestId, status: response.status }
  } catch (error) {
    if (error instanceof SimplesApiError) throw error
    if (error?.name === 'AbortError') throw new SimplesApiError('SIMPLES_API_TIMEOUT', 504, false)
    throw new SimplesApiError('SIMPLES_API_NETWORK_ERROR', 503, false)
  } finally { clearTimeout(timeout) }
}

export async function fetchSimplesBalance({ apiKey, fetchImpl = globalThis.fetch, timeoutMs = 10000 } = {}) {
  if (!apiKey) throw new SimplesApiError('SIMPLES_API_NOT_CONFIGURED', 503, false)
  const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(SIMPLES_BALANCE_URL, { headers: { Authorization: `Bearer ${apiKey}` }, signal: controller.signal })
    const body = await readResponseBody(response)
    const requestId = response.headers?.get?.('x-request-id') || body?.request_id || null
    if (!response.ok) { const code = providerErrorCode(response.status, body); throw new SimplesApiError(code, response.status, false, requestId, code) }
    return { body, requestId, status: response.status }
  } catch (error) {
    if (error instanceof SimplesApiError) throw error
    if (error?.name === 'AbortError') throw new SimplesApiError('SIMPLES_API_TIMEOUT', 504, false)
    throw new SimplesApiError('SIMPLES_API_NETWORK_ERROR', 503, false)
  } finally { clearTimeout(timeout) }
}
