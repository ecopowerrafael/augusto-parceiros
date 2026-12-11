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
    if (path.startsWith('/api/representative/dashboard')) return { profile: { referral_code: 'REP-0101', commission_amount_cents: 7500 }, partners: [], stats: { partners: 0, activePartners: 0, servicesInProgress: 0, completedServices: 0, creditedCents: 0 } }
    if (path === '/api/representative/wallet') return { environment: 'PRODUCTION', wallet: { available_cents: 10000, reserved_cents: 0 }, items: [] }
    if (path === '/api/representative/withdrawals') return { items: [] }
    return {}
  }),
  saveCsrf: vi.fn(),
}))

import { representativeReferralUrl, RepresentativeDashboardPage } from './RepresentativePages'

afterEach(() => {
  cleanup()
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
})
