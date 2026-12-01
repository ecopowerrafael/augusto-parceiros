/* global Buffer, fetch */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { resolveIntegrationCredential } from './credentials.js'

export const MERCADO_PAGO_INTEGRATION = 'MERCADO_PAGO'

function headerValue(headers, name) {
  return headers?.get?.(name) || headers?.[name] || headers?.[name.toLowerCase()] || null
}

function safeText(value, limit = 500) {
  return String(value || '').replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [redacted]').replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '[email redacted]').slice(0, limit) || null
}

export function normalizeMercadoPagoError({ body, status, headers }) {
  const errors = Array.isArray(body?.errors) ? body.errors : []
  const causes = Array.isArray(body?.cause) ? body.cause : []
  const details = [...errors, ...causes].slice(0, 10).map((item) => ({
    code: safeText(item?.code, 120),
    message: safeText(item?.message || item?.description, 300),
    property: safeText(item?.property || item?.field || item?.path, 160),
  })).filter((item) => item.code || item.message || item.property)
  return {
    providerStatus: Number(status) || null,
    providerCode: safeText(body?.error || body?.code || details[0]?.code, 120),
    providerMessage: safeText(body?.message || body?.description || details[0]?.message, 500),
    providerDetails: details,
    providerRequestId: headerValue(headers, 'x-request-id') || safeText(body?.request_id, 160),
  }
}

export function isUncertainMercadoPagoError(error) {
  return Boolean(error?.name === 'AbortError' || error?.code === 'ETIMEDOUT' || error?.code === 'ECONNRESET' || error?.code === 'UND_ERR_CONNECT_TIMEOUT' || error?.uncertain)
}

export function verifyMercadoPagoSignature({ signature, requestId, dataId, secret, now = Date.now(), maxAgeMs = 5 * 60 * 1000 }) {
  const parts = Object.fromEntries(String(signature || '').split(',').map((part) => { const separator = part.indexOf('='); return separator < 0 ? [part.trim(), ''] : [part.slice(0, separator).trim(), part.slice(separator + 1).trim()] }))
  const timestamp = Number(parts.ts)
  const timestampMs = timestamp > 1e12 ? timestamp : timestamp * 1000
  if (!parts.v1 || !Number.isFinite(timestamp) || !Number.isFinite(timestampMs) || Math.abs(now - timestampMs) > maxAgeMs) return false
  const message = `id:${String(dataId || '').toLowerCase()};request-id:${requestId || ''};ts:${parts.ts};`
  const expected = createHmac('sha256', secret).update(message).digest('hex')
  const actual = Buffer.from(String(parts.v1), 'hex')
  const calculated = Buffer.from(expected, 'hex')
  return actual.length === calculated.length && timingSafeEqual(actual, calculated)
}

export function buildMercadoPagoOrderPayload({ order, payment, payerEmail, environment = 'TEST' }) {
  if (!order?.total_cents || order.total_cents <= 0) throw Object.assign(new Error('INVALID_ORDER_AMOUNT'), { code: 'INVALID_ORDER_AMOUNT' })
  if (!payerEmail) throw Object.assign(new Error('PAYER_EMAIL_REQUIRED'), { code: 'PAYER_EMAIL_REQUIRED' })
  const isPix = payment.method === 'PIX'
  const effectivePayerEmail = environment === 'TEST' && isPix ? 'test_payer@example.com' : payerEmail
  return {
    type: 'online',
    external_reference: order.id,
    total_amount: (Number(order.total_cents) / 100).toFixed(2),
    processing_mode: 'automatic',
    transactions: {
      payments: [{ amount: (Number(order.total_cents) / 100).toFixed(2), payment_method: isPix ? { id: 'pix', type: 'bank_transfer' } : { id: payment.paymentMethodId || 'card', type: payment.paymentMethodType || 'credit_card', token: payment.cardToken, installments: payment.installments || 1 } }],
    },
    payer: { email: effectivePayerEmail, ...(payment.payerIdentification ? { identification: payment.payerIdentification } : {}), ...(isPix && environment === 'TEST' ? { first_name: 'APRO' } : {}) },
  }
}

export async function createMercadoPagoOrder({ accessToken, payload, idempotencyKey, environment = 'TEST', fetchImpl = fetch }) {
  if (!accessToken) throw Object.assign(new Error('MERCADO_PAGO_CREDENTIAL_MISSING'), { code: 'MERCADO_PAGO_CREDENTIAL_MISSING' })
  const response = await fetchImpl('https://api.mercadopago.com/v1/orders', { method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json', 'X-Idempotency-Key': idempotencyKey }, body: JSON.stringify(payload) })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw Object.assign(new Error('MERCADO_PAGO_ORDER_FAILED'), { code: 'MERCADO_PAGO_ORDER_FAILED', ...normalizeMercadoPagoError({ body, status: response.status, headers: response.headers }) })
  return { environment, id: body.id || null, status: body.status || 'PENDING', statusDetail: body.status_detail || null, payment: body.transactions?.payments?.[0] || null, raw: body }
}

export async function fetchMercadoPagoOrder({ accessToken, externalOrderId, fetchImpl = fetch }) {
  if (!accessToken || !externalOrderId) throw Object.assign(new Error('MERCADO_PAGO_ORDER_REFERENCE_MISSING'), { code: 'MERCADO_PAGO_ORDER_REFERENCE_MISSING' })
  const response = await fetchImpl(`https://api.mercadopago.com/v1/orders/${encodeURIComponent(externalOrderId)}`, { method: 'GET', headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw Object.assign(new Error('MERCADO_PAGO_ORDER_STATUS_FAILED'), { code: 'MERCADO_PAGO_ORDER_STATUS_FAILED', ...normalizeMercadoPagoError({ body, status: response.status, headers: response.headers }) })
  const providerPayment = body.transactions?.payments?.[0] || {}
  const paidAmount = providerPayment.paid_amount ?? body.total_paid_amount ?? body.paid_amount ?? null
  return { id: body.id || externalOrderId, externalReference: body.external_reference || null, status: providerPayment.status || body.status || 'PENDING', statusDetail: providerPayment.status_detail || body.status_detail || null, amount: Number(providerPayment.amount ?? body.total_amount ?? 0), paidAmount: paidAmount === null ? null : Number(paidAmount), currency: providerPayment.currency_id || body.currency_id || 'BRL', paymentId: providerPayment.id || null, paymentMethod: providerPayment.payment_method || null, raw: body }
}

export async function resolveMercadoPagoAccessToken({ pool, environment = 'TEST' }) {
  return resolveIntegrationCredential(`MERCADO_PAGO_ACCESS_TOKEN_${environment}`, { pool })
}

