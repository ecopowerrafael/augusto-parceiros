import { describe, expect, it } from 'vitest'
import { assessModificationRule, buildModificationDescription, effectiveModificationCompliance, isChargeableModification, requiresModificationManualReview, validateModificationSpecificDetails } from './modification-details.js'

describe('detalhes específicos de modificações', () => {
  it('exige os campos comerciais de cor, sem exigir autorização ou pré-existência', () => {
    expect(validateModificationSpecificDetails({ code: 'COLOR_CHANGE', details: {} }, 0).length).toBe(4)
    expect(validateModificationSpecificDetails({ code: 'COLOR_CHANGE', details: { change_type: 'PAINTING', current_color: 'branco perolizado', new_color: 'amarelo', coverage: 'YES', already_done: 'YES', prior_authorization: 'NO' } }, 0)).toEqual([])
  })

  it('permite mudança de cor já realizada e sem autorização prévia quando os requisitos técnicos estão completos', () => {
    const entry = { code: 'COLOR_CHANGE', details: { change_type: 'PAINTING', current_color: 'branco perolizado', new_color: 'amarelo', coverage: 'YES', already_done: 'YES', prior_authorization: 'NO' } }
    expect(requiresModificationManualReview(entry)).toBe(false)
  })

  it('encaminha cobertura desconhecida e não seleciona cobrança para até 50%', () => {
    const unknown = { code: 'COLOR_CHANGE', details: { coverage: 'UNKNOWN' } }
    const below = { code: 'COLOR_CHANGE', details: { coverage: 'NO' } }
    expect(requiresModificationManualReview(unknown)).toBe(true)
    expect(isChargeableModification(below)).toBe(false)
  })

  it('considera o checklist de rodas favorável somente com contato semanticamente negativo', () => {
    const favorable = { code: 'WHEELS_TIRES', compliance: 'YES', details: { compliance: 'YES', original_width_mm: 205, original_aspect_ratio: 55, original_rim_inches: 16, intended_width_mm: 205, intended_aspect_ratio: 55, intended_rim_inches: 16, fender_check: 'YES', contact_check: 'NO_CONTACT', exception_scope: 'NONE' } }
    const contact = { ...favorable, details: { ...favorable.details, contact_check: 'CONTACT_PRESENT' } }
    expect(effectiveModificationCompliance(favorable)).toBe('YES')
    expect(requiresModificationManualReview(favorable)).toBe(false)
    expect(requiresModificationManualReview(contact)).toBe(true)
  })

  it('gera descrição comercial de rodas e pneus sem exigir texto manual', () => {
    const description = buildModificationDescription('WHEELS_TIRES', { original_tire_measure: '185/70 R14', intended_tire_measure: '205/55 R16', fender_check: 'YES', contact_check: 'NO_CONTACT' })
    expect(description).toContain('Regularização de rodas e pneus')
    expect(description).toContain('185/70 R14 para 205/55 R16')
    expect(description).toContain('sem contato com componentes')
  })

  it('não exige documentos futuros para GNV e mantém a restrição técnica de motocicletas', () => {
    expect(requiresModificationManualReview({ code: 'GNV_INSTALLATION', details: {} }, 'AUTOMOBILE')).toBe(false)
    expect(requiresModificationManualReview({ code: 'GNV_REMOVAL', details: {} }, 'AUTOMOBILE')).toBe(false)
    expect(requiresModificationManualReview({ code: 'GNV_INSTALLATION', details: {} }, 'MOTORCYCLE')).toBe(true)
  })

  it('diferencia combustível com motor cadastrado do encaminhamento ao cadastro', () => {
    const registered = assessModificationRule({ code: 'FUEL_CHANGE', details: { current_fuel: 'GASOLINE', new_fuel: 'ETHANOL', engine_replaced: 'YES', engine_registered: 'YES' } }, 'AUTOMOBILE')
    const missing = assessModificationRule({ code: 'FUEL_CHANGE', details: { current_fuel: 'GASOLINE', new_fuel: 'ETHANOL', engine_replaced: 'YES', engine_registered: 'NO' } }, 'AUTOMOBILE')
    expect(registered.manualReview).toBe(false)
    expect(missing.redirect_to).toBe('/orcamento/cadastro-de-motor')
    expect(missing.redirect_code).toBe('ENGINE_REGISTRATION_REQUIRED')
  })

  it('traduz códigos internos de combustível nas descrições comerciais', () => {
    expect(buildModificationDescription('FUEL_CHANGE', { current_fuel: 'GASOLINE', new_fuel: 'ETHANOL' })).toContain('Gasolina para Etanol')
  })

  it('avalia lotação estruturada sem exigir descrição e separa aumentos especiais', () => {
    const reduction = { code: 'PASSENGER_CAPACITY_CHANGE', details: { current_seats: 12, new_seats: 10, seat_count_includes_driver: 'YES', purpose: 'REGULAR', interior_rearrangement: 'NO', safety_belts_change: 'NO' } }
    const increase = { code: 'PASSENGER_CAPACITY_CHANGE', details: { current_seats: 5, new_seats: 8, seat_count_includes_driver: 'YES', purpose: 'REGULAR', interior_rearrangement: 'NO', safety_belts_change: 'NO' } }
    const school = { ...increase, details: { ...increase.details, purpose: 'SCHOOL' } }
    expect(validateModificationSpecificDetails(reduction, 0)).toEqual([])
    expect(requiresModificationManualReview(reduction, 'AUTOMOBILE')).toBe(false)
    expect(requiresModificationManualReview(increase, 'AUTOMOBILE')).toBe(false)
    expect(requiresModificationManualReview(school, 'AUTOMOBILE')).toBe(true)
  })

  it('descreve e avalia dispositivo de carga conforme finalidade, sem rotular tudo como Motofrete', () => {
    const entry = { code: 'LOAD_DEVICE_CHANGE', details: { device_type: 'BOX', purpose: 'PICKUP_CARGO', within_limits: 'YES' } }
    expect(validateModificationSpecificDetails(entry, 0)).toEqual([])
    expect(requiresModificationManualReview(entry, 'PICKUP')).toBe(false)
    expect(buildModificationDescription(entry.code, entry.details)).toContain('Baú')
    expect(buildModificationDescription(entry.code, entry.details)).not.toContain('Motofrete')
  })
})
