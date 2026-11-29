/* global AbortController, clearTimeout, setTimeout */

const API_BASE_URL = 'https://api.simplesapi.com.br'
export const SIMPLES_VEHICLE_URL = `${API_BASE_URL}/v1/vehicle/plate`
export const SIMPLES_BALANCE_URL = `${API_BASE_URL}/v1/billing/balance`

const STATUS_CODES = new Map([[401, 'SIMPLES_API_UNAUTHORIZED'], [402, 'SIMPLES_API_INSUFFICIENT_BALANCE'], [403, 'SIMPLES_API_FORBIDDEN'], [404, 'VEHICLE_NOT_FOUND'], [422, 'INVALID_PLATE'], [429, 'SIMPLES_API_RATE_LIMITED'], [503, 'SIMPLES_API_UNAVAILABLE']])

export class SimplesApiError extends Error {
  constructor(code, status, charged = false, requestId = null) {
    super(code)
    this.name = 'SimplesApiError'
    this.code = code
    this.status = status
    this.charged = charged
    this.requestId = requestId
  }
}

async function readResponseBody(response) {
  try { return await response.json() } catch { return null }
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
    if (!response.ok) throw new SimplesApiError(STATUS_CODES.get(response.status) || 'SIMPLES_API_ERROR', response.status, response.status === 404, requestId)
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
    if (!response.ok) throw new SimplesApiError(STATUS_CODES.get(response.status) || 'SIMPLES_API_ERROR', response.status, false, requestId)
    return { body, requestId, status: response.status }
  } catch (error) {
    if (error instanceof SimplesApiError) throw error
    if (error?.name === 'AbortError') throw new SimplesApiError('SIMPLES_API_TIMEOUT', 504, false)
    throw new SimplesApiError('SIMPLES_API_NETWORK_ERROR', 503, false)
  } finally { clearTimeout(timeout) }
}
