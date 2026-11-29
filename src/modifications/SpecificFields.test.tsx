// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ColorChangeFields } from './ColorChangeFields'
import { WheelsTiresFields } from './WheelsTiresFields'
import { GnvFields } from './GnvFields'
import { FuelChangeFields } from './FuelChangeFields'
import { ArmorFields } from './ArmorFields'
import { EnginePerformanceFields } from './EnginePerformanceFields'
import { CollectionFields } from './CollectionFields'
import { CompetitionFields } from './CompetitionFields'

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

  it('renderiza os campos específicos de GNV, combustível e blindagem', () => {
    const onChange = vi.fn()
    render(<><GnvFields entry={{ id: '1', code: 'GNV_INSTALLATION' }} onChange={onChange} /><FuelChangeFields entry={{ id: '2', code: 'FUEL_CHANGE' }} onChange={onChange} /><ArmorFields entry={{ id: '3', code: 'SECURITY_ARMOR_REMOVAL' }} onChange={onChange} /></>)
    expect(screen.getAllByText('Possui nota fiscal do serviço? *')).toHaveLength(3)
    expect(screen.getByText('Combustível atual *')).toBeTruthy()
    expect(screen.getByText(/alteração na estrutura original/)).toBeTruthy()
  })

  it('renderiza potência, cilindrada e coleção sem selecionar respostas automaticamente', () => {
    const onChange = vi.fn()
    render(<><EnginePerformanceFields entry={{ id: '1', code: 'POWER_CHANGE' }} onChange={onChange} /><CollectionFields entry={{ id: '2', code: 'SPECIES_COLLECTION' }} onChange={onChange} /><CompetitionFields entry={{ id: '3', code: 'SPECIES_COMPETITION' }} onChange={onChange} /></>)
    expect(screen.getByText('Potência original (CV) *')).toBeTruthy()
    expect(screen.getByText('Ano de fabricação *')).toBeTruthy()
    expect(screen.getByText(/restrições de circulação/)).toBeTruthy()
    expect((screen.getAllByRole('checkbox')[0] as HTMLInputElement).checked).toBe(false)
  })
})
