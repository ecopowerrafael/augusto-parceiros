import { describe, expect, it } from 'vitest'
import { buildPremiumAdminBudgetsUrl, buildPremiumAdminOrdersUrl } from './admin-query-contracts'

describe('contratos das consultas administrativas premium', () => {
  it('usa a rota de listagem de pedidos e preserva filtros', () => {
    expect(buildPremiumAdminOrdersUrl({ page: 1, pageSize: 25, search: 'OS-2026', financialStatus: 'PAID' })).toBe('/api/orders/admin/list?page=1&pageSize=25&q=OS-2026&financialStatus=PAID')
  })

  it('monta os filtros de serviço e situação financeira dos orçamentos', () => {
    expect(buildPremiumAdminBudgetsUrl({ page: 2, pageSize: 25, search: 'EVL5171', status: 'CONVERTED', serviceCode: 'ENGINE_REGISTRATION', financialStatus: 'PENDING' })).toBe('/api/budgets?page=2&pageSize=25&q=EVL5171&status=CONVERTED&serviceCode=ENGINE_REGISTRATION&financialStatus=PENDING')
  })
  it('preserva os filtros operacionais, documentais e a ordenação dos pedidos', () => {
    const url = new URL(buildPremiumAdminOrdersUrl({ page: 2, pageSize: 10, operationalStatus: 'IN_ANALYSIS', contractingMode: 'PARTNER_NET_PAYMENT', pendingDocuments: 'true', sort: 'oldest' }), 'https://example.test')
    expect(Object.fromEntries(url.searchParams)).toEqual({ page: '2', pageSize: '10', operationalStatus: 'IN_ANALYSIS', contractingMode: 'PARTNER_NET_PAYMENT', pendingDocuments: 'true', sort: 'oldest' })
  })
})
