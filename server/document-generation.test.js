import fs from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { buildDocumentValues, calculatePdfFieldBaselineY, checkDocumentEligibility, documentConsistencyIssues, formatPdfFieldValue, generateBaseDocumentPdf, generateTextDocumentPdf } from './document-generation.js'
import { OFFICIAL_ENGINE_DECLARATION_ASSET_PATH, OFFICIAL_ENGINE_DECLARATION_FIELDS, OFFICIAL_ENGINE_DECLARATION_REQUIRED_FIELDS } from './official-document-templates.js'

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

  it('mapeia as colunas SQL do procurador e não usa o titular como requerente', () => {
    const values = buildDocumentValues({ order: { service_code: 'ENGINE_REGISTRATION', client_name: 'Titular da conta' }, operationalData: { partes: { nome: 'Requerente conferido' } }, representative: { full_name: 'Procurador Legal', cpf: '123', rg: '456', marital_status: 'Casado' } })
    expect(values['requerente.nome']).toBe('Requerente conferido')
    expect(values['procurador.nome']).toBe('Procurador Legal')
    expect(values['procurador.estado_civil']).toBe('Casado')
  })

  it('resolve os campos estruturados do procurador sem expor dados fora do mapa permitido', () => {
    const values = buildDocumentValues({ order: { service_code: 'ENGINE_REGISTRATION' }, representative: { full_name: 'Ana Legal', nationality: 'Brasileira', issuing_authority: 'SSP', issuing_uf: 'SP', cep: '01000-000', street: 'Rua A', address_number: '10', municipality: 'São Paulo', address_uf: 'SP', email: 'ana@example.test' } })
    expect(values).toMatchObject({ 'procurador.nome': 'Ana Legal', 'procurador.nacionalidade': 'Brasileira', 'procurador.orgao_expedidor': 'SSP', 'procurador.uf_expedicao': 'SP', 'procurador.cep': '01000-000', 'procurador.logradouro': 'Rua A', 'procurador.numero': '10', 'procurador.municipio': 'São Paulo', 'procurador.uf': 'SP' })
    expect(values['procurador.email']).toBeUndefined()
    expect(values['procurador.telefone']).toBeUndefined()
    expect(values.secret).toBeUndefined()
  })

  it('resolve dados de outorgante, veículo e processo somente a partir da ficha confirmada', () => {
    const values = buildDocumentValues({ order: { service_code: 'ENGINE_REGISTRATION', service_name: 'Regularização de motor' }, operationalData: { partes: { nome: 'João', nacionalidade: 'Brasileiro', estado_civil: 'Casado', profissao: 'Comerciante', issuingAuthority: 'SSP', issuingUf: 'SP' }, endereco: { completo: 'Rua A, nº 10, São Paulo/SP' }, veiculo: { marca: 'Ford', modelo: 'Ka', ano_fabricacao: 2018, ano_modelo: 2019 }, processo: { finalidade: 'Regularização', poderes: 'Representar perante o órgão competente', validade: '90 dias' } } })
    expect(values).toMatchObject({ 'requerente.nome': 'João', 'requerente.nacionalidade': 'Brasileiro', 'requerente.estado_civil': 'Casado', 'requerente.profissao': 'Comerciante', 'requerente.orgao_expedidor': 'SSP', 'requerente.uf_expedicao': 'SP', 'endereco.completo': 'Rua A, nº 10, São Paulo/SP', 'veiculo.marca_modelo': 'Ford / Ka', 'veiculo.ano_fabricacao': '2018', 'veiculo.ano_modelo': '2019', 'processo.servico': 'Regularização de motor', 'processo.finalidade': 'Regularização', 'processo.poderes': 'Representar perante o órgão competente', 'processo.validade': '90 dias' })
  })

  it('monta o endereço do procurador a partir dos campos administrativos estruturados', () => {
    const values = buildDocumentValues({ representative: { full_name: 'Ana Legal', street: 'Avenida A', address_number: '10', neighborhood: 'Centro', municipality: 'São Paulo', address_uf: 'SP', cep: '01000-000' } })
    expect(values['procurador.endereco']).toBe('Avenida A, nº 10, Centro, São Paulo, SP, 01000-000')
  })

  it('formata a data ISO em português sem inventar município', () => {
    const values = buildDocumentValues({ operationalData: { processo: { data: '2026-12-04', cidade: 'Campinas' } } })
    expect(values['processo.data']).toBe('4 de dezembro de 2026')
    expect(values['processo.cidade']).toBe('Campinas')
  })

  it('permite declaração para códigos de motor sem nota fiscal e bloqueia conflitos', () => {
    const legalTemplate = { ...template, documentType: 'LEGAL_DECLARATION', requiredFields: ['requerente.nome'] }
    const order = { service_code: 'ENGINE_REGISTRATION', input_snapshot: JSON.stringify({ 'engine.has_invoice': 'NO' }) }
    expect(checkDocumentEligibility({ template: legalTemplate, order, humanReviewStatus: 'REVIEWED', values: { 'requerente.nome': 'Maria' } })).toMatchObject({ eligible: true })
    expect(checkDocumentEligibility({ template: legalTemplate, order: { service_code: 'ENGINE_NO_INVOICE' }, humanReviewStatus: 'REVIEWED', values: { 'requerente.nome': 'Maria' } })).toMatchObject({ eligible: true })
    expect(checkDocumentEligibility({ template: legalTemplate, order: { service_code: 'MOTOR_V1', input_snapshot: JSON.stringify({ 'engine.has_invoice': 'NO' }) }, humanReviewStatus: 'REVIEWED', values: { 'requerente.nome': 'Maria' } })).toMatchObject({ eligible: true })
    expect(checkDocumentEligibility({ template: legalTemplate, order: { ...order, input_snapshot: JSON.stringify({ 'engine.has_invoice': 'YES' }) }, humanReviewStatus: 'REVIEWED', values: { 'requerente.nome': 'Maria' } })).toMatchObject({ eligible: false, code: 'DOCUMENT_DECLARATION_NOT_ELIGIBLE' })
    expect(checkDocumentEligibility({ template: legalTemplate, order: { service_code: 'ENGINE_NO_INVOICE', input_snapshot: JSON.stringify({ 'engine.has_invoice': 'YES' }) }, humanReviewStatus: 'REVIEWED', values: { 'requerente.nome': 'Maria' } })).toMatchObject({ eligible: false, code: 'DOCUMENT_DECLARATION_NOT_ELIGIBLE' })
    expect(checkDocumentEligibility({ template: legalTemplate, order: { service_code: 'LOWERED_SUSPENSION', input_snapshot: JSON.stringify({ 'engine.has_invoice': 'NO' }) }, humanReviewStatus: 'REVIEWED', values: { 'requerente.nome': 'Maria' } })).toMatchObject({ eligible: false, code: 'DOCUMENT_TEMPLATE_SERVICE_NOT_ELIGIBLE' })
  })

  it('exige ECV recebido antes da declaração e não leva dados PJ ocultos para pessoa física', () => {
    const legalTemplate = { ...template, documentType: 'LEGAL_DECLARATION', requiredFields: ['requerente.nome'] }
    const order = { service_code: 'ENGINE_NO_INVOICE', input_snapshot: JSON.stringify({ 'engine.has_invoice': 'NO' }) }
    expect(checkDocumentEligibility({ template: legalTemplate, order, humanReviewStatus: 'REVIEWED', ecvUploaded: false, values: { 'requerente.nome': 'Maria da Silva' } })).toMatchObject({ eligible: false, code: 'LEGAL_DECLARATION_ECV_REQUIRED', missing: ['ECV_REPORT'] })
    const values = buildDocumentValues({ order, operationalData: { partes: { nome: 'Maria da Silva', cnpj: '12.345.678/0001-95', razao_social: 'Empresa oculta', pessoa_juridica: false, nome_social: 'Maria' } } })
    expect(values['requerente.cnpj']).toBeNull()
    expect(values['requerente.razao_social']).toBeNull()
    expect(values['requerente.nome_social']).toBe('Maria')
  })

  it('exige CNPJ, razão social e representação quando a declaração é de pessoa jurídica', () => {
    const legalTemplate = { ...template, documentType: 'LEGAL_DECLARATION', requiredFields: ['requerente.nome'] }
    const order = { service_code: 'ENGINE_NO_INVOICE', input_snapshot: JSON.stringify({ 'engine.has_invoice': 'NO' }) }
    const operationalData = { partes: { nome: 'Ana Souza', pessoa_juridica: true, cnpj: '12.345.678/0001-95', razao_social: 'Oficina Exemplo Ltda' } }
    const values = buildDocumentValues({ order, operationalData })
    expect(values).toMatchObject({ 'requerente.cnpj': '12.345.678/0001-95', 'requerente.razao_social': 'Oficina Exemplo Ltda' })
    expect(checkDocumentEligibility({ template: legalTemplate, order, operationalData, humanReviewStatus: 'REVIEWED', ecvUploaded: true, values })).toMatchObject({ eligible: false, code: 'DOCUMENT_DATA_INCOMPLETE', missing: expect.arrayContaining(['requerente.pessoa_juridica_admin']) })
  })

  it('usa a resposta do orçamento quando o pedido preserva apenas o snapshot técnico', () => {
    const legalTemplate = { ...template, documentType: 'LEGAL_DECLARATION', requiredFields: ['requerente.nome'] }
    const budget = { input_snapshot: JSON.stringify({ values: { engine: { has_invoice: 'NO' } } }) }
    expect(checkDocumentEligibility({ template: legalTemplate, order: { service_code: 'ENGINE_REGISTRATION' }, budget, humanReviewStatus: 'REVIEWED', values: { 'requerente.nome': 'Maria da Silva' } })).toMatchObject({ eligible: true })
    expect(checkDocumentEligibility({ template: legalTemplate, order: { service_code: 'ENGINE_REGISTRATION' }, budget: { input_snapshot: JSON.stringify({ 'engine.has_invoice': 'YES' }) }, humanReviewStatus: 'REVIEWED', values: { 'requerente.nome': 'Maria da Silva' } })).toMatchObject({ eligible: false, code: 'DOCUMENT_DECLARATION_NOT_ELIGIBLE' })
  })

  it('bloqueia ficha não revisada ou em conflito', () => {
    expect(checkDocumentEligibility({ template, order: { service_code: 'SUSPENSION_V1' }, humanReviewStatus: 'PENDING', values: { 'requerente.nome': 'Maria', 'veiculo.placa': 'ABC1D23' } })).toMatchObject({ eligible: false, code: 'DOCUMENT_DATA_NOT_REVIEWED' })
    expect(checkDocumentEligibility({ template, order: { service_code: 'SUSPENSION_V1' }, humanReviewStatus: 'CONFLICT', values: { 'requerente.nome': 'Maria', 'veiculo.placa': 'ABC1D23' } })).toMatchObject({ eligible: false, code: 'DOCUMENT_DATA_CONFLICT' })
  })

  it('não exige contato ou complemento e nunca imprime e-mail/telefone na procuração', async () => {
    const values = buildDocumentValues({ order: { service_code: 'ENGINE_REGISTRATION' }, operationalData: { partes: { nome: 'Maria' }, endereco: { logradouro: 'Rua A', numero: '10', municipio: 'São Paulo', uf: 'SP' } }, representative: { full_name: 'Procurador Legal', email: 'nao-incluir@example.test', phone: '11999999999' } })
    const contactTemplate = { ...template, contentText: 'Nome: {{requerente.nome}}\nE-mail: {{procurador.email}}\nTelefone: {{procurador.telefone}}\nComplemento: {{procurador.complemento}}', requiredFields: ['requerente.nome', 'procurador.email', 'procurador.telefone', 'procurador.complemento'] }
    expect(checkDocumentEligibility({ template: contactTemplate, order: { service_code: 'ENGINE_REGISTRATION' }, values })).toMatchObject({ eligible: true })
    const bytes = await generateTextDocumentPdf({ template: contactTemplate, values })
    const { PDFDocument } = await import('pdf-lib')
    const pdf = await PDFDocument.load(bytes)
    expect(pdf.getPageCount()).toBe(1)
    expect(values['procurador.email']).toBeUndefined()
  })

  it('resolve os campos novos do CRLV e da identidade no contrato documental', () => {
    const values = buildDocumentValues({ order: { service_code: 'ENGINE_NO_INVOICE', vehicle_plate: 'ABC1D23' }, operationalData: { partes: { nome: 'Maria', cpf: '529.982.247-25', rg: '12.345.678', orgao_expedidor: 'SSP', uf_expedicao: 'SP' }, veiculo: { renavam: '12345678901', chassi: '9BWZZZ377VT004251', marca_modelo: 'VW GOL 1.0', ano_fabricacao: '2018', ano_modelo: '2019' } } })
    expect(values).toMatchObject({ 'requerente.nome': 'Maria', 'requerente.cpf': '529.982.247-25', 'requerente.rg': '12.345.678', 'requerente.orgao_expedidor': 'SSP', 'requerente.uf_expedicao': 'SP', 'veiculo.marca_modelo': 'VW GOL 1.0', 'veiculo.ano_fabricacao': '2018', 'veiculo.ano_modelo': '2019' })
  })

  it('normaliza CPF sem pontuação antes de gerar os valores documentais', () => {
    const values = buildDocumentValues({ operationalData: { partes: { nome: 'Maria da Silva', cpf: '52998224725' } } })
    expect(values['requerente.cpf']).toBe('529.982.247-25')
  })

  it('preenche a matriz oficial sem reconstruir sua página ou exigir RENAVAM', async () => {
    const baseBytes = await fs.readFile(OFFICIAL_ENGINE_DECLARATION_ASSET_PATH)
    const values = buildDocumentValues({
      order: { service_code: 'ENGINE_NO_INVOICE', vehicle_plate: 'ABC1D23', customer_cpf: '529.982.247-25' },
      operationalData: {
        partes: { nome: 'Maria da Silva', cpf: '529.982.247-25', rg: '12.345.678', orgao_expedidor: 'SSP' },
        endereco: { logradouro: 'Rua das Flores', numero: '10', bairro: 'Centro', municipio: 'São Paulo', cep: '01000-000' },
        veiculo: { placa: 'ABC1D23', marca_modelo: 'VW Gol 1.0', chassi: '9BWZZZ377VT004251' },
        motor: { numero_instalado: 'MOTOR123' },
        processo: { cidade: 'São Paulo', data: '2026-12-07' }
      }
    })
    const generated = await generateBaseDocumentPdf({ baseBytes, values, pdfFields: OFFICIAL_ENGINE_DECLARATION_FIELDS })
    const original = await PDFDocument.load(baseBytes)
    const result = await PDFDocument.load(generated)
    expect(result.getPageCount()).toBe(original.getPageCount())
    expect(result.getPage(0).getSize()).toEqual(original.getPage(0).getSize())
    expect(generated.equals(baseBytes)).toBe(false)
    expect(OFFICIAL_ENGINE_DECLARATION_REQUIRED_FIELDS).not.toContain('veiculo.renavam')
    expect(values['motor.numero_instalado']).toBe('MOTOR123')
  })

  it('usa baseline explícito, métricas de fonte e ano com dois dígitos no formulário oficial', () => {
    const pageSize = { width: 595.28, height: 841.89 }
    expect(formatPdfFieldValue('2026', { transform: 'YEAR_LAST_TWO' })).toBe('26')
    expect(calculatePdfFieldBaselineY({ baseline: 0.25 }, pageSize, 0, 20, 10)).toBeCloseTo(pageSize.height * 0.75, 6)
    expect(OFFICIAL_ENGINE_DECLARATION_FIELDS.every((field) => field.baseline !== undefined && field.height < 0.02)).toBe(true)
  })

  it('retém divergências materiais para revisão administrativa', () => {
    const issues = documentConsistencyIssues({
      order: { vehicle_plate: 'ABC1D23', customer_snapshot: JSON.stringify({ cpf: '529.982.247-25' }), vehicle_type: 'AUTOMOBILE', technical_snapshot: JSON.stringify({ motor: { numero_instalado: 'MOTOR123' } }) },
      operationalData: { veiculo: { placa: 'XYZ9K88', tipo: 'MOTORCYCLE' }, partes: { cpf: '111.111.111-11' }, motor: { numero_instalado: 'MOTOR999' } },
      values: { 'veiculo.placa': 'XYZ9K88', 'requerente.cpf': '111.111.111-11', 'motor.numero_instalado': 'MOTOR999' }
    })
    expect(issues.map((issue) => issue.code)).toEqual(expect.arrayContaining(['DOCUMENT_VEHICLE_PLATE_MISMATCH', 'DOCUMENT_OWNER_IDENTIFICATION_MISMATCH', 'DOCUMENT_VEHICLE_TYPE_MISMATCH', 'DOCUMENT_INSTALLED_ENGINE_MISMATCH']))
  })

  it('aplica a mesma barreira de consistência à procuração antes da geração', () => {
    const result = checkDocumentEligibility({
      template: { ...template, documentType: 'POWER_OF_ATTORNEY' },
      order: { service_code: 'ENGINE_REGISTRATION', vehicle_plate: 'ABC1D23', customer_snapshot: JSON.stringify({ cpf: '529.982.247-25' }) },
      humanReviewStatus: 'CONFIRMED',
      operationalData: { partes: { cpf: '111.111.111-11' }, veiculo: { placa: 'XYZ9K88' } },
      values: { 'requerente.nome': 'Maria da Silva', 'requerente.cpf': '111.111.111-11', 'veiculo.placa': 'XYZ9K88' }
    })
    expect(result).toMatchObject({ eligible: false, code: 'DOCUMENT_DATA_CONFLICT' })
    expect(result.conflicts?.map((issue) => issue.code)).toEqual(expect.arrayContaining(['DOCUMENT_VEHICLE_PLATE_MISMATCH', 'DOCUMENT_OWNER_IDENTIFICATION_MISMATCH']))
  })
})
