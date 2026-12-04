import { describe, expect, it } from 'vitest'
import { normalizeDocumentTemplateInput } from './document-templates.js'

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
})
