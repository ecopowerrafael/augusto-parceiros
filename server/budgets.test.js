import { beforeEach, describe, expect, it, vi } from 'vitest'

const execute = vi.fn()
const connection = { execute }
vi.mock('./database.js', () => ({ getDatabasePool: () => ({ execute }), withTransaction: async (callback) => callback(connection) }))
vi.mock('./auth.js', () => ({ consumeRateLimit: vi.fn().mockResolvedValue(true), requireAuth: (_request, _response, next) => next(), requireCsrf: (_request, _response, next) => next(), requireRole: () => (_request, _response, next) => next(), writeAuditWithExecutor: vi.fn() }))
vi.mock('./services.js', () => ({
  loadEditor: vi.fn().mockResolvedValue({ version: { version_number: 2 }, fields: [], options: [], billingItems: [], rules: [], documents: [], messages: [], validationErrors: [] }),
  loadActiveModificationCatalog: vi.fn().mockResolvedValue([]),
  simulateLoadedService: vi.fn().mockReturnValue({ version: 2, result: { viability: 'VIABLE', commercial_available: true, values: { 'vehicle_target.plate': 'AAA1234' }, items: [{ code: 'SERVICE_FEE', total_cents: 16000 }], display_items: [{ code: 'SERVICE_FEE', total_cents: 16000 }], documents: [], reasons: [], total_cents: 16000 } }),
}))
vi.mock('./commercial-config.js', () => ({ HYBRID_SERVICES: [{ code: 'ENGINE_REGISTRATION', requiredBilling: [] }, { code: 'OTHER_MODIFICATIONS', requiredBilling: ['ADDITIONAL_MODIFICATION'] }], isCommercialBillingReady: vi.fn().mockReturnValue(true) }))
const { loadActiveModificationCatalog, simulateLoadedService } = await import('./services.js')
const { isCommercialBillingReady } = await import('./commercial-config.js')
const { budgetTechnicalStatus, createBudget, createBudgetRouter, hashBudgetToken, publicBudgetView, simulateBudgetService } = await import('./budgets.js')

const pendingToken = 'a'.repeat(43)
let pendingRow
const budgetRouter = createBudgetRouter({ databaseRequired: (_request, _response, next) => next() })

function invokeBudgetRoute(method, url, { body = {}, user = { id: 'client-id', role: 'CLIENT', status: 'ACTIVE' } } = {}) {
  return new Promise((resolve, reject) => {
    const request = { method, url, body, query: {}, ip: '203.0.113.20', headers: {}, auth: { user }, get: () => '', socket: { remoteAddress: '203.0.113.20' } }
    const response = {
      statusCode: 200,
      headers: {},
      status(code) { this.statusCode = code; return this },
      setHeader(name, value) { this.headers[name] = value },
      json(payload) { resolve({ status: this.statusCode, body: payload }); return this },
    }
    budgetRouter.handle(request, response, (error) => error ? reject(error) : resolve({ status: response.statusCode, body: undefined }))
  })
}

describe('orçamentos persistentes', () => {
  beforeEach(() => {
    pendingRow = {
      id: 'budget-id', commercial_number: 'DM-2026-000004', service_code: 'ENGINE_REGISTRATION', service_name: 'Cadastro de motor',
      issued_at: '2026-11-29 12:00:00', valid_until: '2099-12-06 12:00:00', status: 'AVAILABLE', technical_status: 'COMMERCIAL_READY',
      total_cents: 16000, result_snapshot: JSON.stringify({ commercial_available: true, total_cents: 16000 }),
      client_user_id: null, revoked_at: null, cancelled_at: null,
    }
    execute.mockReset()
    execute.mockImplementation(async (sql) => {
      if (String(sql).includes('JOIN budget_public_tokens')) return [[pendingRow]]
      if (String(sql).includes('FROM services')) return [[{ id: 'service-id', code: 'ENGINE_REGISTRATION', name: 'Cadastro de motor', slug: 'cadastro-de-motor', version_id: 'version-id' }]]
      if (String(sql).includes('FROM service_billing_items')) return [[{ code: 'SERVICE_FEE', default_amount_cents: 16000, amount_status: 'FIXED', charge_nature: 'HONORARY', payment_mode: 'DOC_MOTOR', item_status: 'PUBLISHED', visible_to_client: 1 }]]
      if (String(sql).includes('FROM application_settings')) return [[{ company_name: 'Doc Motor', support_whatsapp: '5515997118125', budget_validity_days: 7, public_budget_enabled: 1 }]]
      if (String(sql).includes('FROM commission_settings')) return [[]]
      if (String(sql).includes('FROM representative_client_referrals')) return [[]]
      if (String(sql).includes('FROM budget_sequences')) return [[{ next_number: 4 }]]
      return [{ affectedRows: 1 }]
    })
  })
  it('hashes the opaque recovery token without exposing the original', () => {
    const hash = hashBudgetToken('token-de-teste-seguro')
    expect(hash).toMatch(/^[a-f0-9]{64}$/)
    expect(hash).not.toContain('token-de-teste')
    expect(hashBudgetToken('token-de-teste-seguro')).toBe(hash)
  })

  it('estimates both partner modes from eligible charges and the live default without changing finance', async () => {
    const catalog = [{ code: 'COLOR_CHANGE', name: 'Mudança de cor', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 }]
    loadActiveModificationCatalog.mockResolvedValueOnce(catalog)
    execute.mockImplementation(async (sql, parameters) => {
      if (sql.includes('FROM commission_settings')) return [[{ model: 'SERVICE_PERCENTAGE', percentage: 25 }]]
      if (sql.includes('FROM services')) return parameters[0] === 'OTHER_MODIFICATIONS'
        ? [[{ id: 'other', code: 'OTHER_MODIFICATIONS', name: 'Mudança de cor', version_id: 'v2' }]]
        : [[]]
      if (sql.includes('FROM service_billing_items')) {
        const amount = sql.includes('visible_to_partner') ? 36000 : 24000
        return [[{ code: 'ADDITIONAL_MODIFICATION', name: 'Regularização', billing_mode: 'REQUIRED', default_amount_cents: amount, amount_status: 'FIXED', charge_nature: 'OWN_SERVICE', payment_mode: 'DOC_MOTOR', include_in_total: 1 }]]
      }
      throw new Error(`Unexpected query: ${sql}`)
    })
    const { status, body } = await invokeBudgetRoute('GET', '/partner-earnings')
    expect(status).toBe(200)
    expect(body.examples).toEqual([
      { serviceCode: 'OTHER_MODIFICATIONS', serviceName: 'Mudança de cor', scenario: expect.any(String), mode: 'affiliate', commissionCents: 6000 },
      { serviceCode: 'OTHER_MODIFICATIONS', serviceName: 'Mudança de cor', scenario: expect.any(String), mode: 'commercial', commissionCents: 9000 },
    ])
    expect(execute.mock.calls.every(([sql]) => /^SELECT/i.test(sql))).toBe(true)
  })

  it('separates commercial status from technical viability', () => {
    expect(budgetTechnicalStatus({ commercial_available: true })).toBe('COMMERCIAL_READY')
    expect(budgetTechnicalStatus({ commercial_available: false })).toBe('ANALYSIS_REQUIRED')
  })

  it('usa o avaliador híbrido de modificações ao gerar orçamento persistente', () => {
    const simulation = simulateBudgetService({
      serviceCode: 'OTHER_MODIFICATIONS',
      loaded: { editor: { version: { version_number: 1 } }, billing: [{ code: 'ADDITIONAL_MODIFICATION', billing_mode: 'CONDITIONAL', condition_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, quantity_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, default_amount_cents: 30000, amount_status: 'FIXED', charge_nature: 'OWN_SERVICE', payment_mode: 'DOC_MOTOR', include_in_total: 1 } ] },
      answers: { 'vehicle_target.plate': 'ABC1D23', 'vehicle_target.category': 'AUTOMOBILE', 'vehicle_target.state': 'SP', 'modifications.additional': [{ code: 'COLOR_CHANGE', description: 'Pintura preta', compliance: 'YES', details: { change_type: 'PAINTING', current_color: 'BLACK', new_color: 'WHITE', predominant_change: 'YES', coverage: 'YES', already_done: 'NO', prior_authorization: 'YES' } }] },
      modificationCatalog: [{ code: 'COLOR_CHANGE', name: 'Mudança de cor', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 }],
    })
    expect(simulation.result.values['modifications.additional'][0].code).toBe('COLOR_CHANGE')
    expect(simulation.result.total_cents).toBe(30000)
    expect(simulateLoadedService).not.toHaveBeenCalled()
  })

  it('gera resultado comercial para os três casos favoráveis do Grupo A', () => {
    const billing = [{ code: 'ADDITIONAL_MODIFICATION', billing_mode: 'CONDITIONAL', condition_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, quantity_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, default_amount_cents: 30000, amount_status: 'FIXED', charge_nature: 'OWN_SERVICE', payment_mode: 'DOC_MOTOR', include_in_total: 1 }]
    const common = { 'vehicle_target.plate': 'ABC1D23', 'vehicle_target.category': 'AUTOMOBILE', 'vehicle_target.state': 'SP' }
    const catalog = (code) => [{ code, name: code, status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 }]
    const cases = [
      { code: 'COLOR_CHANGE', details: { change_type: 'PAINTING', current_color: 'BLACK', new_color: 'WHITE', predominant_change: 'YES', coverage: 'YES', already_done: 'NO', prior_authorization: 'YES' } },
      { code: 'WRAPPING', details: { change_type: 'WRAPPING', current_color: 'BLACK', new_color: 'WHITE', predominant_change: 'YES', coverage: 'YES', already_done: 'NO', prior_authorization: 'YES' } },
      { code: 'WHEELS_TIRES', details: { compliance: 'YES', original_width_mm: 205, original_aspect_ratio: 55, original_rim_inches: 16, intended_width_mm: 205, intended_aspect_ratio: 55, intended_rim_inches: 16, fender_check: 'YES', contact_check: 'NO_CONTACT', exception_scope: 'NONE' } },
    ]
    for (const item of cases) {
      const simulation = simulateBudgetService({ serviceCode: 'OTHER_MODIFICATIONS', loaded: { editor: { version: { version_number: 1 } }, billing, commercialReady: true }, answers: { ...common, 'modifications.additional': [{ code: item.code, description: item.code, compliance: 'YES', details: item.details }] }, modificationCatalog: catalog(item.code) })
      expect(simulation.result.viability).toBe('VIABLE')
      expect(simulation.result.commercial_available).toBe(true)
      expect(simulation.result.total_cents).toBe(30000)
    }
  })

  it('gera orçamento público de outras modificações pelo endpoint híbrido', async () => {
    loadActiveModificationCatalog.mockResolvedValueOnce([{ code: 'COLOR_CHANGE', name: 'Mudança de cor', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 }])
    execute.mockImplementation(async (sql) => {
      const text = String(sql)
      if (text.includes('FROM services')) return [[{ id: 'other-service-id', code: 'OTHER_MODIFICATIONS', name: 'Outras modificações', slug: 'outras-modificacoes', version_id: 'other-version-id' }]]
      if (text.includes('FROM service_billing_items')) return [[{ code: 'ADDITIONAL_MODIFICATION', name: 'Modificação adicional', description: 'Regularização da modificação.', default_amount_cents: 30000, amount_status: 'FIXED', charge_nature: 'OWN_SERVICE', payment_mode: 'DOC_MOTOR', is_public_fee: 0, item_status: 'PUBLISHED', visible_to_client: 1, billing_mode: 'CONDITIONAL', condition_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, quantity_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, include_in_total: 1 }]]
      if (text.includes('FROM application_settings')) return [[{ company_name: 'Doc Motor', support_whatsapp: '5515997118125', budget_validity_days: 7, public_budget_enabled: 1 }]]
      if (text.includes('FROM commission_settings')) return [[]]
      if (text.includes('FROM partner_referrals') || text.includes('FROM referral')) return [[]]
      if (text.includes('FROM representative_client_referrals')) return [[]]
      if (text.includes('FROM budget_sequences')) return [[{ next_number: 9 }]]
      return [{ affectedRows: 1 }]
    })
    const response = await invokeBudgetRoute('POST', '/public', { body: { serviceCode: 'OTHER_MODIFICATIONS', answers: { 'vehicle_target.plate': 'ABC1D23', 'vehicle_target.category': 'AUTOMOBILE', 'vehicle_target.state': 'SP', 'modifications.additional': [{ code: 'COLOR_CHANGE', description: 'Pintura — Amarela', compliance: 'YES', details: { change_type: 'PAINTING', current_color: 'branca', new_color: 'amarela', coverage: 'YES', already_done: 'YES' } }] } } })
    expect(response.status).toBe(201)
    expect(response.body.result.values['modifications.additional'][0].code).toBe('COLOR_CHANGE')
    expect(response.body.result.total_cents).toBe(30000)
    expect(response.body.result.items[0]).toMatchObject({ code: 'ADDITIONAL_MODIFICATION', total_cents: 30000 })
    expect(response.body.result.values['modifications.additional'][0].details).toMatchObject({ current_color: 'branca', new_color: 'amarela', coverage: 'YES' })
    expect(response.body.manualContact).toEqual({ manual_whatsapp: '5515997118125' })
  })

  it('persiste análise manual quando a configuração comercial de outras modificações está incompleta', async () => {
    isCommercialBillingReady.mockReturnValueOnce(false)
    loadActiveModificationCatalog.mockResolvedValueOnce([{ code: 'COLOR_CHANGE', name: 'Mudança de cor', status: 'ACTIVE', legal_status: 'A_CONFIRMAR', requires_manual_review: 1 }])
    execute.mockImplementation(async (sql) => {
      const text = String(sql)
      if (text.includes('FROM services')) return [[{ id: 'other-service-id', code: 'OTHER_MODIFICATIONS', name: 'Outras modificações', slug: 'outras-modificacoes', version_id: 'other-version-id' }]]
      if (text.includes('FROM service_billing_items')) return [[]]
      if (text.includes('FROM application_settings')) return [[{ company_name: 'Doc Motor', support_whatsapp: '5515997118125', budget_validity_days: 7, public_budget_enabled: 1 }]]
      if (text.includes('FROM commission_settings')) return [[]]
      if (text.includes('FROM partner_referrals') || text.includes('FROM referral')) return [[]]
      if (text.includes('FROM representative_client_referrals')) return [[]]
      if (text.includes('FROM budget_sequences')) return [[{ next_number: 10 }]]
      return [{ affectedRows: 1 }]
    })
    const response = await invokeBudgetRoute('POST', '/public', { body: { serviceCode: 'OTHER_MODIFICATIONS', answers: { 'vehicle_target.plate': 'ABC1D23', 'vehicle_target.category': 'AUTOMOBILE', 'vehicle_target.state': 'SP', 'modifications.additional': [{ code: 'COLOR_CHANGE', description: 'Pintura pendente', compliance: 'YES', details: { change_type: 'PAINTING', current_color: 'BLACK', new_color: 'WHITE', predominant_change: 'YES', coverage: 'YES', already_done: 'NO', prior_authorization: 'YES' } }] } } })
    expect(response.status).toBe(201)
    expect(response.body.status).toBe('ANALYSIS_REQUIRED')
    expect(response.body.result.commercial_available).toBe(false)
    expect(response.body.result.total_cents).toBeNull()
    expect(response.body.result.items).toEqual([])
    expect(response.body.manualContact).toEqual({ manual_whatsapp: '5515997118125' })
    const insert = execute.mock.calls.find(([sql]) => String(sql).includes('INSERT INTO budgets'))
    expect(insert?.[1][13]).toBe('ANALYSIS_REQUIRED')
    expect(insert?.[1][22]).toBeNull()
  })

  it('does not expose internal commission data in the public recovery view', () => {
    const view = publicBudgetView({
      id: 'budget-id', commercial_number: 'DM-2026-000001', service_code: 'ENGINE_REGISTRATION', service_name: 'Cadastro de motor',
      issued_at: '2026-11-29 12:00:00', valid_until: '2026-12-06 12:00:00', status: 'AVAILABLE', technical_status: 'COMMERCIAL_READY', total_cents: 97580,
      result_snapshot: JSON.stringify({ commercial_available: true, total_cents: 97580 }), commission_snapshot: JSON.stringify({ percentage: 100 }),
    })
    expect(view.commercialNumber).toBe('DM-2026-000001')
    expect(view.result.total_cents).toBe(97580)
    expect(view).not.toHaveProperty('commissionSnapshot')
  })

  it('creates a numbered snapshot in one transaction without trusting a client total', async () => {
    const created = await createBudget({ pool: { execute }, serviceCode: 'ENGINE_REGISTRATION', answers: { 'vehicle_target.plate': 'AAA1234' }, request: { ip: '127.0.0.1' } })
    expect(created.commercialNumber).toBe('DM-2026-000004')
    expect(created.result.total_cents).toBe(16000)
    const insert = execute.mock.calls.find(([sql]) => String(sql).includes('INSERT INTO budgets'))
    expect(insert).toBeTruthy()
    expect(String(insert[1][2])).toMatch(/^[a-f0-9]{64}$/)
    expect(JSON.stringify(insert[1])).not.toContain(created.publicToken)
    expect(created.budget.publicToken).toBe(created.publicToken)
    expect(created.budget.commercialNumber).toBe(created.commercialNumber)
  })

  it('usa a premissa de suspensão apenas na avaliação e não a grava como declaração do cliente', async () => {
    await createBudget({ pool: { execute }, serviceCode: 'LOWERED_SUSPENSION', answers: { 'vehicle_target.plate': 'AAA1234', 'suspension.prior_authorization': 'YES' }, request: { ip: '127.0.0.1' } })
    const insert = execute.mock.calls.find(([sql]) => String(sql).includes('INSERT INTO budgets'))
    const inputSnapshot = JSON.parse(String(insert?.[1][16]))
    expect(inputSnapshot).not.toHaveProperty('suspension.prior_authorization')
  })

  it('exige confirmação explícita antes de vincular orçamento pendente', async () => {
    const response = await invokeBudgetRoute('POST', `/${pendingToken}/claim`)
    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: 'BUDGET_CLAIM_CONFIRMATION_REQUIRED' })
  })

  it('expõe orçamento pendente sem comissão e limita a conta cliente ativa', async () => {
    const response = await invokeBudgetRoute('GET', `/pending/${pendingToken}`)
    expect(response.status).toBe(200)
    expect(response.body.budget).toMatchObject({ id: 'budget-id', commercialNumber: 'DM-2026-000004', totalCents: 16000 })
    expect(response.body.budget).not.toHaveProperty('commissionSnapshot')

    const inactive = await invokeBudgetRoute('GET', `/pending/${pendingToken}`, { user: { id: 'client-id', role: 'CLIENT', status: 'SUSPENDED' } })
    expect(inactive.status).toBe(403)
    expect(inactive.body).toEqual({ error: 'CLIENT_ACCOUNT_REQUIRED' })
  })

  it('preserva o contato de análise manual na recuperação pública', async () => {
    const response = await invokeBudgetRoute('GET', `/public/${pendingToken}`, { user: null })
    expect(response.status).toBe(200)
    expect(response.body.manualContact).toEqual({ manual_whatsapp: '5515997118125' })
  })

  it('recusa reivindicação quando o orçamento já pertence a outro cliente', async () => {
    pendingRow.client_user_id = 'other-client-id'
    const response = await invokeBudgetRoute('POST', `/${pendingToken}/claim`, { body: { confirm: true } })
    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'BUDGET_ALREADY_CLAIMED' })
  })
})
