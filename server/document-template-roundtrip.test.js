import fs from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { generateBaseDocumentPdf } from './document-generation.js'
import { normalizeDocumentTemplateInput } from './document-templates.js'
import { OFFICIAL_ENGINE_DECLARATION_ASSET_PATH, parsePdfTemplateConfig, PDF_FORM_FORMAT } from './official-document-templates.js'
import { buildDocumentTemplateDiagnostic } from './document-template-diagnostics.js'

async function extractTextItems(bytes) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const document = await pdfjs.getDocument({ data: new Uint8Array(bytes), disableWorker: true }).promise
  try {
    const page = await document.getPage(1)
    const content = await page.getTextContent()
    return content.items.filter((item) => 'str' in item).map((item) => ({ text: item.str, baselineY: item.transform[5] }))
  } finally {
    await document.destroy()
  }
}

describe('round-trip de calibração PDF oficial', () => {
  it('preserva coordenadas, versão e baseline até o PDF operacional', async () => {
    const baseBytes = await fs.readFile(OFFICIAL_ENGINE_DECLARATION_ASSET_PATH)
    const initialFields = [
      { key: 'requerente.nome', label: 'Nome', x: 0.11, y: 0.22, width: 0.5, height: 0.02, fontSize: 10, minFontSize: 6, align: 'left' },
      { key: 'requerente.cpf', label: 'CPF', x: 0.64, y: 0.31, width: 0.2, height: 0.02, fontSize: 10, minFontSize: 6, align: 'left' },
      { key: 'endereco.completo', label: 'Endereço', x: 0.1, y: 0.42, width: 0.7, height: 0.02, fontSize: 10, minFontSize: 6, align: 'left' },
      { key: 'motor.numero_instalado', label: 'Motor', x: 0.12, y: 0.5, width: 0.35, height: 0.02, fontSize: 10, minFontSize: 6, align: 'left' },
      { key: 'veiculo.chassi', label: 'Chassi', x: 0.18, y: 0.56, width: 0.52, height: 0.02, fontSize: 10, minFontSize: 6, align: 'left' },
      { key: 'processo.cidade', label: 'Município', x: 0.15, y: 0.775, width: 0.3, height: 0.02, fontSize: 10, minFontSize: 6, align: 'left' },
      { key: 'processo.ano', label: 'Ano', x: 0.825, y: 0.775, width: 0.06, height: 0.02, fontSize: 10, minFontSize: 6, align: 'left', transform: 'YEAR_LAST_TWO' }
    ]
    const saved = normalizeDocumentTemplateInput({ name: 'Declaração round-trip', documentType: 'LEGAL_DECLARATION', format: PDF_FORM_FORMAT, contentText: '[PDF_FORM]', coordinateSystem: 'NORMALIZED_TOP_LEFT', pdfFields: initialFields, pdfSource: { sha256: 'base-pdf-hash' } })
    const persistedConfig = JSON.parse(JSON.stringify(saved.variablesJson))
    const reloadedConfig = parsePdfTemplateConfig(persistedConfig)
    const published = { id: 'template-v7', code: 'DECLARACAO_TESTE', version: 7, status: 'PUBLISHED', format: PDF_FORM_FORMAT, coordinateSystem: reloadedConfig.coordinateSystem, variables: reloadedConfig.variables, pdfFields: reloadedConfig.fields, pdfSource: reloadedConfig.source }
    const diagnostic = buildDocumentTemplateDiagnostic({ row: { id: published.id, code: published.code, version_no: published.version, status: published.status }, template: published, baseBytes })
    const values = { 'requerente.nome': 'João Roundtrip', 'requerente.cpf': '529.982.247-25', 'endereco.completo': 'Rua Persistida, 10', 'motor.numero_instalado': 'MOTOR-ROUNDTRIP', 'veiculo.chassi': '9BWZZZ377VT004251', 'processo.cidade': 'Barueri', 'processo.ano': '2026' }
    const generated = await generateBaseDocumentPdf({ baseBytes, values, pdfFields: published.pdfFields })
    const pdf = await PDFDocument.load(generated)
    const page = pdf.getPage(0)
    const textItems = await extractTextItems(generated)
    const fieldByKey = new Map(published.pdfFields.map((field) => [field.key, field]))
    for (const [key, expectedText] of [['requerente.nome', 'João Roundtrip'], ['requerente.cpf', '529.982.247-25'], ['endereco.completo', 'Rua Persistida, 10'], ['motor.numero_instalado', 'MOTOR-ROUNDTRIP'], ['veiculo.chassi', '9BWZZZ377VT004251'], ['processo.cidade', 'Barueri'], ['processo.ano', '26']]) {
      const item = textItems.find((candidate) => candidate.text === expectedText)
      expect(item, `texto de ${key}`).toBeDefined()
      const field = fieldByKey.get(key)
      expect(field?.baseline).toBeDefined()
      expect(item.baselineY).toBeCloseTo(page.getHeight() * (1 - field.baseline), 1)
    }
    expect(published.version).toBe(7)
    expect(published.status).toBe('PUBLISHED')
    expect(diagnostic).toMatchObject({ templateId: 'template-v7', code: 'DECLARACAO_TESTE', publishedVersion: 7, coordinateSystem: 'NORMALIZED_TOP_LEFT', basePdfHash: 'base-pdf-hash' })
    expect(diagnostic.configHash).toMatch(/^[a-f0-9]{64}$/)
    expect(JSON.stringify(diagnostic)).not.toContain('João Roundtrip')
    expect(diagnostic.fields.find((field) => field.key === 'processo.ano')?.transform).toBe('YEAR_LAST_TWO')
  })

  it('mantém leitura de configuração legada sem baseline até nova edição', () => {
    const legacy = parsePdfTemplateConfig({ format: PDF_FORM_FORMAT, coordinateSystem: 'NORMALIZED_TOP_LEFT', fields: [{ key: 'processo.ano', x: 0.8, y: 0.7, width: 0.1, height: 0.03, fontSize: 10 }], variables: ['processo.ano'] })
    expect(legacy?.fields[0].baseline).toBeUndefined()
    expect(legacy?.coordinateSystem).toBe('NORMALIZED_TOP_LEFT')
  })
})
