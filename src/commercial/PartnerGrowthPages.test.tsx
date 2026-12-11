// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PartnerGrowthPage } from './PartnerGrowthPages'
import { BrandProvider, DEFAULT_BRAND } from '../brand/BrandProvider'

describe('captação comercial de parceiros', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); document.head.innerHTML = '' })

  it('mantém páginas segmentadas com CTAs reais e catálogo publicado', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => String(input).includes('/api/auth/me') ? new Response(JSON.stringify({ user: null }), { status: 200 }) : new Response(JSON.stringify({ items: [{ code: 'ENGINE_REGISTRATION' }, { code: 'OTHER_MODIFICATIONS' }] }), { status: 200 }))
    render(<PartnerGrowthPage variant="oficinas" />)
    expect(screen.getByRole('heading', { name: /Você modifica o veículo/ })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: /Quero ser parceiro/ })[0].getAttribute('href')).toBe('/cadastro-parceiro')
    await waitFor(() => expect(screen.getAllByText('Disponível para orçamento').length).toBeGreaterThan(0))
    expect(screen.getAllByText('Atendimento especializado').length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Conhecer serviço/ })[0].getAttribute('href')).toBe('/cadastro-de-motor')
  })

  it('expõe conteúdo específico para afiliados sem prometer renda garantida', () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => String(input).includes('/api/auth/me') ? new Response(JSON.stringify({ user: null }), { status: 200 }) : new Response(JSON.stringify({ items: [] }), { status: 200 }))
    render(<PartnerGrowthPage variant="empreendedores" />)
    expect(screen.getByText(/sem estabelecimento físico/)).toBeTruthy()
    expect(screen.getByText(/Comissões dependem das condições comerciais/)).toBeTruthy()
    expect(screen.queryByText(/renda garantida/i)).toBeNull()
  })

  it('diferencia falha de catálogo de catálogo sem serviços publicados', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => String(input).includes('/api/auth/me') ? new Response(JSON.stringify({ user: null }), { status: 200 }) : Promise.reject(new Error('offline')))
    render(<PartnerGrowthPage variant="desmanches" />)
    await waitFor(() => expect(screen.getAllByText('Não foi possível consultar o catálogo agora.')).toHaveLength(3))
    expect(screen.queryByText('Atendimento especializado')).toBeNull()
  })

  it('leva parceiro ativo ao painel em vez de exibir cadastro novamente', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => String(input).includes('/api/auth/me') ? new Response(JSON.stringify({ user: { role: 'PARTNER', status: 'ACTIVE' } }), { status: 200 }) : new Response(JSON.stringify({ items: [] }), { status: 200 }))
    render(<PartnerGrowthPage variant="general" />)
    await waitFor(() => expect(screen.getAllByRole('link', { name: /Ir para meu painel/ })[0].getAttribute('href')).toBe('/parceiro'))
  })

  it('usa logo e textos da marca publicada na página de parceiros', () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }))
    const brand = { ...DEFAULT_BRAND, siteName: 'Despachante.Autos', shortName: 'Despachante.Autos', contact: { ...DEFAULT_BRAND.contact, companyName: 'Despachante.Autos' } }
    render(<BrandProvider initialBrand={brand}><PartnerGrowthPage variant="general" /></BrandProvider>)
    expect(screen.getAllByRole('img', { name: 'Despachante.Autos' })[0].getAttribute('src')).toBe(brand.logoPrimary)
    expect(screen.getByText(/Despachante\.Autos apresenta possibilidades/)).toBeTruthy()
    expect(screen.getByText(/Despachante\.Autos garante a regularização/)).toBeTruthy()
    expect(screen.queryByText(/Doc Motor apresenta possibilidades/)).toBeNull()
  })
})
