// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CommercialHeader, CommercialHomePage, CommercialServicesPage, PartnerCommercialPage } from './CommercialPages'
import { BrandProvider, DEFAULT_BRAND } from '../brand/BrandProvider'

describe('frente comercial pública', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); document.head.innerHTML = '' })

  it('usa o catálogo publicado para habilitar o CTA de orçamento', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ items: [{ code: 'ENGINE_REGISTRATION', name: 'Cadastro de motor' }] }), { status: 200 }))
    render(<CommercialServicesPage />)
    await waitFor(() => expect(screen.getByRole('link', { name: /Consultar valores/ })).toBeTruthy())
    expect(screen.queryByText('Cadastro de motor sem nota fiscal')).toBeNull()
    expect(screen.getByText('Modificações veiculares')).toBeTruthy()
    expect(screen.getByText('NOSSOS SERVIÇOS')).toBeTruthy()
    expect(screen.getByText('O que você precisa regularizar?')).toBeTruthy()
    expect(screen.getAllByText('Atendimento especializado para este serviço.').length).toBeGreaterThan(0)
  })

  it('apresenta a parceria sem prometer comissão ou checkout', () => {
    render(<PartnerCommercialPage />)
    expect(screen.getByText('Transforme documentação veicular em novas oportunidades.')).toBeTruthy()
    expect(screen.getByText(/Comissões e condições dependem/)).toBeTruthy()
  })

  it('mantém a imagem editorial exclusiva da home', () => {
    window.history.pushState({}, '', '/servicos')
    render(<CommercialServicesPage />)
    expect(screen.queryByRole('img', { name: /Conteúdo editorial sobre aplicativo/i })).toBeNull()
    window.history.pushState({}, '', '/')
  })

  it('apresenta a home premium para o proprietário do veículo', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ items: [{ code: 'ENGINE_REGISTRATION' }, { code: 'LOWERED_SUSPENSION' }, { code: 'OTHER_MODIFICATIONS' }] }), { status: 200 }))
    render(<CommercialHomePage />)
    expect(screen.getByRole('heading', { name: /Regularize seu veículo/i })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Cadastro de motor' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Regularizar suspensão' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Modificações veiculares' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Consultas' })).toBeTruthy()
    expect(screen.getByText('Consultas e emissão de documento.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Consultas' }).closest('article')?.querySelector('a')?.getAttribute('href')).toBe('/consultas')
    expect(screen.getByRole('link', { name: /Conheça nossos serviços/i })).toBeTruthy()
    await waitFor(() => expect(screen.getAllByText('DISPONÍVEL PARA ORÇAMENTO').length).toBe(3))
    expect(screen.queryByText('Regularização online, sem precisar comparecer à nossa empresa.')).toBeNull()
    expect(screen.queryByText('Vistorias próximas de você quando forem necessárias.')).toBeNull()
    expect(screen.queryByText('CONFIANÇA E TRANSPARÊNCIA')).toBeNull()
    expect(screen.queryByText('Clareza em cada etapa')).toBeNull()
    expect(screen.getByText('Sim! O procedimento de cadastro e regularização são 100% onlines. Exceto vistorias quando necessário que podem ser realizados próximo da sua residência.')).toBeTruthy()
    expect(screen.getByRole('img', { name: /Destaque de Doc Motor/ }).getAttribute('src')).toBe('/assets/hero doc motor.png')
    expect(Array.from(document.querySelectorAll('.luxury-service-image img')).map((image) => image.getAttribute('src'))).toContain('/assets/service-suspensao.png')
    expect(Array.from(document.querySelectorAll('.luxury-service-image img')).map((image) => image.getAttribute('src'))).toContain('/assets/service-motor.png')
    expect(screen.getByText('O resultado da consulta garante a aprovação?')).toBeTruthy()
    expect(screen.getByRole('img', { name: /Conteúdo editorial de Doc Motor/i }).getAttribute('src')).toBe('/assets/rodape.png')
  })

  it('renderiza o destaque opcional da marca em bloco separado do título', () => {
    render(<BrandProvider initialBrand={{ ...DEFAULT_BRAND, home: { ...DEFAULT_BRAND.home, highlightText: 'Despachante.Autos em destaque' } }}><CommercialHomePage /></BrandProvider>)
    expect(screen.getByRole('heading', { name: /Regularize seu veículo.*Despachante\.Autos em destaque/i })).toBeTruthy()
    expect(document.querySelector('.luxury-hero-highlight')?.textContent).toBe('Despachante.Autos em destaque')
  })

  it('mostra acompanhamento contextual somente para cliente autenticado', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ user: { role: 'CLIENT', status: 'ACTIVE' } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [{ id: 'budget-1', status: 'CONVERTED', vehiclePlate: 'EVL5171', linkedOrder: { id: 'order-1' } }] }), { status: 200 }))
    render(<CommercialHeader />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu' }))
    await waitFor(() => expect(screen.getByText('EVL5171')).toBeTruthy())
    expect(screen.getByRole('link', { name: 'Acompanhar pedidos' }).getAttribute('href')).toBe('/cliente')
    const followLink = screen.getByRole('link', { name: 'Acompanhar pedido' })
    expect(followLink.getAttribute('href')).toBe('/cliente/pedido/order-1')
    expect(followLink.className).toContain('commercial-mobile-follow-button')
    expect(screen.queryByText('R$')).toBeNull()
  })
})
