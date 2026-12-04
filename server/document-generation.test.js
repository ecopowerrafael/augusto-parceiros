import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { buildDocumentValues, checkDocumentEligibility, generateTextDocumentPdf } from './document-generation.js'

describe('geração documental', () => {
  const template = { code: 'PROC_TESTE', documentType: 'POWER_OF_ATTORNEY', contentText: 'Outorgante: {{requerente.nome}}\nVeículo: {{veiculo.placa}}', requiredFields: ['requerente.nome', 'veiculo.placa'], version: 3 }

  it('substitui dados confirmados e gera um PDF A4 válido', async () => {
    const values = buildDocumentValues({ order: { service_code: 'SUSPENSION_V1', vehicle_plate: 'ABC1D23', client_name: 'Maria da Silva' }, operationalData: { partes: { nome: 'Maria da Silva' }, veiculo: { placa: 'ABC1D23' } } })
    expect(checkDocumentEligibility({ template, order: { service_code: 'SUSPENSION_V1' }, values })).toMatchObject({ eligible: true })
    const bytes = await generateTextDocumentPdf({ template, values })
    const pdf = await PDFDocument.load(bytes)
    expect(pdf.getPageCount()).toBe(1)
    expect(bytes.subarray(0, 4).toString()).toBe('%PDF')
  })

  it('bloqueia campos ausentes e declaração fora do cadastro de motor sem nota fiscal', () => {
    const values = buildDocumentValues({ order: { service_code: 'SUSPENSION_V1' }, operationalData: {} })
    expect(checkDocumentEligibility({ template: { ...template, requiredFields: ['requerente.nome'] }, order: { service_code: 'SUSPENSION_V1' }, values })).toMatchObject({ eligible: false, code: 'DOCUMENT_DATA_INCOMPLETE' })
    expect(checkDocumentEligibility({ template: { ...template, documentType: 'LEGAL_DECLARATION' }, order: { service_code: 'SUSPENSION_V1' }, values })).toMatchObject({ eligible: false, code: 'DOCUMENT_TEMPLATE_SERVICE_NOT_ELIGIBLE' })
  })
})
