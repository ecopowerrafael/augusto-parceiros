// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConsultationAdminPanel } from './ConsultationAdminPanel'

const apiMock = vi.fn()
vi.mock('../auth/api', () => ({ api: (...args: unknown[]) => apiMock(...args) }))

describe('painel administrativo da central de consultas', () => {
  it('preserva campos completos e alterna o preço entre fixo e sob consulta', async () => {
    apiMock.mockImplementation((url: string) => url.includes('crlv-prices') ? Promise.resolve({ items: [] }) : Promise.resolve({ items: [{ code: 'RURAL', title: 'Consulta rural', description: 'Dados', category: 'Documental', inputTypes: ['CODIGO_IMOVEL_RURAL'], requiredInputs: ['CODIGO_IMOVEL_RURAL'], displayOrder: 1, clientPriceCents: 16000, priceMode: 'FIXED', status: 'DRAFT', highlighted: false, isCrlv: false, requiresPrivacyReview: false, privacyReviewed: false, priceConfirmationRequired: true, partnerDiscountPercent: 30 }] }))
    render(<ConsultationAdminPanel />)
    await waitFor(() => expect(screen.getByText('Consulta rural')).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }))
    expect(screen.getAllByRole('option', { name: 'Código do imóvel rural' }).length).toBe(2)
    expect(screen.getByRole('checkbox', { name: 'Confirmar alteração de preço' })).toBeTruthy()
    const price = screen.getByRole('textbox', { name: 'Preço ao cliente (R$)' })
    const mode = screen.getByRole('combobox', { name: 'Modo do preço' })
    fireEvent.change(mode, { target: { value: 'QUOTE' } })
    expect(price).toHaveProperty('disabled', true)
    fireEvent.change(mode, { target: { value: 'FIXED' } })
    expect(price).toHaveProperty('disabled', false)
    expect(screen.getByText(/Referência do parceiro: R\$ 112,00/)).toBeTruthy()
  })
})
