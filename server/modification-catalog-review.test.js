import { describe, expect, it } from 'vitest'
import { getModificationReviewRecommendation, listModificationReviewRecommendations } from './modification-catalog-review.js'

describe('homologação administrativa do Grupo B', () => {
  it('expõe recomendações individuais para as cinco modalidades', () => {
    const recommendations = listModificationReviewRecommendations()
    expect(recommendations.map((item) => item.code)).toEqual([
      'GNV_INSTALLATION',
      'GNV_REMOVAL',
      'FUEL_CHANGE',
      'SECURITY_ARMOR_INSTALLATION',
      'SECURITY_ARMOR_REMOVAL',
    ])
    expect(new Set(recommendations.map((item) => item.guidance)).size).toBe(5)
  })

  it('mantém referência normativa e categorias recomendadas sem criar cobrança', () => {
    const recommendation = getModificationReviewRecommendation('GNV_INSTALLATION')
    expect(recommendation?.officialReferenceUrl).toContain('/pt-br/assuntos/')
    expect(recommendation?.officialReferenceUrl).not.toContain('/pt-br/pt-br/')
    expect(recommendation?.categoryCodes).toEqual(['AUTOMOBILE', 'PICKUP', 'TRUCK', 'BUS', 'OTHER'])
    expect(recommendation).not.toHaveProperty('billingItemId')
  })

  it('retorna nulo para modalidade fora do Grupo B', () => {
    expect(getModificationReviewRecommendation('OTHER_MODIFICATION')).toBeNull()
  })
})
