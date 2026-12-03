import { describe, expect, it } from 'vitest'
import { buildModificationDescription, effectiveModificationCompliance, isChargeableModification, requiresModificationManualReview, validateModificationSpecificDetails } from './modification-details.js'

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
})
