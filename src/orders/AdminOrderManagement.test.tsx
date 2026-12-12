// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdminOrderDetailPage, type AdminOrderDetail } from './AdminOrderDetailPage'
import { AdminOrderDocumentPanel } from './AdminOrderDocumentPanel'
import type { User } from '../auth/AuthPages'

vi.mock('../auth/AuthPages', () => ({ DashboardFrame: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }))
vi.mock('./DocumentGenerationPanel', () => ({ DocumentGenerationPanel: () => <p>Gerador compartilhado</p> }))
vi.mock('./DocumentExtractionPanel', () => ({ DocumentExtractionPanel: () => <p>Extrator compartilhado</p> }))
const user = { id: 'admin', role: 'ADMINISTRATOR', status: 'ACTIVE', name: 'Administrador', email: 'test@example.com' } as User
const detail: AdminOrderDetail = {
  order: { id: 'order-1', commercialNumber: 'OS-TEST-29', serviceName: 'Cadastro de motor', financialStatus: 'PAID', operationalStatus: 'IN_PROCESSING', totalCents: 11200, contractingMode: 'PARTNER_NET_PAYMENT', financialSnapshot: { grossCommercialCents: 16000, partnerHonorariaCents: 4800, externallyRetainedCents: 4800 }, commissionSnapshot: { representative: { enabled: true, userId: 'rep', amountCents: 7500 } }, pricingSnapshot: { items: [{ name: 'Honorários', total_cents: 4800 }] } },
  requests: [{ id: 'req-1', documentCode: 'ENGINE_INVOICE', documentName: 'Nota fiscal do motor', status: 'PENDING', requirementType: 'REQUIRED' }], documents: [], tasks: [], ledger: [], transitions: ['PROTOCOLLED', 'COMPLETED'], payments: [{ id: 'pay', amount_cents: 11200, status: 'PENDING', environment: 'TEST', method: 'PIX' }], events: [], journey: {}, checklist: { pendingCount: 1 }, nextAction: { label: 'Envie os documentos solicitados', detail: 'Nota fiscal pendente' }, operationalData: { data: { partes: { nome: 'Pessoa Fictícia' }, endereco: { municipio: 'São Paulo' } }, sourceMetadata: {}, humanReviewStatus: 'REVIEWED' },
  completion: { ready: false, requirements: [{ code: 'PAYMENT', label: 'Pagamento confirmado', satisfied: true, section: 'financial' }, { code: 'ENGINE_INVOICE', label: 'Nota fiscal do motor conferida e aprovada', satisfied: false, section: 'documents' }] },
}
afterEach(() => { cleanup(); vi.restoreAllMocks() })
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
describe('central administrativa de pedidos', () => {
  it('oferece somente transições autorizadas e preserva observações em falha', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, options) => options?.method === 'PATCH' ? json({ error: 'ORDER_TASKS_PENDING' }, 409) : json({ ...detail, completion: { ready: true, requirements: [] } }))
    render(<AdminOrderDetailPage user={user} orderId="order-1" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Atualizar status' }))
    expect(screen.queryByRole('option', { name: 'Aguardando pagamento' })).toBeNull()
    fireEvent.change(screen.getByLabelText('Próximo andamento'), { target: { value: 'COMPLETED' } })
    fireEvent.change(screen.getByLabelText('Observação interna'), { target: { value: 'Conferência presencial' } })
    fireEvent.click(screen.getByLabelText('Confirmo a conclusão operacional deste pedido.'))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar conclusão' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Conclua as tarefas operacionais pendentes primeiro.')
    expect((screen.getByLabelText('Observação interna') as HTMLTextAreaElement).value).toBe('Conferência presencial')
    expect(fetcher.mock.calls.find(([, options]) => options?.method === 'PATCH')?.[1]?.body).toContain('Conferência presencial')
    expect(JSON.parse(String(fetcher.mock.calls.find(([, options]) => options?.method === 'PATCH')?.[1]?.body)).confirmCompletion).toBe(true)
  })
  it('mostra impedimento específico e abre a pendência documental', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => String(url).includes('/documents/operational') ? json({ documents: [], requests: [], recipients: [] }) : json(detail))
    render(<AdminOrderDetailPage user={user} orderId="order-1" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Atualizar status' }))
    fireEvent.change(screen.getByLabelText('Próximo andamento'), { target: { value: 'COMPLETED' } })
    expect(screen.getByRole('dialog', { name: 'Atualizar status' })).toBeTruthy()
    expect(screen.getByText('Pendente: Nota fiscal do motor conferida e aprovada')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Confirmar conclusão' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Conferir documentos ou recebimento externo' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('tab', { name: 'Documentos' }).getAttribute('aria-selected')).toBe('true')
  })
  it('não envia conclusão sem confirmação explícita mesmo com requisitos atendidos', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json({ ...detail, completion: { ready: true, requirements: [{ code: 'TASKS', label: 'Tarefas operacionais encerradas', satisfied: true, section: 'tasks' }] } }))
    render(<AdminOrderDetailPage user={user} orderId="order-1" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Atualizar status' }))
    fireEvent.change(screen.getByLabelText('Próximo andamento'), { target: { value: 'COMPLETED' } })
    expect((screen.getByRole('button', { name: 'Confirmar conclusão' }) as HTMLButtonElement).disabled).toBe(true)
    expect(fetcher.mock.calls.some(([, options]) => options?.method === 'PATCH')).toBe(false)
  })
  it('separa valor cobrado, pagamento confirmado e honorários externos', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(detail))
    render(<AdminOrderDetailPage user={user} orderId="order-1" />)
    fireEvent.click(await screen.findByRole('tab', { name: 'Financeiro' }))
    expect(screen.getByText('Sem valor confirmado pelo provedor')).toBeTruthy()
    expect(screen.getByText('Retenção externa — fora da carteira')).toBeTruthy()
    expect(screen.getByText('Aguardando conclusão')).toBeTruthy()
    expect(screen.getByText('Nenhum crédito ou débito efetivado neste pedido.')).toBeTruthy()
  })
  it('edita ficha existente e preserva outros grupos no payload', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, options) => options?.method === 'PATCH' ? json({ status: 'updated' }) : json(detail))
    render(<AdminOrderDetailPage user={user} orderId="order-1" />)
    fireEvent.click(await screen.findByRole('tab', { name: 'Dados do processo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Editar ficha operacional' }))
    fireEvent.change(screen.getByLabelText('Nome do proprietário'), { target: { value: 'Nome Corrigido' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar dados conferidos' }))
    await waitFor(() => expect(fetcher.mock.calls.some(([, options]) => options?.method === 'PATCH')).toBe(true))
    const body = JSON.parse(String(fetcher.mock.calls.find(([, options]) => options?.method === 'PATCH')?.[1]?.body))
    expect(body.data.partes.nome).toBe('Nome Corrigido'); expect(body.data.endereco.municipio).toBe('São Paulo')
  })
  it('registra documento externo com observação e confirmação de assinatura', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json({ documents: [], requests: [{ id: 'req-1', documentCode: 'POWER_OF_ATTORNEY', documentName: 'Procuração', status: 'PENDING', requiresSignature: true, requirementType: 'REQUIRED' }], recipients: [] }))
    render(<AdminOrderDocumentPanel orderId="order-1" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Registrar recebimento externo' }))
    fireEvent.change(screen.getByLabelText('Observação administrativa obrigatória'), { target: { value: 'Recebido presencialmente' } })
    fireEvent.click(screen.getByLabelText(/Confirmo que a versão assinada/))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar recebimento externo' }))
    await waitFor(() => expect(fetcher.mock.calls.some(([url]) => String(url).endsWith('/external-receipt'))).toBe(true))
    const call = fetcher.mock.calls.find(([url]) => String(url).endsWith('/external-receipt'))
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({ action: 'RECEIVE_AND_APPROVE', observation: 'Recebido presencialmente', signedConfirmed: true })
  })
})
