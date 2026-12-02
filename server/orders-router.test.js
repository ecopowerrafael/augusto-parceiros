import { describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  budget: {
    id: 'budget-1', commercial_number: 'DM-2026-000009', client_user_id: 'client-1', partner_company_id: null, partner_user_id: null,
    service_code: 'ENGINE_REGISTRATION', service_name: 'Cadastro de motor', vehicle_plate: 'AAA1234',
    result_snapshot: '{"commercial_available":true}', pricing_snapshot: '{}', commission_snapshot: '{}',
    total_cents: 97580, status: 'AVAILABLE', valid_until: '2099-12-06 12:00:00', is_active: 1, available_to_client: 1,
  },
  existing: null,
  execute: vi.fn(),
  audit: vi.fn(),
}))

state.connection = { execute: state.execute }

vi.mock('./database.js', () => ({
  getDatabasePool: () => ({ execute: state.execute }),
  withTransaction: async (callback) => callback(state.connection),
}))
vi.mock('./auth.js', () => ({
  requireAuth: (_request, _response, next) => next(),
  requireCsrf: (_request, _response, next) => next(),
  requireRole: () => (_request, _response, next) => next(),
  writeAuditWithExecutor: (...args) => state.audit(...args),
}))
vi.mock('./integrations/mercado-pago.js', () => ({
  buildMercadoPagoOrderPayload: vi.fn(),
  createMercadoPagoOrder: vi.fn(),
  fetchMercadoPagoOrder: vi.fn(),
  resolveMercadoPagoAccessToken: vi.fn(),
  verifyMercadoPagoSignature: vi.fn(),
}))
vi.mock('./integrations/credentials.js', () => ({ resolveIntegrationCredential: vi.fn() }))

const { createOrderRouter } = await import('./orders.js')
const router = createOrderRouter({ databaseRequired: (_request, _response, next) => next() })

function invoke(method, url, body = {}) {
  return new Promise((resolve, reject) => {
    const request = {
      method, url, body, headers: {}, protocol: 'https', auth: { user: { id: 'client-1', role: 'CLIENT', status: 'ACTIVE' } },
      get: () => 'docmotor.online',
    }
    const response = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this },
      json(payload) { resolve({ status: this.statusCode, body: payload }); return this },
    }
    router.handle(request, response, (error) => error ? reject(error) : resolve({ status: response.statusCode, body: undefined }))
  })
}

function createdOrder() {
  return {
    id: 'order-1', commercial_number: 'OS-2026-000009', budget_id: 'budget-1', service_code: 'ENGINE_REGISTRATION',
    service_name: 'Cadastro de motor', vehicle_plate: 'AAA1234', total_cents: 97580, operational_status: 'AWAITING_PAYMENT',
    financial_status: 'PENDING', accepted_at: '2026-11-30 12:00:00', created_at: '2026-11-30 12:00:00',
  }
}

describe('router de contratação de orçamento', () => {
  it('exige aceite explícito antes de consultar o orçamento', async () => {
    state.execute.mockReset()
    const response = await invoke('POST', '/from-budget/budget-1', { acceptTerms: false })
    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: 'TERMS_CONFIRMATION_REQUIRED' })
    expect(state.execute).not.toHaveBeenCalled()
  })

  it('cria pedido a partir do orçamento do cliente dentro da transação', async () => {
    state.execute.mockReset()
    state.existing = null
    const order = createdOrder()
    state.execute.mockImplementation(async (sql) => {
      const statement = String(sql)
      if (statement.includes('FROM budgets b')) return [[state.budget]]
      if (statement.includes('FROM service_orders WHERE budget_id')) return [[]]
      if (statement.includes('FROM service_orders WHERE id')) return [[order]]
      return [{ affectedRows: 1 }, []]
    })

    const response = await invoke('POST', '/from-budget/budget-1', { acceptTerms: true, termsVersion: '2026-11-30', privacyVersion: '2026-11-30', idempotencyKey: 'contract-key-123456' })
    expect(response.status).toBe(201)
    expect(response.body).toMatchObject({ reused: false, order: { id: 'order-1', commercialNumber: 'OS-2026-000009', totalCents: 97580 } })
    expect(state.audit).toHaveBeenCalled()
    expect(state.execute.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO service_orders'))).toBe(true)
  })

  it('reutiliza o pedido existente para cliques repetidos', async () => {
    state.execute.mockReset()
    const order = createdOrder()
    state.execute.mockImplementation(async (sql) => {
      const statement = String(sql)
      if (statement.includes('FROM budgets b')) return [[state.budget]]
      if (statement.includes('FROM service_orders WHERE budget_id')) return [[order]]
      return [{ affectedRows: 1 }, []]
    })

    const response = await invoke('POST', '/from-budget/budget-1', { acceptTerms: true, idempotencyKey: 'contract-key-123456' })
    expect(response.status).toBe(201)
    expect(response.body).toMatchObject({ reused: true, order: { id: 'order-1', totalCents: 97580 } })
    expect(state.execute.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO service_orders'))).toBe(false)
  })

  it('bloqueia contratação de orçamento que exige análise manual e não possui valor', async () => {
    state.execute.mockReset()
    state.budget.status = 'ANALYSIS_REQUIRED'
    state.budget.total_cents = null
    state.execute.mockImplementation(async (sql) => {
      if (String(sql).includes('FROM budgets b')) return [[state.budget]]
      if (String(sql).includes('FROM service_orders WHERE budget_id')) return [[]]
      return [{ affectedRows: 1 }, []]
    })

    const response = await invoke('POST', '/from-budget/budget-1', { acceptTerms: true, termsVersion: '2026-11-30', privacyVersion: '2026-11-30', idempotencyKey: 'analysis-key-123456' })
    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'BUDGET_NOT_CONTRACTABLE' })
    expect(state.execute.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO service_orders'))).toBe(false)
    state.budget.status = 'AVAILABLE'
    state.budget.total_cents = 97580
  })
})
