// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CommercialServicesPage, PartnerCommercialPage } from './CommercialPages'

describe('frente comercial pública', () => {
  afterEach(() => { vi.restoreAllMocks(); document.head.innerHTML = '' })

  it('usa o catálogo publicado para habilitar o CTA de orçamento', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ items: [{ code: 'ENGINE_REGISTRATION', name: 'Cadastro de motor' }] }), { status: 200 }))
    render(<CommercialServicesPage />)
    await waitFor(() => expect(screen.getByRole('link', { name: /Fazer meu orçamento/ })).toBeTruthy())
    expect(screen.getByText('Regularização de rodas e pneus')).toBeTruthy()
    expect(screen.getByText('O que você precisa regularizar?')).toBeTruthy()
    expect(screen.getAllByText(/temporariamente indisponível para orçamento online/).length).toBeGreaterThan(0)
  })

  it('apresenta a parceria sem prometer comissão ou checkout', () => {
    render(<PartnerCommercialPage />)
    expect(screen.getByText('Transforme documentação veicular em uma nova fonte de renda.')).toBeTruthy()
    expect(screen.getByText(/Comissões e condições dependem/)).toBeTruthy()
  })
})
