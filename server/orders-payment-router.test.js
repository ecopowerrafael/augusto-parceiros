import { describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ execute: vi.fn(), resolveToken: vi.fn().mockResolvedValue(null) }))

vi.mock('./database.js', () => ({ getDatabasePool: () => ({ execute: state.execute }) }))
vi.mock('./auth.js', () => ({
  requireAuth: (_request, _response, next) => next(),
  requireCsrf: (_request, _response, next) => next(),
  requireRole: () => (_request, _response, next) => next(),
}))
vi.mock('./integrations/mercado-pago.js', () => ({
  buildMercadoPagoOrderPayload: vi.fn(),
  createMercadoPagoOrder: vi.fn(),
  fetchMercadoPagoOrder: vi.fn(),
  resolveMercadoPagoAccessToken: (...args) => state.resolveToken(...args),
  verifyMercadoPagoSignature: vi.fn(),
}))
vi.mock('./integrations/credentials.js', () => ({ resolveIntegrationCredential: vi.fn() }))

const { createOrderRouter } = await import('./orders.js')
const router = createOrderRouter({ databaseRequired: (_request, _response, next) => next() })

const order = { id: 'order-1', client_user_id: 'client-1', commercial_number: 'OS-2026-000009', total_cents: 97580, service_code: 'ENGINE_REGISTRATION', service_name: 'Cadastro de motor', vehicle_plate: 'AAA1234', operational_status: 'AWAITING_PAYMENT', financial_status: 'PENDING' }

function invoke(body) {
  return new Promise((resolve, reject) => {
    const request = { method: 'POST', url: '/order-1/payment', body, headers: {}, protocol: 'https', auth: { user: { id: 'client-1', role: 'CLIENT', status: 'ACTIVE' } }, get: () => 'docmotor.online' }
    const response = { statusCode: 200, status(code) { this.statusCode = code; return this }, json(payload) { resolve({ status: this.statusCode, body: payload }); return this } }
    router.handle(request, response, (error) => error ? reject(error) : resolve({ status: response.statusCode, body: undefined }))
  })
}

describe('endpoint de pagamento do pedido', () => {
  it('usa o total persistido e não chama o provedor quando a integração está desabilitada', async () => {
    state.execute.mockReset()
    state.resolveToken.mockClear()
    state.execute.mockImplementation(async (sql) => {
      const statement = String(sql)
      if (statement.includes('FROM service_orders')) return [[order]]
      if (statement.includes('FROM application_settings')) return [[{ mercado_pago_enabled: 0, mercado_pago_environment: 'TEST', mercado_pago_methods_json: '["PIX"]' }]]
      if (statement.includes('SELECT * FROM order_payments WHERE id')) return [[{ id: 'payment-1', status: 'PENDING', method: 'PIX' }]]
      if (statement.includes('FROM order_payments')) return [[]]
      return [{ affectedRows: 1 }, []]
    })

    const response = await invoke({ method: 'PIX', idempotencyKey: 'payment-key-123456' })
    expect(response.status).toBe(202)
    expect(response.body.payment).toMatchObject({ id: 'payment-1', status: 'PENDING', method: 'PIX' })
    const insert = state.execute.mock.calls.find(([sql]) => String(sql).includes('INSERT INTO order_payments'))
    expect(insert[1][5]).toBe(97580)
    expect(state.resolveToken).not.toHaveBeenCalled()
  })

  it('rejeita cartão sem token antes de persistir uma tentativa', async () => {
    state.execute.mockReset()
    state.execute.mockImplementation(async (sql) => String(sql).includes('FROM service_orders') ? [[order]] : [[]])
    const response = await invoke({ method: 'CARD', idempotencyKey: 'payment-key-123456' })
    expect(response.status).toBe(422)
    expect(response.body).toEqual({ error: 'CARD_TOKEN_REQUIRED' })
    expect(state.execute.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO order_payments'))).toBe(false)
  })

  it('reutiliza a tentativa pelo mesmo contrato de idempotência', async () => {
    state.execute.mockReset()
    state.execute.mockImplementation(async (sql) => {
      const statement = String(sql)
      if (statement.includes('FROM service_orders')) return [[order]]
      if (statement.includes('FROM application_settings')) return [[{ mercado_pago_enabled: 0, mercado_pago_environment: 'TEST', mercado_pago_methods_json: '["PIX"]' }]]
      if (statement.includes('FROM order_payments')) return [[{ id: 'payment-existing', status: 'PENDING', method: 'PIX' }]]
      return [{ affectedRows: 1 }, []]
    })
    const response = await invoke({ method: 'PIX', idempotencyKey: 'payment-key-123456' })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ reused: true, payment: { id: 'payment-existing' } })
    expect(state.execute.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO order_payments'))).toBe(false)
  })
})
