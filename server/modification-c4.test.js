import { describe, expect, it } from 'vitest'
import { evaluateModifications } from './modifications-flow.js'
import { validateModificationSpecificDetails } from './modification-details.js'

const catalog = (code) => [{ code, name: code, status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 }]
const base = { 'vehicle_target.plate': 'ABC1D23', 'vehicle_target.category': 'AUTOMOBILE', 'vehicle_target.state': 'SP' }
const evaluate = (code, details, extra = {}) => evaluateModifications({ answers: { ...base, 'modifications.additional': [{ code, details, category: 'MOTORCYCLE' }], ...extra }, billingItems: [{ code: 'ADDITIONAL_MODIFICATION', billing_mode: 'CONDITIONAL', default_amount_cents: 30000, quantity_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, condition_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, include_in_total: 1 }], modificationCatalog: catalog(code) })

describe('Fase 3.20 C.4 — formulários de modificações', () => {
  it('valida PCD sem perguntar a deficiência e encaminha alterações estruturais ou de segurança', () => {
    const details = { purpose: 'DRIVING', change_type: 'INSTALLATION', structural_change: 'NO', safety_components_change: 'NO', parts_invoice: 'YES', service_invoice: 'YES', complementary_description: 'Comando manual.' }
    expect(validateModificationSpecificDetails({ code: 'PCD_ADAPTATION', details }, 0)).toEqual([])
    expect(evaluate('PCD_ADAPTATION', { ...details, structural_change: 'YES' }).viability).toBe('MANUAL_REVIEW')
  })

  it('distingue instalação e retirada de comandos de autoescola', () => {
    const details = { parts_invoice: 'NOT_PURCHASED', service_invoice: 'NOT_PERFORMED', complementary_description: 'Retirada registrada.' }
    expect(validateModificationSpecificDetails({ code: 'DRIVING_SCHOOL_CONTROLS_REMOVAL', details }, 0)).toEqual([])
    expect(evaluate('DRIVING_SCHOOL_CONTROLS_REMOVAL', details).viability).toBe('MANUAL_REVIEW')
    expect(validateModificationSpecificDetails({ code: 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', details }, 0)).toEqual([])
    expect(() => evaluateModifications({ answers: { ...base, 'modifications.additional': [{ code: 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', details }, { code: 'DRIVING_SCHOOL_CONTROLS_REMOVAL', details }] }, billingItems: [], modificationCatalog: [...catalog('DRIVING_SCHOOL_CONTROLS_INSTALLATION'), ...catalog('DRIVING_SCHOOL_CONTROLS_REMOVAL')] })).toThrow('INVALID_SIMULATION_INPUT')
  })

  it('valida lotação inteira e não presume que bancos regularizem o aumento', () => {
    const details = { current_seats: '5', new_seats: '7', interior_rearrangement: 'YES', safety_belts_change: 'YES', parts_invoice: 'YES', service_invoice: 'YES', complementary_description: 'Rearranjo interno.' }
    expect(validateModificationSpecificDetails({ code: 'PASSENGER_CAPACITY_CHANGE', details }, 0)).toEqual([])
    expect(evaluate('PASSENGER_CAPACITY_CHANGE', details).viability).toBe('MANUAL_REVIEW')
    expect(validateModificationSpecificDetails({ code: 'PASSENGER_CAPACITY_CHANGE', details: { ...details, new_seats: '0' } }, 0).some((issue) => issue.code === 'SEATS_NEW_INVALID')).toBe(true)
  })

  it('preserva detalhes de carroceria e separa data do equipamento do ano do veículo', () => {
    const details = { vehicle_type: 'UTILITY', current_species: 'MIXED', current_body_type: 'PICKUP', intended_species: 'CARGO', new_body_type: 'TRUCK_BODY', body_transition_code: 'UTILITY_TO_CARGO', body_condition: 'USED', body_manufacture_date: '2002-05-07', body_invoice: 'YES', service_invoice: 'YES', homologation_document: 'UNKNOWN', complementary_description: 'Substituição da carroceria.' }
    expect(validateModificationSpecificDetails({ code: 'BODY_CHANGE', details }, 0)).toEqual([])
    expect(evaluate('BODY_CHANGE', details).viability).toBe('MANUAL_REVIEW')
  })

  it('mantém chassi monobloco e medidas desconhecidas como análise especializada', () => {
    const details = { construction_type: 'UNIBODY', materials_invoice: 'NOT_PURCHASED', service_invoice: 'NOT_PERFORMED', complementary_description: 'Medidas ainda serão levantadas.' }
    expect(validateModificationSpecificDetails({ code: 'CHASSIS_LENGTHENING', details }, 0)).toEqual([])
    expect(evaluate('CHASSIS_LENGTHENING', details).viability).toBe('MANUAL_REVIEW')
  })

  it('não aprova eixo usado e valida os campos de inclusão de eixo', () => {
    const details = { current_axles: '2', new_axles: '3', axle_condition: 'USED', axle_type: 'CONVENTIONAL', axle_invoice: 'YES', service_invoice: 'YES', complementary_description: 'Inclusão para análise técnica.' }
    expect(validateModificationSpecificDetails({ code: 'AXLE_ADDITION', details }, 0)).toEqual([])
    expect(evaluate('AXLE_ADDITION', details).viability).toBe('MANUAL_REVIEW')
  })

  it('mantém motorcasa, dispositivo de carga e espécie desconhecida fora da aprovação automática', () => {
    const motorhome = { specialized_company: 'YES', cat_document: 'UNKNOWN', equipment_invoice: 'YES', service_invoice: 'YES', complementary_description: 'Transformação integral.' }
    const load = { device_type: 'BOX', within_limits: 'UNKNOWN', device_invoice: 'YES', service_invoice: 'YES', complementary_description: 'Baú para motofrete.' }
    const species = { current_species: 'Especial', new_species: 'Coleção', complementary_description: 'Alteração de espécie.' }
    expect(evaluate('MOTORHOME_CONVERSION', motorhome).viability).toBe('MANUAL_REVIEW')
    expect(evaluate('LOAD_DEVICE_CHANGE', load, { 'vehicle_target.category': 'AUTOMOBILE' }).viability).toBe('MANUAL_REVIEW')
    expect(evaluate('SPECIES_OTHER', species).viability).toBe('MANUAL_REVIEW')
  })

  it('usa a categoria validada do veículo, ignora categoria arbitrária da entrada e limpa itens comerciais em análise manual', () => {
    const power = { original_power_cv: '100', new_power_cv: '105', engine_replaced: 'NO', parts_invoice: 'YES', service_invoice: 'YES', complementary_description: 'Alteração informada.' }
    const result = evaluate('POWER_CHANGE', power)
    expect(result.viability).toBe('VIABLE')
    const manual = evaluate('POWER_CHANGE', { ...power, new_power_cv: '120' })
    expect(manual.viability).toBe('MANUAL_REVIEW')
    expect(manual.commercial_available).toBe(false)
    expect(manual.total_cents).toBeNull()
    expect(manual.items).toEqual([])
    expect(manual.display_items).toEqual([])
  })
})
