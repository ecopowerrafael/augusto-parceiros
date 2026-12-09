// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WithdrawalTracking } from './WithdrawalTracking'

vi.mock('../auth/AuthPages', () => ({}))

afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('acompanhamento compartilhado de saques', () => {
  it('exibe status aprovado, etapas e chave mascarada', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ items: [{ id: 'w-1', amount_cents: 6000, status: 'APPROVED', financial_environment: 'TEST', pix_key_type: 'EMAIL', pix_key: 'financeiro@example.com', beneficiary_name: 'Pessoa Fictícia', created_at: '2026-12-09T12:00:00Z' }], page: 1, totalPages: 1, total: 1, hasActive: true }), { status: 200 }))
    render(<WithdrawalTracking endpoint="/api/wallet/withdrawals" href="/parceiro/carteira#meus-saques" />)
    expect(await screen.findByText('Aprovado — aguardando pagamento')).toBeTruthy()
    expect(screen.getByText('Chave Pix').parentElement?.textContent).toContain('fi***@example.com')
    expect(screen.getByText('Solicitado')).toBeTruthy()
    expect(screen.getByText('Aprovado')).toBeTruthy()
    expect(screen.getByText('Pago')).toBeTruthy()
  })

  it('troca filtro e consulta a página solicitada sem depender do ledger', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      const status = new URL(url, 'https://docmotor.online').searchParams.get('status')
      return new Response(JSON.stringify({ items: status === 'PAID' ? [{ id: 'w-2', amount_cents: 6000, status: 'PAID', financial_environment: 'TEST', created_at: '2026-12-09T12:00:00Z' }] : [], page: 1, totalPages: 1, total: status === 'PAID' ? 1 : 0, hasActive: false }), { status: 200 })
    })
    render(<WithdrawalTracking endpoint="/api/wallet/withdrawals" href="/parceiro/carteira#meus-saques" />)
    await screen.findByText('Nenhum saque neste filtro')
    fireEvent.click(screen.getByRole('button', { name: 'Pagos' }))
    await waitFor(() => expect(screen.getByText('Pagamento confirmado')).toBeTruthy())
    expect(fetcher.mock.calls.some(([input]) => String(input).includes('status=PAID'))).toBe(true)
  })
})
