// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConsultationCatalogPage } from './ConsultationPages'

const apiMock = vi.fn()
vi.mock('../auth/api', () => ({ api: (...args: unknown[]) => apiMock(...args) }))

describe('central de consultas', () => {
  it('carrega CRLV sem exibir o preço da primeira UF e usa um controle global de margem', async () => {
    apiMock.mockResolvedValue({
      items: [
        { code: 'CRLV_E', title: 'Emissão de CRLV-e', description: 'Documento', category: 'Documentos', inputTypes: ['PLACA'], requiredInputs: ['PLACA'], clientPriceCents: null, priceMode: 'UF_TABLE', isCrlv: true, partnerPriceCents: null },
        { code: 'MOTOR', title: 'Consulta por Motor', description: 'Motor', category: 'Veicular', inputTypes: ['MOTOR'], requiredInputs: ['MOTOR'], clientPriceCents: 7990, priceMode: 'FIXED', partnerPriceCents: 5593, partnerMarginCents: 2397 },
      ],
      crlvUfPrices: [{ service_code: 'CRLV_E', uf: 'SP', uf_name: 'São Paulo', clientPriceCents: 9990, partnerPriceCents: 6993, priceMode: 'FIXED' }, { service_code: 'CRLV_E', uf: 'RJ', uf_name: 'Rio de Janeiro', clientPriceCents: null, partnerPriceCents: null, priceMode: 'QUOTE' }],
      partnerCompanyName: 'Empresa Teste',
    })
    render(<ConsultationCatalogPage audience="PARTNER" />)
    await waitFor(() => expect(screen.getAllByText('Preço').length).toBeGreaterThan(0))
    expect(screen.getByRole('button', { name: 'Exibir valores do parceiro' })).toBeTruthy()
    expect(screen.queryByText(/Valores do parceiro ocultos/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Exibir valores do parceiro' }))
    expect(screen.getByText(/Parceiro: R\$ 55,93/)).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Solicitar' })[0])
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByLabelText('Placa')).toBeTruthy()
    expect(screen.queryByLabelText('RENAVAM')).toBeNull()
    expect(screen.queryByText('Solicitação manual')).toBeNull()
    expect(screen.getByRole('button', { name: 'Fechar' })).toBeTruthy()
    expect(screen.getByText('Selecione um estado')).toBeTruthy()
    const uf = screen.getByRole('combobox', { name: 'Estado de emissão' })
    fireEvent.change(uf, { target: { value: 'SP' } })
    expect(screen.getByText('R$ 99,90')).toBeTruthy()
    fireEvent.change(uf, { target: { value: 'RJ' } })
    expect(screen.getByText('Sob consulta')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('mostra estado vazio quando o filtro não encontra consultas', async () => {
    apiMock.mockResolvedValue({ items: [], crlvUfPrices: [] })
    render(<ConsultationCatalogPage audience="CLIENT" />)
    await waitFor(() => expect(screen.getByText('Nenhuma consulta encontrada com esses filtros.')).toBeTruthy())
  })
})
