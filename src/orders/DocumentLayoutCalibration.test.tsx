// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DocumentLayoutCalibration } from './DocumentLayoutCalibration'

describe('calibrador visual de layout documental', () => {
  afterEach(() => cleanup())

  it('desenha sobre a imagem filha, preserva múltiplas regiões e mantém coordenadas ao aplicar zoom', () => {
    render(<DocumentLayoutCalibration documentCode="VEHICLE_REGISTRATION" sourceFile={new File(['pdf'], 'crlv.pdf')} previewUrl="blob:preview" onTest={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ativar calibração' }))
    fireEvent.load(screen.getByAltText('Documento original renderizado para calibração'))
    const surface = screen.getByTestId('ocr-calibration-surface')
    vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 400, height: 400, right: 400, bottom: 400, x: 0, y: 0, toJSON: () => ({}) } as DOMRect)
    fireEvent.pointerDown(surface.querySelector('img') as HTMLImageElement, { clientX: 10, clientY: 20, pointerId: 1 })
    fireEvent.pointerMove(surface, { clientX: 110, clientY: 120, pointerId: 1 })
    fireEvent.pointerUp(surface, { clientX: 110, clientY: 120, pointerId: 1 })
    expect(screen.getByText('Regiões configuradas: 1')).toBeTruthy()
    expect(surface.querySelectorAll('.ocr-calibration-region')).toHaveLength(1)
    const first = surface.querySelector('.ocr-calibration-region') as HTMLElement
    const firstLeft = first.style.left
    fireEvent.change(screen.getByLabelText('Campo da nova região'), { target: { value: 'renavam' } })
    fireEvent.pointerDown(surface.querySelector('img') as HTMLImageElement, { clientX: 220, clientY: 30, pointerId: 2 })
    fireEvent.pointerMove(surface, { clientX: 300, clientY: 100, pointerId: 2 })
    fireEvent.pointerUp(surface, { clientX: 300, clientY: 100, pointerId: 2 })
    expect(screen.getByText('Regiões configuradas: 2')).toBeTruthy()
    expect(surface.querySelectorAll('.ocr-calibration-region')).toHaveLength(2)
    fireEvent.change(screen.getByLabelText('Zoom da calibração'), { target: { value: '2' } })
    expect((surface.querySelector('.ocr-calibration-region') as HTMLElement).style.left).toBe(firstLeft)
  })

  it('inicia na primeira página, navega entre páginas e vincula a nova região à página visível', () => {
    const onRegionsChange = vi.fn()
    render(<DocumentLayoutCalibration documentCode="ECV_REPORT" sourceFile={new File(['pdf'], 'laudo.pdf')} surfaces={[{ id: 'page-1', label: 'Página 1', previewUrl: 'blob:page-1', width: 800, height: 1100, classification: 'PDF_PAGE', page: 1 }, { id: 'page-2', label: 'Página 2', previewUrl: 'blob:page-2', width: 800, height: 1100, classification: 'PDF_PAGE', page: 2 }]} onTest={vi.fn()} onRegionsChange={onRegionsChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ativar calibração' }))
    expect(screen.getByText('Página 1 de 2')).toBeTruthy()
    fireEvent.load(screen.getByAltText('Documento original renderizado para calibração'))
    fireEvent.click(screen.getByRole('button', { name: 'Próxima' }))
    expect(screen.getByText('Página 2 de 2')).toBeTruthy()
    fireEvent.load(screen.getByAltText('Documento original renderizado para calibração'))
    const surface = screen.getByTestId('ocr-calibration-surface')
    vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 400, height: 550, right: 400, bottom: 550, x: 0, y: 0, toJSON: () => ({}) } as DOMRect)
    fireEvent.pointerDown(surface.querySelector('img') as HTMLImageElement, { clientX: 20, clientY: 20, pointerId: 1 })
    fireEvent.pointerMove(surface, { clientX: 120, clientY: 120, pointerId: 1 })
    fireEvent.pointerUp(surface, { clientX: 120, clientY: 120, pointerId: 1 })
    const region = onRegionsChange.mock.calls.at(-1)?.[0]?.[0]
    expect(region.page).toBe(2)
    expect(region.scope).toBe('page')
  })

  it('move, redimensiona, exclui e importa todas as regiões do perfil', async () => {
    render(<DocumentLayoutCalibration documentCode="VEHICLE_REGISTRATION" sourceFile={new File(['pdf'], 'crlv.pdf')} previewUrl="blob:preview" onTest={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ativar calibração' }))
    fireEvent.load(screen.getByAltText('Documento original renderizado para calibração'))
    const surface = screen.getByTestId('ocr-calibration-surface')
    vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 400, height: 400, right: 400, bottom: 400, x: 0, y: 0, toJSON: () => ({}) } as DOMRect)
    fireEvent.pointerDown(surface, { clientX: 10, clientY: 20, pointerId: 1 })
    fireEvent.pointerMove(surface, { clientX: 100, clientY: 100, pointerId: 1 })
    fireEvent.pointerUp(surface, { clientX: 100, clientY: 100, pointerId: 1 })
    const region = surface.querySelector('.ocr-calibration-region') as HTMLElement
    fireEvent.pointerDown(region, { clientX: 20, clientY: 30, pointerId: 2 })
    fireEvent.pointerMove(surface, { clientX: 50, clientY: 60, pointerId: 2 })
    fireEvent.pointerUp(surface, { clientX: 50, clientY: 60, pointerId: 2 })
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Redimensionar Placa' }), { clientX: 100, clientY: 100, pointerId: 3 })
    fireEvent.pointerMove(surface, { clientX: 130, clientY: 140, pointerId: 3 })
    fireEvent.pointerUp(surface, { clientX: 130, clientY: 140, pointerId: 3 })
    expect((screen.getByRole('button', { name: 'Excluir região selecionada' }) as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Excluir região selecionada' }))
    expect(screen.getByText('Regiões configuradas: 0')).toBeTruthy()
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    const profile = JSON.stringify({ documentCode: 'VEHICLE_REGISTRATION', name: 'CRLV', version: '2', regions: [{ id: 'a', label: 'Placa', x: 0.1, y: 0.1, width: 0.2, height: 0.1, fields: ['placa'] }, { id: 'b', label: 'RENAVAM', x: 0.1, y: 0.3, width: 0.2, height: 0.1, fields: ['renavam'] }] })
    fireEvent.change(input, { target: { files: [new File([profile], 'perfil.json', { type: 'application/json' })] } })
    await screen.findByText('Regiões configuradas: 2')
    expect(screen.queryAllByRole('button', { name: /Redimensionar/ })).toHaveLength(2)
  })

  it('calibra uma superfície incorporada e marca a origem da região', () => {
    const onRegionsChange = vi.fn()
    render(<DocumentLayoutCalibration documentCode="OWNER_IDENTIFICATION" sourceFile={new File(['pdf'], 'cnh.pdf')} surfaces={[{ id: 'front', label: 'Imagem frontal', previewUrl: 'blob:front', width: 963, height: 680, classification: 'DOCUMENT_IMAGE_CANDIDATE', page: 1 }]} onTest={vi.fn()} onRegionsChange={onRegionsChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ativar calibração' }))
    fireEvent.load(screen.getByAltText('Documento original renderizado para calibração'))
    const surface = screen.getByTestId('ocr-calibration-surface')
    vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0, toJSON: () => ({}) } as DOMRect)
    fireEvent.pointerDown(surface.querySelector('img') as HTMLImageElement, { clientX: 20, clientY: 20, pointerId: 1 })
    fireEvent.pointerMove(surface, { clientX: 180, clientY: 120, pointerId: 1 })
    fireEvent.pointerUp(surface, { clientX: 180, clientY: 120, pointerId: 1 })
    const latest = onRegionsChange.mock.calls.at(-1)?.[0]?.[0]
    expect(latest.scope).toBe('document-image')
    expect(latest.surfaceId).toBe('front')
  })

  it('bloqueia a seleção quando a pré-visualização falha e informa o administrador', () => {
    render(<DocumentLayoutCalibration documentCode="VEHICLE_REGISTRATION" sourceFile={new File(['pdf'], 'crlv.pdf')} previewUrl="blob:preview" onTest={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ativar calibração' }))
    const image = screen.getByAltText('Documento original renderizado para calibração')
    fireEvent.error(image)
    expect(screen.getByRole('alert').textContent).toContain('Não foi possível carregar a pré-visualização')
    const surface = screen.getByTestId('ocr-calibration-surface')
    vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 400, height: 400, right: 400, bottom: 400, x: 0, y: 0, toJSON: () => ({}) } as DOMRect)
    fireEvent.pointerDown(surface, { clientX: 10, clientY: 10, pointerId: 1 })
    fireEvent.pointerUp(surface, { clientX: 100, clientY: 100, pointerId: 1 })
    expect(screen.getByText('Regiões configuradas: 0')).toBeTruthy()
  })
})
