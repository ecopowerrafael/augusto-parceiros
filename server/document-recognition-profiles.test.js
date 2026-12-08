import { describe, expect, it } from 'vitest'
import { normalizeDocumentRecognitionProfileInput, profileDomainErrors } from './document-recognition-profiles.js'
import { validateInstalledEngineNumber } from '../shared/document-field-rules.js'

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

  it('preserva a página da região e mantém compatibilidade com regiões legadas', () => {
    const profile = normalizeDocumentRecognitionProfileInput({ name: 'ECV multipágina', documentType: 'ECV_REPORT', regions: [{ ...regions[0], id: 'motor-page-2', fields: ['numeroMotor'], page: 2 }, { ...regions[0], id: 'legacy', fields: ['placa'] }] })
    expect(profile.regions.find((region) => region.id === 'motor-page-2')?.page).toBe(2)
    expect(profile.regions.find((region) => region.id === 'legacy')?.page).toBeUndefined()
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

  it('expõe respostas HTTP específicas para erros de domínio da publicação', () => {
    expect(profileDomainErrors.DOCUMENT_PROFILE_COMPATIBILITY_REQUIRED).toMatchObject({ status: 400 })
    expect(profileDomainErrors.DOCUMENT_PROFILE_NOT_FOUND).toMatchObject({ status: 404 })
    expect(profileDomainErrors.DOCUMENT_PROFILE_DRAFT_REQUIRED).toMatchObject({ status: 409 })
    expect(profileDomainErrors.DOCUMENT_PROFILE_COMPATIBILITY_REQUIRED.message).toContain('critério')
  })

  it('aceita numerações de motor variadas e rejeita texto de observação', () => {
    for (const value of ['ABC123456', 'MTR-00045', 'A/12.3-09', '0000XYZ']) expect(validateInstalledEngineNumber(value).valid).toBe(true)
    expect(validateInstalledEngineNumber('do veículo não confere com os dados da consulta').valid).toBe(false)
    expect(validateInstalledEngineNumber('Número do motor instalado:').valid).toBe(false)
    expect(validateInstalledEngineNumber('').valid).toBe(false)
  })
})
