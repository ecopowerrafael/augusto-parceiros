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
    expect(screen.getAllByRole('button', { name: /Placa|Chassi/ })).toHaveLength(2)
    fireEvent.change(screen.getByLabelText('Campo PDF'), { target: { value: 'veiculo.chassi' } })
    fireEvent.change(screen.getByLabelText('X'), { target: { value: '0.25' } })
    expect(onChange).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ key: 'veiculo.chassi', x: 0.25 }), expect.objectContaining({ key: 'veiculo.placa', x: 0.1 })]))
    fireEvent.click(screen.getByRole('button', { name: 'Excluir campo' }))
    expect(onChange).toHaveBeenLastCalledWith([expect.objectContaining({ key: 'veiculo.placa' })])
  })
})
