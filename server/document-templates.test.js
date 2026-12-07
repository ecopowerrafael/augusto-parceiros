import { describe, expect, it } from 'vitest'
import { normalizeDocumentTemplateInput } from './document-templates.js'
import { INITIAL_POWER_OF_ATTORNEY_CODE, INITIAL_POWER_OF_ATTORNEY_CONTENT, INITIAL_POWER_OF_ATTORNEY_REQUIRED_FIELDS, INITIAL_POWER_OF_ATTORNEY_SERVICE_CODES } from './power-of-attorney-template.js'

describe('modelos documentais administrativos', () => {
  it('aceita somente variáveis explicitamente permitidas', () => {
    const template = normalizeDocumentTemplateInput({
      name: 'Procuração padrão',
      documentType: 'POWER_OF_ATTORNEY',
      contentText: 'Outorgante: {{requerente.nome}}\nPlaca: {{veiculo.placa}}'
    })
    expect(template.variables).toEqual(['requerente.nome', 'veiculo.placa'])
    expect(template.status).toBe('DRAFT')
  })

  it('rejeita expressões e variáveis não permitidas', () => {
    expect(() => normalizeDocumentTemplateInput({
      name: 'Modelo inseguro',
      documentType: 'OTHER',
      contentText: '{{process.env.SECRET}}'
    })).toThrow('DOCUMENT_TEMPLATE_VARIABLE_INVALID')
  })

  it('mantém o contrato do modelo inicial sem exigir dados opcionais do outorgante', () => {
    const template = normalizeDocumentTemplateInput({
      code: INITIAL_POWER_OF_ATTORNEY_CODE,
      name: 'Procuração para regularização veicular',
      documentType: 'POWER_OF_ATTORNEY',
      serviceCodes: INITIAL_POWER_OF_ATTORNEY_SERVICE_CODES,
      contentText: INITIAL_POWER_OF_ATTORNEY_CONTENT,
      requiredFields: INITIAL_POWER_OF_ATTORNEY_REQUIRED_FIELDS
    })
    expect(template.serviceCodes).toEqual(INITIAL_POWER_OF_ATTORNEY_SERVICE_CODES)
    expect(template.requiredFields).toContain('requerente.nome')
    expect(template.requiredFields).not.toContain('requerente.profissao')
    expect(template.requiredFields).not.toContain('requerente.nacionalidade')
    expect(template.requiredFields).not.toContain('requerente.estado_civil')
    expect(template.requiredFields).not.toContain('procurador.email')
    expect(template.requiredFields).not.toContain('requerente.rg')
    expect(template.requiredFields).not.toContain('veiculo.chassi')
    expect(template.contentText).not.toContain('{{requerente.rg}}')
    expect(template.contentText).not.toContain('{{veiculo.chassi}}')
    expect(template.contentText).toContain('PODERES CONFERIDOS')
  })
})
