// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MercadoPagoCardBrick, OrderTrackingPage, PartnerHonorariaStatus, PaymentPage, PaymentTechnicalErrorDialog } from './OrderPages'

describe('MercadoPagoCardBrick', () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals() })

  it('usa o id oficial do container, preserva o Brick durante o envio e desmonta a instância', async () => {
    const unmount = vi.fn(); const create = vi.fn<(name: string, containerId: string, options: Record<string, unknown>) => Promise<{ unmount: () => void }>>(async () => ({ unmount }))
    vi.stubGlobal('MercadoPago', class { bricks() { return { create } } })
    const onSubmit = vi.fn(async () => undefined)
    render(<MercadoPagoCardBrick publicKey="TEST_PUBLIC_KEY" amountCents={127580} onSubmit={onSubmit} />)
    await waitFor(() => expect(create).toHaveBeenCalled())
    expect(create.mock.calls[0][0]).toBe('cardPayment')
    expect(create.mock.calls[0][1]).toBe('cardPaymentBrick_container')
    type BrickSubmit = (data: Record<string, unknown>, additionalData: { paymentTypeId?: string }) => Promise<unknown>
    const options = create.mock.calls[0][2] as { initialization: { amount: number }; callbacks: { onSubmit: BrickSubmit } }
    expect(options.initialization.amount).toBe(1275.8)
    await options.callbacks.onSubmit({ token: 'card-token', payment_method_id: 'master', installments: 1, payer: { email: 'test@example.com' } }, { paymentTypeId: 'credit_card' })
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ token: 'card-token', paymentMethodType: 'credit_card' }))
    cleanup()
    expect(unmount).toHaveBeenCalled()
  })

  it('diferencia recusa do provedor no erro do Brick e permite recarregar o formulário', async () => {
    const create = vi.fn<(name: string, containerId: string, options: Record<string, unknown>) => Promise<{ unmount: () => void }>>(async () => ({ unmount: vi.fn() }))
    vi.stubGlobal('MercadoPago', class { bricks() { return { create } } })
    render(<MercadoPagoCardBrick publicKey="TEST_PUBLIC_KEY" amountCents={16000} onSubmit={vi.fn(async () => undefined)} />)
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1))
    const options = create.mock.calls[0][2] as { callbacks: { onError: (error: unknown) => unknown } }
    options.callbacks.onError({ type: 'non_critical', cause: 'cc_rejected_other_reason' })
    expect((await screen.findByRole('alert')).textContent).toContain('O cartão não foi autorizado pelo Mercado Pago')
    fireEvent.click(screen.getByRole('button', { name: 'Tentar carregar o formulário novamente' }))
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2))
  })

  it('organiza o pedido em seções internas e calcula a pendência documental real', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify({
      order: { commercialNumber: 'OS-2026-000001', serviceName: 'Regularização de motor', vehiclePlate: 'ABC1D23', operationalStatus: 'IN_ANALYSIS', financialStatus: 'PAID', totalCents: 16000 },
      requestedDocuments: [{ documentCode: 'CRLV', name: 'CRLV', requirementType: 'REQUIRED' }],
      operationalRequests: [{ id: 'request-1', documentCode: 'CRLV', documentName: 'CRLV', status: 'PENDING', requirementType: 'REQUIRED' }],
      documents: [], events: [],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    render(<OrderTrackingPage orderId="order-1" />)
    await waitFor(() => expect(screen.getByText('Resumo do pedido')).toBeTruthy())
    expect(screen.getByRole('tab', { name: /Documentos/ }).textContent).toContain('1')
    expect(screen.queryByRole('heading', { name: 'Orçamento contratado' })).toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: /Mais/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Orçamento contratado' }))
    expect(screen.getByRole('heading', { name: 'Orçamento contratado' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Resumo do pedido' })).toBeNull()
  })

  it('não renderiza o cabeçalho mobile no desktop e preserva o cabeçalho mobile', async () => {
    const payload = { order: { commercialNumber: 'OS-HEADER-1', serviceName: 'Regularização de motor', vehiclePlate: 'ABC1D23', operationalStatus: 'IN_ANALYSIS', financialStatus: 'PAID', totalCents: 16000 }, requestedDocuments: [], operationalRequests: [], documents: [], events: [] }
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify(payload), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    render(<OrderTrackingPage orderId="header-desktop" />)
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Resumo do pedido' })).toBeTruthy())
    expect(screen.queryByText('ACOMPANHAMENTO')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Regularização de motor' })).toBeTruthy()

    cleanup()
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    render(<OrderTrackingPage orderId="header-mobile" />)
    await waitFor(() => expect(screen.getByText('Regularização')).toBeTruthy())
    expect(screen.getByRole('link', { name: 'Voltar' })).toBeTruthy()
  })

  it('mantém a pendência da procuração assinada e não exibe conclusão documental indevida', async () => {
    const payload = {
      order: { commercialNumber: 'OS-2026-000002', serviceName: 'Regularização de motor', vehiclePlate: 'ABC1D23', operationalStatus: 'IN_ANALYSIS', financialStatus: 'PAID', totalCents: 16000 },
      requestedDocuments: [],
      operationalRequests: [{ id: 'signature-1', documentCode: 'POWER_OF_ATTORNEY_SIGNED', documentName: 'Procuração assinada', status: 'PENDING', requirementType: 'REQUIRED' }],
      operationalData: { data: { endereco: { cep: '01001000', logradouro: 'Praça da Sé', numero: '1', bairro: 'Sé', municipio: 'São Paulo', uf: 'SP' } } },
      documents: [{ id: 'generated-1', documentCode: 'POWER_OF_ATTORNEY', documentName: 'Procuração', status: 'GENERATED', direction: 'ADMIN_TO_USER' }],
      events: [],
    }
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify(payload), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    render(<OrderTrackingPage orderId="order-2" />)
    await waitFor(() => expect(screen.getByText('Resumo do pedido')).toBeTruthy())
    fireEvent.click(screen.getByRole('tab', { name: /Documentos/ }))
    await waitFor(() => expect(screen.getByText('Falta enviar sua procuração assinada.')).toBeTruthy())
    expect(screen.queryByText('Todos os documentos necessários foram enviados.')).toBeNull()
    expect(screen.getByRole('link', { name: 'Assinar gratuitamente com Gov.br' })).toBeTruthy()
  })

  it('usa o contexto de serviço do parceiro no acompanhamento', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify({
      order: { commercialNumber: 'OS-2026-000030', serviceName: 'Cadastro de motor', vehiclePlate: 'AAA1234', operationalStatus: 'IN_ANALYSIS', financialStatus: 'PAID', totalCents: 11200, contractingMode: 'PARTNER_NET_PAYMENT' },
      requestedDocuments: [], operationalRequests: [], documents: [], events: [],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    render(<OrderTrackingPage orderId="order-30" partnerMode />)
    await waitFor(() => expect(screen.getByRole('link', { name: /Meus serviços/ })).toBeTruthy())
    expect(screen.queryByText('Minhas regularizações')).toBeNull()
  })
})

describe('erro técnico de pagamento', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

  it('abre diálogo acessível, bloqueia o scroll e fecha por ESC sem recarregar', () => {
    const onClose = vi.fn()
    render(<PaymentTechnicalErrorDialog open onClose={onClose} />)
    const dialog = screen.getByRole('dialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(document.activeElement).toBe(dialog)
    expect(document.body.style.overflow).toBe('hidden')
    expect(screen.getByText('Não foi possível concluir o pagamento devido a uma instabilidade na comunicação com o provedor de pagamentos. Tente novamente em instantes.')).toBeTruthy()
    expect(screen.queryByText('A tentativa foi preservada.')).toBeNull()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    cleanup()
    expect(document.body.style.overflow).toBe('')
  })

  it('abre o diálogo automaticamente após falha técnica sem remover o checkout', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ order: { commercialNumber: 'OS-TECH-1', serviceName: 'Regularização de motor', totalCents: 16000, financialStatus: 'PENDING' }, payments: [{ id: 'payment-tech-1', status: 'FAILED', statusDetail: 'MERCADO_PAGO_ORDER_FAILED', method: 'PIX' }], paymentMethods: ['PIX'] }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    render(<PaymentPage orderId="order-tech-1" />)
    expect(await screen.findByRole('dialog')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Não foi possível concluir o pagamento' })).toBeTruthy()
    expect(screen.queryByText('A tentativa foi preservada.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('button', { name: 'Gerar Pix de teste' })).toBeTruthy()
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})

describe('honorários externos no checkout', () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals() })

  it('exibe contabilização automática e mantém uma única ação de acompanhamento', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify({
      order: { commercialNumber: 'OS-2026-000030', serviceName: 'Regularização veicular', vehiclePlate: 'ABC1D23', financialStatus: 'PAID', contractingMode: 'PARTNER_NET_PAYMENT', partnerRemunerationStatus: 'EXTERNAL_SETTLED', totalCents: 11200, financialSnapshot: { grossCommercialCents: 16000, partnerHonorariaCents: 4800, platformDueCents: 11200, externallyRetainedCents: 4800 } },
      payments: [{ id: 'payment-30', status: 'APPROVED', statusDetail: 'accredited', method: 'PIX' }],
      paymentMethods: ['PIX', 'CARD'],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    render(<PaymentPage orderId="order-30" />)
    await waitFor(() => expect(screen.getByText('Pagamento confirmado!')).toBeTruthy())
    expect(screen.getByText('Honorários contabilizados automaticamente')).toBeTruthy()
    expect(screen.queryByText('Registrar honorários recebidos externamente')).toBeNull()
    expect(screen.getAllByRole('link', { name: 'Acompanhar serviço' })).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Voltar ao painel' })).toBeTruthy()
  })

  it('mostra a expectativa antes da confirmação sem afirmar contabilização', () => {
    render(<PartnerHonorariaStatus amountCents={4800} status="PENDING_EXTERNAL" financialStatus="PENDING" />)
    expect(screen.getByText('Honorários previstos')).toBeTruthy()
    expect(screen.getByText(/contabilizado automaticamente/)).toBeTruthy()
    expect(screen.queryByText('Honorários contabilizados automaticamente')).toBeNull()
  })
})
