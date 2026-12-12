// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PartnerGrowthPage } from './PartnerGrowthPages'
import { BrandProvider, DEFAULT_BRAND } from '../brand/BrandProvider'

describe('captação comercial de parceiros', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); document.head.innerHTML = '' })

  it('mantém páginas segmentadas com CTAs reais e catálogo publicado', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => String(input).includes('/api/auth/me') ? new Response(JSON.stringify({ user: null }), { status: 200 }) : new Response(JSON.stringify({ items: [{ code: 'ENGINE_REGISTRATION' }, { code: 'OTHER_MODIFICATIONS' }] }), { status: 200 }))
    render(<PartnerGrowthPage variant="oficinas" />)
    expect(screen.getByRole('heading', { name: /Amplie o atendimento da sua oficina/ })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: /Quero ser parceiro/ })[0].getAttribute('href')).toBe('/cadastro-parceiro')
    const service = await screen.findByRole('link', { name: 'Cadastro de motor' })
    expect(service.getAttribute('href')).toBe('/cadastro-de-motor')
    expect(screen.queryByRole('link', { name: 'Regularização de suspensão' })).toBeNull()
  })

  it('expõe conteúdo específico para afiliados e as condições para ganhos recorrentes', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => String(input).includes('/api/auth/me') ? new Response(JSON.stringify({ user: null }), { status: 200 }) : new Response(JSON.stringify({ items: [] }), { status: 200 }))
    render(<PartnerGrowthPage variant="empreendedores" />)
    expect(screen.getByText(/mesmo sem um estabelecimento físico/)).toBeTruthy()
    expect(screen.getByText(/cliente ainda estiver atribuído/)).toBeTruthy()
    await screen.findByText('Ainda não há exemplos com condições comerciais disponíveis para simulação.')
  })

  it('diferencia falha de catálogo de catálogo sem serviços publicados', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => String(input).includes('/api/auth/me') ? new Response(JSON.stringify({ user: null }), { status: 200 }) : Promise.reject(new Error('offline')))
    render(<PartnerGrowthPage variant="desmanches" />)
    await screen.findByText('O catálogo está temporariamente indisponível.')
    expect(screen.getByRole('link', { name: 'Ver catálogo completo' }).getAttribute('href')).toBe('/servicos')
  })

  it('leva parceiro ativo ao painel em vez de exibir cadastro novamente', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => String(input).includes('/api/auth/me') ? new Response(JSON.stringify({ user: { role: 'PARTNER', status: 'ACTIVE' } }), { status: 200 }) : new Response(JSON.stringify({ items: [] }), { status: 200 }))
    render(<PartnerGrowthPage variant="general" />)
    await waitFor(() => expect(screen.getAllByRole('link', { name: /Ir para meu painel/ })[0].getAttribute('href')).toBe('/parceiro'))
  })

  it('usa logo e textos da marca publicada na página de parceiros', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ items: [] }))
    const brand = { ...DEFAULT_BRAND, siteName: 'Despachante.Autos', shortName: 'Despachante.Autos', contact: { ...DEFAULT_BRAND.contact, companyName: 'Despachante.Autos' } }
    render(<BrandProvider initialBrand={brand}><PartnerGrowthPage variant="general" /></BrandProvider>)
    expect(screen.getAllByRole('img', { name: 'Despachante.Autos' })[0].getAttribute('src')).toBe(brand.logoPrimary)
    expect(screen.getByText(/© .* Despachante\.Autos/)).toBeTruthy()
    expect(screen.queryByText(/© .* Doc Motor/)).toBeNull()
    await screen.findByText('Ainda não há exemplos com condições comerciais disponíveis para simulação.')
  })

  it('recalcula quantidade e modalidade com os valores recebidos e mantém as onze perguntas', async () => {
    const service = { serviceCode: 'ENGINE_REGISTRATION', serviceName: 'Cadastro de motor', scenario: 'Automóvel em SP' }
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => Response.json(String(input).includes('partner-earnings')
      ? { examples: [{ ...service, mode: 'commercial', commissionCents: 12500 }, { ...service, mode: 'affiliate', commissionCents: 7500 }] }
      : { items: [] }))
    render(<PartnerGrowthPage variant="general" />)
    const mode = await screen.findByLabelText('Modalidade')
    expect(screen.getByRole('status').textContent).toMatch(/1\.250,00/)
    fireEvent.change(screen.getByLabelText('Serviços concluídos por mês'), { target: { value: '3' } })
    expect(screen.getByRole('status').textContent).toMatch(/375,00/)
    fireEvent.change(mode, { target: { value: 'affiliate' } })
    expect(screen.getByRole('status').textContent).toMatch(/225,00/)
    expect(document.querySelectorAll('details')).toHaveLength(11)
  })
})
