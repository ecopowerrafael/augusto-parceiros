// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MercadoPagoCardBrick, OrderTrackingPage } from './OrderPages'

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
    expect(screen.getByRole('heading', { name: 'Orçamento contratado' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Resumo do pedido' })).toBeNull()
  })
})
