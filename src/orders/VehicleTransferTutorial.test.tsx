// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { VehicleTransferTutorial } from './VehicleTransferTutorial'

describe('jornada da procuração de transferência', () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); sessionStorage.clear() })

  it('não fica vazia durante carregamento e exibe configuração, tutorial e ações', async () => {
    const calls: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push(`${init?.method || 'GET'} ${String(input)}`)
      if (init?.method === 'POST') return new Response(JSON.stringify({ taskId: 'task-1', reused: false }), { status: 201 })
      return new Response(JSON.stringify({ settings: { procuratorName: 'Procurador Teste', procuratorDocument: '123.456.789-00', officialLink: 'https://servicos.sp.gov.br/procuracao', validity: '90 dias', powers: 'Comunicação de venda', instructions: 'Siga as etapas oficiais.' }, steps: [{ id: 'step-1', title: 'Autorizar', description: 'Confirme a autorização.', sort_order: 1 }], configurationState: 'READY', procurationStatus: 'PENDING' }), { status: 200 })
    }))
    render(<VehicleTransferTutorial orderId="order-1" onContinue={vi.fn()} />)
    expect(screen.getByText('Carregando as orientações configuradas pela equipe…')).toBeTruthy()
    await waitFor(() => expect(screen.getByText('Procurador Teste')).toBeTruthy())
    expect(screen.getByRole('link', { name: /Acessar procuração digital/ })).toBeTruthy()
    expect(screen.getByAltText('Autorizar')).toBeTruthy()
    expect(screen.getByText('Aguardando procuração digital')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Já concedi a procuração' }))
    await waitFor(() => expect(calls.some((call) => call.startsWith('POST /api/orders/order-1/vehicle-transfer-procuration-confirmation'))).toBe(true))
  })

  it('informa configuração ausente em vez de ocultar a etapa', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ settings: null, steps: [], configurationState: 'INCOMPLETE', procurationStatus: 'PENDING' }), { status: 200 })))
    render(<VehicleTransferTutorial orderId="order-2" />)
    await waitFor(() => expect(screen.getByText('Configuração pendente')).toBeTruthy())
    expect(screen.getByRole('link', { name: 'Falar com o suporte' })).toBeTruthy()
  })
})
