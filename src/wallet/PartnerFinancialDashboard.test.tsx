// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PartnerFinancialDashboard, type FinancialReport } from './PartnerFinancialDashboard'

vi.mock('../auth/AuthPages', () => ({ DashboardFrame: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }))
const user = { id: 'member-a', role: 'PARTNER', status: 'ACTIVE', name: 'Ana Teste', email: 'ana@example.com' }
const sample = (): FinancialReport => ({ environment: 'TEST', period: { key: 'month', from: '2026-12-01', to: '2026-12-09', timeZone: 'America/Sao_Paulo' }, company: { name: 'Oficina fictícia', role: 'OWNER' }, wallet: { balanceCents: 16000, reservedCents: 0, spendableCents: 16000 }, metrics: { earnedCents: 32000, walletCents: 16000, externalCents: 16000, withdrawnCents: 0, expectedCents: 0, contracted: 2, completed: 2, averageCents: 16000 }, monthly: [{ month: '2026-12', walletCents: 16000, externalCents: 16000 }], history: { page: 1, total: 1, totalPages: 2, kind: 'all', items: [{ id: 'external:test', type: 'EXTERNAL_SETTLED', title: 'Honorários recebidos externamente', description: 'Valor retido pelo parceiro ao pagar o pedido sem os honorários.', amountCents: 16000, walletImpact: false, occurredAt: '2026-12-08 15:00:00', orderId: 'order-a', commercialNumber: 'OS-TEST-1', serviceName: 'Cadastro de motor', contractingMode: 'PARTNER_NET_PAYMENT' }] }, orders: [{ id: 'order-a', number: 'OS-TEST-1', service: 'Cadastro de motor', plate: 'AAA1A23', operationalStatus: 'DOCUMENTATION_PENDING', financialStatus: 'PAID' }] })
const respond = (data = sample()) => vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify(data), { status: 200 }))
afterEach(() => { cleanup(); vi.restoreAllMocks(); sessionStorage.clear() })

describe('dashboard e carteira compartilhados', () => {
  it('mostra R$320 de ganhos e R$160 sacáveis, sem misturar recebimento externo com saldo', async () => {
    respond(); render(<PartnerFinancialDashboard user={user} />)
    await waitFor(() => expect(screen.getByTestId('earned-total').textContent).toMatch(/320,00/))
    expect(screen.getByTestId('spendable-balance').textContent).toMatch(/160,00/)
    expect(screen.getByText('Honorários recebidos externamente')).toBeTruthy()
    expect(screen.getByText('Impacto no saldo da carteira: nenhum')).toBeTruthy()
    expect(screen.getByText('Responsável principal', { exact: false })).toBeTruthy()
    expect(screen.queryByText(/serão liberados em fases futuras/)).toBeNull()
    expect(screen.getByRole('link', { name: 'Meus serviços' }).getAttribute('href')).toBe('/parceiro/servicos-contratados')
  })
  it('mantém atalhos reais e gráficos com rótulos acessíveis, sem árvore desktop/mobile duplicada', async () => {
    respond(); render(<PartnerFinancialDashboard user={user} />)
    await screen.findByTestId('earned-total')
    expect(screen.getAllByRole('link', { name: 'Cadastro de motor' })).toHaveLength(1)
    expect(screen.getByRole('img', { name: /Evolução mensal/ })).toBeTruthy()
    expect(screen.getByRole('img', { name: /Carteira 50%/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Gerenciar colaboradores' })).toBeTruthy()
  })
  it('troca o período pela API e preserva a distinção do saldo atual', async () => {
    const fetcher = respond(); render(<PartnerFinancialDashboard user={user} />)
    await screen.findByTestId('earned-total')
    fireEvent.change(screen.getByLabelText('Período dos resultados'), { target: { value: 'previousMonth' } })
    await waitFor(() => expect(String(fetcher.mock.calls.at(-1)?.[0])).toContain('period=previousMonth'))
    await screen.findByTestId('spendable-balance')
    expect(screen.getByText(/Saldo atual, independente/)).toBeTruthy()
  })
  it('envia datas personalizadas e reinicia a paginação', async () => {
    const fetcher = respond(); render(<PartnerFinancialDashboard user={user} />)
    await screen.findByTestId('earned-total')
    fireEvent.change(screen.getByLabelText('Período dos resultados'), { target: { value: 'custom' } })
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-11-01' } })
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-11-30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar período' }))
    await waitFor(() => { const url = String(fetcher.mock.calls.at(-1)?.[0]); expect(url).toContain('from=2026-11-01'); expect(url).toContain('to=2026-11-30'); expect(url).toContain('page=1') })
  })
  it('pagina sem baixar todo o histórico e permite alternar o extrato', async () => {
    const fetcher = respond(); render(<PartnerFinancialDashboard user={user} view="wallet" />)
    await screen.findByTestId('earned-total')
    fireEvent.click(screen.getAllByRole('button', { name: 'Próxima' }).at(-1) as HTMLElement)
    await waitFor(() => expect(String(fetcher.mock.calls.at(-1)?.[0])).toContain('page=2'))
    await screen.findByLabelText('Tipo de movimentação')
    fireEvent.change(screen.getByLabelText('Tipo de movimentação'), { target: { value: 'ledger' } })
    await waitFor(() => expect(String(fetcher.mock.calls.at(-1)?.[0])).toContain('kind=ledger'))
  })
  it('TEST permite solicitar saque manual sem bloqueio do ambiente', async () => {
    const fetcher = respond(); render(<PartnerFinancialDashboard user={user} view="wallet" />)
    await screen.findByTestId('earned-total')
    const button = screen.getByRole('button', { name: 'Solicitar saque' }) as HTMLButtonElement
    expect(button.disabled).toBe(false)
    fireEvent.click(button)
    expect(screen.getByRole('dialog')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Valor do saque (R$)'), { target: { value: '50' } })
    fireEvent.change(screen.getByLabelText('Tipo de chave Pix'), { target: { value: 'EMAIL' } })
    fireEvent.change(screen.getByLabelText('Chave Pix'), { target: { value: 'pix@example.invalid' } })
    fireEvent.change(screen.getByLabelText('Nome do beneficiário'), { target: { value: 'Pessoa Fictícia' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar solicitação' }))
    await waitFor(() => expect(fetcher.mock.calls.some(([url, options]) => url === '/api/wallet/withdrawals' && options?.method === 'POST')).toBe(true))
    expect(screen.getByText(/Saque solicitado/)).toBeTruthy()
    expect(screen.queryByText(/simulad/i)).toBeNull()
  })
  it('reserva e recebimentos externos não aumentam o limite do formulário de saque', async () => {
    const data = sample(); data.environment = 'PRODUCTION'; data.wallet = { balanceCents: 16000, reservedCents: 6000, spendableCents: 10000 }
    respond(data); render(<PartnerFinancialDashboard user={user} view="wallet" />)
    await screen.findByTestId('earned-total')
    fireEvent.click(screen.getByRole('button', { name: 'Solicitar saque' }))
    expect(screen.getByLabelText('Valor do saque (R$)').getAttribute('max')).toBe('100')
    expect(screen.getByTestId('spendable-balance').textContent).toMatch(/100,00/)
  })
  it('colaborador conserva acesso financeiro existente, sem gerenciamento de equipe', async () => {
    const data = sample(); data.company.role = 'COLLABORATOR'; respond(data)
    render(<PartnerFinancialDashboard user={user} />); await screen.findByTestId('earned-total')
    expect(screen.queryByRole('link', { name: 'Gerenciar colaboradores' })).toBeNull()
    expect(screen.getByText(/Minha empresa e equipe · Colaborador/)).toBeTruthy()
  })
  it('solicita saque apenas pelo endpoint existente e atualiza os saldos', async () => {
    const data = sample(); data.environment = 'PRODUCTION'
    const fetcher = respond(data); render(<PartnerFinancialDashboard user={user} view="wallet" />)
    await screen.findByTestId('earned-total')
    fireEvent.click(screen.getByRole('button', { name: 'Solicitar saque' }))
    fireEvent.change(screen.getByLabelText('Valor do saque (R$)'), { target: { value: '60.25' } })
    fireEvent.change(screen.getByLabelText('Tipo de chave Pix'), { target: { value: 'EMAIL' } })
    fireEvent.change(screen.getByLabelText('Chave Pix'), { target: { value: 'pix@example.invalid' } })
    fireEvent.change(screen.getByLabelText('Nome do beneficiário'), { target: { value: 'Pessoa Fictícia' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar solicitação' }))
    await waitFor(() => expect(fetcher.mock.calls.some(([url, init]) => url === '/api/wallet/withdrawals' && init?.method === 'POST')).toBe(true))
    const [, options] = fetcher.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(String(options?.body))).toEqual({ amountCents: 6025, pixKey: 'pix@example.invalid', pixKeyType: 'EMAIL', beneficiaryName: 'Pessoa Fictícia' })
    await waitFor(() => expect(fetcher.mock.calls.filter(([url]) => String(url).includes('/report?')).length).toBe(2))
  })
  it('falha no saque preserva os dados digitados, sem solicitação automática adicional', async () => {
    const data = sample(); data.environment = 'PRODUCTION'
    const fetcher = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => new Response(JSON.stringify(init?.method === 'POST' ? { error: 'WITHDRAWAL_BALANCE_INSUFFICIENT' } : data), { status: init?.method === 'POST' ? 409 : 200 }))
    render(<PartnerFinancialDashboard user={user} view="wallet" />); await screen.findByTestId('earned-total')
    fireEvent.click(screen.getByRole('button', { name: 'Solicitar saque' }))
    fireEvent.change(screen.getByLabelText('Valor do saque (R$)'), { target: { value: '60' } })
    fireEvent.change(screen.getByLabelText('Tipo de chave Pix'), { target: { value: 'EMAIL' } })
    fireEvent.change(screen.getByLabelText('Chave Pix'), { target: { value: 'pix@example.invalid' } })
    fireEvent.change(screen.getByLabelText('Nome do beneficiário'), { target: { value: 'Pessoa Fictícia' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar solicitação' }))
    await screen.findByRole('alert')
    expect((screen.getByLabelText('Valor do saque (R$)') as HTMLInputElement).value).toBe('60')
    expect((screen.getByLabelText('Chave Pix') as HTMLInputElement).value).toBe('pix@example.invalid')
    expect(fetcher.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
  })
  it('resposta antiga de período não substitui a mais recente', async () => {
    const first = sample(); const latest = sample(); latest.metrics.earnedCents = 50000
    let resolveOld: (response: Response) => void = () => undefined
    vi.spyOn(globalThis, 'fetch').mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve })).mockResolvedValueOnce(new Response(JSON.stringify(latest), { status: 200 }))
    render(<PartnerFinancialDashboard user={user} />)
    fireEvent.change(screen.getByLabelText('Período dos resultados'), { target: { value: 'all' } })
    await waitFor(() => expect(screen.getByTestId('earned-total').textContent).toMatch(/500,00/))
    resolveOld(new Response(JSON.stringify(first), { status: 200 }))
    await waitFor(() => expect(screen.getByTestId('earned-total').textContent).toMatch(/500,00/))
  })
  it('falha da API não apresenta valores fictícios como saldo ou ganho', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Financeiro indisponível.'))
    render(<PartnerFinancialDashboard user={user} />)
    expect(await screen.findByRole('alert')).toBeTruthy(); expect(screen.queryByTestId('earned-total')).toBeNull()
  })
})
