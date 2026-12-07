// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PartnerBudgetActions } from './PartnerBudgetActions'

describe('contratação do parceiro a partir do orçamento', () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('oferece pagamento pelo cliente e chama o endpoint do parceiro', async () => {
    const calls: Array<{ url: string; body?: string }> = []
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input); calls.push({ url, body: init?.body as string | undefined })
      if (url === '/api/legal/terms') return new Response(JSON.stringify({ version: 'terms-1' }), { status: 200 })
      if (url === '/api/legal/privacy') return new Response(JSON.stringify({ version: 'privacy-1' }), { status: 200 })
      return new Response(JSON.stringify({ order: { id: 'order-1' }, paymentUrl: '/pagamento/test-token-1234567890123456789012345678901234567890' }), { status: 201 })
    }))
    render(<PartnerBudgetActions budgetId="budget-1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Contratar serviço' }))
    fireEvent.click(screen.getByRole('button', { name: /Meu cliente vai pagar/ }))
    fireEvent.change(screen.getByLabelText('Nome do cliente'), { target: { value: 'Cliente Teste' } })
    fireEvent.submit(screen.getByRole('button', { name: 'Confirmar e gerar link' }).closest('form') as HTMLFormElement)
    await waitFor(() => expect(calls.some((call) => call.url === '/api/orders/partner/from-budget/budget-1')).toBe(true))
    const orderCall = calls.find((call) => call.url === '/api/orders/partner/from-budget/budget-1')
    expect(JSON.parse(orderCall?.body || '{}')).toMatchObject({ contractingMode: 'PARTNER_CUSTOMER_PAYMENT_LINK', customer: { name: 'Cliente Teste' } })
    expect(JSON.parse(orderCall?.body || '{}').customer).toEqual({ name: 'Cliente Teste' })
    expect((await screen.findByRole('link', { name: 'Abrir pagamento' })).getAttribute('href')).toContain('/pagamento/test-token')
  })

  it('mostra o valor líquido e retoma o checkout de um pedido pendente sem duplicá-lo', () => {
    render(<PartnerBudgetActions budgetId="budget-1" financialSummary={{ grossCommercialCents: 16000, partnerHonorariaCents: 4800, platformDueCents: 11200 }} existingOrder={{ id: 'order-1', contractingMode: 'PARTNER_NET_PAYMENT', financialStatus: 'PENDING' }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Retomar contratação' }))
    expect(screen.getByText('Valor líquido a pagar')).toBeTruthy()
    const resumeLink = screen.getByRole('link', { name: 'Ir para o checkout' })
    expect(resumeLink.getAttribute('href')).toBe('/parceiro/pedido/order-1/pagamento')
  })

  it('mantém erro específico do backend junto ao campo sem exibir código técnico', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'PARTNER_CONTRACT_DATA_INVALID', fieldErrors: { email: 'Informe um e-mail válido.' } }), { status: 400 })))
    render(<PartnerBudgetActions budgetId="budget-1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Contratar serviço' }))
    fireEvent.change(screen.getByLabelText('Nome do cliente'), { target: { value: 'Cliente Teste' } })
    fireEvent.click(screen.getByText('Dados complementares (opcionais)'))
    fireEvent.change(screen.getByLabelText('E-mail do cliente'), { target: { value: 'cliente@example.com' } })
    fireEvent.submit(screen.getByRole('button', { name: 'Confirmar e gerar link' }).closest('form') as HTMLFormElement)
    await waitFor(() => expect(screen.getByText('Informe um e-mail válido.')).toBeTruthy())
    expect(screen.queryByText('PARTNER_CONTRACT_DATA_INVALID')).toBeNull()
  })
})
