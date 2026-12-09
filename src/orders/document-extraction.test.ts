import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { evaluatePublishedProfileCompatibility, extractDocumentData, getOcrAssetUrls, identifyExtractedFields, mergeFallbackRecognitionResults, mergeRecognitionResults, ocrConfiguration, selectPublishedRecognitionProfile } from './document-extraction'
import { documentRegions, interpretCalibratedPages, interpretStructuredPages, normalizedFieldValue, sanitizeNameForValidation, validateField } from './document-structured-parser'

describe('extração documental local', () => {
  it('preserva nome e CPF do OCR frontal quando a leitura regional não retorna campos', () => {
    const initial = { fields: { nome: 'MARIA DA SILVA', cpf: '529.982.247-25' }, sources: { nome: { page: 1, method: 'OCR' as const }, cpf: { page: 1, method: 'OCR' as const } }, candidates: [] }
    const regional = { fields: {}, sources: {}, candidates: [] }
    expect(mergeRecognitionResults(initial, regional).fields).toEqual(initial.fields)
  })

  it('consolida nome e CPF independentemente e marca divergência real', () => {
    const initial = { fields: { nome: 'MARIA DA SILVA' }, sources: { nome: { page: 1, method: 'OCR' as const } }, candidates: [] }
    const regional = { fields: { cpf: '529.982.247-25', nome: 'MARIA SOUZA' }, sources: { cpf: { page: 1, method: 'OCR' as const }, nome: { page: 1, method: 'OCR' as const } }, candidates: [{ field: 'nome', value: 'MARIA SOUZA', source: 'OCR' as const, page: 1, valid: true }] }
    const result = mergeRecognitionResults(initial, regional)
    expect(result.fields.cpf).toBe('529.982.247-25')
    expect(result.fields.nome).toBeUndefined()
    expect(result.candidates[0].status).toBe('DIVERGENT')
  })
  it('não aplica automaticamente perfil publicado sem critérios de compatibilidade', () => {
    const decision = evaluatePublishedProfileCompatibility({ compatibility: {} }, { text: 'PLACA ABC1D23', positionedPages: [] })
    expect(decision.matches).toBe(false)
    expect(decision.reason).toContain('não possui critérios')
  })

  it('aceita perfil publicado quando os critérios configurados correspondem ao documento', () => {
    const decision = evaluatePublishedProfileCompatibility({ compatibility: { requiredTextPatterns: ['PLACA'] } }, { text: 'PLACA ABC1D23', positionedPages: [] })
    expect(decision.matches).toBe(true)
  })
  const fileFromPdf = (bytes: Uint8Array, name: string) => { const buffer = new ArrayBuffer(bytes.byteLength); new Uint8Array(buffer).set(bytes); return new File([buffer], name, { type: 'application/pdf' }) }
  it('identifica campos prioritários de um CRLV sem enviar o documento a serviço externo', () => {
    const fields = identifyExtractedFields('PLACA: ABC1D23 RENAVAM: 12345678901 CHASSI: 9BWZZZ377VT004251')
    expect(fields.placa).toBe('ABC1D23')
    expect(fields.renavam).toBe('12345678901')
    expect(fields.chassi).toBe('9BWZZZ377VT004251')
  })

  it('identifica campos de identificação e motor para conferência humana', () => {
    const fields = identifyExtractedFields('NOME: MARIA DA SILVA CPF: 123.456.789-09 RG: 12.345.678 MOTOR: ABC123456')
    expect(fields.nome).toBe('MARIA DA SILVA')
    expect(fields.cpf).toBe('123.456.789-09')
    expect(fields.numeroMotor).toBe('ABC123456')
  })

  it('não classifica observação de divergência como número do motor', () => {
    const fields = identifyExtractedFields('NÚMERO DO MOTOR: do veículo não confere com os dados da consulta', 'ECV_REPORT')
    expect(fields.numeroMotor).toBeUndefined()
    expect(validateField('numeroMotor', 'MTR-00045').valid).toBe(true)
    expect(validateField('numeroMotor', 'do veículo não confere com os dados da consulta').valid).toBe(false)
  })

  it('remove somente o resíduo de rótulo DO antes do número do motor', () => {
    expect(identifyExtractedFields('NÚMERO DO MOTOR: MTR00045', 'ECV_REPORT').numeroMotor).toBe('MTR00045')
    expect(identifyExtractedFields('NÚMERO DO MOTOR: DO MTR00045', 'ECV_REPORT').numeroMotor).toBe('MTR00045')
    expect(validateField('numeroMotor', 'ABC-12345').valid).toBe(true)
  })

  it('rejeita o chassi regressivo truncado em vez de promovê-lo', () => {
    const merged = mergeFallbackRecognitionResults(
      { fields: { chassi: '9BWZZZ377VT004251' }, sources: { chassi: { page: 1, method: 'OCR' } }, candidates: [{ field: 'chassi', value: '9BWZZZ377VT004251', source: 'OCR', page: 1, valid: true }] },
      { fields: { chassi: '9BWZZZ2377VT00425' }, sources: { chassi: { page: 1, method: 'OCR' } }, candidates: [{ field: 'chassi', value: '9BWZZZ2377VT00425', source: 'OCR', page: 1, valid: true }] },
    )
    expect(merged.fields.chassi).toBe('9BWZZZ377VT004251')
    expect(merged.candidates.find((candidate) => candidate.value === '9BWZZZ2377VT00425')?.status).toBe('DIVERGENT')
    expect(identifyExtractedFields('CHASSI: 9BWZZZ377VT004251', 'VEHICLE_REGISTRATION').chassi).toBe('9BWZZZ377VT004251')
  })

  it('aplica padrões específicos ao documento e rejeita CPF inválido', () => {
    const fields = identifyExtractedFields('PLACA: ABC1D23 RENAVAM: 12345678901 CHASSI: 9BWZZZ377VT004251 CPF: 111.111.111-11', 'VEHICLE_REGISTRATION')
    expect(fields.placa).toBe('ABC1D23')
    expect(fields.renavam).toBe('12345678901')
    expect(fields.chassi).toBe('9BWZZZ377VT004251')
    expect(fields.cpf).toBeUndefined()
  })

  it('preserva o contrato legado quando o tipo documental ainda não foi informado', () => {
    const fields = identifyExtractedFields('NOME: JOÃO DA SILVA CPF: 529.982.247-25')
    expect(fields.nome).toBe('JOÃO DA SILVA')
    expect(fields.cpf).toBe('529.982.247-25')
  })

  it('configura PSM e whitelist sem carregar parâmetros entre campos da CNH', () => {
    expect(ocrConfiguration('OWNER_IDENTIFICATION', { id: 'cpf', label: 'CPF', x: 0, y: 0, width: 1, height: 1, fields: ['cpf'] })).toEqual({ psm: '7', alternatives: ['13'], strategy: 'CPF ampliado com whitelist numérica', whitelist: '0123456789.-' })
    expect(ocrConfiguration('OWNER_IDENTIFICATION', { id: 'nome', label: 'Nome', x: 0, y: 0, width: 1, height: 1, fields: ['nome'] })).toEqual({ psm: '7', strategy: 'nome ampliado e normalizado' })
    expect(ocrConfiguration('OWNER_IDENTIFICATION', { id: 'mrz', label: 'MRZ', x: 0, y: 0, width: 1, height: 1, fields: ['nome'] })).toEqual({ psm: '6', strategy: 'MRZ preservada' })
  })

  it('sanitiza bordas externas do nome sem remover acentos, hífens ou apóstrofos', () => {
    expect(sanitizeNameForValidation('| JOÃO D’ÁVILA-SILVA |')).toBe('JOÃO D’ÁVILA-SILVA')
    expect(validateField('nome', '| JOÃO D’ÁVILA-SILVA |').valid).toBe(true)
    expect(normalizedFieldValue('nome', '| ANA-MARIA O\'NEIL |')).toBe("ANA-MARIA O'NEIL")
  })

  it('rejeita CPF com dígito incorreto e aceita CPF válido com zero inicial', () => {
    expect(validateField('cpf', '529.982.247-26').valid).toBe(false)
    expect(validateField('cpf', '012.345.678-90').valid).toBe(true)
  })

  it('valida separadamente RG, órgão emissor e UF, sem copiar texto inválido', () => {
    const region = { id: 'identity', label: 'Documento de identidade', x: 0, y: 0, width: 1, height: 1, fields: ['rg', 'orgaoExpedidor', 'ufExpedicao'], scope: 'page' as const }
    const valid = interpretCalibratedPages([{ page: 1, text: '12.345.678-9 SSP / SP', width: 1000, height: 700, source: 'OCR', elements: [] }], 'OWNER_IDENTIFICATION', region)
    expect(valid.fields).toMatchObject({ rg: '12.345.678-9', orgaoExpedidor: 'SSP', ufExpedicao: 'SP' })
    const invalid = interpretCalibratedPages([{ page: 1, text: 'texto completamente ilegível', width: 1000, height: 700, source: 'OCR', elements: [] }], 'OWNER_IDENTIFICATION', region)
    expect(invalid.fields).toEqual({})
    expect(invalid.candidates.every((candidate) => candidate.status !== 'VALID')).toBe(true)
  })

  it('rejeita frase como UF e órgão institucional residual', () => {
    expect(validateField('ufExpedicao', 'São Paulo').valid).toBe(false)
    expect(validateField('orgaoExpedidor', 'SECRETARIA DE SEGURANÇA PÚBLICA').valid).toBe(false)
  })

  it('extrai marca/modelo e separa os anos do CRLV sem usar o ano de exercício', () => {
    const fields = identifyExtractedFields('MARCA/MODELO: VW GOL 1.0 PLACA: ABC1D23 RENAVAM: 12345678901 CHASSI: 9BWZZZ377VT004251 ANO FABRICAÇÃO: 2018 ANO MODELO: 2019 EXERCÍCIO: 2026', 'VEHICLE_REGISTRATION')
    expect(fields.marca_modelo).toBe('VW GOL 1.0')
    expect(fields.ano_fabricacao).toBe('2018')
    expect(fields.ano_modelo).toBe('2019')
  })

  it('reconhece órgão emissor e UF da identidade sem tratar o registro da CNH como RG', () => {
    const fields = identifyExtractedFields('NOME: MARIA DA SILVA CPF: 529.982.247-25 DOC. IDENTIDADE: 12.345.678 ÓRG. EMISSOR: SSP UF: SP REGISTRO CNH: 01234567890', 'OWNER_IDENTIFICATION')
    expect(fields.rg).toBe('12.345.678')
    expect(fields.orgaoExpedidor).toBe('SSP')
    expect(fields.ufExpedicao).toBe('SP')
  })

  it('mantém campos esperados ausentes para conferência manual', () => {
    expect(identifyExtractedFields('DOCUMENTO DIGITAL SEM CAMPOS LEGÍVEIS', 'VEHICLE_REGISTRATION')).toEqual({})
  })

  it('constrói URLs absolutas locais e publica os assets compatíveis do Tesseract 7', () => {
    const urls = getOcrAssetUrls('https://docmotor.online')
    expect(urls.workerPath).toBe('https://docmotor.online/tesseract/worker.min.js')
    expect(urls.corePath).toBe('https://docmotor.online/tesseract/')
    expect(urls.langPath).toBe('https://docmotor.online/tesseract/')
    for (const name of ['worker.min.js', 'por.traineddata', 'tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js']) {
      const path = `public/tesseract/${name}`
      expect(existsSync(path), `${path} ausente`).toBe(true)
      expect(readFileSync(path).byteLength).toBeGreaterThan(100)
    }
    expect(readFileSync('public/tesseract/tesseract-core-lstm.wasm').subarray(0, 4)).toEqual(Buffer.from([0, 97, 115, 109]))
  })

  it('lê uma fixture PDF real de CRLV em múltiplas colunas e preserva coordenadas', async () => {
    const pdf = await PDFDocument.create(); const page = pdf.addPage([595, 842]);
    page.drawText('PLACA', { x: 40, y: 760 }); page.drawText('ABC1D23', { x: 120, y: 760 });
    page.drawText('RENAVAM', { x: 40, y: 720 }); page.drawText('12345678901', { x: 120, y: 720 });
    page.drawText('CHASSI', { x: 40, y: 680 }); page.drawText('9BWZZZ377VT004251', { x: 120, y: 680 });
    page.drawText('MARCA / MODELO', { x: 300, y: 760 }); page.drawText('VW GOL 1.0', { x: 300, y: 740 });
    page.drawText('ANO FABRICAÇÃO', { x: 300, y: 700 }); page.drawText('2018', { x: 430, y: 700 });
    page.drawText('ANO MODELO', { x: 300, y: 660 }); page.drawText('2019', { x: 430, y: 660 });
    const file = fileFromPdf(await pdf.save(), 'crlv-ficticio.pdf'); const result = await extractDocumentData(file, undefined, undefined, 'VEHICLE_REGISTRATION');
    expect(result.fields).toMatchObject({ placa: 'ABC1D23', renavam: '12345678901', chassi: '9BWZZZ377VT004251', marca_modelo: 'VW GOL 1.0', ano_fabricacao: '2018', ano_modelo: '2019' });
    expect(result.positionedPages?.[0].elements.length).toBeGreaterThan(8); expect(result.sources.placa.method).toBe('PDF_TEXT')
  }, 30_000)

  it('aplica uma região calibrada somente à página configurada e informa sua origem', async () => {
    const pdf = await PDFDocument.create(); const first = pdf.addPage([595, 842]); const second = pdf.addPage([595, 842]);
    first.drawText('PLACA PAGINA UM', { x: 40, y: 760 }); second.drawText('XYZ9A88', { x: 40, y: 760 });
    const file = fileFromPdf(await pdf.save(), 'crlv-duas-paginas.pdf'); const region = { id: 'plate-page-2', label: 'Placa', x: 0, y: 0, width: 1, height: 1, fields: ['placa'], scope: 'page' as const, page: 2 }
    const result = await extractDocumentData(file, undefined, undefined, 'VEHICLE_REGISTRATION', undefined, region)
    expect(result.fields.placa).toBe('XYZ9A88')
    expect(result.sources.placa.page).toBe(2)
    expect(result.calibrationResults?.[0].page).toBe(2)
  }, 30_000)

  it('não aceita /VERSÃO como marca/modelo e registra o candidato rejeitado', () => {
    const result = interpretStructuredPages([{ page: 1, text: 'MARCA / MODELO /VERSÃO', width: 595, height: 842, source: 'PDF_TEXT', elements: [{ page: 1, text: 'MARCA / MODELO', x: 10, y: 10, width: 100, height: 10, source: 'PDF_TEXT' }, { page: 1, text: '/VERSÃO', x: 120, y: 10, width: 50, height: 10, source: 'PDF_TEXT' }] }], 'VEHICLE_REGISTRATION');
    expect(result.fields.marca_modelo).toBeUndefined(); expect(result.candidates.some((candidate) => candidate.field === 'marca_modelo' && !candidate.valid)).toBe(true)
  })

  it('associa rótulos e valores em colunas independentes sem aceitar texto institucional', () => {
    const result = interpretStructuredPages([{ page: 1, text: 'PLACA ABC1D23 RENAVAM 12345678901 CHASSI 9BWZZZ377VT004251 MARCA / MODELO / VERSÃO VW GOL 1.0 SECRETARIA DETRAN', width: 1000, height: 1400, source: 'PDF_TEXT', elements: [
      { page: 1, text: 'RENAVAM', x: 40, y: 100, width: 90, height: 12, source: 'PDF_TEXT' },
      { page: 1, text: '12345678901', x: 120, y: 100, width: 100, height: 12, source: 'PDF_TEXT' },
      { page: 1, text: 'CHASSI', x: 40, y: 140, width: 75, height: 12, source: 'PDF_TEXT' },
      { page: 1, text: '9BWZZZ377VT004251', x: 120, y: 140, width: 190, height: 12, source: 'PDF_TEXT' },
      { page: 1, text: 'MARCA / MODELO / VERSÃO', x: 500, y: 100, width: 220, height: 12, source: 'PDF_TEXT' },
      { page: 1, text: 'VW GOL 1.0', x: 500, y: 120, width: 110, height: 12, source: 'PDF_TEXT' },
      { page: 1, text: 'SECRETARIA DETRAN', x: 500, y: 500, width: 180, height: 12, source: 'PDF_TEXT' },
    ] }], 'VEHICLE_REGISTRATION')
    expect(result.fields).toMatchObject({ renavam: '12345678901', chassi: '9BWZZZ377VT004251', marca_modelo: 'VW GOL 1.0' })
    expect(result.candidates.find((candidate) => candidate.field === 'renavam')?.distance).toBeGreaterThan(0)
    expect(result.candidates.some((candidate) => candidate.value.includes('SECRETARIA'))).toBe(false)
  })

  it('não usa a MRZ no fluxo padrão simplificado da CNH', () => {
    const result = interpretStructuredPages([{ page: 1, text: 'I<BRAX123456789<<<<<<<<<<<<<<<<<\n1234567890<<<<<<<<<<<<<<<<<<<<<<\nSILVA<<MARIA<DA<SILVA<<<<<<<<<<<<<<', width: 1000, height: 700, source: 'OCR', elements: [] }], 'OWNER_IDENTIFICATION')
    expect(result.fields.nome).toBeUndefined()
    expect(result.sources.nome).toBeUndefined()
    expect(result.fields.cpf).toBeUndefined()
    expect(result.fields.rg).toBeUndefined()
  })

  it('não aceita um identificador numérico da primeira linha da MRZ como nome', () => {
    const result = interpretStructuredPages([{ page: 1, text: 'I<BRAX123456789<<<<<<<<<<<<<<<<<\n1234567890<<<<<<<<<<<<<<<<<<<<<<\n1234567890<<<<<<<<<<<<<<<<<<<<<<<', width: 1000, height: 700, source: 'OCR', elements: [] }], 'OWNER_IDENTIFICATION')
    expect(result.fields.nome).toBeUndefined()
  })

  it('preserva o ano-modelo digital e o chassi quando OCR complementar diverge', () => {
    const result = interpretStructuredPages([
      { page: 1, text: 'ANO MODELO 2008 CHASSI 9BWZZZ377VT004251', width: 1000, height: 700, source: 'PDF_TEXT', elements: [
        { page: 1, text: 'ANO MODELO', x: 300, y: 100, width: 100, height: 12, source: 'PDF_TEXT' },
        { page: 1, text: '2008', x: 430, y: 100, width: 50, height: 12, source: 'PDF_TEXT' },
        { page: 1, text: 'CHASSI', x: 40, y: 100, width: 75, height: 12, source: 'PDF_TEXT' },
        { page: 1, text: '9BWZZZ377VT004251', x: 120, y: 100, width: 190, height: 12, source: 'PDF_TEXT' },
      ] },
      { page: 1, text: 'ANO MODELO 2010', width: 1000, height: 700, source: 'OCR', elements: [
        { page: 1, text: 'ANO MODELO', x: 300, y: 100, width: 100, height: 12, source: 'OCR', regionId: 'full' },
        { page: 1, text: '2010', x: 430, y: 100, width: 50, height: 12, source: 'OCR', regionId: 'full' },
      ], regionId: 'full' },
    ], 'VEHICLE_REGISTRATION')
    expect(result.fields.ano_modelo).toBe('2008')
    expect(result.fields.chassi).toBe('9BWZZZ377VT004251')
    expect(result.sources.ano_modelo?.method).toBe('PDF_TEXT')
  })

  it('rejeita assinatura institucional como marca/modelo', () => {
    const result = interpretStructuredPages([{ page: 1, text: 'MARCA / MODELO ASSINADO DIGITALMENTE PELO DETRAN', width: 1000, height: 700, source: 'PDF_TEXT', elements: [
      { page: 1, text: 'MARCA / MODELO', x: 100, y: 100, width: 160, height: 12, source: 'PDF_TEXT' },
      { page: 1, text: 'ASSINADO DIGITALMENTE PELO DETRAN', x: 100, y: 120, width: 260, height: 12, source: 'PDF_TEXT' },
    ] }], 'VEHICLE_REGISTRATION')
    expect(result.fields.marca_modelo).toBeUndefined()
    expect(result.candidates.find((candidate) => candidate.field === 'marca_modelo')?.valid).toBe(false)
  })

  it('interpreta valores calibrados sem exigir rótulos e valida o campo selecionado', () => {
    const page = (text: string, source: 'PDF_TEXT' | 'OCR' = 'PDF_TEXT') => ({ page: 1, text, width: 1000, height: 700, source, elements: [], regionId: 'calibrated' })
    const cases = [
      ['placa', 'ABC1D23'], ['renavam', '00123456789'], ['chassi', '9BWZZZ377VT004251'], ['marca_modelo', 'VW GOL 1.0'], ['ano_fabricacao', '2018'], ['ano_modelo', '2019'],
    ] as const
    for (const [field, value] of cases) { const result = interpretCalibratedPages([page(value)], 'VEHICLE_REGISTRATION', { id: `region-${field}`, label: field, x: 0, y: 0, width: 1, height: 1, fields: [field], scope: 'page' }); expect(result.fields[field]).toBe(value); expect(result.candidates.find((candidate) => candidate.field === field)?.valid).toBe(true) }
    for (const [field, value] of [['nome', 'MARIA DA SILVA'], ['cpf', '529.982.247-25'], ['rg', '12.345.678']] as const) { const result = interpretCalibratedPages([page(value)], 'OWNER_IDENTIFICATION', { id: `owner-${field}`, label: field, x: 0, y: 0, width: 1, height: 1, fields: [field], scope: 'page' }); expect(result.fields[field]).toBe(value) }
    const invalid = interpretCalibratedPages([page('texto inválido')], 'VEHICLE_REGISTRATION', { id: 'invalid', label: 'Chassi', x: 0, y: 0, width: 1, height: 1, fields: ['chassi'], scope: 'page' })
    expect(invalid.fields.chassi).toBeUndefined(); expect(invalid.candidates[0].valid).toBe(false)
  })

  it('preserva a origem digital e não escolhe silenciosamente valores divergentes', () => {
    const region = { id: 'ano-modelo', label: 'Ano-modelo', x: 0, y: 0, width: 1, height: 1, fields: ['ano_modelo'], scope: 'page' as const }
    const pdf = { page: 1, text: '2008', width: 1000, height: 700, source: 'PDF_TEXT' as const, elements: [] }
    const ocr = { page: 1, text: '2010', width: 1000, height: 700, source: 'OCR' as const, elements: [] }
    const divergent = interpretCalibratedPages([pdf, ocr], 'VEHICLE_REGISTRATION', region)
    expect(divergent.fields.ano_modelo).toBeUndefined()
    const digital = interpretCalibratedPages([pdf], 'VEHICLE_REGISTRATION', region)
    expect(digital.fields.ano_modelo).toBe('2008'); expect(digital.sources.ano_modelo?.method).toBe('PDF_TEXT')
  })

  it('interpreta uma região composta de identidade como RG, órgão emissor e UF', () => {
    const result = interpretCalibratedPages([{ page: 1, text: '12.345.678-9 SSP/SP', width: 1000, height: 700, source: 'PDF_TEXT', elements: [], regionId: 'identity' }], 'OWNER_IDENTIFICATION', { id: 'identity', label: 'Documento de identidade', x: 0, y: 0, width: 1, height: 1, fields: ['rg', 'orgaoExpedidor', 'ufExpedicao'], scope: 'page' })
    expect(result.fields).toMatchObject({ rg: '12.345.678-9', orgaoExpedidor: 'SSP', ufExpedicao: 'SP' })
  })

  it('prioriza o perfil padrão operacional e rejeita perfis publicados sem critérios', () => {
    const region = { id: 'plate', label: 'Placa', x: 0, y: 0, width: 0.4, height: 0.2, fields: ['placa'], scope: 'page' as const }
    const selected = selectPublishedRecognitionProfile([
      { id: 'empty', name: 'Perfil vazio', version: 3, status: 'PUBLISHED', regions: [region], compatibility: { requiredTextPatterns: [] } },
      { id: 'default', name: 'CRLV padrão', version: 3, status: 'PUBLISHED', isDefault: true, operationalReady: true, regions: [region], compatibility: { requiredTextPatterns: ['PLACA'] } },
      { id: 'alternative', name: 'CRLV alternativo', version: 2, status: 'PUBLISHED', regions: [region], compatibility: { requiredTextPatterns: ['RENAVAM'] } },
    ], { text: 'PLACA ABC1D23', positionedPages: [] })
    expect(selected?.profile.id).toBe('default')
    expect(selected?.decision.defaultProfileId).toBe('default')
    expect(selected?.decision.regions).toBe(1)
  })

  it('define regiões individuais da CNH sem tratar o QR Code como fonte de dados', () => {
    const regions = documentRegions('OWNER_IDENTIFICATION')
    expect(regions.map((region) => region.id)).toEqual(['owner-name', 'owner-cpf'])
    expect(regions.filter((region) => region.fields.length).every((region) => region.x >= 0 && region.y >= 0 && region.x + region.width <= 1 && region.y + region.height <= 1)).toBe(true)
    expect(regions.every((region) => !/qr|mrz|identidade|órgão|uf/i.test(region.label))).toBe(true)
  })

  it('lê uma fixture PDF real de identificação com rótulos compostos', async () => {
    const pdf = await PDFDocument.create(); const page = pdf.addPage([595, 842]); page.drawText('NOME COMPLETO', { x: 40, y: 760 }); page.drawText('MARIA DA SILVA', { x: 40, y: 740 }); page.drawText('CPF: 529.982.247-25', { x: 40, y: 700 }); page.drawText('DOC. IDENTIDADE: 12.345.678', { x: 40, y: 660 }); page.drawText('ÓRG. EMISSOR: SSP UF: SP', { x: 40, y: 620 });
    const file = fileFromPdf(await pdf.save(), 'cnh-ficticia.pdf'); const result = await extractDocumentData(file, undefined, undefined, 'OWNER_IDENTIFICATION');
    expect(result.fields.nome).toBe('MARIA DA SILVA'); expect(result.fields.cpf).toBe('529.982.247-25'); expect(result.fields.rg).toBeUndefined()
  }, 30_000)
})
