import { describe, expect, it } from 'vitest'
import { BODY_CHANGE_OPTIONS, MODIFICATION_RULE_CODES, MODIFICATION_RULE_CATALOG, assessModificationRule, calculateWheelDiameterDifference, isAllowedBodyTransition, parseTireMeasure, validateModificationSpecificDetails } from './modification-details.js'

describe('motor de regras de Outras Modificações 0.10.11', () => {
  it('mantém as 24 modalidades cobertas por metadados oficiais', () => {
    expect(MODIFICATION_RULE_CODES).toHaveLength(24)
    for (const code of MODIFICATION_RULE_CODES) {
      expect(MODIFICATION_RULE_CATALOG[code]).toMatchObject({ mode: expect.any(String), source: expect.any(String) })
    }
  })

  it('classifica caminhos documentados sem transformar o catálogo em aprovação jurídica', () => {
    const automatic = [
      ['COLOR_CHANGE', { change_type: 'PAINTING', current_color: 'BLACK', new_color: 'WHITE', predominant_change: 'YES', coverage: 'YES', already_done: 'NO', prior_authorization: 'YES' }],
      ['WRAPPING', { change_type: 'WRAPPING', current_color: 'BLACK', new_color: 'WHITE', coverage: 'YES', already_done: 'YES' }],
      ['WHEELS_TIRES', { compliance: 'YES', original_width_mm: 205, original_aspect_ratio: 55, original_rim_inches: 16, intended_width_mm: 205, intended_aspect_ratio: 55, intended_rim_inches: 16, fender_check: 'YES', contact_check: 'NO_CONTACT', exception_scope: 'NONE' }],
      ['GNV_INSTALLATION', { service_invoice: 'YES', components_invoice: 'YES', inmetro_registration: 'YES' }],
      ['GNV_REMOVAL', { service_invoice: 'NOT_PERFORMED', inmetro_registration: 'YES' }],
      ['FUEL_CHANGE', { current_fuel: 'GASOLINE', new_fuel: 'ETHANOL', engine_replaced: 'NO', service_invoice: 'YES', parts_invoice: 'YES' }],
      ['SECURITY_ARMOR_INSTALLATION', { structural_change: 'NO', service_invoice: 'YES', materials_invoice: 'YES' }],
      ['SECURITY_ARMOR_REMOVAL', { structural_change: 'NO', service_invoice: 'YES' }],
      ['POWER_CHANGE', { original_power_cv: '100', new_power_cv: '110', engine_replaced: 'NO', parts_invoice: 'YES', service_invoice: 'YES' }],
      ['CYLINDER_CHANGE', { original_cylinder: '1000', new_cylinder: '1100', engine_replaced: 'NO', parts_invoice: 'YES', service_invoice: 'YES' }],
      ['SPECIES_COLLECTION', { manufacture_year: String(new Date().getFullYear() - 31), condition: 'ORIGINAL', has_certificate: 'YES' }],
      ['PCD_ADAPTATION', { structural_change: 'NO', safety_components_change: 'NO', parts_invoice: 'YES', service_invoice: 'YES' }],
      ['PASSENGER_CAPACITY_CHANGE', { current_seats: 7, new_seats: 5, interior_rearrangement: 'NO', safety_belts_change: 'NO', parts_invoice: 'YES', service_invoice: 'YES' }],
      ['BODY_CHANGE', { vehicle_type: 'UTILITY', current_species: 'MIXED', current_body_type: 'PICKUP', intended_species: 'CARGO', new_body_type: 'TRUCK_BODY', body_transition_code: 'UTILITY_TO_CARGO', homologation_document: 'YES', body_invoice: 'YES', service_invoice: 'YES' }],
      ['LOAD_DEVICE_CHANGE', { device_type: 'BOX', within_limits: 'YES', device_invoice: 'YES', service_invoice: 'YES' }],
    ]
    for (const [code, details] of automatic) expect(assessModificationRule({ code, details }, 'AUTOMOBILE').manualReview).toBe(false)
  })

  it('mantém modalidades ambíguas, negativas e de homologação em análise manual', () => {
    const manual = [
      'SPECIES_COMPETITION', 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', 'DRIVING_SCHOOL_CONTROLS_REMOVAL',
      'CHASSIS_LENGTHENING', 'CHASSIS_SHORTENING', 'AXLE_ADDITION', 'MOTORHOME_CONVERSION', 'SPECIES_OTHER', 'OTHER_MODIFICATION',
    ]
    for (const code of manual) expect(assessModificationRule({ code, details: {} }, 'AUTOMOBILE').manualReview).toBe(true)
    expect(assessModificationRule({ code: 'POWER_CHANGE', details: { original_power_cv: '100', new_power_cv: '130', engine_replaced: 'NO', parts_invoice: 'YES', service_invoice: 'YES' } }, 'AUTOMOBILE').manualReview).toBe(true)
    expect(assessModificationRule({ code: 'WHEELS_TIRES', details: { compliance: 'NO' } }, 'AUTOMOBILE').manualReview).toBe(true)
  })

  it('calcula rodas e pneus sem depender de uma declaração isolada', () => {
    const details = { original_width_mm: 205, original_aspect_ratio: 55, original_rim_inches: 16, intended_width_mm: 205, intended_aspect_ratio: 55, intended_rim_inches: 16, fender_check: 'YES', contact_check: 'NO_CONTACT', exception_scope: 'NONE', compliance: 'YES' }
    expect(calculateWheelDiameterDifference(details).percentage).toBe(0)
    expect(assessModificationRule({ code: 'WHEELS_TIRES', details }, 'AUTOMOBILE').manualReview).toBe(false)
    expect(assessModificationRule({ code: 'WHEELS_TIRES', details: { ...details, intended_width_mm: 255 } }, 'AUTOMOBILE').manualReview).toBe(true)
  })

  it('aplica divulgação progressiva para rodas e aceita medidas usuais', () => {
    expect(parseTireMeasure('185/70/14')).toEqual({ widthMm: 185, aspectRatio: 70, rimInches: 14 })
    expect(parseTireMeasure('185/70R14')).toEqual({ widthMm: 185, aspectRatio: 70, rimInches: 14 })
    expect(assessModificationRule({ code: 'WHEELS_TIRES', compliance: 'YES', details: { compliance: 'YES' } }, 'AUTOMOBILE').manualReview).toBe(false)
    expect(assessModificationRule({ code: 'WHEELS_TIRES', compliance: 'NO', details: { compliance: 'NO' } }, 'AUTOMOBILE').manualReview).toBe(true)
    expect(validateModificationSpecificDetails({ code: 'WHEELS_TIRES', details: { compliance: 'UNKNOWN' } }, 0)).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'WHEELS_MEASURE_REQUIRED' })]))
  })

  it('avalia os três caminhos de conformidade sem promover incompatibilidades', () => {
    const favorableUnknown = {
      compliance: 'UNKNOWN',
      original_tire_measure: '185/70 R14',
      intended_tire_measure: '185/70R14',
      fender_check: 'YES',
      contact_check: 'NO_CONTACT',
    }
    expect(assessModificationRule({ code: 'WHEELS_TIRES', details: { compliance: 'YES' } }, 'AUTOMOBILE').manualReview).toBe(false)
    expect(assessModificationRule({ code: 'WHEELS_TIRES', details: { compliance: 'NO' } }, 'AUTOMOBILE').manualReview).toBe(true)
    expect(assessModificationRule({ code: 'WHEELS_TIRES', details: favorableUnknown }, 'AUTOMOBILE').manualReview).toBe(false)
    expect(assessModificationRule({ code: 'WHEELS_TIRES', details: { ...favorableUnknown, intended_tire_measure: '255/55 R14' } }, 'AUTOMOBILE').manualReview).toBe(true)
    expect(assessModificationRule({ code: 'WHEELS_TIRES', details: { ...favorableUnknown, contact_check: 'CONTACT_PRESENT' } }, 'AUTOMOBILE').manualReview).toBe(true)
    expect(assessModificationRule({ code: 'WHEELS_TIRES', details: { ...favorableUnknown, fender_check: 'NO' } }, 'AUTOMOBILE').manualReview).toBe(true)
    expect(assessModificationRule({ code: 'WHEELS_TIRES', details: { ...favorableUnknown, intended_tire_measure: 'medida inválida' } }, 'AUTOMOBILE').manualReview).toBe(true)
  })

  it('não aceita transição de carroceria arbitrária ou OTHER no caminho automático', () => {
    expect(BODY_CHANGE_OPTIONS.body).toContain('OTHER')
    const valid = { vehicle_type: 'UTILITY', current_species: 'MIXED', current_body_type: 'PICKUP', intended_species: 'CARGO', new_body_type: 'TRUCK_BODY', body_transition_code: 'UTILITY_TO_CARGO', homologation_document: 'YES', body_invoice: 'YES', service_invoice: 'YES' }
    expect(isAllowedBodyTransition(valid)).toBe(true)
    expect(isAllowedBodyTransition({ ...valid, new_body_type: 'SEDAN' })).toBe(false)
    expect(isAllowedBodyTransition({ ...valid, body_transition_code: 'OTHER' })).toBe(false)
    expect(validateModificationSpecificDetails({ code: 'BODY_CHANGE', details: { ...valid, new_body_type: 'ARBITRARY' } }, 0).some((issue) => issue.code === 'BODY_NEW_BODY_REQUIRED')).toBe(true)
    expect(assessModificationRule({ code: 'BODY_CHANGE', details: { ...valid, body_transition_code: 'OTHER' } }, 'AUTOMOBILE').manualReview).toBe(true)
  })
})
