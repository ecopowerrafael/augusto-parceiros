// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PartnerBudgetsPage } from './PartnerBudgetsPage'

describe('central CRM de orçamentos do parceiro', () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('renderiza dados reais da API, ações preservadas e detalhe lateral', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      items: [{ id: 'budget-1', commercialNumber: 'DM-2026-000047', serviceName: 'Cadastro de motor', issuedAt: '2026-12-14T12:00:00.000Z', status: 'AVAILABLE', totalCents: 75580, vehicleCategory: 'AUTOMOBILE', vehiclePlate: 'ABC1D23' }],
      total: 1,
      page: 1,
    }), { status: 200 })))
    render(<PartnerBudgetsPage user={{ role: 'PARTNER' }} frame={({ children }) => children} />)
    expect((await screen.findAllByText('DM-2026-000047')).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/755,80/).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: 'Ver orçamento' })[0].getAttribute('href')).toBe('/parceiro/orcamento/budget-1')
    fireEvent.click(screen.getByRole('button', { name: /Abrir detalhes de DM-2026-000047/ }))
    expect(screen.getByRole('dialog', { name: 'DM-2026-000047' })).toBeTruthy()
    expect(screen.getByRole('dialog', { name: 'DM-2026-000047' }).textContent).toContain('Automóvel')
  })

  it('abre a seleção de serviços reais para um novo orçamento', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ items: [], total: 0, page: 1 }), { status: 200 })))
    render(<PartnerBudgetsPage user={{ role: 'PARTNER' }} frame={({ children }) => children} />)
    await waitFor(() => expect(screen.getByRole('button', { name: '+ Novo orçamento' })).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: '+ Novo orçamento' }))
    expect(screen.getByRole('dialog', { name: 'Escolha um serviço' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Cadastro de motor/ }).getAttribute('href')).toBe('/parceiro/servicos/regularizacao-motor')
    expect(screen.getByRole('link', { name: /Regularizar suspensão/ }).getAttribute('href')).toBe('/parceiro/servicos/suspensao')
  })
})
