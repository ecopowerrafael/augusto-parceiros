// @vitest-environment jsdom
import { createElement, type ReactNode } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { User } from './AuthPages'

vi.mock('./AuthPages', () => ({
  DashboardFrame: ({ children, hideHeading, title }: { children: ReactNode; hideHeading?: boolean; title: string }) => createElement('main', null, !hideHeading && createElement('h1', null, title), children),
  ChangePasswordForm: () => null,
}))

vi.mock('./api', () => ({
  api: vi.fn(async (path: string) => {
    if (path === '/api/public/representative-program') return { commissionAmountCents: 7500 }
    if (path.startsWith('/api/representative/dashboard')) return { profile: { referral_code: 'REP-0101', commission_amount_cents: 7500 }, partners: [], stats: { partners: 0, activePartners: 0, servicesInProgress: 0, completedServices: 0, creditedCents: 0 } }
    if (path === '/api/representative/wallet') return { environment: 'PRODUCTION', wallet: { available_cents: 10000, reserved_cents: 0 }, items: [] }
    if (path === '/api/representative/withdrawals') return { items: [] }
    return {}
  }),
  saveCsrf: vi.fn(),
}))

import { api } from './api'
import { representativeReferralUrl, RepresentativeDashboardPage, RepresentativePublicLandingPage } from './RepresentativePages'

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  window.history.pushState({}, '', '/')
})

describe('jornada comercial do representante', () => {
  it('gera link absoluto estável para indicação sem expor dados adicionais', () => {
    expect(representativeReferralUrl('https://despachante.autos', 'REP 0101')).toBe('https://despachante.autos/parceiros/cadastro?ref=REP%200101')
    expect(representativeReferralUrl('https://docmotor.online', 'REP 0101')).toBe('https://docmotor.online/parceiros/cadastro?ref=REP%200101')
  })

  it('mantém um único título principal nas páginas premium do representante', async () => {
    const pages = [['/representante/parceiros', 'Meus parceiros'], ['/representante/carteira', 'Sua carteira'], ['/representante/minha-conta', 'Minha conta']] as const
    for (const [path, heading] of pages) {
      window.history.pushState({}, '', path)
      render(createElement(RepresentativeDashboardPage, { user: { name: 'Ana Representante', email: 'ana@example.com', role: 'REPRESENTATIVE', status: 'ACTIVE' } as User }))
      await waitFor(() => expect(screen.getAllByRole('heading', { name: heading })).toHaveLength(1))
      cleanup()
    }
  })

  it('mantém o formulário de saque fechado até uma ação explícita', async () => {
    window.history.pushState({}, '', '/representante/carteira')
    render(createElement(RepresentativeDashboardPage, { user: { name: 'Ana Representante', email: 'ana@example.com', role: 'REPRESENTATIVE', status: 'ACTIVE' } as User }))
    const openButton = await screen.findByRole('button', { name: 'Solicitar saque' })
    expect(screen.queryByPlaceholderText('R$ 0,00')).toBeNull()
    fireEvent.click(openButton)
    expect(screen.getByPlaceholderText('R$ 0,00')).toBeTruthy()
  })

  it('renderiza o simulador acumulativo na landing pública correta', async () => {
    window.history.pushState({}, '', '/seja-representante#simulador')
    render(createElement(RepresentativePublicLandingPage))

    await screen.findByRole('heading', { name: 'Pequenas metas. Grandes possibilidades.' })
    expect(document.querySelector('#simulador')).toBeTruthy()
    expect(document.querySelectorAll('.representative-earnings__chart-column')).toHaveLength(12)
    expect(document.querySelectorAll('.representative-earnings__table tbody tr')).toHaveLength(12)
    expect(screen.getByText('R$ 301.500,00 acumulados em 12 meses')).toBeTruthy()
    expect(vi.mocked(api).mock.calls.some(([path]) => path === '/api/budgets/partner-earnings')).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: /Simular um novo parceiro por dia útil/ }))
    expect((screen.getByLabelText('Novos parceiros por mês') as HTMLInputElement).value).toBe('22')
    fireEvent.click(screen.getByRole('checkbox', { name: /Crescer serviços diretos/ }))
    expect(screen.getByText('R$ 702.000,00 acumulados em 12 meses')).toBeTruthy()
  })

  it('usa a comissão dinâmica de representantes e trata falha sem consultar ganhos de parceiros', async () => {
    vi.mocked(api).mockResolvedValueOnce({ commissionAmountCents: 10000 })
    window.history.pushState({}, '', '/seja-representante#simulador')
    render(createElement(RepresentativePublicLandingPage))
    await screen.findAllByText('R$ 6.000,00')
    expect(vi.mocked(api).mock.calls.map(([path]) => path)).toEqual(['/api/public/representative-program'])

    cleanup()
    vi.clearAllMocks()
    vi.mocked(api).mockRejectedValueOnce(new Error('offline'))
    render(createElement(RepresentativePublicLandingPage))
    expect((await screen.findByRole('status')).textContent).toContain('A comissão vigente está indisponível')
  })
})
