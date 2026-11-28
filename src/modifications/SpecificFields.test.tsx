// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ColorChangeFields } from './ColorChangeFields'
import { WheelsTiresFields } from './WheelsTiresFields'

describe('checklists específicos de modificações', () => {
  afterEach(() => { document.body.innerHTML = '' })
  it('renderiza mudança de cor com nova cor livre e cobertura', () => {
    render(<ColorChangeFields entry={{ id: '1', code: 'COLOR_CHANGE' }} onChange={vi.fn()} />)
    expect(screen.getByText('Nova cor do veículo *')).toBeTruthy()
    expect(screen.getByText(/mais de 50% da superfície/)).toBeTruthy()
    expect(screen.getByText('Pintura')).toBeTruthy()
    expect(screen.getByText('Envelopamento')).toBeTruthy()
  })

  it('renderiza o checklist de rodas sem inverter contato', () => {
    render(<WheelsTiresFields entry={{ id: '1', code: 'WHEELS_TIRES', details: { compliance: 'UNKNOWN' } }} onChange={vi.fn()} />)
    expect(screen.getByText(/rodas ou pneus encostam na carroceria/)).toBeTruthy()
    expect(screen.getByText('Sim, os pneus encostam.')).toBeTruthy()
    expect(screen.getByText('Não, os pneus não encostam.')).toBeTruthy()
  })
})
