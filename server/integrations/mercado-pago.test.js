import { describe, expect, it } from 'vitest'
import { createHmac } from 'node:crypto'
import { buildMercadoPagoOrderPayload, createMercadoPagoOrder, fetchMercadoPagoOrder, isUncertainMercadoPagoError, normalizeMercadoPagoError, verifyMercadoPagoSignature } from './mercado-pago.js'

describe('Mercado Pago adapter', () => {
  it('builds a payment payload from the persisted order amount only', () => {
    const payload = buildMercadoPagoOrderPayload({ order: { id: 'order-1', total_cents: 127580 }, payment: { method: 'PIX' }, payerEmail: 'cliente@example.com' })
    expect(payload.total_amount).toBe('1275.80')
    expect(payload.transactions.payments[0].payment_method).toEqual({ id: 'pix', type: 'bank_transfer' })
    expect(payload.payer.email).toBe('test_payer@example.com')
    expect(payload.notification_url).toBeUndefined()
    expect(JSON.stringify(payload)).not.toContain('4111111111111111')
    expect(payload.external_reference).toBe('order-1')
  })

  it('aplica o dado oficial APRO somente no Pix de teste', () => {
    const payload = buildMercadoPagoOrderPayload({ order: { id: 'order-1', total_cents: 5000 }, payment: { method: 'PIX' }, payerEmail: 'test@example.com', environment: 'TEST' })
    expect(payload.payer.first_name).toBe('APRO')
    const production = buildMercadoPagoOrderPayload({ order: { id: 'order-1', total_cents: 5000 }, payment: { method: 'PIX' }, payerEmail: 'test@example.com', environment: 'PRODUCTION' })
    expect(production.payer.first_name).toBeUndefined()
  })

  it('exige e-mail do pagador para criar uma order', () => {
    expect(() => buildMercadoPagoOrderPayload({ order: { id: 'order-1', total_cents: 5000 }, payment: { method: 'PIX' } })).toThrow('PAYER_EMAIL_REQUIRED')
  })

  it('accepts a current Mercado Pago HMAC signature and rejects tampering', () => {
    const secret = 'test-secret'; const now = Date.now(); const ts = now; const dataId = 'ORDER-123'; const requestId = 'req-1'; const message = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`; const v1 = createHmac('sha256', secret).update(message).digest('hex'); const signature = `ts=${ts},v1=${v1}`
    expect(verifyMercadoPagoSignature({ signature, requestId, dataId, secret, now })).toBe(true)
    expect(verifyMercadoPagoSignature({ signature: `${signature}00`, requestId, dataId, secret, now })).toBe(false)
  })

  it('aceita timestamp oficial em segundos mantendo o valor original no HMAC', () => {
    const secret = 'test-secret'; const now = Date.now(); const ts = Math.floor(now / 1000); const dataId = 'ORDER-SECONDS'; const requestId = 'req-seconds'; const message = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`; const v1 = createHmac('sha256', secret).update(message).digest('hex')
    expect(verifyMercadoPagoSignature({ signature: `ts=${ts},v1=${v1}`, requestId, dataId, secret, now })).toBe(true)
  })

  it('rejects stale notifications', () => {
    expect(verifyMercadoPagoSignature({ signature: 'ts=1,v1=00', requestId: 'r', dataId: 'd', secret: 's', now: Date.now() })).toBe(false)
  })

  it('sends only a tokenized payment request with an idempotency key', async () => {
    let request
    const result = await createMercadoPagoOrder({ accessToken: 'test-token', idempotencyKey: 'idempotency-123456', payload: { type: 'online' }, fetchImpl: async (_url, options) => { request = options; return { ok: true, status: 201, json: async () => ({ id: 'mp-order-1', status: 'created' }) } } })
    expect(result.id).toBe('mp-order-1')
    expect(request.headers.Authorization).toBe('Bearer test-token')
    expect(request.headers['X-Idempotency-Key']).toBe('idempotency-123456')
    expect(JSON.stringify(request)).not.toContain('4111111111111111')
  })

  it('normalizes errors in the documented errors structure without exposing secrets', async () => {
    await expect(createMercadoPagoOrder({ accessToken: 'test-token', idempotencyKey: 'idempotency-errors-123', payload: { type: 'online' }, fetchImpl: async () => ({ ok: false, status: 400, headers: { get: () => 'request-400' }, json: async () => ({ error: 'invalid_request', errors: [{ code: 'invalid_field', message: 'payer.email is invalid for cliente@example.com', property: 'payer.email' }] }) }) })).rejects.toMatchObject({ providerStatus: 400, providerCode: 'invalid_request', providerRequestId: 'request-400', providerDetails: [{ code: 'invalid_field', property: 'payer.email' }] })
  })

  it('preserva o motivo e os identificadores da recusa na estrutura aninhada da Orders API', () => {
    const result = normalizeMercadoPagoError({ status: 402, headers: { get: (name) => name === 'x-request-id' ? 'request-402' : null }, body: { id: 'order-402', status: 'failed', status_detail: 'cc_rejected_other_reason', transactions: { payments: [{ id: 'payment-402', status: 'rejected', status_detail: 'cc_rejected_other_reason' }] } } })
    expect(result).toMatchObject({ providerStatus: 402, providerRequestId: 'request-402', providerOrderId: 'order-402', providerPaymentId: 'payment-402', providerPaymentStatus: 'rejected', providerPaymentStatusDetail: 'cc_rejected_other_reason', providerReasonCode: 'OTHE' })
  })

  it('normaliza uma order 2xx com pagamento failed como recusa, sem tratá-la como comunicação', async () => {
    const result = await createMercadoPagoOrder({ accessToken: 'test-token', idempotencyKey: 'idempotency-failed-123', payload: { type: 'online' }, fetchImpl: async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ id: 'mp-order-failed', status: 'failed', transactions: { payments: [{ id: 'mp-payment-failed', status: 'failed', status_detail: 'cc_rejected_insufficient_amount' }] } }) }) })
    expect(result).toMatchObject({ status: 'REJECTED', statusDetail: 'FUND', providerPaymentStatus: 'failed', providerPaymentStatusDetail: 'cc_rejected_insufficient_amount', providerReasonCode: 'FUND' })
  })

  it('keeps uncertain network results pending for reconciliation', () => {
    expect(isUncertainMercadoPagoError(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' }))).toBe(true)
    expect(isUncertainMercadoPagoError(Object.assign(new Error('bad request'), { providerStatus: 400 }))).toBe(false)
  })

  it('consults the persisted provider order before accepting its state', async () => {
    let requestedUrl = ''
    const result = await fetchMercadoPagoOrder({ accessToken: 'test-token', externalOrderId: 'mp-order-1', fetchImpl: async (url, options) => { requestedUrl = url; expect(options.headers.Authorization).toBe('Bearer test-token'); return { ok: true, status: 200, json: async () => ({ id: 'mp-order-1', external_reference: 'order-1', total_amount: '1275.80', transactions: { payments: [{ status: 'approved', status_detail: 'accredited', amount: '1275.80' }] } }) } } })
    expect(requestedUrl).toContain('/v1/orders/mp-order-1')
    expect(result.externalReference).toBe('order-1')
    expect(result.status).toBe('approved')
    expect(result.amount).toBe(1275.8)
  })

  it('preserves the Orders API processed/accredited contract', async () => {
    const result = await fetchMercadoPagoOrder({ accessToken: 'test-token', externalOrderId: 'mp-order-2', fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ id: 'mp-order-2', status: 'processed', status_detail: 'accredited', transactions: { payments: [{ status: 'processed', status_detail: 'accredited', amount: '300.00' }] } }) }) })
    expect(result.status).toBe('processed')
    expect(result.statusDetail).toBe('accredited')
  })

  it('prioriza total_paid_amount e paid_amount da transação na reconciliação', async () => {
    const result = await fetchMercadoPagoOrder({ accessToken: 'test-token', externalOrderId: 'mp-order-paid', fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ id: 'mp-order-paid', total_amount: '1275.80', total_paid_amount: '1275.80', transactions: { payments: [{ amount: '1275.80', paid_amount: '1275.80', currency_id: 'BRL' }] } }) }) })
    expect(result.paidAmount).toBe(1275.8)
    expect(result.currency).toBe('BRL')
  })

  it('monta cartão com tokenização e método reais, sem receber dados brutos', () => {
    const payload = buildMercadoPagoOrderPayload({ order: { id: 'order-card', total_cents: 10000 }, payment: { method: 'CARD', cardToken: 'token-card-test', paymentMethodId: 'master', paymentMethodType: 'credit_card', installments: 2, payerIdentification: { type: 'CPF', number: '12345678909' } }, payerEmail: 'test@example.com' })
    expect(payload.transactions.payments[0].payment_method).toMatchObject({ id: 'master', type: 'credit_card', token: 'token-card-test', installments: 2 })
    expect(payload.payer.identification).toEqual({ type: 'CPF', number: '12345678909' })
    expect(JSON.stringify(payload)).not.toContain('4111111111111111')
  })
})
