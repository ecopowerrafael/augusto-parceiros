// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ColorChangeFields } from './ColorChangeFields'
import { WheelsTiresFields } from './WheelsTiresFields'
import { GnvFields } from './GnvFields'
import { FuelChangeFields } from './FuelChangeFields'
import { ArmorFields } from './ArmorFields'
import { EnginePerformanceFields } from './EnginePerformanceFields'
import { CollectionFields } from './CollectionFields'
import { CompetitionFields } from './CompetitionFields'
import { AccessibilityFields } from './AccessibilityFields'
import { DrivingSchoolFields } from './DrivingSchoolFields'
import { PassengerCapacityFields } from './PassengerCapacityFields'
import { BodyChangeFields } from './BodyChangeFields'
import { ChassisChangeFields } from './ChassisChangeFields'
import { AxleChangeFields } from './AxleChangeFields'
import { MotorhomeFields } from './MotorhomeFields'
import { LoadDeviceFields } from './LoadDeviceFields'
import { OtherSpeciesFields } from './OtherSpeciesFields'
import { parseTireMeasure, tireDifferencePercent } from './tire-measure'

describe('checklists específicos de modificações', () => {
  afterEach(() => { document.body.innerHTML = '' })
  it('renderiza mudança de cor com nova cor livre e cobertura', () => {
    render(<ColorChangeFields entry={{ id: '1', code: 'COLOR_CHANGE' }} onChange={vi.fn()} />)
    expect(screen.getByText('Nova cor *')).toBeTruthy()
    expect(screen.getByPlaceholderText('Ex.: amarelo')).toBeTruthy()
    expect(screen.getByText(/mais de 50% da superfície/)).toBeTruthy()
    expect(screen.getByText('Pintura')).toBeTruthy()
  })

  it('renderiza os campos auxiliares de rodas somente quando a conformidade é desconhecida', () => {
    render(<WheelsTiresFields entry={{ id: '1', code: 'WHEELS_TIRES', details: { compliance: 'UNKNOWN' } }} onChange={vi.fn()} />)
    expect(screen.getByText('Medida original do pneu *')).toBeTruthy()
    expect(screen.getByText(/Existe contato com a carroceria/)).toBeTruthy()
    expect(screen.queryByText('Existe alguma exceção normativa aplicável ao caso? *')).toBeNull()
  })

  it('mantém Sim como declaração simples, sem exigir medidas ou descrição', () => {
    const onChange = vi.fn()
    render(<WheelsTiresFields entry={{ id: '1', code: 'WHEELS_TIRES', compliance: 'YES', details: { compliance: 'YES' } }} onChange={onChange} />)
    expect(screen.queryByText('Medida original do pneu *')).toBeNull()
    expect(screen.queryByText('Descreva a modificação *')).toBeNull()
    fireEvent.change(screen.getByLabelText('As rodas e pneus instalados respeitam as regras do Detran? *'), { target: { value: 'NO' } })
    expect(onChange).toHaveBeenCalledWith({ details: { compliance: 'NO' }, compliance: 'NO' })
  })

  it('interpreta formatos usuais de medida e calcula a diferença do diâmetro', () => {
    const original = parseTireMeasure('185/70/14')
    const intended = parseTireMeasure('185/70 R14')
    expect(parseTireMeasure('185/70R14')).toEqual(original)
    expect(parseTireMeasure('205/55 R16')).toEqual({ widthMm: 205, aspectRatio: 55, rimInches: 16 })
    expect(tireDifferencePercent(original, intended)).toBe(0)
    expect(parseTireMeasure('medida inválida')).toBeNull()
  })

  it('renderiza os campos específicos de GNV, combustível e blindagem', () => {
    const onChange = vi.fn()
    render(<><GnvFields entry={{ id: '1', code: 'GNV_INSTALLATION' }} onChange={onChange} /><FuelChangeFields entry={{ id: '2', code: 'FUEL_CHANGE' }} onChange={onChange} /><ArmorFields entry={{ id: '3', code: 'SECURITY_ARMOR_REMOVAL' }} onChange={onChange} /></>)
    expect(screen.getAllByText('Possui nota fiscal do serviço? *')).toHaveLength(1)
    expect(screen.queryByText('A empresa responsável pelo serviço possui registro no Inmetro? *')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Como funciona a regularização?' })).toBeTruthy()
    expect(screen.getByText('Solicitação de autorização')).toBeTruthy()
    expect(screen.getByText(/Exija as notas fiscais das peças/)).toBeTruthy()
    expect(screen.queryByText('Descrição da modificação *')).toBeNull()
    expect(screen.getAllByText('Observações complementares (opcional)')).toHaveLength(3)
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

  it('renderiza as modalidades restantes pelo mesmo conjunto de campos compartilhados', () => {
    const onChange = vi.fn()
    render(<><AccessibilityFields entry={{ id: '1', code: 'PCD_ADAPTATION' }} onChange={onChange} /><DrivingSchoolFields entry={{ id: '2', code: 'DRIVING_SCHOOL_CONTROLS_INSTALLATION' }} onChange={onChange} /><PassengerCapacityFields entry={{ id: '3', code: 'PASSENGER_CAPACITY_CHANGE' }} onChange={onChange} /><BodyChangeFields entry={{ id: '4', code: 'BODY_CHANGE' }} onChange={onChange} /><ChassisChangeFields entry={{ id: '5', code: 'CHASSIS_LENGTHENING' }} onChange={onChange} /><AxleChangeFields entry={{ id: '6', code: 'AXLE_ADDITION' }} onChange={onChange} /><MotorhomeFields entry={{ id: '7', code: 'MOTORHOME_CONVERSION' }} onChange={onChange} /><LoadDeviceFields entry={{ id: '8', code: 'LOAD_DEVICE_CHANGE' }} onChange={onChange} /><OtherSpeciesFields entry={{ id: '9', code: 'SPECIES_OTHER' }} onChange={onChange} /></>)
    expect(screen.getByText('Finalidade *')).toBeTruthy()
    expect(screen.getByText('Quantidade atual de lugares *')).toBeTruthy()
    expect(screen.getByText('Tipo de veículo *')).toBeTruthy()
    expect(screen.getAllByText('Espécie atual *').length).toBeGreaterThan(0)
    expect(screen.getByText('Carroceria atual *')).toBeTruthy()
    expect(screen.getAllByText('Espécie pretendida *').length).toBeGreaterThan(0)
    expect(screen.getByText('Nova carroceria *')).toBeTruthy()
    expect(screen.getByText('Transição de classificação *')).toBeTruthy()
    expect(screen.getByText('Tipo de dispositivo *')).toBeTruthy()
    expect(screen.getAllByText('Espécie atual *').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Ainda não comprei').length).toBeGreaterThan(0)
  })
})
