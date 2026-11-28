import { describe, expect, it } from 'vitest'
import { effectiveModificationCompliance, isChargeableModification, requiresModificationManualReview, validateModificationSpecificDetails } from './modification-details.js'

describe('detalhes específicos de modificações', () => {
  it('exige os campos de mudança de cor e composição da descrição', () => {
    expect(validateModificationSpecificDetails({ code: 'COLOR_CHANGE', details: {} }, 0).length).toBe(4)
    expect(validateModificationSpecificDetails({ code: 'COLOR_CHANGE', details: { change_type: 'PAINTING', new_color: 'Preto', coverage: 'YES', already_done: 'NO' } }, 0)).toEqual([])
  })

  it('encaminha cobertura desconhecida e não seleciona cobrança para até 50%', () => {
    const unknown = { code: 'COLOR_CHANGE', details: { coverage: 'UNKNOWN' } }
    const below = { code: 'COLOR_CHANGE', details: { coverage: 'NO' } }
    expect(requiresModificationManualReview(unknown)).toBe(true)
    expect(isChargeableModification(below)).toBe(false)
  })

  it('considera o checklist de rodas favorável somente com contato semanticamente negativo', () => {
    const favorable = { code: 'WHEELS_TIRES', compliance: 'UNKNOWN', details: { compliance: 'UNKNOWN', fender_check: 'YES', contact_check: 'NO_CONTACT', diameter_check: 'YES' } }
    const contact = { ...favorable, details: { ...favorable.details, contact_check: 'CONTACT_PRESENT' } }
    expect(effectiveModificationCompliance(favorable)).toBe('YES')
    expect(requiresModificationManualReview(favorable)).toBe(false)
    expect(requiresModificationManualReview(contact)).toBe(true)
  })
})
