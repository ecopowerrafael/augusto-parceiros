import { describe, expect, it } from 'vitest'
import { effectiveModificationCompliance, isChargeableModification, requiresModificationManualReview, validateModificationSpecificDetails } from './modification-details.js'

describe('detalhes específicos de modificações', () => {
  it('exige os campos de mudança de cor e composição da descrição', () => {
    expect(validateModificationSpecificDetails({ code: 'COLOR_CHANGE', details: {} }, 0).length).toBe(7)
    expect(validateModificationSpecificDetails({ code: 'COLOR_CHANGE', details: { change_type: 'PAINTING', current_color: 'BLACK', new_color: 'WHITE', predominant_change: 'YES', coverage: 'YES', already_done: 'NO', prior_authorization: 'YES' } }, 0)).toEqual([])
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
})
