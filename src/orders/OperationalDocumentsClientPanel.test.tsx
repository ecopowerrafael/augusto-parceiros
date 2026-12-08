// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('./document-extraction', () => ({ extractDocumentData: vi.fn() }))

import { extractDocumentData } from './document-extraction'
import { OperationalDocumentsClientPanel, OriginDeclarationClientCard, PowerOfAttorneyClientCard } from './OperationalDocumentsClientPanel'

const documents = [
  { id: 'vehicle', documentCode: 'VEHICLE_REGISTRATION', documentName: 'CRLV-e.pdf', status: 'RECEIVED', contentType: 'application/pdf' },
  { id: 'identity', documentCode: 'OWNER_IDENTIFICATION', documentName: 'CNH Digital.pdf', status: 'RECEIVED', contentType: 'application/pdf' }
]

describe('revisão da procuração no cliente', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); sessionStorage.clear() })

  it('mantém o formulário manual disponível quando a leitura falha', async () => {
    vi.mocked(extractDocumentData).mockRejectedValue(new Error('Falha de leitura local'))
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, blob: async () => new Blob(['pdf'], { type: 'application/pdf' }) } as Response)
    render(<PowerOfAttorneyClientCard orderId="order-1" documents={documents} requests={[]} addressReady={true} onGenerated={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ler documentos e revisar dados' }))
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Nome completo do requerente' })).toBeTruthy())
    expect(screen.getByText(/A leitura automática falhou/)).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Confirmar dados e gerar procuração' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('preserva campos do primeiro documento e registra ajuda de forma idempotente', async () => {
    vi.mocked(extractDocumentData)
      .mockResolvedValueOnce({ fields: { marca_modelo: 'VW GOL', chassi: '9BWZZZ377VT004251' }, sources: {}, text: '', method: 'PDF_TEXT' })
      .mockRejectedValueOnce(new Error('Falha na CNH'))
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).endsWith('/power-of-attorney/help')) return new Response(JSON.stringify({ task: { id: 'task-1' }, reused: false }), { status: 201 })
      return { ok: true, blob: async () => new Blob(['pdf'], { type: 'application/pdf' }) } as Response
    })
    render(<PowerOfAttorneyClientCard orderId="order-1" documents={documents} requests={[]} addressReady={true} onGenerated={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ler documentos e revisar dados' }))
    await waitFor(() => expect(screen.getByDisplayValue('VW GOL')).toBeTruthy())
    expect((screen.getByRole('textbox', { name: 'Chassi' }) as HTMLInputElement).value).toBe('9BWZZZ377VT004251')
    fireEvent.click(screen.getByRole('button', { name: 'Solicitar ajuda da equipe' }))
    await waitFor(() => expect(screen.getByText(/Solicitação de ajuda registrada/)).toBeTruthy())
    expect(fetchMock).toHaveBeenCalledWith('/api/orders/order-1/power-of-attorney/help', expect.objectContaining({ method: 'POST' }))
  })

  it('libera o preenchimento manual ao cancelar uma leitura pendente', async () => {
    vi.mocked(extractDocumentData).mockImplementation(() => new Promise(() => undefined))
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, blob: async () => new Blob(['pdf'], { type: 'application/pdf' }) } as Response)
    render(<PowerOfAttorneyClientCard orderId="order-1" documents={documents} requests={[]} addressReady={true} onGenerated={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ler documentos e revisar dados' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancelar leitura' })).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar leitura' }))
    expect(screen.getByText(/Leitura cancelada/)).toBeTruthy()
    expect(screen.getByRole('textbox', { name: 'Nome completo do requerente' })).toBeTruthy()
  })

  it('não confunde a placa recuperada do pedido com um campo novo da extração', async () => {
    vi.mocked(extractDocumentData).mockResolvedValue({ fields: {}, sources: {}, text: '', method: 'PDF_TEXT' })
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, blob: async () => new Blob(['pdf'], { type: 'application/pdf' }) } as Response)
    render(<PowerOfAttorneyClientCard orderId="order-1" documents={documents} requests={[]} addressReady={true} vehiclePlate="ABC1D23" onGenerated={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ler documentos e revisar dados' }))
    await waitFor(() => expect(screen.getByText(/não identificou campos novos/i)).toBeTruthy())
    expect(screen.queryByText(/Novos dados foram identificados/i)).toBeNull()
  })

  it('normaliza o CPF no payload e mostra erro de banco sem perder os dados', async () => {
    vi.mocked(extractDocumentData).mockResolvedValue({ fields: { nome: 'Maria da Silva', cpf: '52998224725', placa: 'ABC1D23', renavam: '12345678901', marca_modelo: 'VW GOL' }, sources: {}, text: '', method: 'PDF_TEXT' })
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      if (init?.method === 'POST') return new Response(JSON.stringify({ error: 'DATABASE_QUERY_FAILED', requestId: 'req-doc-1' }), { status: 500 })
      return { ok: true, blob: async () => new Blob(['pdf'], { type: 'application/pdf' }) } as Response
    })
    render(<PowerOfAttorneyClientCard orderId="order-1" documents={documents} requests={[]} addressReady={true} onGenerated={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ler documentos e revisar dados' }))
    await waitFor(() => expect(screen.getByDisplayValue('529.982.247-25')).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar dados e gerar procuração' }))
    await waitFor(() => expect(screen.getByText(/Não foi possível gerar a procuração agora/)).toBeTruthy())
    const request = fetchMock.mock.calls.find(([, options]) => options?.method === 'POST')
    expect(JSON.parse(String(request?.[1]?.body))).toMatchObject({ confirmedFields: { cpf: '529.982.247-25' } })
    expect(screen.getByDisplayValue('Maria da Silva')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Solicitar ajuda da equipe' })).toBeTruthy()
  })

  it('apresenta a declaração somente quando o checklist do motor sem nota a solicita', async () => {
    vi.mocked(extractDocumentData).mockResolvedValue({ fields: {}, sources: {}, text: '', method: 'PDF_TEXT' })
    const documentsWithEcv = [...documents, { id: 'ecv', documentCode: 'ECV_REPORT', documentName: 'Laudo ECV.pdf', status: 'RECEIVED', contentType: 'application/pdf' }]
    render(<OriginDeclarationClientCard orderId="order-1" documents={documentsWithEcv} requests={[{ id: 'ecv-request', documentCode: 'ECV_REPORT', documentName: 'Laudo de vistoria veicular (ECV)', status: 'RECEIVED', requirementType: 'REQUIRED' }, { id: 'declaration', documentCode: 'ENGINE_ORIGIN_DECLARATION', documentName: 'Declaração de procedência lícita', status: 'PENDING', requirementType: 'REQUIRED' }]} addressReady={true} onGenerated={vi.fn()} />)
    await waitFor(() => expect(screen.getByText('Confira seus dados')).toBeTruthy())
    expect(screen.getByLabelText('É pessoa jurídica?')).toBeTruthy()
    expect(screen.getByText('Confira seus dados')).toBeTruthy()
  })

  it('bloqueia a declaração até o laudo ECV ser recebido', () => {
    render(<OriginDeclarationClientCard orderId="order-1" documents={documents} requests={[{ id: 'declaration', documentCode: 'ENGINE_ORIGIN_DECLARATION', documentName: 'Declaração de procedência lícita', status: 'PENDING', requirementType: 'REQUIRED' }]} addressReady={true} onGenerated={vi.fn()} />)
    expect(screen.getByText('Disponível após o envio do laudo de vistoria veicular.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Ler documentos e revisar dados' })).toBeNull()
  })

  it('usa o mesmo painel compartilhado no parceiro e oculta etapas futuras antes das dependências', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      order: { commercialNumber: 'OS-1', serviceName: 'Cadastro de motor', financialStatus: 'PAID', operationalStatus: 'DOCUMENTATION_PENDING' },
      documents: [],
      operationalRequests: [
        { id: 'crlv', documentCode: 'VEHICLE_REGISTRATION', documentName: 'CRLV', status: 'PENDING', requirementType: 'REQUIRED' },
        { id: 'cnh', documentCode: 'OWNER_IDENTIFICATION', documentName: 'CNH', status: 'PENDING', requirementType: 'REQUIRED' },
        { id: 'poa', documentCode: 'POWER_OF_ATTORNEY', documentName: 'Procuração para regularização', status: 'PENDING', requirementType: 'REQUIRED' },
        { id: 'declaration', documentCode: 'ENGINE_ORIGIN_DECLARATION', documentName: 'Declaração de procedência lícita', status: 'PENDING', requirementType: 'REQUIRED' },
      ],
      journey: { powerOfAttorney: { requested: true, available: false, missing: ['VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION'] }, declaration: { requested: true, available: false, missing: ['VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION', 'ECV_REPORT'] }, availableRequestCodes: ['VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION'], blockedRequestCodes: ['POWER_OF_ATTORNEY', 'ENGINE_ORIGIN_DECLARATION'], pendingCount: 2, futurePendingCount: 2, requiredCount: 4, complete: false },
      operationalChecklist: { state: 'PENDING', complete: false, requiredCount: 4, pendingCount: 2, futurePendingCount: 2, receivedCount: 0, rejectedCount: 0 },
      operationalData: { data: { endereco: {} } },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    render(<OperationalDocumentsClientPanel orderId="order-1" partnerMode />)
    await waitFor(() => expect(screen.getByText('Documentos do serviço')).toBeTruthy())
    expect(screen.getByText('Envie e acompanhe os documentos do cliente nesta empresa parceira.')).toBeTruthy()
    expect(screen.queryByText('Procuração para regularização')).toBeNull()
    expect(screen.queryByText('Declaração de procedência lícita')).toBeNull()
    expect(screen.getAllByText('Enviar arquivo')).toHaveLength(2)
  })
})
