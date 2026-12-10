// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MobileQuoteScreen } from './screens/MobileQuoteScreen'
import { MobileQuoteResultScreen } from './screens/MobileQuoteResultScreen'
import { MobileDocumentsScreen } from './screens/MobileDocumentsScreen'
import { MobileUploadSheet } from './components/MobileUploadSheet'

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('experiência mobile nativa', () => {
  it('renderiza a tela de orçamento em uma composição mobile própria', () => {
    render(<MobileQuoteScreen title="Regularize seu motor" description="Consulte as taxas"><label htmlFor="plate">Placa</label><input id="plate" /></MobileQuoteScreen>)

    expect(document.querySelector('.dm-native-mobile')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Regularize seu motor' })).toBeTruthy()
    expect(screen.getByLabelText('Placa')).toBeTruthy()
  })

  it('exibe o CTA principal e mantém ações secundárias separadas no resultado', () => {
    render(<MobileQuoteResultScreen serviceName="Cadastro de motor" plate="ABC1234" amount="R$ 1.275,80" status="Regularização disponível" onContract={vi.fn()} onEdit={vi.fn()} onPreview={vi.fn()} onDownload={vi.fn()} onShare={vi.fn()} details={<p>Detalhes preservados</p>} />)

    expect(screen.getByRole('button', { name: 'Contratar serviço' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Visualizar PDF' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Baixar PDF' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Compartilhar' })).toBeTruthy()
  })

  it('oferece câmera, galeria e arquivos no bottom sheet e fecha com Escape', () => {
    const onClose = vi.fn()
    render(<MobileUploadSheet open onClose={onClose} onFile={vi.fn()} />)

    expect(screen.getByRole('dialog', { name: 'Adicionar documento' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /câmera/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /galeria/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /arquivos/i })).toBeTruthy()
    const fileInputs = [...screen.getByRole('dialog', { name: 'Adicionar documento' }).querySelectorAll('input[type="file"]')]
    expect(fileInputs).toHaveLength(2)
    expect(fileInputs.every((input) => !input.getAttribute('capture'))).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /câmera/i }))
    expect(screen.getByRole('dialog', { name: 'Adicionar documento' }).querySelector('input[capture="environment"]')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('mantém o upload documental no endpoint existente e abre o sheet pela pendência', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ order: { commercialNumber: 'OS-TEST-1', serviceName: 'Cadastro de motor', financialStatus: 'PAID', operationalStatus: 'DOCUMENTATION_PENDING', totalCents: 1000 }, requestedDocuments: [], operationalRequests: [{ id: 'req-crlv', documentCode: 'VEHICLE_REGISTRATION', documentName: 'CRLV do veículo', status: 'PENDING', requirementType: 'REQUIRED' }], documents: [], events: [] }) }))
    render(<MobileDocumentsScreen orderId="order-1" />)

    expect(await screen.findByRole('button', { name: 'Adicionar CRLV do veículo' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar CRLV do veículo' }))
    expect(screen.getByRole('dialog', { name: 'Adicionar documento' })).toBeTruthy()
  })
})
