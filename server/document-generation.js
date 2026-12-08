/* global Buffer */
import { createHash, randomUUID } from 'node:crypto'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import fs from 'node:fs/promises'
import path from 'node:path'
import { assertPrivateStoragePath, ensurePrivateDocumentsStorage, privateDocumentsRoot } from './private-storage.js'
import { isEngineServiceCode, isNoInvoiceServiceCode } from './service-codes.js'
import { formatCpf } from './cpf.js'
import { normalizePdfFieldGeometry } from '../shared/pdf-form-layout.js'

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN = 56
const ALLOWED_DOCUMENT_TYPES = new Set(['POWER_OF_ATTORNEY', 'LEGAL_DECLARATION', 'OTHER'])

const parseJson = (value, fallback = {}) => {
  if (value && typeof value === 'object') return value
  try { return value ? JSON.parse(String(value)) : fallback } catch { return fallback }
}
const text = (value) => String(value ?? '').trim()
const isTrue = (value) => value === true || ['1', 'TRUE', 'YES', 'SIM', 'PJ'].includes(String(value ?? '').trim().toUpperCase())
export function isLegalEntityData(parts = {}) {
  const explicit = parts.pessoa_juridica ?? parts.pessoaJuridica ?? parts.isLegalEntity ?? parts.tipo_pessoa ?? parts.personType
  if (explicit !== undefined && explicit !== null && String(explicit).trim() !== '') return isTrue(explicit)
  return Boolean(text(parts.cnpj) && text(parts.razao_social || parts.companyName))
}
const formatAddress = (address = {}) => [address.logradouro, address.numero && `nº ${address.numero}`, address.complemento, address.bairro, address.municipio, address.uf, address.cep].filter(Boolean).join(', ')
const representativeAddress = (representative = {}) => representative.address || formatAddress({ logradouro: representative.street, numero: representative.address_number || representative.addressNumber, complemento: representative.complement, bairro: representative.neighborhood, municipio: representative.municipality, uf: representative.address_uf || representative.addressUf, cep: representative.cep })
const formatDocumentDate = (value) => { const raw = text(value); const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw); if (!match) return raw; const months = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']; return `${Number(match[3])} de ${months[Number(match[2]) - 1]} de ${match[1]}` }

export function buildDocumentValues({ order, operationalData = {}, representative = {}, process = {} } = {}) {
  const data = parseJson(operationalData)
  const parts = data.partes || {}
  const address = data.endereco || {}
  const vehicle = data.veiculo || {}
  const motor = data.motor || {}
  const processData = data.processo || {}
  const vehicleModel = vehicle.marca_modelo || vehicle.marcaModelo || [vehicle.marca, vehicle.modelo].filter(Boolean).join(' / ')
  const legalEntity = isLegalEntityData(parts)
  const hasSocialName = parts.possui_nome_social ?? parts.possuiNomeSocial
  const processDate = text(process.data || processData.data || new Date().toISOString().slice(0, 10))
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(processDate)
  const months = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
  const processDay = text(process.dia || processData.dia || (dateParts ? dateParts[3] : ''))
  const processMonth = text(process.mes || processData.mes || (dateParts ? months[Number(dateParts[2]) - 1] : ''))
  const processYear = text(process.ano || processData.ano || (dateParts ? dateParts[1] : ''))
  const values = {
    'requerente.nome': text(parts.nome || parts.name),
    'requerente.nome_social': hasSocialName === false || String(hasSocialName).toLowerCase() === 'false' ? '' : text(parts.nome_social || parts.socialName),
    'requerente.nacionalidade': text(parts.nacionalidade || parts.nationality),
    'requerente.estado_civil': text(parts.estado_civil || parts.maritalStatus),
    'requerente.profissao': text(parts.profissao || parts.profession),
    'requerente.cpf': formatCpf(parts.cpf),
    'requerente.rg': text(parts.rg),
    'requerente.orgao_expedidor': text(parts.orgao_expedidor || parts.issuingAuthority || parts.rg_orgao_expedidor),
    'requerente.uf_expedicao': text(parts.uf_expedicao || parts.issuingUf || parts.rg_uf_expedicao),
    'requerente.pessoa_juridica_admin': legalEntity && isTrue(parts.pessoa_juridica_admin ?? parts.pessoaJuridicaAdmin ?? parts.isLegalRepresentative) ? 'Sim' : '',
    'requerente.cnpj': legalEntity ? text(parts.cnpj) : '',
    'requerente.razao_social': legalEntity ? text(parts.razao_social || parts.companyName) : '',
    'endereco.completo': text(address.completo || address.full || formatAddress(address)),
    'endereco.logradouro': text(address.logradouro || address.street),
    'endereco.numero': text(address.numero || address.addressNumber),
    'endereco.complemento': text(address.complemento || address.complement),
    'endereco.bairro': text(address.bairro || address.neighborhood),
    'endereco.municipio': text(address.municipio || address.city || address.municipality),
    'endereco.cep': text(address.cep || address.zipCode),
    'veiculo.placa': text(vehicle.placa || vehicle.plate || order?.vehicle_plate),
    'veiculo.renavam': text(vehicle.renavam),
    'veiculo.chassi': text(vehicle.chassi || vehicle.vin),
    'veiculo.marca_modelo': text(vehicleModel),
    'veiculo.ano_fabricacao': text(vehicle.ano_fabricacao || vehicle.yearManufacture),
    'veiculo.ano_modelo': text(vehicle.ano_modelo || vehicle.modelYear),
    'motor.numero_instalado': text(motor.numero_instalado || motor.numeroMotor || motor.installed_number),
    'procurador.nome': text(representative.full_name || representative.fullName || representative.name),
    'procurador.cpf': text(representative.cpf),
    'procurador.rg': text(representative.rg),
    'procurador.endereco': text(representativeAddress(representative)),
    'procurador.profissao': text(representative.profession),
    'procurador.estado_civil': text(representative.marital_status || representative.maritalStatus),
    'procurador.nacionalidade': text(representative.nationality),
    'procurador.orgao_expedidor': text(representative.issuing_authority || representative.issuingAuthority),
    'procurador.uf_expedicao': text(representative.issuing_uf || representative.issuingUf),
    'procurador.cep': text(representative.cep),
    'procurador.logradouro': text(representative.street),
    'procurador.numero': text(representative.address_number || representative.addressNumber),
    'procurador.complemento': text(representative.complement),
    'procurador.bairro': text(representative.neighborhood),
    'procurador.municipio': text(representative.municipality),
    'procurador.uf': text(representative.address_uf || representative.addressUf),
    'processo.servico': text(process.servico || process.service || order?.service_name || order?.service_code),
    'processo.finalidade': text(process.finalidade || process.purpose || processData.finalidade),
    'processo.poderes': text(process.poderes || process.powers || processData.poderes),
    'processo.data': formatDocumentDate(processDate),
    'processo.cidade': text(process.cidade || processData.cidade || address.municipio),
    'processo.dia': processDay,
    'processo.mes': processMonth,
    'processo.ano': processYear,
    'processo.validade': text(process.validade || process.validity || processData.validade)
  }
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value || null]))
}

const comparableText = (value) => text(value).toLocaleUpperCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9]/g, '')
const comparableDigits = (value) => text(value).replace(/\D/g, '')
const snapshotValue = (snapshot, paths) => { const parsed = parseJson(snapshot, {}); const roots = [parsed, parsed?.values, parsed?.input, parsed?.technical, parsed?.vehicle_target, parsed?.engine]; for (const pathKey of paths) { for (const root of roots) { if (!root || typeof root !== 'object') continue; if (root[pathKey] !== undefined && root[pathKey] !== null) return root[pathKey]; const value = pathKey.split('.').reduce((current, key) => current && typeof current === 'object' ? current[key] : undefined, root); if (value !== undefined && value !== null) return value } } return null }
export function documentConsistencyIssues({ order = {}, budget = {}, operationalData = {}, values = {} } = {}) {
  const issues = []; const vehicle = operationalData?.veiculo && typeof operationalData.veiculo === 'object' ? operationalData.veiculo : {}; const parts = operationalData?.partes && typeof operationalData.partes === 'object' ? operationalData.partes : {}
  const orderPlate = order.vehicle_plate || snapshotValue(order.technical_snapshot, ['veiculo.placa', 'vehicle.plate', 'plate']) || snapshotValue(budget.input_snapshot, ['veiculo.placa', 'vehicle.plate', 'plate']); const documentPlate = vehicle.placa || vehicle.plate || values['veiculo.placa']; if (orderPlate && documentPlate && comparableText(orderPlate) !== comparableText(documentPlate)) issues.push({ code: 'DOCUMENT_VEHICLE_PLATE_MISMATCH', fields: ['veiculo.placa'] })
  const customer = parseJson(order.customer_snapshot, {}); const expectedCpf = customer.cpf || customer.document || customer.documentNumber; const documentCpf = values['requerente.cpf'] || parts.cpf; if (expectedCpf && documentCpf && comparableDigits(expectedCpf) && comparableDigits(expectedCpf) !== comparableDigits(documentCpf)) issues.push({ code: 'DOCUMENT_OWNER_IDENTIFICATION_MISMATCH', fields: ['requerente.cpf'] })
  const expectedType = order.vehicle_type || snapshotValue(order.technical_snapshot, ['veiculo.tipo', 'vehicle.type', 'vehicleType']) || snapshotValue(budget.input_snapshot, ['veiculo.tipo', 'vehicle.type', 'vehicleType']); const documentType = vehicle.tipo || vehicle.type || snapshotValue(operationalData, ['vehicle.type', 'vehicleType']); if (expectedType && documentType && comparableText(expectedType) !== comparableText(documentType)) issues.push({ code: 'DOCUMENT_VEHICLE_TYPE_MISMATCH', fields: ['veiculo.tipo'] })
  const expectedMotor = snapshotValue(order.technical_snapshot, ['motor.numero_instalado', 'motor.installed_number', 'engine.installed_number']) || snapshotValue(budget.input_snapshot, ['motor.numero_instalado', 'motor.installed_number', 'engine.installed_number']) || snapshotValue(budget.result_snapshot, ['motor.numero_instalado', 'motor.installed_number', 'engine.installed_number']); const documentMotor = values['motor.numero_instalado'] || operationalData?.motor?.numero_instalado; if (expectedMotor && documentMotor && comparableText(expectedMotor) !== comparableText(documentMotor)) issues.push({ code: 'DOCUMENT_INSTALLED_ENGINE_MISMATCH', fields: ['motor.numero_instalado'] })
  return issues
}

export function checkDocumentEligibility({ template, order, budget = {}, operationalData = {}, humanReviewStatus, values, ecvUploaded = true } = {}) {
  const type = String(template?.documentType || template?.document_type || '')
  const serviceCode = String(order?.service_code || order?.serviceCode || '')
  if (!ALLOWED_DOCUMENT_TYPES.has(type)) return { eligible: false, code: 'DOCUMENT_TEMPLATE_TYPE_NOT_ALLOWED' }
  if (humanReviewStatus && !['REVIEWED', 'CONFIRMED'].includes(String(humanReviewStatus).toUpperCase())) return { eligible: false, code: humanReviewStatus === 'CONFLICT' ? 'DOCUMENT_DATA_CONFLICT' : 'DOCUMENT_DATA_NOT_REVIEWED' }
  const consistencyIssues = documentConsistencyIssues({ order, budget, operationalData, values })
  if (consistencyIssues.length) return { eligible: false, code: 'DOCUMENT_DATA_CONFLICT', conflicts: consistencyIssues, missing: consistencyIssues.flatMap((issue) => issue.fields || []) }
  const state = operationalData?.veiculo?.uf || operationalData?.veiculo?.state || operationalData?.['vehicle_target.state'] || order?.vehicle_state
  const templateUf = template?.ufCode || template?.uf_code
  if (templateUf && state && String(templateUf).toUpperCase() !== String(state).toUpperCase()) return { eligible: false, code: 'DOCUMENT_TEMPLATE_UF_NOT_ELIGIBLE' }
  if (type === 'LEGAL_DECLARATION') {
    if (!isEngineServiceCode(serviceCode)) return { eligible: false, code: 'DOCUMENT_TEMPLATE_SERVICE_NOT_ELIGIBLE' }
    if (!ecvUploaded) return { eligible: false, code: 'LEGAL_DECLARATION_ECV_REQUIRED', missing: ['ECV_REPORT'] }
    const snapshots = [order?.input_snapshot, order?.technical_snapshot, order?.result_snapshot, budget?.input_snapshot, budget?.result_snapshot].map((snapshot) => parseJson(snapshot, snapshot || {}))
    const invoiceAnswers = [...new Set(snapshots.map((snapshot) => { const values = snapshot?.values && typeof snapshot.values === 'object' ? snapshot.values : snapshot; return values?.['engine.has_invoice'] ?? values?.engine?.has_invoice }).filter((value) => value !== undefined && value !== null).map((value) => String(value).toUpperCase()))]
    if (invoiceAnswers.includes('YES') || invoiceAnswers.some((value) => !['YES', 'NO'].includes(value)) || (invoiceAnswers.includes('YES') && invoiceAnswers.includes('NO'))) return { eligible: false, code: 'DOCUMENT_DECLARATION_NOT_ELIGIBLE' }
    const invoiceAnswer = invoiceAnswers[0] || (isNoInvoiceServiceCode(serviceCode) ? 'NO' : null)
    if (invoiceAnswer !== 'NO') return { eligible: false, code: 'DOCUMENT_DECLARATION_NOT_ELIGIBLE' }
  }
  const required = Array.isArray(template?.requiredFields) ? template.requiredFields : parseJson(template?.required_fields_json, [])
  const optionalContactFields = new Set(['procurador.email', 'procurador.telefone', 'procurador.complemento', 'endereco.complemento'])
  const missing = required.filter((key) => !optionalContactFields.has(String(key)) && !(type === 'LEGAL_DECLARATION' && ['requerente.nome_social', 'requerente.cnpj', 'requerente.razao_social', 'requerente.pessoa_juridica_admin'].includes(String(key)) && !isLegalEntityData(operationalData?.partes || {})) && !text(values?.[key]))
  if (type === 'LEGAL_DECLARATION') {
    const parts = operationalData?.partes || {}
    if (isLegalEntityData(parts)) {
      for (const key of ['requerente.cnpj', 'requerente.razao_social', 'requerente.pessoa_juridica_admin']) if (!text(values?.[key])) missing.push(key)
    }
  }
  const distinctMissing = [...new Set(missing)]
  return distinctMissing.length ? { eligible: false, code: 'DOCUMENT_DATA_INCOMPLETE', missing: distinctMissing } : { eligible: true, missing: [] }
}

function linesFor(value, font, size, width) {
  const words = text(value).split(/\s+/).filter(Boolean); const lines = []; let current = ''
  for (const word of words) { const candidate = current ? `${current} ${word}` : word; if (font.widthOfTextAtSize(candidate, size) > width && current) { lines.push(current); current = word } else current = candidate }
  if (current) lines.push(current)
  return lines.length ? lines : ['']
}

export async function generateTextDocumentPdf({ template, values } = {}) {
  const pdf = await PDFDocument.create(); const font = await pdf.embedFont(StandardFonts.Helvetica); const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const fontSize = 10; const lineHeight = 14; const contentWidth = PAGE_WIDTH - MARGIN * 2
  let page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]); let y = PAGE_HEIGHT - MARGIN
  const content = text(template.contentText).replace(/\*\*(.*?)\*\*/g, '$1').replace(/^\s*\*\s/gm, '').replace(/\{\{\s*([a-z0-9_.]+)\s*\}\}/gi, (_match, key) => text(values?.[key]))
  const paragraphs = content.split(/\r?\n/)
  const addPage = () => { page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]); y = PAGE_HEIGHT - MARGIN }
  for (const paragraph of paragraphs) {
    const isTitle = /PROCURAÇÃO PARA REGULARIZAÇÃO VEICULAR/i.test(paragraph)
    const paragraphLines = linesFor(paragraph, isTitle ? bold : font, isTitle ? 12 : fontSize, contentWidth)
    for (const line of paragraphLines) { if (y < MARGIN + 72) addPage(); const currentFont = isTitle ? bold : font; const currentSize = isTitle ? 12 : fontSize; const width = currentFont.widthOfTextAtSize(line, currentSize); page.drawText(line, { x: isTitle ? (PAGE_WIDTH - width) / 2 : MARGIN, y, size: currentSize, font: currentFont, color: rgb(0.08, 0.09, 0.11) }); y -= lineHeight }
    y -= isTitle ? 12 : 3
  }
  if (y < MARGIN + 78) addPage()
  y -= 12; page.drawLine({ start: { x: MARGIN, y }, end: { x: MARGIN + 190, y }, thickness: 1, color: rgb(0.15, 0.15, 0.15) }); page.drawText('Assinatura', { x: MARGIN + 66, y: y - 15, size: 9, font: bold, color: rgb(0.25, 0.25, 0.25) })
  return Buffer.from(await pdf.save())
}

function fitPdfFieldText(value, font, field) {
  const clean = text(value).replace(/\s+/g, ' ')
  let size = Math.max(4, Number(field.fontSize) || 10)
  const minimum = Math.min(size, Math.max(4, Number(field.minFontSize) || 6))
  const maxWidth = Math.max(1, Number(field.width) || 1)
  const maxHeight = Math.max(1, Number(field.height) || 1)
  while (size > minimum && (font.widthOfTextAtSize(clean, size) > maxWidth || font.heightAtSize(size) > maxHeight)) size = Math.max(minimum, size - 0.25)
  if (font.widthOfTextAtSize(clean, size) > maxWidth + 0.1 || font.heightAtSize(size) > maxHeight + 0.1) return null
  return { clean, size }
}

export function formatPdfFieldValue(value, field = {}) {
  const raw = text(value)
  if (field.transform === 'YEAR_LAST_TWO' || field.dateTransform === 'YEAR_LAST_TWO') return /^\d{4}$/.test(raw) ? raw.slice(-2) : raw
  return raw
}

export function calculatePdfFieldBaselineY(field, pageSize, boxTop, boxHeight, fontSize) {
  if (Number.isFinite(Number(field.baseline))) return Math.max(0, Math.min(pageSize.height, pageSize.height - (Number(field.baseline) + (Number(field.verticalOffset) || 0)) * pageSize.height))
  // Legacy templates did not persist a baseline. Keep their conversion stable while all new/default fields use the explicit baseline path.
  const legacyOffsetPoints = 8
  return pageSize.height - (pageSize.height - boxTop - boxHeight + Math.max(0, (boxHeight - fontSize) / 2) + legacyOffsetPoints)
}

export async function overlayPdfFields({ pdf, values = {}, pdfFields = [] } = {}) {
  const pages = pdf.getPages(); const embeddedFont = await pdf.embedFont(StandardFonts.Helvetica)
  for (const field of pdfFields) {
      const value = formatPdfFieldValue(values?.[field.key], field)
      if (value === undefined || value === null || !text(value)) continue
      const page = pages[Math.max(0, Number(field.page) || 0)]
      if (!page) throw Object.assign(new Error('DOCUMENT_TEMPLATE_PAGE_NOT_FOUND'), { code: 'DOCUMENT_TEMPLATE_PAGE_NOT_FOUND', field: field.key })
      const pageSize = page.getSize(); const geometry = normalizePdfFieldGeometry(field); const boxWidth = Math.max(1, Math.min(pageSize.width, Number(geometry.width) * pageSize.width)); const boxHeight = Math.max(1, Math.min(pageSize.height, Number(geometry.height) * pageSize.height)); const boxX = Math.max(0, Math.min(pageSize.width - boxWidth, Number(geometry.x) * pageSize.width)); const boxTop = Math.max(0, Math.min(pageSize.height - boxHeight, Number(geometry.y) * pageSize.height)); const fitted = fitPdfFieldText(value, embeddedFont, { ...geometry, width: boxWidth, height: boxHeight });
      if (!fitted) throw Object.assign(new Error('DOCUMENT_PDF_FIELD_OVERFLOW'), { code: 'DOCUMENT_PDF_FIELD_OVERFLOW', field: field.key })
      const textWidth = embeddedFont.widthOfTextAtSize(fitted.clean, fitted.size); const align = geometry.align === 'right' ? 'right' : geometry.align === 'center' ? 'center' : 'left'; const x = align === 'right' ? boxX + boxWidth - textWidth : align === 'center' ? boxX + (boxWidth - textWidth) / 2 : boxX; const y = calculatePdfFieldBaselineY(geometry, pageSize, boxTop, boxHeight, fitted.size);
      page.drawText(fitted.clean, { x, y, size: fitted.size, font: embeddedFont, color: rgb(0.05, 0.05, 0.05), maxWidth: boxWidth })
  }
  return pdf
}

export async function generateBaseDocumentPdf({ baseBytes, values, pdfFields = [] } = {}) {
  const pdf = await PDFDocument.load(baseBytes)
  if (Array.isArray(pdfFields) && pdfFields.length) return Buffer.from(await (await overlayPdfFields({ pdf, values, pdfFields })).save())
  const form = pdf.getForm(); const fields = form.getFields()
  if (!fields.length) throw Object.assign(new Error('DOCUMENT_TEMPLATE_BASE_MAPPING_REQUIRED'), { code: 'DOCUMENT_TEMPLATE_BASE_MAPPING_REQUIRED' })
  for (const field of fields) { const name = field.getName(); const value = values?.[name] ?? values?.[name.replace(/^docmotor\./, '')]; if (value === undefined || value === null) continue; if ('setText' in field) field.setText(text(value)) }
  return Buffer.from(await pdf.save())
}

export async function generateDocumentPdf({ template, values, baseBytes } = {}) {
  return baseBytes ? generateBaseDocumentPdf({ baseBytes, values, pdfFields: template?.pdfFields || [] }) : generateTextDocumentPdf({ template, values })
}

export function generationStorageKey({ orderId, generationId }) { return path.posix.join('generated-documents', String(orderId), `${generationId}.pdf`) }
export function hashGeneratedDocument(buffer) { return createHash('sha256').update(buffer).digest('hex') }
export async function writeGeneratedDocument({ orderId, generationId, buffer } = {}) {
  const root = privateDocumentsRoot(); await ensurePrivateDocumentsStorage({ root }); const storageKey = generationStorageKey({ orderId, generationId }); const filePath = await assertPrivateStoragePath({ root, storageKey }); await fs.mkdir(path.dirname(filePath), { recursive: true, mode: 0o700 }); await fs.writeFile(filePath, buffer, { flag: 'wx', mode: 0o600 }); return { storageKey, filePath, size: buffer.length, sha256: hashGeneratedDocument(buffer) }
}

export const newGenerationId = () => randomUUID()
