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
    createdAt: row.created_at,
    updatedAt: row.updated_at,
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

const documentCodeOf = (item) => String(item?.documentCode || item?.document_code || '').toUpperCase()
const documentStatusOf = (item) => String(item?.status || '').toUpperCase()
const isReceivedOperationalDocument = (item) => item && String(item.direction || '').toUpperCase() !== 'ADMIN_TO_USER' && receivedOperationalStatuses.has(documentStatusOf(item))

/**
 * A single server-side policy for the progressive client/partner document journey.
 * Persisted requests remain complete even when a step is not yet actionable.
 */
export function operationalDocumentJourney({ order = {}, configuredDocuments = [], requests = [], documents = [] } = {}) {
  const paid = String(order.financial_status || order.financialStatus || '').toUpperCase() === 'PAID'
  const transfer = String(order.service_code || order.serviceCode || '').toUpperCase() === 'VEHICLE_TRANSFER'
  const requestCodes = new Set([...configuredDocuments, ...requests].map(documentCodeOf).filter(Boolean))
  const hasReceived = (code) => {
    const normalized = String(code).toUpperCase()
    const request = requests.find((item) => documentCodeOf(item) === normalized)
    return documents.some((item) => documentCodeOf(item) === normalized && isReceivedOperationalDocument(item) && (!request || receivedOperationalStatuses.has(documentStatusOf(request))))
  }
  const missingBase = transfer ? [] : [
    !hasReceived('VEHICLE_REGISTRATION') ? 'VEHICLE_REGISTRATION' : null,
    !hasReceived('OWNER_IDENTIFICATION') ? 'OWNER_IDENTIFICATION' : null,
  ].filter(Boolean)
  const hasEcv = hasReceived('ECV_REPORT') || hasReceived('INSPECTION_REPORT')
  const powerOfAttorneyAvailable = paid && missingBase.length === 0
  const declarationAvailable = !transfer && paid && missingBase.length === 0 && hasEcv
  const visibleStep = (code) => {
    if (code === 'POWER_OF_ATTORNEY') return powerOfAttorneyAvailable
    if (code === 'ENGINE_ORIGIN_DECLARATION') return declarationAvailable
    return true
  }
  const pendingRequests = requests.filter((item) => pendingOperationalStatuses.has(documentStatusOf(item)) && String(item.requirementType || item.requirement_type || 'REQUIRED').toUpperCase() === 'REQUIRED')
  const availableRequestCodes = pendingRequests.filter((item) => visibleStep(documentCodeOf(item))).map(documentCodeOf)
  const blockedRequestCodes = pendingRequests.filter((item) => !visibleStep(documentCodeOf(item))).map(documentCodeOf)
  const requiredRequests = requests.filter((item) => String(item.requirementType || item.requirement_type || 'REQUIRED').toUpperCase() === 'REQUIRED')
  const complete = transfer ? true : requiredRequests.length > 0 && requiredRequests.every((item) => receivedOperationalStatuses.has(documentStatusOf(item)))
  return {
    serviceCode: transfer ? 'VEHICLE_TRANSFER' : undefined,
    powerOfAttorney: { requested: requestCodes.has('POWER_OF_ATTORNEY'), available: powerOfAttorneyAvailable, missing: missingBase },
    declaration: { requested: requestCodes.has('ENGINE_ORIGIN_DECLARATION'), available: declarationAvailable, missing: [...missingBase, ...(!hasEcv ? ['ECV_REPORT'] : [])] },
    availableRequestCodes,
    blockedRequestCodes,
    pendingCount: availableRequestCodes.length,
    futurePendingCount: blockedRequestCodes.length,
    requiredCount: requiredRequests.length,
    complete,
  }
}

export function documentGenerationAvailability({ documentType, journey } = {}) {
  const declaration = String(documentType || '').toUpperCase() === 'LEGAL_DECLARATION'
  const dependency = declaration ? journey?.declaration : journey?.powerOfAttorney
  return { available: dependency?.available === true, missing: dependency?.missing || [] }
}

export function operationalChecklist({ configuredDocuments = [], requests = [], journey = null } = {}) {
  const requiredRequests = requests.filter((request) => String(request.requirement_type || request.requirementType || 'REQUIRED').toUpperCase() === 'REQUIRED')
  const pendingRequests = requiredRequests.filter((request) => pendingOperationalStatuses.has(String(request.status || '').toUpperCase()))
  const receivedRequests = requiredRequests.filter((request) => receivedOperationalStatuses.has(String(request.status || '').toUpperCase()))
  const rejectedRequests = requiredRequests.filter((request) => String(request.status || '').toUpperCase() === 'REJECTED')
  const availableCodes = journey ? new Set(journey.availableRequestCodes || []) : null
  const transfer = String(journey?.serviceCode || '').toUpperCase() === 'VEHICLE_TRANSFER'
  const availablePendingRequests = availableCodes ? pendingRequests.filter((request) => availableCodes.has(documentCodeOf(request))) : pendingRequests
  const hasRequirements = configuredDocuments.length > 0
  const complete = transfer ? true : hasRequirements && requiredRequests.length > 0 && pendingRequests.length === 0 && rejectedRequests.length === 0 && receivedRequests.length === requiredRequests.length
  return {
    state: !hasRequirements ? 'NOT_REQUIRED' : requiredRequests.length === 0 ? 'UNAVAILABLE' : complete ? 'COMPLETE' : 'PENDING',
    hasRequirements,
    requiredCount: requiredRequests.length,
    pendingCount: availablePendingRequests.length,
    internalPendingCount: pendingRequests.length,
    futurePendingCount: Math.max(0, pendingRequests.length - availablePendingRequests.length),
    receivedCount: receivedRequests.length,
    rejectedCount: rejectedRequests.length,
    complete,
  }
}

export function operationalNextAction({ order = {}, checklist = {}, requests = [], documents = [], address = {}, journey = null } = {}) {
  const financialStatus = String(order.financial_status || order.financialStatus || '').toUpperCase()
  const operationalStatus = String(order.operational_status || order.operationalStatus || '').toUpperCase()
  const transfer = String(order.service_code || order.serviceCode || '').toUpperCase() === 'VEHICLE_TRANSFER'
  if (operationalStatus === 'COMPLETED') return { code: 'COMPLETED', label: 'Serviço concluído', detail: 'A regularização foi concluída pela equipe.' }
  if (financialStatus !== 'PAID') return { code: 'PAYMENT', label: 'Aguardando confirmação do pagamento', detail: 'Após a confirmação, as próximas etapas documentais serão liberadas.' }
  if (transfer) return { code: 'TRANSFER_BUYER_AND_POA', label: 'Continuar transferência', detail: 'Autorize a procuração digital e informe os dados do comprador para iniciarmos o atendimento.' }
  const availableCodes = journey ? new Set(journey.availableRequestCodes || []) : null
  const pending = requests.filter((request) => ['PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED'].includes(String(request.status || '').toUpperCase()) && String(request.requirementType || request.requirement_type || 'REQUIRED').toUpperCase() === 'REQUIRED' && (!availableCodes || availableCodes.has(documentCodeOf(request))) )
  const rejected = requests.filter((request) => ['REJECTED', 'REPLACEMENT_REQUIRED'].includes(String(request.status || '').toUpperCase()) && String(request.requirementType || request.requirement_type || 'REQUIRED').toUpperCase() === 'REQUIRED')
  if (rejected.length) return { code: 'DOCUMENT_REPLACEMENT', label: 'Corrija os documentos solicitados', detail: 'A equipe pediu a substituição de um ou mais documentos.' }
  const signature = pending.find((request) => String(request.documentCode || '').toUpperCase().endsWith('_SIGNED'))
  if (signature) return { code: 'SIGNATURE', label: `Assine e envie: ${signature.documentName}`, detail: 'Baixe o documento, assine e envie a versão assinada.' }
  if (pending.length || checklist.pendingCount > 0) return { code: 'DOCUMENTS', label: 'Envie os documentos solicitados', detail: `${pending.length || checklist.pendingCount} documento(s) obrigatório(s) aguardando envio.` }
  const addressReady = Boolean(address.cep && address.logradouro && address.numero && address.bairro && address.municipio && address.uf)
  if (!addressReady) return { code: 'ADDRESS', label: 'Complete o endereço do requerente', detail: 'O endereço confirmado é necessário para a geração documental.' }
  const received = documents.some((document) => ['RECEIVED', 'APPROVED'].includes(String(document.status || '').toUpperCase()))
  if (received || checklist.receivedCount > 0) return { code: 'ANALYSIS', label: 'Todos os documentos solicitados foram enviados', detail: 'Aguarde a análise da equipe. Documentos enviados ainda não significam aprovação.' }
  return { code: 'TEAM', label: 'A equipe seguirá com a próxima etapa', detail: 'Acompanhe o pedido para novas orientações.' }
}

export function normalizeOperationalData(input = {}) {
  const source = input && typeof input === 'object' ? input : {}
  const data = source.data && typeof source.data === 'object' ? source.data : {}
  const sourceMetadata = source.sourceMetadata && typeof source.sourceMetadata === 'object' ? source.sourceMetadata : {}
  const allowedGroups = ['partes', 'endereco', 'veiculo', 'motor', 'processo', 'transfer']
  const normalizedData = Object.fromEntries(allowedGroups.filter((key) => data[key] && typeof data[key] === 'object').map((key) => [key, data[key]]))
  const normalizedSources = Object.fromEntries(Object.entries(sourceMetadata).filter(([key, value]) => allowedGroups.includes(key) && value && typeof value === 'object'))
  const serialized = JSON.stringify({ data: normalizedData, sourceMetadata: normalizedSources })
  if (serialized.length > 100000) throw Object.assign(new Error('OPERATIONAL_DATA_TOO_LARGE'), { code: 'OPERATIONAL_DATA_TOO_LARGE' })
  return { data: normalizedData, sourceMetadata: normalizedSources }
}
