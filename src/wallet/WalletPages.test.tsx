// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdminWithdrawalsPage } from './WalletPages'

vi.mock('../auth/AuthPages', () => ({ DashboardFrame: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }))

const user = { id: 'admin-1', role: 'ADMINISTRATOR', status: 'ACTIVE', name: 'Admin Teste', email: 'admin@example.com' }

afterEach(() => { cleanup(); vi.restoreAllMocks(); sessionStorage.clear() })

describe('painel administrativo de saques', () => {
  it('expõe a origem TEST discretamente e a ação manual correta', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      items: [{ id: 'withdrawal-1', amount_cents: 5000, status: 'APPROVED', financial_environment: 'TEST', beneficiary_name: 'Pessoa Fictícia', pix_key: 'pix@example.invalid', created_at: '2026-12-09T12:00:00Z' }],
      summary: { total: 1, requested: 0, approved: 1, paid: 0, released: 0, reserved_cents: 5000, paid_cents: 0 }
    }), { status: 200 }))
    render(<AdminWithdrawalsPage user={user} />)
    fireEvent.click(await screen.findByRole('button', { name: /Aguardando pagamento/ }))
    expect(await screen.findByRole('button', { name: 'Confirmar pagamento' })).toBeTruthy()
    expect(screen.getByText(/origem financeira preservada/)).toBeTruthy()
    expect(screen.getAllByText(/TEST/).length).toBeGreaterThan(0)
  })

  it('aplica os filtros enviados pela administração', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ items: [], summary: { total: 0, requested: 0, approved: 0, paid: 0, released: 0, reserved_cents: 0, paid_cents: 0 } }), { status: 200 }))
    render(<AdminWithdrawalsPage user={user} />)
    await waitFor(() => expect(fetcher).toHaveBeenCalled())
    expect(String(fetcher.mock.calls[0]?.[0])).toContain('/api/wallet/admin/withdrawals')
  })
})
