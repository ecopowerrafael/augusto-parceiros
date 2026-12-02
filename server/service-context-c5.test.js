import { describe, expect, it } from 'vitest'
import { evaluateService } from './service-config.js'
import { evaluateModifications } from './modifications-flow.js'
import { evaluateSuspension } from './suspension-flow.js'

const fields = [
  { field_key: 'vehicle_target.category', field_type: 'SINGLE_SELECT' },
  { field_key: 'vehicle_target.state', field_type: 'SINGLE_SELECT' },
  { field_key: 'modifications.additional', field_type: 'REPEATABLE_MODIFICATIONS' },
]
const wheel = { code: 'WHEELS_TIRES', name: 'Rodas e pneus', status: 'ACTIVE', legal_status: 'CONFIRMED' }
const engine = { code: 'ENGINE_REGISTRATION', name: 'Cadastro de motor', status: 'ACTIVE', legal_status: 'CONFIRMED' }
const wheelEntry = { id: 'wheel-1', code: 'WHEELS_TIRES', description: 'Rodas e pneus', details: { compliance: 'YES', original_width_mm: 205, original_aspect_ratio: 55, original_rim_inches: 16, intended_width_mm: 205, intended_aspect_ratio: 55, intended_rim_inches: 16, fender_check: 'YES', contact_check: 'NO_CONTACT', exception_scope: 'NONE' } }
const baseAnswers = { 'vehicle_target.plate': 'ABC1D23', 'vehicle_target.category': 'AUTOMOBILE', 'vehicle_target.state': 'SP', 'modifications.additional': [wheelEntry] }

describe('contextos comerciais da Fase 3.20 C.5', () => {
  it('aceita rodas e pneus no serviço independente sem exigir suspensão', () => {
    const result = evaluateModifications({ answers: baseAnswers, billingItems: [], modificationCatalog: [wheel] })
    expect(result.viability).toBe('VIABLE')
    expect(result.commercial_available).toBe(false)
    expect(result.commercial_configuration_status).toBe('MISSING')
  })

  it('mantém rodas e pneus na seção própria da suspensão', () => {
    expect(() => evaluateSuspension({ answers: { ...baseAnswers, 'suspension.compliance': 'YES', 'wheels.include': 'NO', 'modifications.include': 'YES' }, modificationCatalog: [wheel] })).toThrow('INVALID_SIMULATION_INPUT')
  })

  it('não permite cadastro de motor como modificação genérica', () => {
    expect(() => evaluateModifications({ answers: { ...baseAnswers, 'modifications.additional': [{ id: 'engine-1', code: engine.code, description: 'Motor' }] }, modificationCatalog: [engine] })).toThrow('INVALID_SIMULATION_INPUT')
  })

  it('não aceita rodas no contexto genérico do construtor', () => {
    expect(() => evaluateService({ fields, answers: baseAnswers, modificationCatalog: [wheel] })).toThrow('INVALID_SIMULATION_INPUT')
  })
})
