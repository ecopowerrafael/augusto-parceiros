import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PDF_FORM_COORDINATE_SYSTEM } from '../shared/pdf-form-layout.js'

export const PDF_FORM_FORMAT = 'PDF_FORM'
export const OFFICIAL_ENGINE_DECLARATION_CODE = 'DECLARACAO_PROCEDENCIA_LICITA_MOTOR_DETRAN_SP'
export const OFFICIAL_ENGINE_DECLARATION_NAME = 'Declaração de Procedência Lícita do Motor — Detran-SP'
export const OFFICIAL_ENGINE_DECLARATION_UF = 'SP'
export const OFFICIAL_ENGINE_DECLARATION_SERVICE_CODES = ['ENGINE_REGISTRATION', 'ENGINE_NO_INVOICE']
export const OFFICIAL_ENGINE_DECLARATION_ASSET_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'assets', 'declaracao-procedencia-licita-detran-sp.pdf')

// Coordinates use a normalized top-left origin so the same mapping works at any PDF resolution.
const officialEngineDeclarationRawFields = [
  { key: 'requerente.nome', label: 'Nome completo', x: 0.09, y: 0.218, width: 0.84, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'requerente.nome_social', label: 'Nome social (opcional)', x: 0.24, y: 0.249, width: 0.70, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'requerente.rg', label: 'RG', x: 0.19, y: 0.266, width: 0.27, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'requerente.orgao_expedidor', label: 'Órgão expedidor', x: 0.575, y: 0.266, width: 0.145, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'requerente.cpf', label: 'CPF', x: 0.76, y: 0.266, width: 0.19, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'requerente.pessoa_juridica_admin', label: 'Administrador de pessoa jurídica', x: 0.875, y: 0.309, width: 0.09, height: 0.032, fontSize: 9, minFontSize: 6, align: 'left', applicable: 'LEGAL_ENTITY' },
  { key: 'requerente.cnpj', label: 'CNPJ', x: 0.255, y: 0.337, width: 0.70, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left', applicable: 'LEGAL_ENTITY' },
  { key: 'requerente.razao_social', label: 'Razão social', x: 0.125, y: 0.368, width: 0.82, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left', applicable: 'LEGAL_ENTITY' },
  { key: 'endereco.logradouro', label: 'Logradouro', x: 0.20, y: 0.362, width: 0.72, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'endereco.numero', label: 'Número', x: 0.08, y: 0.391, width: 0.14, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'endereco.complemento', label: 'Complemento', x: 0.34, y: 0.391, width: 0.22, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'endereco.bairro', label: 'Bairro', x: 0.545, y: 0.391, width: 0.40, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'endereco.municipio', label: 'Município', x: 0.13, y: 0.420, width: 0.45, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'endereco.cep', label: 'CEP', x: 0.70, y: 0.420, width: 0.20, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'motor.numero_instalado', label: 'Número do motor instalado', x: 0.17, y: 0.500, width: 0.50, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'veiculo.marca_modelo', label: 'Marca/modelo', x: 0.18, y: 0.533, width: 0.54, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'veiculo.placa', label: 'Placa', x: 0.79, y: 0.533, width: 0.20, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'veiculo.chassi', label: 'Chassi', x: 0.08, y: 0.562, width: 0.63, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'processo.cidade', label: 'Município da declaração', x: 0.15, y: 0.775, width: 0.30, height: 0.032, fontSize: 10, minFontSize: 6, align: 'left' },
  { key: 'processo.dia', label: 'Dia', x: 0.52, y: 0.775, width: 0.08, height: 0.032, fontSize: 10, minFontSize: 6, align: 'center' },
  { key: 'processo.mes', label: 'Mês', x: 0.60, y: 0.775, width: 0.24, height: 0.032, fontSize: 10, minFontSize: 6, align: 'center' },
  { key: 'processo.ano', label: 'Ano', x: 0.83, y: 0.775, width: 0.10, height: 0.032, fontSize: 10, minFontSize: 6, align: 'center' }
]

// The initial official mapping stores the text baseline explicitly. This keeps the editor's top-left coordinates and pdf-lib's bottom-left coordinates in one versioned contract.
export const OFFICIAL_ENGINE_DECLARATION_FIELDS = officialEngineDeclarationRawFields.map((field) => ({
  ...field,
  ...(field.key === 'endereco.numero' ? { x: 0.10 } : {}),
  ...(field.key === 'endereco.municipio' ? { x: 0.18 } : {}),
  ...(field.key === 'veiculo.marca_modelo' ? { x: 0.20 } : {}),
  ...(field.key === 'endereco.cep' ? { x: 0.78, width: 0.16 } : {}),
  ...(field.key === 'veiculo.chassi' ? { x: 0.18, width: 0.52 } : {}),
  ...(field.key === 'processo.ano' ? { x: 0.825, width: 0.06, align: 'left', transform: 'YEAR_LAST_TWO' } : {}),
  ...(field.key === 'processo.mes' ? { x: 0.60, width: 0.20, align: 'left' } : {}),
  height: 0.019,
  baseline: Number((field.y + (Number(field.fontSize) <= 9 ? 0.009 : 0.010)).toFixed(6))
}))

export const OFFICIAL_ENGINE_DECLARATION_REQUIRED_FIELDS = [
  'requerente.nome',
  'requerente.rg',
  'requerente.orgao_expedidor',
  'requerente.cpf',
  'endereco.logradouro',
  'endereco.numero',
  'endereco.bairro',
  'endereco.municipio',
  'endereco.cep',
  'motor.numero_instalado',
  'veiculo.marca_modelo',
  'veiculo.placa',
  'veiculo.chassi',
  'processo.cidade',
  'processo.dia',
  'processo.mes',
  'processo.ano'
]

export function officialEngineDeclarationConfig(source = null) {
  return {
    format: PDF_FORM_FORMAT,
    coordinateSystem: PDF_FORM_COORDINATE_SYSTEM,
    fields: OFFICIAL_ENGINE_DECLARATION_FIELDS.map((field) => ({ ...field })),
    variables: OFFICIAL_ENGINE_DECLARATION_FIELDS.map((field) => field.key),
    source: source || null
  }
}

export function parsePdfTemplateConfig(value) {
  let parsed = value
  try { parsed = typeof value === 'string' ? JSON.parse(value) : value } catch { return null }
  return parsed && !Array.isArray(parsed) && parsed.format === PDF_FORM_FORMAT ? { ...parsed, coordinateSystem: parsed.coordinateSystem || PDF_FORM_COORDINATE_SYSTEM } : null
}
