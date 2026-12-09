import fs from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { generateBaseDocumentPdf } from './document-generation.js'
import { OFFICIAL_ENGINE_DECLARATION_ASSET_PATH, OFFICIAL_ENGINE_DECLARATION_FIELDS } from './official-document-templates.js'

describe('prévia e geração calibrada do formulário oficial', () => {
  it('usa a dimensão real da matriz e mantém o ano com dois dígitos', async () => {
    const baseBytes = await fs.readFile(OFFICIAL_ENGINE_DECLARATION_ASSET_PATH)
    const original = await PDFDocument.load(baseBytes)
    const generated = await generateBaseDocumentPdf({
      baseBytes,
      pdfFields: OFFICIAL_ENGINE_DECLARATION_FIELDS,
      values: {
        'requerente.nome': 'João Augusto da Silva',
        'requerente.rg': '12.345.678-9',
        'requerente.orgao_expedidor': 'SSP/SP',
        'requerente.cpf': '000.000.000-00',
        'endereco.logradouro': 'Rua das Flores',
        'endereco.numero': '1402',
        'endereco.bairro': 'Centro',
        'endereco.municipio': 'Barueri',
        'endereco.cep': '06400-000',
        'motor.numero_instalado': 'MOTOR ABC123',
        'veiculo.marca_modelo': 'Volkswagen Gol 1.0',
        'veiculo.placa': 'ABC1D23',
        'veiculo.chassi': '9BWZZZ377VT004251',
        'processo.cidade': 'Barueri',
        'processo.dia': '08',
        'processo.mes': 'dezembro',
        'processo.ano': '2026'
      }
    })
    const result = await PDFDocument.load(generated)
    expect(result.getPage(0).getSize()).toEqual(original.getPage(0).getSize())
    expect(generated.equals(baseBytes)).toBe(false)
    expect(OFFICIAL_ENGINE_DECLARATION_FIELDS.find((field) => field.key === 'processo.ano')?.transform).toBe('YEAR_LAST_TWO')
    expect(OFFICIAL_ENGINE_DECLARATION_FIELDS.find((field) => field.key === 'endereco.cep')).toMatchObject({ x: 0.78, width: 0.16 })
    expect(OFFICIAL_ENGINE_DECLARATION_FIELDS.find((field) => field.key === 'veiculo.chassi')).toMatchObject({ x: 0.18, width: 0.52 })
  })
})
