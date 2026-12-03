import { describe, expect, it } from 'vitest'
import { evaluateService } from './service-config.js'
import { effectiveModificationCompliance } from './modification-details.js'

const fields = [{ field_key: 'vehicle_target.category', field_type: 'SINGLE_SELECT' }, { field_key: 'modifications.additional', field_type: 'REPEATABLE_MODIFICATIONS' }]
const rules = [{ name: 'análise inicial', priority: 1, expected_result: 'VIABLE', conditions: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, actions: [] }]
const catalog = (code) => [{ code, name: code, status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 }]
const entry = (code, details, description = '') => ({ code, details, description })
const evaluate = (answers, code, billingItems = []) => evaluateService({ fields, rules, billingItems, modificationCatalog: catalog(code), answers: { 'vehicle_target.category': 'AUTOMOBILE', ...answers } })

describe('Fase 3.20 C.2 — detalhes de modificações', () => {
  it('valida GNV instalado, diferencia retirada e bloqueia instalação em motocicleta', () => {
    const details = { service_invoice: 'YES', inmetro_registration: 'YES', components_invoice: 'YES', complementary_description: 'Kit instalado após revisão.' }
    expect(evaluate({ 'modifications.additional': [entry('GNV_INSTALLATION', details)] }, 'GNV_INSTALLATION').viability).toBe('VIABLE')
    expect(evaluate({ 'modifications.additional': [entry('GNV_REMOVAL', { service_invoice: 'NOT_PERFORMED' })], 'vehicle_target.category': 'MOTORCYCLE' }, 'GNV_REMOVAL').viability).toBe('VIABLE')
    expect(() => evaluate({ 'modifications.additional': [entry('GNV_INSTALLATION', details)], 'vehicle_target.category': 'MOTORCYCLE' }, 'GNV_INSTALLATION')).toThrow('INVALID_SIMULATION_INPUT')
    expect(() => evaluate({ 'modifications.additional': [entry('GNV_INSTALLATION', { ...details, service_invoice: 'NO' })] }, 'GNV_INSTALLATION')).not.toThrow()
  })

  it('não exige registro do Inmetro nem nota de componentes para retirada de GNV', () => {
    expect(evaluate({ 'modifications.additional': [entry('GNV_REMOVAL', { service_invoice: 'YES' })] }, 'GNV_REMOVAL').viability).toBe('VIABLE')
  })

  it('valida combustível, declaração substitutiva e encaminha diesel ou motor substituído', () => {
    const base = { current_fuel: 'GASOLINE', new_fuel: 'ETHANOL', engine_replaced: 'NO', service_invoice: 'NO', responsible_declaration: 'YES', parts_invoice: 'YES', complementary_description: 'Conversão documentada.' }
    expect(evaluate({ 'modifications.additional': [entry('FUEL_CHANGE', base)] }, 'FUEL_CHANGE').viability).toBe('VIABLE')
    expect(() => evaluate({ 'modifications.additional': [entry('FUEL_CHANGE', { ...base, new_fuel: 'GASOLINE' })] }, 'FUEL_CHANGE')).toThrow('INVALID_SIMULATION_INPUT')
    expect(evaluate({ 'modifications.additional': [entry('FUEL_CHANGE', { ...base, new_fuel: 'DIESEL' })] }, 'FUEL_CHANGE').viability).toBe('MANUAL_REVIEW')
    expect(evaluate({ 'modifications.additional': [entry('FUEL_CHANGE', { ...base, engine_replaced: 'YES' })] }, 'FUEL_CHANGE').viability).toBe('MANUAL_REVIEW')
  })

  it('encaminha blindagem estrutural e aceita retirada sem alteração estrutural como análise inicial', () => {
    const base = { service_invoice: 'YES', materials_invoice: 'YES', structural_change: 'NO', complementary_description: 'Retirada sem alteração estrutural.' }
    expect(evaluate({ 'modifications.additional': [entry('SECURITY_ARMOR_REMOVAL', base)] }, 'SECURITY_ARMOR_REMOVAL').viability).toBe('VIABLE')
    expect(evaluate({ 'modifications.additional': [entry('SECURITY_ARMOR_REMOVAL', { service_invoice: 'YES', structural_change: 'NO' })] }, 'SECURITY_ARMOR_REMOVAL').viability).toBe('VIABLE')
    expect(evaluate({ 'modifications.additional': [entry('SECURITY_ARMOR_INSTALLATION', { ...base, structural_change: 'YES', complementary_description: 'Instalação com alteração estrutural.' })] }, 'SECURITY_ARMOR_INSTALLATION').viability).toBe('MANUAL_REVIEW')
    expect(() => evaluate({ 'modifications.additional': [entry('SECURITY_ARMOR_INSTALLATION', base), entry('SECURITY_ARMOR_REMOVAL', base)] }, 'SECURITY_ARMOR_INSTALLATION')).toThrow('INVALID_SIMULATION_INPUT')
  })

  it('reconstrói a descrição de cor, preserva status jurídico e não cobra item único até 50%', () => {
    const color = { change_type: 'PAINTING', current_color: 'BLACK', new_color: 'WHITE', predominant_change: 'YES', coverage: 'YES', already_done: 'NO', prior_authorization: 'YES' }
    const result = evaluate({ 'modifications.additional': [entry('COLOR_CHANGE', color, 'texto manipulado')] }, 'COLOR_CHANGE')
    expect(result.values['modifications.additional'][0].description).toBe('Pintura — Branco')
    expect(evaluate({ 'modifications.additional': [entry('COLOR_CHANGE', { ...color, coverage: 'NO' })] }, 'COLOR_CHANGE', [{ code: 'TRANSFER_FEE', billing_mode: 'REQUIRED', default_amount_cents: 29580 }, { code: 'SERVICE_FEE', billing_mode: 'REQUIRED', default_amount_cents: 16000 }]).total_cents).toBe(0)
    expect(evaluateService({ fields, rules, modificationCatalog: [{ ...catalog('COLOR_CHANGE')[0], legal_status: 'A_CONFIRMAR' }], answers: { 'modifications.additional': [entry('COLOR_CHANGE', color)] } }).viability).toBe('MANUAL_REVIEW')
  })

  it('não permite conformidade genérica favorável sobrepor checklist de rodas desfavorável', () => {
    expect(effectiveModificationCompliance({ code: 'WHEELS_TIRES', compliance: 'YES', details: { compliance: 'YES', fender_check: 'YES', contact_check: 'CONTACT_PRESENT', diameter_check: 'YES' } })).toBe('NO')
  })
})
