// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CommercialHomePage, CommercialServicesPage, PartnerCommercialPage } from './CommercialPages'

describe('frente comercial pública', () => {
  afterEach(() => { vi.restoreAllMocks(); document.head.innerHTML = '' })

  it('usa o catálogo publicado para habilitar o CTA de orçamento', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ items: [{ code: 'ENGINE_REGISTRATION', name: 'Cadastro de motor' }] }), { status: 200 }))
    render(<CommercialServicesPage />)
    await waitFor(() => expect(screen.getByRole('link', { name: /Iniciar regularização/ })).toBeTruthy())
    expect(screen.queryByText('Cadastro de motor sem nota fiscal')).toBeNull()
    expect(screen.getByText('Regularize as modificações do seu veículo')).toBeTruthy()
    expect(screen.getByText('O que você precisa regularizar?')).toBeTruthy()
    expect(screen.getAllByText('Atendimento especializado para este serviço.').length).toBeGreaterThan(0)
  })

  it('apresenta a parceria sem prometer comissão ou checkout', () => {
    render(<PartnerCommercialPage />)
    expect(screen.getByText('Transforme documentação veicular em novas oportunidades.')).toBeTruthy()
    expect(screen.getByText(/Comissões e condições dependem/)).toBeTruthy()
  })

  it('apresenta a home premium para o proprietário do veículo', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ items: [{ code: 'ENGINE_REGISTRATION' }, { code: 'LOWERED_SUSPENSION' }, { code: 'OTHER_MODIFICATIONS' }] }), { status: 200 }))
    render(<CommercialHomePage />)
    expect(screen.getByRole('heading', { name: /Seu veículo regularizado/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Iniciar minha regularização/i })).toBeTruthy()
    await waitFor(() => expect(screen.getByText('DISPONÍVEL PARA ORÇAMENTO')).toBeTruthy())
    expect(screen.getByText('Vistorias próximas de você quando forem necessárias.')).toBeTruthy()
    expect(screen.getByText('O resultado da consulta garante a aprovação?')).toBeTruthy()
  })
})
