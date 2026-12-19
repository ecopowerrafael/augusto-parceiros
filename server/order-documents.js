/* global Buffer */

import { createHash } from 'node:crypto'
import { privateStoragePath } from './private-storage.js'
import { isRegularizationServiceCode } from './service-codes.js'

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024
const signatures = {
  'application/pdf': (buffer) => buffer.subarray(0, 5).toString('ascii') === '%PDF-',
  'image/jpeg': (buffer) => buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
  'image/png': (buffer) => buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
}

export function detectDocumentContentType(buffer) {
  if (!buffer || typeof buffer.subarray !== 'function') return null
  if (signatures['application/pdf'](buffer)) return 'application/pdf'
  if (signatures['image/jpeg'](buffer)) return 'image/jpeg'
  if (signatures['image/png'](buffer)) return 'image/png'
  return null
}

export function validateDocumentPayload({ contentBase64, contentType }) {
  const type = String(contentType || '').toLowerCase()
  if (!Object.hasOwn(signatures, type)) throw Object.assign(new Error('DOCUMENT_TYPE_NOT_ALLOWED'), { code: 'DOCUMENT_TYPE_NOT_ALLOWED' })
  const raw = String(contentBase64 || '').replace(/^data:[^;]+;base64,/, '')
  if (!raw || !/^[A-Za-z0-9+/=\r\n]+$/.test(raw)) throw Object.assign(new Error('DOCUMENT_CONTENT_INVALID'), { code: 'DOCUMENT_CONTENT_INVALID' })
  const buffer = Buffer.from(raw, 'base64')
  if (!buffer.length || buffer.length > MAX_DOCUMENT_BYTES) throw Object.assign(new Error('DOCUMENT_SIZE_INVALID'), { code: 'DOCUMENT_SIZE_INVALID' })
  if (!signatures[type](buffer) || detectDocumentContentType(buffer) !== type) throw Object.assign(new Error('DOCUMENT_SIGNATURE_INVALID'), { code: 'DOCUMENT_SIGNATURE_INVALID' })
  return { buffer, size: buffer.length, sha256: createHash('sha256').update(buffer).digest('hex') }
}

export function documentStorageKey({ orderId, documentId, contentType }) {
  const ext = contentType === 'application/pdf' ? 'pdf' : contentType === 'image/png' ? 'png' : 'jpg'
  return `${orderId}/${documentId}.${ext}`
}

export { privateStoragePath }

export const OPERATIONAL_STATUSES = new Set(['AWAITING_PAYMENT', 'PAID', 'DOCUMENTATION_PENDING', 'DOCUMENTS_RECEIVED', 'IN_ANALYSIS', 'IN_PROCESSING', 'AWAITING_INSPECTION', 'AWAITING_CSV', 'PROTOCOLLED', 'COMPLETED', 'SUSPENDED', 'DENIED', 'CANCELLED'])

// Financial confirmation is authoritative; operational actions cannot undo it.
export function operationalTransitions(order, { administrative = false } = {}) {
  const current = String(order.operational_status || '')
  if (['COMPLETED', 'CANCELLED'].includes(current)) return []
  if (order.financial_status !== 'PAID') return ['CANCELLED']
  if (administrative) return [...OPERATIONAL_STATUSES].filter((status) => !['AWAITING_PAYMENT', 'PAID', current].includes(status))
  const transitions = {
    AWAITING_PAYMENT: ['DOCUMENTATION_PENDING'], PAID: ['DOCUMENTATION_PENDING'],
    DOCUMENTATION_PENDING: ['DOCUMENTS_RECEIVED', 'SUSPENDED', 'CANCELLED'],
    DOCUMENTS_RECEIVED: ['IN_ANALYSIS', 'DOCUMENTATION_PENDING', 'SUSPENDED', 'CANCELLED'],
    IN_ANALYSIS: ['IN_PROCESSING', 'DOCUMENTATION_PENDING', 'AWAITING_INSPECTION', 'AWAITING_CSV', 'DENIED', 'SUSPENDED', 'CANCELLED'],
    IN_PROCESSING: ['PROTOCOLLED', 'AWAITING_INSPECTION', 'AWAITING_CSV', 'DOCUMENTATION_PENDING', 'COMPLETED', 'SUSPENDED', 'CANCELLED'],
    AWAITING_INSPECTION: ['IN_ANALYSIS', 'IN_PROCESSING', 'SUSPENDED', 'CANCELLED'],
    AWAITING_CSV: ['IN_ANALYSIS', 'IN_PROCESSING', 'SUSPENDED', 'CANCELLED'],
    PROTOCOLLED: ['COMPLETED', 'DOCUMENTATION_PENDING', 'DENIED', 'SUSPENDED', 'CANCELLED'],
    SUSPENDED: ['IN_ANALYSIS', 'DOCUMENTATION_PENDING', 'CANCELLED'], DENIED: ['IN_ANALYSIS', 'CANCELLED'],
  }
  return transitions[current] || []
}

export function orderCompletionRequirements({ order, requests = [], tasks = [], externalEvents = [] }) {
  const configured = operationalDocumentsForOrder({ serviceCode: order.service_code, snapshot: order.documents_snapshot, technicalSnapshot: order.technical_snapshot, resultSnapshot: order.technical_snapshot })
  const effective = collapseEquivalentOperationalRequests({ serviceCode: order.service_code, requests: requests.filter((row) => row.status !== 'CANCELLED') })
  const completionCode = (code) => ['POWER_OF_ATTORNEY', 'ENGINE_ORIGIN_DECLARATION'].includes(code) ? `${code}_SIGNED` : code
  const required = new Map([...configured, ...effective].filter((item) => item.requirementType === 'REQUIRED').map((item) => [completionCode(item.documentCode), item]))
  const external = new Set(externalEvents.filter((event) => effective.some((row) => row.id === event.requestId && row.status === 'APPROVED')).map((event) => completionCode(event.documentCode)))
  const requirements = [{ code: 'PAYMENT', label: 'Pagamento confirmado', satisfied: order.financial_status === 'PAID', section: 'financial' }]
  for (const [code, item] of required) {
    const name = item.documentName || item.name || 'Documento obrigatório'
    const signature = code.endsWith('_SIGNED') && !String(name).toLowerCase().includes('assinad') ? ' — versão assinada' : ''
    requirements.push({ code, label: `${name}${signature} conferido e aprovado`, satisfied: external.has(code) || effective.some((row) => row.documentCode === code && row.status === 'APPROVED'), section: 'documents' })
  }
  const pendingTasks = tasks.filter((task) => !['DONE', 'CANCELLED'].includes(task.status))
  if (!pendingTasks.length) requirements.push({ code: 'TASKS', label: 'Tarefas operacionais encerradas', satisfied: true, section: 'tasks' })
  for (const task of pendingTasks) requirements.push({ code: `TASK:${task.id}`, label: `Encerrar tarefa: ${task.title || 'Tarefa operacional pendente'}`, satisfied: false, section: 'tasks' })
  return { ready: requirements.every((item) => item.satisfied), requirements }
}
const ECV_EQUIVALENT_CODES = new Set(['INSPECTION_REPORT', 'ECV_REPORT'])

export function canonicalOperationalDocumentCode({ serviceCode, documentCode } = {}) {
  const normalizedService = String(serviceCode || '').toUpperCase()
  const normalizedCode = String(documentCode || '').trim().toUpperCase()
  return normalizedService.startsWith('ENGINE_') && ECV_EQUIVALENT_CODES.has(normalizedCode) ? 'ECV_REPORT' : normalizedCode
}

export function operationalDocumentCodesForLookup({ serviceCode, documentCode } = {}) {
  const canonical = canonicalOperationalDocumentCode({ serviceCode, documentCode })
  return canonical === 'ECV_REPORT' && String(serviceCode || '').toUpperCase().startsWith('ENGINE_') ? ['ECV_REPORT', 'INSPECTION_REPORT'] : [canonical]
}

export function collapseEquivalentOperationalRequests({ serviceCode, requests = [] } = {}) {
  const statusPriority = { APPROVED: 5, RECEIVED: 4, REPLACEMENT_REQUIRED: 3, PARTIALLY_RECEIVED: 2, PENDING: 1, CANCELLED: 0 }
  const groups = new Map()
  for (const request of requests) {
    const code = canonicalOperationalDocumentCode({ serviceCode, documentCode: request.documentCode })
    const current = groups.get(code)
    if (!current || (statusPriority[String(request.status || '').toUpperCase()] || 0) > (statusPriority[String(current.status || '').toUpperCase()] || 0)) groups.set(code, request)
  }
  return [...groups.values()].map((request) => request.documentCode && canonicalOperationalDocumentCode({ serviceCode, documentCode: request.documentCode }) === 'ECV_REPORT' ? { ...request, documentCode: 'ECV_REPORT', documentName: 'Laudo de vistoria veicular (ECV)' } : request)
}

export function requestedDocumentSnapshot(value) {
  let parsed = value
  if (typeof parsed === 'string') { try { parsed = JSON.parse(parsed) } catch { return [] } }
  if (!Array.isArray(parsed)) return []
  return parsed.filter((item) => item && typeof item === 'object' && String(item.document_code || '').trim()).map((item) => ({ documentCode: String(item.document_code).trim(), name: String(item.name || item.document_code).trim(), description: String(item.description || '').trim() || null, purpose: String(item.purpose || 'FOR_REVIEW').trim().toUpperCase(), requirementType: String(item.requirement_type || 'OPTIONAL') }))
}

function parseSnapshot(value) {
  if (value && typeof value === 'object') return value
  try { return value ? JSON.parse(String(value)) : {} } catch { return {} }
}

function snapshotValue(snapshot, key) {
  const parsed = parseSnapshot(snapshot)
  const values = parsed.values && typeof parsed.values === 'object' ? parsed.values : parsed
  return values[key] ?? values.engine?.has_invoice ?? null
}

export function engineInvoiceAnswer({ serviceCode, inputSnapshot, technicalSnapshot, resultSnapshot } = {}) {
  if (!String(serviceCode || '').toUpperCase().startsWith('ENGINE_')) return null
  const values = [inputSnapshot, technicalSnapshot, resultSnapshot]
    .map((snapshot) => snapshotValue(snapshot, 'engine.has_invoice'))
    .filter((value) => value !== null && value !== undefined && String(value).trim())
    .map((value) => String(value).trim().toUpperCase())
  if (values.includes('YES') && !values.includes('NO')) return 'YES'
  if (values.includes('NO') && !values.includes('YES')) return 'NO'
  if (String(serviceCode || '').toUpperCase() === 'ENGINE_NO_INVOICE') return 'NO'
  return null
}

export function engineOriginDocumentForAnswer({ answer } = {}) {
  if (answer === 'YES') return { documentCode: 'ENGINE_INVOICE', documentName: 'Nota fiscal do motor', description: 'Envie a nota fiscal de aquisição do motor instalado no veículo. O documento será analisado pela nossa equipe.', purpose: 'FOR_REVIEW', requirementType: 'REQUIRED' }
  if (answer === 'NO') return { documentCode: 'ENGINE_ORIGIN_DECLARATION', documentName: 'Declaração de procedência lícita', description: 'Gere, assine e envie a declaração de procedência lícita do motor quando solicitada pela equipe.', purpose: 'FOR_SIGNATURE', requirementType: 'REQUIRED' }
  return null
}

export function shouldRequireVehicleSaleDocument() {
  return false
}

export const TRANSFER_GENERIC_DOCUMENT_CODES = new Set(['SALE_DOCUMENT', 'VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION', 'POWER_OF_ATTORNEY', 'PROOF_OF_ADDRESS'])
const pendingTransferStatuses = new Set(['PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED'])
export const isVehicleTransfer = (serviceCode) => String(serviceCode || '').toUpperCase() === 'VEHICLE_TRANSFER'
export const filterTransferOperationalRequests = ({ serviceCode, requests = [], includePendingGeneric = false } = {}) => !isVehicleTransfer(serviceCode) || includePendingGeneric
  ? requests
  : requests.filter((request) => !(TRANSFER_GENERIC_DOCUMENT_CODES.has(String(request?.documentCode || request?.document_code || '').toUpperCase()) && pendingTransferStatuses.has(String(request?.status || '').toUpperCase())))

export function basicOperationalDocumentsForService(serviceCode) {
  if (!isRegularizationServiceCode(serviceCode)) return []
  if (isVehicleTransfer(serviceCode)) return []
  return [
    { documentCode: 'VEHICLE_REGISTRATION', documentName: 'CRLV — Documento do veículo', description: 'Envie o documento do veículo.', purpose: 'FOR_REVIEW' },
    { documentCode: 'OWNER_IDENTIFICATION', documentName: 'CNH — documento de identificação', description: 'Caso a ATPV-e ou o recibo de transferência já esteja preenchido, anexe a CNH da pessoa em cujo nome foi preenchido o recibo ou realizada a comunicação de venda.', purpose: 'FOR_REVIEW' },
    { documentCode: 'POWER_OF_ATTORNEY', documentName: 'Procuração para regularização veicular', description: 'Documento obrigatório para representarmos você perante o Detran. Gere a procuração nesta página depois de enviar o CRLV, a identificação e o endereço.', purpose: 'FOR_SIGNATURE', requirementType: 'REQUIRED' },
    ...(String(serviceCode || '').toUpperCase().startsWith('ENGINE_') ? [{ documentCode: 'ECV_REPORT', documentName: 'Laudo de vistoria veicular (ECV)', description: 'Envie o laudo de vistoria veicular (ECV) após realizá-lo. A equipe analisará o documento mesmo que esteja vencido.', purpose: 'FOR_REVIEW' }] : []),
  ]
}

export function operationalDocumentsForOrder({ serviceCode, snapshot, inputSnapshot, technicalSnapshot, resultSnapshot } = {}) {
  const invoiceAnswer = engineInvoiceAnswer({ serviceCode, inputSnapshot, technicalSnapshot, resultSnapshot })
  const requested = requestedDocumentSnapshot(snapshot)
  const preserveHistoricalSaleDocument = String(serviceCode || '').toUpperCase() === 'VEHICLE_TRANSFER' && requested.some((item) => item.documentCode === 'SALE_DOCUMENT')
  const snapshotDocuments = requested
    .filter((item) => !isVehicleTransfer(serviceCode) || !TRANSFER_GENERIC_DOCUMENT_CODES.has(String(item.documentCode).toUpperCase()) || (preserveHistoricalSaleDocument && item.documentCode === 'SALE_DOCUMENT'))
    .filter((item) => item.documentCode !== 'SALE_DOCUMENT' || preserveHistoricalSaleDocument)
    .filter((item) => !['ENGINE_INVOICE', 'ENGINE_ORIGIN_DECLARATION'].includes(String(item.documentCode).toUpperCase()) || (item.documentCode === 'ENGINE_INVOICE' ? invoiceAnswer === 'YES' : invoiceAnswer === 'NO'))
    .map((item) => ({ documentCode: canonicalOperationalDocumentCode({ serviceCode, documentCode: item.documentCode }), documentName: canonicalOperationalDocumentCode({ serviceCode, documentCode: item.documentCode }) === 'ECV_REPORT' ? 'Laudo de vistoria veicular (ECV)' : item.name, description: item.description, purpose: item.purpose || 'FOR_REVIEW', requirementType: item.requirementType === 'REQUIRED' ? 'REQUIRED' : 'OPTIONAL' }))
  const conditionalOriginDocument = engineOriginDocumentForAnswer({ answer: invoiceAnswer })
  const all = [...snapshotDocuments, ...basicOperationalDocumentsForService(serviceCode), ...(conditionalOriginDocument ? [conditionalOriginDocument] : [])]
  const unique = all.filter((document, index, documents) => documents.findIndex((item) => item.documentCode === document.documentCode) === index)
  const mandatoryCodes = new Set(isVehicleTransfer(serviceCode) ? [] : ['VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION', 'POWER_OF_ATTORNEY'])
  if (preserveHistoricalSaleDocument) mandatoryCodes.add('SALE_DOCUMENT')
  return unique.map((document) => mandatoryCodes.has(document.documentCode) ? { ...document, requirementType: 'REQUIRED' } : document)
}
