import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ fetch: vi.fn(), token: vi.fn(), transaction: vi.fn() }))

vi.mock('./database.js', () => ({
  getDatabasePool: () => ({ execute: vi.fn() }),
  withTransaction: (callback) => state.transaction(callback),
}))
vi.mock('./auth.js', () => ({ requireAuth: (_request, _response, next) => next(), requireCsrf: (_request, _response, next) => next(), requireRole: () => (_request, _response, next) => next(), writeAuditWithExecutor: vi.fn() }))
vi.mock('./integrations/credentials.js', () => ({ resolveIntegrationCredential: (...args) => state.token(...args) }))
vi.mock('./integrations/mercado-pago.js', () => ({ buildMercadoPagoOrderPayload: vi.fn(), createMercadoPagoOrder: vi.fn(), fetchMercadoPagoOrder: (...args) => state.fetch(...args), isUncertainMercadoPagoError: vi.fn(), resolveMercadoPagoAccessToken: (...args) => state.token(...args), verifyMercadoPagoSignature: vi.fn() }))

const { recoverPartnerExternalHonoraria, reconcileOrderPayment, settlePartnerExternalHonoraria } = await import('./orders.js')

function poolFor(payment) {
  return { execute: vi.fn().mockResolvedValue([[payment]]) }
}

describe('reconciliação financeira do pedido', () => {
  beforeEach(() => { state.transaction.mockClear(); state.fetch.mockReset(); state.token.mockReset() })

  it('contabiliza honorária externa automaticamente somente após confirmação', async () => {
    const execute = vi.fn()
      .mockResolvedValueOnce([[{ id: 'order-net-1', contracting_mode: 'PARTNER_NET_PAYMENT', financial_status: 'PAID', partner_company_id: 'company-1', financial_snapshot: JSON.stringify({ partnerHonorariaCents: 4800 }), partner_remuneration_status: 'PENDING_EXTERNAL' }]])
      .mockResolvedValueOnce([[]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([[]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
    const result = await settlePartnerExternalHonoraria({ connection: { execute }, orderId: 'order-net-1' })
    expect(result).toMatchObject({ settled: true, reused: false, amountCents: 4800, idempotencyKey: 'partner-net-honoraria:order-net-1' })
    expect(execute.mock.calls[2][0]).toContain("'EXTERNAL_SETTLED'")
    expect(execute.mock.calls[2][1]).toEqual([expect.any(String), 'order-net-1', 'company-1', 4800, 'AUTOMATIC_PAYMENT', 'partner-net-honoraria:order-net-1', null])
  })

  it('não contabiliza honorária enquanto o pagamento estiver pendente', async () => {
    const execute = vi.fn().mockResolvedValueOnce([[{ id: 'order-net-2', contracting_mode: 'PARTNER_NET_PAYMENT', financial_status: 'PENDING', financial_snapshot: JSON.stringify({ partnerHonorariaCents: 4800 }) }]])
    const result = await settlePartnerExternalHonoraria({ connection: { execute }, orderId: 'order-net-2' })
    expect(result).toEqual({ settled: false, reason: 'PAYMENT_NOT_CONFIRMED' })
    expect(execute).toHaveBeenCalledTimes(1)
  })

  it('reutiliza a liquidação existente sem criar registro ou crédito duplicado', async () => {
    const execute = vi.fn()
      .mockResolvedValueOnce([[{ id: 'order-net-3', contracting_mode: 'PARTNER_NET_PAYMENT', financial_status: 'PAID', partner_company_id: 'company-1', financial_snapshot: JSON.stringify({ partnerHonorariaCents: 4800 }), partner_remuneration_status: 'EXTERNAL_SETTLED' }]])
      .mockResolvedValueOnce([[{ id: 'settlement-3', amount_cents: 4800, status: 'EXTERNAL_SETTLED' }]])
    const result = await settlePartnerExternalHonoraria({ connection: { execute }, orderId: 'order-net-3' })
    expect(result).toMatchObject({ settled: true, reused: true, settlementId: 'settlement-3' })
    expect(execute).toHaveBeenCalledTimes(2)
  })

  it('recupera pedido PAID anterior pelo fluxo de reconciliação sem exigir visita ao checkout', async () => {
    const execute = vi.fn()
      .mockResolvedValueOnce([[{ id: 'order-net-4', total_cents: 11200, contracting_mode: 'PARTNER_NET_PAYMENT', financial_status: 'PAID', partner_company_id: 'company-1', financial_snapshot: JSON.stringify({ partnerHonorariaCents: 4800, externallyRetainedCents: 4800, environment: 'TEST' }), partner_remuneration_status: 'PENDING_EXTERNAL' }]])
      .mockResolvedValueOnce([[{ id: 'payment-net-4', amount_cents: 11200, currency: 'BRL', environment: 'TEST', updated_at: '2026-12-07 23:48:55', created_at: '2026-12-07 23:47:00' }]])
      .mockResolvedValueOnce([[{ id: 'event-payment-net-4', created_at: '2026-12-07 23:48:55' }]])
      .mockResolvedValueOnce([[]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([[]])
    state.transaction.mockImplementation(async (callback) => callback({ execute }))
    const result = await recoverPartnerExternalHonoraria({ pool: {}, orderId: 'order-net-4', actorUserId: 'admin-1' })
    expect(result).toMatchObject({ settled: true, amountCents: 4800, declaredAt: '2026-12-07 23:48:55', idempotencyKey: 'partner-net-honoraria:order-net-4' })
    expect(execute.mock.calls[4][1][4]).toBe('AUTOMATIC_RECOVERY')
  })

  it('não recupera quando falta o evento PAYMENT_CONFIRMED', async () => {
    const execute = vi.fn()
      .mockResolvedValueOnce([[{ id: 'order-net-event-missing', total_cents: 11200, contracting_mode: 'PARTNER_NET_PAYMENT', financial_status: 'PAID', partner_company_id: 'company-1', financial_snapshot: JSON.stringify({ partnerHonorariaCents: 4800, externallyRetainedCents: 4800, environment: 'TEST' }) }]])
      .mockResolvedValueOnce([[{ amount_cents: 11200, currency: 'BRL', environment: 'TEST', updated_at: '2026-12-07 23:48:55' }]])
      .mockResolvedValueOnce([[]])
    state.transaction.mockImplementation(async (callback) => callback({ execute }))
    await expect(recoverPartnerExternalHonoraria({ orderId: 'order-net-event-missing' })).resolves.toMatchObject({ settled: false, reason: 'PAYMENT_CONFIRMATION_EVENT_MISSING' })
    expect(execute).toHaveBeenCalledTimes(3)
  })

  it('não recupera quando o pagamento confirmado diverge do total contratado', async () => {
    const execute = vi.fn()
      .mockResolvedValueOnce([[{ id: 'order-net-mismatch', total_cents: 11200, contracting_mode: 'PARTNER_NET_PAYMENT', financial_status: 'PAID', partner_company_id: 'company-1', financial_snapshot: JSON.stringify({ partnerHonorariaCents: 4800, externallyRetainedCents: 4800, environment: 'TEST' }) }]])
      .mockResolvedValueOnce([[{ amount_cents: 11201, currency: 'BRL', environment: 'TEST', updated_at: '2026-12-07 23:48:55' }]])
    state.transaction.mockImplementation(async (callback) => callback({ execute }))
    await expect(recoverPartnerExternalHonoraria({ orderId: 'order-net-mismatch' })).resolves.toMatchObject({ settled: false, reason: 'PAYMENT_SNAPSHOT_MISMATCH' })
    expect(execute).toHaveBeenCalledTimes(2)
  })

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
    const execute = vi.fn(async (sql) => {
      if (sql.includes("SELECT id FROM order_events")) return [[]]
      if (sql.includes("SET financial_status = 'PAID'")) return [{ affectedRows: 0 }]
      return [{ affectedRows: 1 }]
    })
    state.transaction.mockImplementation(async (callback) => callback({ execute }))
    const result = await reconcileOrderPayment({ pool: poolFor({ id: 'payment-3', order_id: 'order-3', external_order_id: 'mp-order-3', order_total_cents: 75580 }), orderId: 'order-3' })
    expect(result.confirmed).toBe(true)
    expect(execute.mock.calls.filter(([, params]) => params?.[2] === 'PAYMENT_CONFIRMED')).toHaveLength(1)
    expect(execute.mock.calls.filter(([, params]) => params?.[2] === 'STATUS_RECONCILED')).toHaveLength(1)
  })
})
