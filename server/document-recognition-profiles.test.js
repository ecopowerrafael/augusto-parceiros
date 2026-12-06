import { describe, expect, it } from 'vitest'
import { normalizeDocumentRecognitionProfileInput } from './document-recognition-profiles.js'

const regions = [{ id: 'plate', label: 'Placa', x: 0.1, y: 0.1, width: 0.2, height: 0.1, fields: ['placa'] }]

describe('perfis de reconhecimento documental', () => {
  it('normaliza regiões e preserva somente configuração, sem dados do documento', () => {
    const profile = normalizeDocumentRecognitionProfileInput({ name: 'CRLV-e padrão', documentType: 'VEHICLE_REGISTRATION', regions, compatibility: { requiredTextPatterns: ['RENAVAM'] } })
    expect(profile.regions).toEqual(regions)
    expect(profile.compatibility).toEqual({ requiredTextPatterns: ['RENAVAM'] })
    expect(JSON.stringify(profile)).not.toContain('CPF')
  })

  it('preserva o payload completo de compatibilidade e regiões compostas', () => {
    const payload = normalizeDocumentRecognitionProfileInput({
      name: 'CNH calibrada',
      documentType: 'OWNER_IDENTIFICATION',
      regions: [{ ...regions[0], id: 'identity', fields: ['rg', 'orgaoExpedidor', 'ufExpedicao'] }],
      compatibility: { requiredTextPatterns: ['NOME', 'CPF', 'RG'] },
      strategy: { pdfPriority: true, ocrFallback: true }
    })
    expect(payload.compatibility.requiredTextPatterns).toEqual(['NOME', 'CPF', 'RG'])
    expect(payload.regions[0].fields).toEqual(['rg', 'orgaoExpedidor', 'ufExpedicao'])
    expect(payload.strategy).toEqual({ pdfPriority: true, ocrFallback: true })
  })

  it('marca como operacional somente o payload com critérios e regiões', () => {
    const profile = normalizeDocumentRecognitionProfileInput({ name: 'CRLV padrão', documentType: 'VEHICLE_REGISTRATION', regions, compatibility: { requiredTextPatterns: ['PLACA', 'RENAVAM'] }, strategy: { defaultForDocumentType: true } })
    expect(profile.compatibility.requiredTextPatterns).toEqual(['PLACA', 'RENAVAM'])
    expect(profile.strategy.defaultForDocumentType).toBe(true)
    expect(profile.regions).toHaveLength(1)
  })

  it('rejeita regiões fora dos limites normalizados', () => {
    expect(() => normalizeDocumentRecognitionProfileInput({ name: 'Inválido', documentType: 'VEHICLE_REGISTRATION', regions: [{ ...regions[0], x: 0.9, width: 0.2 }] })).toThrow('DOCUMENT_PROFILE_REGION_INVALID')
  })
})
