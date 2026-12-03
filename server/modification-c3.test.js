import { describe, expect, it } from 'vitest'
import { evaluateService } from './service-config.js'

const fields = [
  { field_key: 'vehicle_target.category', field_type: 'SINGLE_SELECT' },
  { field_key: 'modifications.additional', field_type: 'REPEATABLE_MODIFICATIONS' },
]
const rules = [{ name: 'análise inicial', priority: 1, expected_result: 'VIABLE', conditions: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, actions: [] }]
const catalog = (code) => [{ code, name: code, status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 }]
const entry = (code, details) => ({ code, details })
const evaluate = (answers, code, billingItems = []) => evaluateService({ fields, rules, billingItems, modificationCatalog: catalog(code), answers: { 'vehicle_target.category': 'AUTOMOBILE', ...answers } })

const performanceDetails = (extra = {}) => ({
  original_power_cv: '100', new_power_cv: '110', engine_replaced: 'NO', parts_invoice: 'YES', service_invoice: 'YES', complementary_description: 'Alteração documentada.', ...extra,
})

describe('Fase 3.20 C.3 — potência, cilindrada e espécies', () => {
  it('rejeita potência e cilindrada como modificações genéricas novas', () => {
    expect(() => evaluate({ 'modifications.additional': [entry('POWER_CHANGE', performanceDetails())] }, 'POWER_CHANGE')).toThrow('INVALID_SIMULATION_INPUT')
    expect(() => evaluate({ 'modifications.additional': [entry('CYLINDER_CHANGE', { original_cylinder: '1600', new_cylinder: '1760' })] }, 'CYLINDER_CHANGE')).toThrow('INVALID_SIMULATION_INPUT')
  })

  it('normaliza cilindrada em litros, vírgula decimal e cm³, sem confiar em percentual enviado', () => {
    const base = { original_cylinder: '1,6', new_cylinder: '1600', engine_replaced: 'NO', parts_invoice: 'YES', service_invoice: 'YES', complementary_description: 'Cilindrada informada manualmente.' }
    expect(() => evaluate({ 'modifications.additional': [entry('CYLINDER_CHANGE', base)] }, 'CYLINDER_CHANGE')).toThrow('INVALID_SIMULATION_INPUT')
  })

  it('avalia potência e cilindrada juntas, cobrando um único item adicional', () => {
    const billing = [{ code: 'ADDITIONAL_MODIFICATION', billing_mode: 'CONDITIONAL', condition_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, default_amount_cents: 30000 }]
    expect(() => evaluateService({ fields, rules, billingItems: billing, modificationCatalog: [...catalog('POWER_CHANGE'), ...catalog('CYLINDER_CHANGE')], answers: { 'vehicle_target.category': 'AUTOMOBILE', 'modifications.additional': [entry('POWER_CHANGE', performanceDetails()), entry('CYLINDER_CHANGE', { original_cylinder: '1600', new_cylinder: '1760' })] } })).toThrow('INVALID_SIMULATION_INPUT')
  })

  it('mantém categorias pesadas em análise manual quando o motor foi substituído, sem aplicar bloqueio automático de 10%', () => {
    expect(() => evaluateService({ fields, rules, modificationCatalog: catalog('POWER_CHANGE'), answers: { 'vehicle_target.category': 'TRUCK', 'modifications.additional': [entry('POWER_CHANGE', performanceDetails({ new_power_cv: '200' }))] } })).toThrow('INVALID_SIMULATION_INPUT')
  })

  it('não cobra alteração de potência/cilindrada quando os valores são iguais', () => {
    const billing = [{ code: 'TRANSFER_FEE', billing_mode: 'REQUIRED', default_amount_cents: 29580 }, { code: 'SERVICE_FEE', billing_mode: 'REQUIRED', default_amount_cents: 16000 }, { code: 'ADDITIONAL_MODIFICATION', billing_mode: 'CONDITIONAL', condition_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, default_amount_cents: 30000 }]
    expect(() => evaluate({ 'modifications.additional': [entry('POWER_CHANGE', performanceDetails({ new_power_cv: '100' }))] }, 'POWER_CHANGE', billing)).toThrow('INVALID_SIMULATION_INPUT')
  })

  it('encaminha coleção jovem, sem certificado ou modificada não regularizada para análise manual', () => {
    const year = new Date().getFullYear()
    const valid = { manufacture_year: String(year - 31), condition: 'ORIGINAL', has_certificate: 'YES' }
    expect(evaluate({ 'modifications.additional': [entry('SPECIES_COLLECTION', valid)] }, 'SPECIES_COLLECTION').viability).toBe('VIABLE')
    expect(evaluate({ 'modifications.additional': [entry('SPECIES_COLLECTION', { ...valid, manufacture_year: String(year - 30) })] }, 'SPECIES_COLLECTION').viability).toBe('MANUAL_REVIEW')
    expect(evaluate({ 'modifications.additional': [entry('SPECIES_COLLECTION', { ...valid, has_certificate: 'NO' })] }, 'SPECIES_COLLECTION').viability).toBe('MANUAL_REVIEW')
  })

  it('exige ciência das restrições para competição e mantém sempre análise especializada', () => {
    const details = { competition_modality: 'Pista', competition_description: 'Preparação para competição.', competition_acknowledgement: false }
    expect(() => evaluate({ 'modifications.additional': [entry('SPECIES_COMPETITION', details)] }, 'SPECIES_COMPETITION')).toThrow('INVALID_SIMULATION_INPUT')
    expect(evaluate({ 'modifications.additional': [entry('SPECIES_COMPETITION', { ...details, competition_acknowledgement: true })] }, 'SPECIES_COMPETITION').viability).toBe('MANUAL_REVIEW')
  })
})
