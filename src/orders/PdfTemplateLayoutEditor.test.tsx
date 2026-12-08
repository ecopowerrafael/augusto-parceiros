// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PdfTemplateLayoutEditor } from './PdfTemplateLayoutEditor'

describe('editor de layout de formulários PDF', () => {
  afterEach(() => cleanup())

  it('preserva campos independentes e edita a posição normalizada', () => {
    const onChange = vi.fn()
    const fields = [
      { key: 'veiculo.placa', label: 'Placa', page: 0, x: 0.1, y: 0.2, width: 0.2, height: 0.03, fontSize: 10, minFontSize: 6, align: 'left' as const },
      { key: 'veiculo.chassi', label: 'Chassi', page: 0, x: 0.1, y: 0.3, width: 0.4, height: 0.03, fontSize: 10, minFontSize: 6, align: 'left' as const }
    ]
    render(<PdfTemplateLayoutEditor fields={fields} onChange={onChange} />)
    expect(screen.getByText('Salve o rascunho antes de visualizar o formulário.')).toBeTruthy()
    expect(screen.getAllByRole('option', { name: /Placa|Chassi/ })).toHaveLength(2)
    fireEvent.change(screen.getByLabelText('Campo PDF'), { target: { value: 'veiculo.chassi' } })
    fireEvent.change(screen.getByLabelText('X'), { target: { value: '0.25' } })
    expect(onChange).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ key: 'veiculo.chassi', x: 0.25 }), expect.objectContaining({ key: 'veiculo.placa', x: 0.1 })]))
    fireEvent.click(screen.getByRole('button', { name: 'Excluir campo' }))
    expect(onChange).toHaveBeenLastCalledWith([expect.objectContaining({ key: 'veiculo.placa' })])
  })

  it('expõe baseline, fonte mínima, ajuste fino e modo sem guias', () => {
    const onChange = vi.fn()
    const fields = [{ key: 'processo.ano', label: 'Ano', page: 0, x: 0.8, y: 0.7, width: 0.1, height: 0.019, fontSize: 10, minFontSize: 6, baseline: 0.714, align: 'center' as const, transform: 'YEAR_LAST_TWO' as const }]
    render(<PdfTemplateLayoutEditor fields={fields} onChange={onChange} />)
    expect((screen.getByLabelText('Baseline') as HTMLInputElement).value).toBe('0.7140')
    expect((screen.getByLabelText('Fonte mínima') as HTMLInputElement).value).toBe('6')
    fireEvent.click(screen.getByRole('button', { name: 'Prévia sem guias' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mover para cima' }))
    expect(onChange).toHaveBeenCalledWith([expect.objectContaining({ key: 'processo.ano', baseline: expect.closeTo(0.7135, 4) })])
  })
})
