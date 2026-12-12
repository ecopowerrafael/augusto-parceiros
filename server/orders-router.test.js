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
  createProvider: vi.fn(),
  resolveToken: vi.fn(),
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
  createMercadoPagoOrder: (...args) => state.createProvider(...args),
  fetchMercadoPagoOrder: vi.fn(),
  resolveMercadoPagoAccessToken: (...args) => state.resolveToken(...args),
  verifyMercadoPagoSignature: vi.fn(),
}))
vi.mock('./integrations/credentials.js', () => ({ resolveIntegrationCredential: vi.fn() }))

const { createOrderRouter } = await import('./orders.js')
const router = createOrderRouter({ databaseRequired: (_request, _response, next) => next() })

function invoke(method, url, body = {}, role = 'CLIENT', contact = {cpf:'52998224725',whatsapp:'11999998888'}) {
  return new Promise((resolve, reject) => {
    const request = {
      method, url, body, headers: {}, protocol: 'https', auth: { user: { id: role === 'PARTNER' ? 'partner-1' : 'client-1', role, status: 'ACTIVE', email: 'test@example.com', ...contact } },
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
  it('pede identificação antes de criar um pedido de cliente com cadastro simplificado', async () => {
    state.execute.mockReset().mockResolvedValueOnce([[state.budget]]).mockResolvedValueOnce([[]])
    const response=await invoke('POST','/from-budget/budget-1',{acceptTerms:true,termsVersion:'2026-11-30',privacyVersion:'2026-11-30',idempotencyKey:'contract-key-123456'},'CLIENT',{})
    expect(response).toEqual({status:409,body:{error:'CLIENT_PROFILE_REQUIRED'}})
    expect(state.execute).toHaveBeenCalledTimes(2)
  })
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
      if (statement.includes('FROM service_orders o LEFT JOIN budgets b') && statement.includes('WHERE o.id = ?')) return [[order]]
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

  it('contabiliza a honorária quando a resposta autenticada de criação já confirma o pagamento', async () => {
    state.execute.mockReset(); state.createProvider.mockReset(); state.resolveToken.mockReset().mockResolvedValue('test-access-token')
    const order = { id: 'order-net-direct', partner_company_id: 'company-1', contracting_mode: 'PARTNER_NET_PAYMENT', total_cents: 11200, financial_status: 'PENDING', partner_remuneration_status: 'PENDING_EXTERNAL', financial_snapshot: JSON.stringify({ partnerHonorariaCents: 4800 }) }
    state.execute.mockImplementation(async (sql) => {
      const statement = String(sql)
      if (statement.includes('FROM service_orders o LEFT JOIN budgets b') && statement.includes('JOIN company_members')) return [[order]]
      if (statement.includes('FROM application_settings')) return [[{ mercado_pago_enabled: 1, mercado_pago_environment: 'TEST', mercado_pago_methods_json: '["PIX"]' }]]
      if (statement.includes('FROM order_payments WHERE provider')) return [[]]
      if (statement.includes('FROM order_payments WHERE order_id')) return [[]]
      if (statement.includes('SELECT * FROM order_payments WHERE id')) return [[{ id: 'payment-direct', order_id: order.id, method: 'PIX', status: 'PENDING' }]]
      if (statement.includes('FROM service_orders WHERE id = ? FOR UPDATE')) return [[{ ...order, financial_status: 'PAID' }]]
      if (statement.includes('FROM order_external_settlements')) return [[]]
      if (statement.includes('SELECT id FROM order_events')) return [[]]
      return [{ affectedRows: 1 }, []]
    })
    state.createProvider.mockResolvedValue({ id: 'mp-order-direct', status: 'PENDING', statusDetail: null, payment: { id: 'mp-payment-direct', status: 'PROCESSED', status_detail: 'accredited', amount: '112.00', paid_amount: '112.00', payment_method: { id: 'pix', type: 'bank_transfer' } } })
    const response = await invoke('POST', '/order-net-direct/payment', { method: 'PIX', idempotencyKey: 'direct-payment-key-123456' }, 'PARTNER')
    expect(response.status).toBe(201)
    expect(response.body.externalHonoraria).toMatchObject({ settled: true, amountCents: 4800 })
    expect(state.execute.mock.calls.some(([sql]) => String(sql).includes("financial_status = 'PAID'"))).toBe(true)
  })

  it('cria solicitações documentais no escopo da empresa no checkout do parceiro', async () => {
    const originalBudget = { ...state.budget }
    Object.assign(state.budget, { client_user_id: null, partner_company_id: 'company-1', available_to_partner: 1, service_code: 'ENGINE_REGISTRATION', status: 'AVAILABLE' })
    const order = { ...createdOrder(), client_user_id: null, partner_company_id: 'company-1', contracting_mode: 'PARTNER_NET_PAYMENT' }
    state.execute.mockReset()
    state.execute.mockImplementation(async (sql) => {
      const statement = String(sql)
      if (statement.includes('FROM budgets b')) return [[state.budget]]
      if (statement.includes('FROM company_members cm JOIN partner_companies pc')) return [[{ company_id: 'company-1' }]]
      if (statement.includes('FROM service_orders WHERE budget_id')) return [[]]
      if (statement.includes('FROM representative_client_referrals')) return [[]]
      if (statement.includes('FROM service_orders o LEFT JOIN budgets b') && statement.includes('WHERE o.id = ?')) return [[order]]
      if (statement.includes('FROM service_orders WHERE id')) return [[order]]
      if (statement.includes('FROM legal_documents')) return [[]]
      return [{ affectedRows: 1 }, []]
    })
    const response = await invoke('POST', '/partner/from-budget/budget-1', { acceptTerms: true, termsVersion: '2026-11-30', privacyVersion: '2026-11-30', contractingMode: 'PARTNER_NET_PAYMENT', customer: { name: 'Cliente de Teste' } }, 'PARTNER')
    expect(response.status).toBe(201)
    const requestInsert = state.execute.mock.calls.find(([sql]) => String(sql).includes('INSERT INTO service_order_document_requests'))
    expect(requestInsert?.[1]).toContain(null)
    Object.assign(state.budget, originalBudget)
  })
})
