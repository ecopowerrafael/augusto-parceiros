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
vi.mock('./commercial-config.js', () => ({ HYBRID_SERVICES: [{ code: 'ENGINE_REGISTRATION', requiredBilling: [] }], isCommercialBillingReady: vi.fn().mockReturnValue(true) }))
const { budgetTechnicalStatus, createBudget, hashBudgetToken, publicBudgetView } = await import('./budgets.js')

describe('orçamentos persistentes', () => {
  beforeEach(() => {
    execute.mockReset()
    execute.mockImplementation(async (sql) => {
      if (String(sql).includes('FROM services')) return [[{ id: 'service-id', code: 'ENGINE_REGISTRATION', name: 'Cadastro de motor', slug: 'cadastro-de-motor', version_id: 'version-id' }]]
      if (String(sql).includes('FROM service_billing_items')) return [[{ code: 'SERVICE_FEE', default_amount_cents: 16000, amount_status: 'FIXED', charge_nature: 'HONORARY', payment_mode: 'DOC_MOTOR', item_status: 'PUBLISHED', visible_to_client: 1 }]]
      if (String(sql).includes('FROM application_settings')) return [[{ company_name: 'Doc Motor', support_whatsapp: '5515997118125', budget_validity_days: 7, public_budget_enabled: 1 }]]
      if (String(sql).includes('FROM commission_settings')) return [[]]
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

  it('separates commercial status from technical viability', () => {
    expect(budgetTechnicalStatus({ commercial_available: true })).toBe('COMMERCIAL_READY')
    expect(budgetTechnicalStatus({ commercial_available: false })).toBe('ANALYSIS_REQUIRED')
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
})
