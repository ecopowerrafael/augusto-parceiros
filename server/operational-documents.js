export const DOCUMENT_PURPOSES = new Set(['INFORMATIONAL', 'FOR_SIGNATURE', 'FOR_REVIEW', 'AUTHORIZATION', 'FINAL_DOCUMENT', 'OTHER'])
export const DOCUMENT_REQUEST_STATUSES = new Set(['PENDING', 'PARTIALLY_RECEIVED', 'RECEIVED', 'APPROVED', 'CANCELLED', 'REPLACEMENT_REQUIRED'])

export function normalizeDocumentPurpose(value) {
  const purpose = String(value || 'FOR_REVIEW').trim().toUpperCase()
  return DOCUMENT_PURPOSES.has(purpose) ? purpose : null
}

export function normalizeDocumentRequest(input = {}) {
  const documentCode = String(input.documentCode || '').trim().slice(0, 80)
  const documentName = String(input.documentName || '').trim().slice(0, 180)
  const description = String(input.description || '').trim().slice(0, 1000) || null
  const purpose = normalizeDocumentPurpose(input.purpose)
  const requirementType = String(input.requirementType || 'REQUIRED').trim().toUpperCase()
  const requiresSignature = Boolean(input.requiresSignature)
  if (!documentCode || !documentName || !purpose || !['REQUIRED', 'OPTIONAL'].includes(requirementType)) throw Object.assign(new Error('DOCUMENT_REQUEST_INVALID'), { code: 'DOCUMENT_REQUEST_INVALID' })
  if (requiresSignature && purpose !== 'FOR_SIGNATURE') throw Object.assign(new Error('DOCUMENT_SIGNATURE_PURPOSE_REQUIRED'), { code: 'DOCUMENT_SIGNATURE_PURPOSE_REQUIRED' })
  return { documentCode, documentName, description, purpose, requirementType, requiresSignature }
}

export function documentRequestView(row) {
  return {
    id: row.id,
    orderId: row.order_id,
    documentCode: row.document_code,
    documentName: row.document_name,
    description: row.description,
    requirementType: row.requirement_type,
    purpose: row.purpose,
    recipientUserId: row.recipient_user_id,
    dueAt: row.due_at,
    status: row.status,
    requiresSignature: Boolean(row.requires_signature),
    returnDocumentId: row.return_document_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function operationalDocumentView(row) {
  return {
    id: row.id,
    orderId: row.order_id,
    requestId: row.request_id,
    documentCode: row.document_code,
    documentName: row.document_name,
    description: row.description,
    contentType: row.content_type,
    fileSize: Number(row.file_size || 0),
    status: row.status,
    direction: row.direction || 'CLIENT_TO_TEAM',
    purpose: row.purpose || 'FOR_REVIEW',
    recipientUserId: row.recipient_user_id,
    requiresSignature: Boolean(row.requires_signature),
    rejectionReason: row.rejection_reason,
    requestedAt: row.requested_at,
    dueAt: row.due_at,
    uploadedAt: row.uploaded_at,
    reviewedAt: row.reviewed_at,
  }
}

export function operationalDocumentGroups({ requests = [], documents = [] } = {}) {
  return {
    toSend: requests.filter((request) => ['PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED'].includes(String(request.status))),
    receivedFromTeam: documents.filter((document) => String(document.direction) === 'ADMIN_TO_USER'),
    submittedAndReviewed: documents.filter((document) => String(document.direction) !== 'ADMIN_TO_USER' && ['RECEIVED', 'APPROVED', 'REJECTED'].includes(String(document.status))),
  }
}

const pendingOperationalStatuses = new Set(['PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED'])
const receivedOperationalStatuses = new Set(['RECEIVED', 'APPROVED'])

export function operationalChecklist({ configuredDocuments = [], requests = [] } = {}) {
  const requiredRequests = requests.filter((request) => String(request.requirement_type || request.requirementType || 'REQUIRED').toUpperCase() === 'REQUIRED')
  const pendingRequests = requiredRequests.filter((request) => pendingOperationalStatuses.has(String(request.status || '').toUpperCase()))
  const receivedRequests = requiredRequests.filter((request) => receivedOperationalStatuses.has(String(request.status || '').toUpperCase()))
  const rejectedRequests = requiredRequests.filter((request) => String(request.status || '').toUpperCase() === 'REJECTED')
  const hasRequirements = configuredDocuments.length > 0
  const complete = hasRequirements && requiredRequests.length > 0 && pendingRequests.length === 0 && rejectedRequests.length === 0 && receivedRequests.length === requiredRequests.length
  return {
    state: !hasRequirements ? 'NOT_REQUIRED' : requiredRequests.length === 0 ? 'UNAVAILABLE' : complete ? 'COMPLETE' : 'PENDING',
    hasRequirements,
    requiredCount: requiredRequests.length,
    pendingCount: pendingRequests.length,
    receivedCount: receivedRequests.length,
    rejectedCount: rejectedRequests.length,
    complete,
  }
}

export function normalizeOperationalData(input = {}) {
  const source = input && typeof input === 'object' ? input : {}
  const data = source.data && typeof source.data === 'object' ? source.data : {}
  const sourceMetadata = source.sourceMetadata && typeof source.sourceMetadata === 'object' ? source.sourceMetadata : {}
  const allowedGroups = ['partes', 'endereco', 'veiculo', 'motor', 'processo']
  const normalizedData = Object.fromEntries(allowedGroups.filter((key) => data[key] && typeof data[key] === 'object').map((key) => [key, data[key]]))
  const normalizedSources = Object.fromEntries(Object.entries(sourceMetadata).filter(([key, value]) => allowedGroups.includes(key) && value && typeof value === 'object'))
  const serialized = JSON.stringify({ data: normalizedData, sourceMetadata: normalizedSources })
  if (serialized.length > 100000) throw Object.assign(new Error('OPERATIONAL_DATA_TOO_LARGE'), { code: 'OPERATIONAL_DATA_TOO_LARGE' })
  return { data: normalizedData, sourceMetadata: normalizedSources }
}
