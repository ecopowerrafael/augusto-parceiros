import { describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  execute: vi.fn(),
  transaction: vi.fn(),
  verify: vi.fn(),
  fetch: vi.fn(),
  resolveToken: vi.fn(),
  resolveCredential: vi.fn().mockResolvedValue('webhook-secret'),
}))

vi.mock('./database.js', () => ({ getDatabasePool: () => ({ execute: state.execute }), withTransaction: (...args) => state.transaction(...args) }))
vi.mock('./auth.js', () => ({
  requireAuth: (_request, _response, next) => next(),
  requireCsrf: (_request, _response, next) => next(),
  requireRole: () => (_request, _response, next) => next(),
  writeAuditWithExecutor: vi.fn(),
}))
vi.mock('./integrations/mercado-pago.js', () => ({
  buildMercadoPagoOrderPayload: vi.fn(),
  createMercadoPagoOrder: vi.fn(),
  fetchMercadoPagoOrder: (...args) => state.fetch(...args),
  resolveMercadoPagoAccessToken: (...args) => state.resolveToken(...args),
  verifyMercadoPagoSignature: (...args) => state.verify(...args),
}))
vi.mock('./integrations/credentials.js', () => ({ resolveIntegrationCredential: (...args) => state.resolveCredential(...args) }))

const { createOrderRouter } = await import('./orders.js')
const router = createOrderRouter({ databaseRequired: (_request, _response, next) => next() })
const linkedPayment = { id: 'payment-1', order_id: 'order-1', environment: 'TEST', external_order_id: 'mp-order-1', external_payment_id: null, amount_cents: 97580 }

function invoke(body = { id: 'event-1', type: 'order', data: { id: 'mp-order-1' } }) {
  return new Promise((resolve, reject) => {
    const request = { method: 'POST', url: '/webhooks/mercado-pago', query: { 'data.id': body.data?.id }, body, headers: {}, header(name) { return name === 'x-signature' ? 'ts=1,v1=signature' : 'request-1' } }
    const response = { statusCode: 200, status(code) { this.statusCode = code; return this }, json(payload) { resolve({ status: this.statusCode, body: payload }); return this } }
    router.handle(request, response, (error) => error ? reject(error) : resolve({ status: response.statusCode, body: undefined }))
  })
}

describe('webhook HTTP do Mercado Pago', () => {
  it('rejeita assinatura inválida sem registrar evento', async () => {
    state.execute.mockReset().mockResolvedValueOnce([[linkedPayment]])
    state.verify.mockReturnValue(false)
    const response = await invoke()
    expect(response.status).toBe(401)
    expect(response.body).toEqual({ error: 'INVALID_WEBHOOK_SIGNATURE' })
    expect(state.execute).toHaveBeenCalledTimes(1)
  })

  it('trata evento duplicado de forma idempotente', async () => {
    state.execute.mockReset().mockResolvedValueOnce([[linkedPayment]]).mockResolvedValueOnce([{ affectedRows: 0 }, []])
    state.verify.mockReturnValue(true)
    const response = await invoke()
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ received: true, duplicate: true })
    expect(state.fetch).not.toHaveBeenCalled()
  })

  it('aceita webhook válido sem pedido local sem alterar finanças', async () => {
    state.execute.mockReset().mockResolvedValueOnce([[]]).mockResolvedValueOnce([{ affectedRows: 1 }, []]); state.fetch.mockReset()
    state.verify.mockReturnValue(true)
    const response = await invoke({ id: 'event-without-order', type: 'order', data: { id: 'mp-order-without-local-link' } })
    expect(response.status).toBe(200)
    expect(response.body).toEqual({ received: true, verificationPending: true })
    expect(state.fetch).not.toHaveBeenCalled()
    expect(state.execute.mock.calls.some(([sql]) => String(sql).includes("financial_status = 'PAID'"))).toBe(false)
  })

  it('confirma somente após validar referência e valor no provedor', async () => {
    state.execute.mockReset()
    state.execute
      .mockResolvedValueOnce([[linkedPayment]])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValue([{ affectedRows: 1 }, []])
    state.verify.mockReturnValue(true)
    state.resolveToken.mockResolvedValue('provider-token')
    state.fetch.mockResolvedValue({ id: 'mp-order-1', externalReference: 'order-1', amount: 975.8, paidAmount: 975.8, status: 'APPROVED', statusDetail: 'accredited' })
    const execute = vi.fn(async (sql) => sql.includes('FROM service_orders WHERE id') ? [[{ id: 'order-1', contracting_mode: 'CLIENT_CHECKOUT', financial_status: 'PAID' }]] : [{ affectedRows: 1 }])
    state.transaction.mockImplementation(async (callback) => callback({ execute }))
    const response = await invoke()
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ received: true, verified: true, status: 'APPROVED' })
    expect(state.fetch).toHaveBeenCalledWith({ accessToken: 'provider-token', externalOrderId: 'mp-order-1' })
    expect(state.transaction).toHaveBeenCalledTimes(1)
    expect(execute.mock.calls.some(([sql]) => sql.includes("operational_status = 'DOCUMENTATION_PENDING'"))).toBe(true)
  })
})
