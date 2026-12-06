// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('./document-extraction', () => ({
  extractDocumentData: vi.fn(),
  identifyExtractedFields: vi.fn((text: string) => text.includes('PLACA') ? { placa: 'ABC1D23' } : text.includes('RENAVAM') ? { renavam: '12345678901' } : {}),
}))

import { extractDocumentData } from './document-extraction'
import { OcrDiagnosticPanel } from './OcrDiagnosticPanel'

describe('diagnóstico local do extrator documental', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks() })

  it('reutiliza o extrator e apresenta as evidências separadas por origem', async () => {
    vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn(() => 'blob:ocr-page'), revokeObjectURL: vi.fn() })
    vi.mocked(extractDocumentData).mockImplementation(async (_file, _progress, _signal, _code, diagnostics) => {
      diagnostics?.onPdfPage?.(1, 'PLACA: ABC1D23')
      diagnostics?.onOcrImage?.(1, new Blob(['image'], { type: 'image/png' }))
      diagnostics?.onOcrResult?.(1, 'RENAVAM: 12345678901', 88, 123)
      return { text: 'PLACA: ABC1D23 RENAVAM: 12345678901', method: 'OCR', confidence: 88, fields: { placa: 'ABC1D23', renavam: '12345678901' }, sources: { placa: { page: 1, method: 'PDF_TEXT' }, renavam: { page: 1, method: 'OCR', confidence: 88 } } }
    })
    render(<OcrDiagnosticPanel />)
    fireEvent.change(screen.getByLabelText('Arquivo local opcional'), { target: { files: [new File(['pdf'], 'crlv.pdf', { type: 'application/pdf' })] } })
    fireEvent.click(screen.getByRole('button', { name: 'Executar diagnóstico local' }))
    await waitFor(() => expect(screen.getByText('Diagnóstico concluído. Os dados abaixo permanecem apenas nesta tela.')).toBeTruthy())
    expect(screen.getByText('Resultado do PDF.js')).toBeTruthy()
    expect(screen.getByText('Resultado do Tesseract')).toBeTruthy()
    expect(screen.getByText('Resultado final')).toBeTruthy()
    expect(screen.getByAltText('Imagem da página 1 enviada ao Tesseract')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Ativar calibração' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ativar calibração' }))
    expect(screen.getByAltText('Documento original renderizado para calibração')).toBeTruthy()
    expect(vi.mocked(extractDocumentData)).toHaveBeenCalledWith(expect.any(File), expect.any(Function), undefined, 'VEHICLE_REGISTRATION', expect.objectContaining({ onPdfPage: expect.any(Function), onOcrResult: expect.any(Function), onRenderedImage: expect.any(Function) }), undefined, [])
  })
})
