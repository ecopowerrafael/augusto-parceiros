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

export function requestedDocumentSnapshot(value) {
  let parsed = value
  if (typeof parsed === 'string') { try { parsed = JSON.parse(parsed) } catch { return [] } }
  if (!Array.isArray(parsed)) return []
  return parsed.filter((item) => item && typeof item === 'object' && String(item.document_code || '').trim()).map((item) => ({ documentCode: String(item.document_code).trim(), name: String(item.name || item.document_code).trim(), description: String(item.description || '').trim() || null, purpose: String(item.purpose || 'FOR_REVIEW').trim().toUpperCase(), requirementType: String(item.requirement_type || 'OPTIONAL') }))
}

export function basicOperationalDocumentsForService(serviceCode) {
  if (!isRegularizationServiceCode(serviceCode)) return []
  return [
    { documentCode: 'VEHICLE_REGISTRATION', documentName: 'CRLV — Documento do veículo', description: 'Envie o documento do veículo.', purpose: 'FOR_REVIEW' },
    { documentCode: 'OWNER_IDENTIFICATION', documentName: 'CNH — documento de identificação', description: 'Caso a ATPV-e ou o recibo de transferência já esteja preenchido, anexe a CNH da pessoa em cujo nome foi preenchido o recibo ou realizada a comunicação de venda.', purpose: 'FOR_REVIEW' },
    ...(String(serviceCode || '').toUpperCase().startsWith('ENGINE_') ? [{ documentCode: 'ECV_REPORT', documentName: 'Laudo de vistoria ECV', description: 'Envie o laudo ECV quando esta etapa for solicitada pela equipe.', purpose: 'FOR_REVIEW' }] : []),
  ]
}

export function operationalDocumentsForOrder({ serviceCode, snapshot } = {}) {
  const snapshotDocuments = requestedDocumentSnapshot(snapshot).map((item) => ({ documentCode: item.documentCode, documentName: item.name, description: item.description, purpose: item.purpose || 'FOR_REVIEW', requirementType: item.requirementType === 'REQUIRED' ? 'REQUIRED' : 'OPTIONAL' }))
  const all = [...snapshotDocuments, ...basicOperationalDocumentsForService(serviceCode)]
  const unique = all.filter((document, index, documents) => documents.findIndex((item) => item.documentCode === document.documentCode) === index)
  const mandatoryCodes = new Set(['VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION'])
  return unique.map((document) => mandatoryCodes.has(document.documentCode) ? { ...document, requirementType: 'REQUIRED' } : document)
}
