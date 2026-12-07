// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PublicPaymentPage } from './PublicPaymentPage'

describe('checkout público compartilhado', () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('reapresenta uma tentativa Pix pendente e permite conciliação', async () => {
    const calls: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input); calls.push(`${init?.method || 'GET'} ${url}`)
      if (init?.method === 'POST') return new Response(JSON.stringify({ reconciliation: { confirmed: false } }), { status: 200 })
      return new Response(JSON.stringify({ order: { id: 'order-1', commercialNumber: 'OS-2026-000001', serviceName: 'Cadastro de motor', totalCents: 16000, financialStatus: 'PENDING', environment: 'TEST', payment: { id: 'payment-1', method: 'PIX', status: 'PENDING', pixQrCode: '000201TEST' } }, paymentMethods: ['PIX', 'CARD'] }), { status: 200 })
    }))
    render(<PublicPaymentPage token="test-token-1234567890123456789012345678901234567890" />)
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Verificar pagamento' }).length).toBeGreaterThan(0))
    expect(screen.getByText('Seu Pix está pronto!')).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Verificar pagamento' })[0])
    await waitFor(() => expect(calls.some((call) => call.startsWith('POST /api/orders/public-payment/') && call.endsWith('/reconcile'))).toBe(true))
  })
})
