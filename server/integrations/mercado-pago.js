/* global Buffer */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { resolveIntegrationCredential } from './credentials.js'

export const MERCADO_PAGO_INTEGRATION = 'MERCADO_PAGO'

export function verifyMercadoPagoSignature({ signature, requestId, dataId, secret, now = Date.now(), maxAgeMs = 5 * 60 * 1000 }) {
  const parts = Object.fromEntries(String(signature || '').split(',').map((part) => part.trim().split('=')))
  const timestamp = Number(parts.ts)
  if (!parts.v1 || !Number.isFinite(timestamp) || Math.abs(now - timestamp * 1000) > maxAgeMs) return false
  const message = `id:${String(dataId || '').toLowerCase()};request-id:${requestId || ''};ts:${parts.ts};`
  const expected = createHmac('sha256', secret).update(message).digest('hex')
  const actual = Buffer.from(String(parts.v1), 'hex')
  const calculated = Buffer.from(expected, 'hex')
  return actual.length === calculated.length && timingSafeEqual(actual, calculated)
}

export function buildMercadoPagoOrderPayload({ order, payment, payerEmail, notificationUrl }) {
  if (!order?.total_cents || order.total_cents <= 0) throw Object.assign(new Error('INVALID_ORDER_AMOUNT'), { code: 'INVALID_ORDER_AMOUNT' })
  return {
    type: 'online',
    external_reference: order.id,
    total_amount: (Number(order.total_cents) / 100).toFixed(2),
    processing_mode: 'automatic',
    transactions: {
      payments: [{ amount: (Number(order.total_cents) / 100).toFixed(2), payment_method: payment.method === 'PIX' ? { id: 'pix' } : { id: 'master' } }],
    },
    payer: payerEmail ? { email: payerEmail } : undefined,
    notification_url: notificationUrl,
  }
}

export async function resolveMercadoPagoAccessToken({ pool, environment = 'TEST' }) {
  return resolveIntegrationCredential(`MERCADO_PAGO_ACCESS_TOKEN_${environment}`, { pool })
}

