const RESOLUTION_PDF = 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf'
const ANNEX_PDF = 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022ANEXO.pdf'

const GROUP_B_RECOMMENDATIONS = Object.freeze({
  GNV_INSTALLATION: {
    name: 'Instalação de GNV', legalStatus: 'CONFIRMED', requiresPriorAuthorization: true, requiresCsv: true, requiresEcv: false, requiresManualReview: false, requiresDescription: false,
    officialReferenceUrl: RESOLUTION_PDF,
    guidance: 'Orçamento preliminar com empresa registrada no Inmetro e documentação compatível. CSV e atualização cadastral continuam etapas operacionais; não representa aprovação oficial.',
    categoryCodes: ['AUTOMOBILE', 'PICKUP', 'TRUCK', 'BUS', 'OTHER'],
  },
  GNV_REMOVAL: {
    name: 'Retirada de GNV', legalStatus: 'CONFIRMED', requiresPriorAuthorization: true, requiresCsv: true, requiresEcv: false, requiresManualReview: false, requiresDescription: false,
    officialReferenceUrl: RESOLUTION_PDF,
    guidance: 'Retirada tratada separadamente da instalação. A documentação do serviço, CSV e atualização cadastral permanecem etapas operacionais.',
    categoryCodes: ['AUTOMOBILE', 'PICKUP', 'TRUCK', 'BUS', 'OTHER'],
  },
  FUEL_CHANGE: {
    name: 'Alteração de combustível', legalStatus: 'CONFIRMED', requiresPriorAuthorization: true, requiresCsv: true, requiresEcv: false, requiresManualReview: false, requiresDescription: false,
    officialReferenceUrl: ANNEX_PDF,
    guidance: 'O orçamento preliminar depende do combustível permitido, ausência de troca de motor e documentação compatível. Combinações desconhecidas seguem para análise manual.',
    categoryCodes: ['AUTOMOBILE', 'PICKUP', 'TRUCK', 'BUS', 'OTHER'],
  },
  SECURITY_ARMOR_INSTALLATION: {
    name: 'Instalação de blindagem', legalStatus: 'CONFIRMED', requiresPriorAuthorization: true, requiresCsv: true, requiresEcv: false, requiresManualReview: false, requiresDescription: false,
    officialReferenceUrl: ANNEX_PDF,
    guidance: 'Blindagem exige documentação e inspeção. Alteração estrutural ou informação desconhecida segue para análise manual; não é exigida autorização do Exército como regra automática.',
    categoryCodes: ['AUTOMOBILE', 'PICKUP', 'TRUCK', 'BUS', 'OTHER'],
  },
  SECURITY_ARMOR_REMOVAL: {
    name: 'Retirada de blindagem', legalStatus: 'CONFIRMED', requiresPriorAuthorization: true, requiresCsv: true, requiresEcv: false, requiresManualReview: false, requiresDescription: false,
    officialReferenceUrl: ANNEX_PDF,
    guidance: 'Retirada sem alteração estrutural pode seguir a triagem preliminar com documentação. Divergências cadastrais ou técnicas seguem para análise manual.',
    categoryCodes: ['AUTOMOBILE', 'PICKUP', 'TRUCK', 'BUS', 'OTHER'],
  },
})

export function getModificationReviewRecommendation(code) {
  const recommendation = GROUP_B_RECOMMENDATIONS[String(code || '').toUpperCase()]
  return recommendation ? { code: String(code).toUpperCase(), ...recommendation } : null
}

export function listModificationReviewRecommendations() {
  return Object.entries(GROUP_B_RECOMMENDATIONS).map(([code, recommendation]) => ({ code, ...recommendation }))
}

export const MODIFICATION_REVIEW_FIELDS = Object.freeze([
  'legal_status', 'requires_prior_authorization', 'requires_csv', 'requires_ecv', 'requires_manual_review', 'requires_description', 'official_reference_url', 'guidance', 'vehicle_category_codes',
])
