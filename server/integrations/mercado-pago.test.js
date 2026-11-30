import { describe, expect, it } from 'vitest'
import { createHmac } from 'node:crypto'
import { buildMercadoPagoOrderPayload, verifyMercadoPagoSignature } from './mercado-pago.js'

describe('Mercado Pago adapter', () => {
  it('builds a payment payload from the persisted order amount only', () => {
    const payload = buildMercadoPagoOrderPayload({ order: { id: 'order-1', total_cents: 127580 }, payment: { method: 'PIX' }, payerEmail: 'cliente@example.com', notificationUrl: 'https://example.com/api/orders/webhooks/mercado-pago' })
    expect(payload.total_amount).toBe('1275.80')
    expect(JSON.stringify(payload)).not.toContain('4111111111111111')
    expect(payload.external_reference).toBe('order-1')
  })

  it('accepts a current Mercado Pago HMAC signature and rejects tampering', () => {
    const secret = 'test-secret'; const now = Date.now(); const ts = Math.floor(now / 1000); const dataId = 'ORDER-123'; const requestId = 'req-1'; const message = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`; const v1 = createHmac('sha256', secret).update(message).digest('hex'); const signature = `ts=${ts},v1=${v1}`
    expect(verifyMercadoPagoSignature({ signature, requestId, dataId, secret, now })).toBe(true)
    expect(verifyMercadoPagoSignature({ signature: `${signature}00`, requestId, dataId, secret, now })).toBe(false)
  })

  it('rejects stale notifications', () => {
    expect(verifyMercadoPagoSignature({ signature: 'ts=1,v1=00', requestId: 'r', dataId: 'd', secret: 's', now: Date.now() })).toBe(false)
  })
})
