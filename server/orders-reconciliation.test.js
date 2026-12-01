import { describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ fetch: vi.fn(), token: vi.fn(), transaction: vi.fn() }))

vi.mock('./database.js', () => ({
  getDatabasePool: () => ({ execute: vi.fn() }),
  withTransaction: (callback) => state.transaction(callback),
}))
vi.mock('./auth.js', () => ({ requireAuth: (_request, _response, next) => next(), requireCsrf: (_request, _response, next) => next(), requireRole: () => (_request, _response, next) => next(), writeAuditWithExecutor: vi.fn() }))
vi.mock('./integrations/credentials.js', () => ({ resolveIntegrationCredential: (...args) => state.token(...args) }))
vi.mock('./integrations/mercado-pago.js', () => ({ buildMercadoPagoOrderPayload: vi.fn(), createMercadoPagoOrder: vi.fn(), fetchMercadoPagoOrder: (...args) => state.fetch(...args), isUncertainMercadoPagoError: vi.fn(), resolveMercadoPagoAccessToken: (...args) => state.token(...args), verifyMercadoPagoSignature: vi.fn() }))

const { reconcileOrderPayment } = await import('./orders.js')

function poolFor(payment) {
  return { execute: vi.fn().mockResolvedValue([[payment]]) }
}

describe('reconciliação financeira do pedido', () => {
  it('confirma processed/accredited somente com referência, BRL e valor efetivamente pago', async () => {
    state.token.mockResolvedValue('test-access-token'); state.fetch.mockResolvedValue({ id: 'mp-order-1', externalReference: 'order-1', status: 'processed', statusDetail: 'accredited', amount: 1275.8, paidAmount: 1275.8, currency: 'BRL', paymentId: 'mp-payment-1' }); state.transaction.mockImplementation(async (callback) => callback({ execute: vi.fn().mockResolvedValue([{ affectedRows: 1 }]) }))
    const result = await reconcileOrderPayment({ pool: poolFor({ id: 'payment-1', order_id: 'order-1', external_order_id: 'mp-order-1', order_total_cents: 127580 }), orderId: 'order-1' })
    expect(result).toMatchObject({ confirmed: true, status: 'APPROVED', paidAmountMatches: true, referenceMatches: true, currencyMatches: true })
    expect(state.transaction).toHaveBeenCalledTimes(1)
  })

  it('mantém pendente quando o provedor não confirma o valor pago integral', async () => {
    state.token.mockResolvedValue('test-access-token'); state.fetch.mockResolvedValue({ id: 'mp-order-2', externalReference: 'order-2', status: 'processed', statusDetail: 'accredited', amount: 1275.8, paidAmount: 0, currency: 'BRL' }); state.transaction.mockImplementation(async (callback) => callback({ execute: vi.fn().mockResolvedValue([{ affectedRows: 1 }]) }))
    const result = await reconcileOrderPayment({ pool: poolFor({ id: 'payment-2', order_id: 'order-2', external_order_id: 'mp-order-2', order_total_cents: 127580 }), orderId: 'order-2' })
    expect(result).toMatchObject({ confirmed: false, paidAmountMatches: false, referenceMatches: true })
  })

  it('recupera o evento financeiro quando o pedido já estava PAID sem duplicá-lo', async () => {
    state.token.mockResolvedValue('test-access-token'); state.fetch.mockResolvedValue({ id: 'mp-order-3', externalReference: 'order-3', status: 'processed', statusDetail: 'accredited', amount: 755.8, paidAmount: 755.8, currency: 'BRL', paymentId: 'mp-payment-3' })
    const execute = vi.fn()
      .mockResolvedValueOnce([{ affectedRows: 0 }])
      .mockResolvedValueOnce([[]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
    state.transaction.mockImplementation(async (callback) => callback({ execute }))
    const result = await reconcileOrderPayment({ pool: poolFor({ id: 'payment-3', order_id: 'order-3', external_order_id: 'mp-order-3', order_total_cents: 75580 }), orderId: 'order-3' })
    expect(result.confirmed).toBe(true)
    expect(execute).toHaveBeenCalledTimes(4)
    expect(execute.mock.calls[3][1][2]).toBe('PAYMENT_CONFIRMED')
  })
})
