// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MercadoPagoCardBrick } from './OrderPages'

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
})
