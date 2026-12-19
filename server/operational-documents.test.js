import { describe, expect, it } from 'vitest'
import { documentGenerationAvailability, documentRequestView, normalizeDocumentPurpose, normalizeDocumentRequest, normalizeOperationalData, operationalChecklist, operationalDocumentGroups, operationalDocumentJourney, operationalNextAction } from './operational-documents.js'

describe('centro documental operacional', () => {
  it('direciona a transferência paga para procuração e dados do comprador sem endereço genérico', () => {
    const journey = operationalDocumentJourney({ order: { service_code: 'VEHICLE_TRANSFER', financial_status: 'PAID' }, configuredDocuments: [], requests: [], documents: [] })
    expect(journey).toMatchObject({ pendingCount: 0, requiredCount: 0, complete: true, powerOfAttorney: { available: true } })
    expect(operationalNextAction({ order: { service_code: 'VEHICLE_TRANSFER', financial_status: 'PAID' }, checklist: { pendingCount: 0 }, journey })).toMatchObject({ code: 'TRANSFER_BUYER_AND_POA', label: 'Continuar transferência' })
  })
  it('aceita apenas finalidades documentais conhecidas', () => {
    expect(normalizeDocumentPurpose('FOR_SIGNATURE')).toBe('FOR_SIGNATURE')
    expect(normalizeDocumentPurpose('arquivo-interno')).toBeNull()
  })

  it('exige finalidade coerente para devolução assinada', () => {
    expect(() => normalizeDocumentRequest({ documentCode: 'PROC', documentName: 'Procuração', purpose: 'FOR_REVIEW', requiresSignature: true })).toThrow('DOCUMENT_SIGNATURE_PURPOSE_REQUIRED')
    expect(normalizeDocumentRequest({ documentCode: 'PROC', documentName: 'Procuração', purpose: 'FOR_SIGNATURE', requiresSignature: true })).toMatchObject({ purpose: 'FOR_SIGNATURE', requiresSignature: true })
  })

  it('separa solicitações, documentos recebidos da equipe e documentos analisados', () => {
    const groups = operationalDocumentGroups({
      requests: [{ status: 'PENDING' }, { status: 'APPROVED' }],
      documents: [{ direction: 'ADMIN_TO_USER', status: 'RECEIVED' }, { direction: 'CLIENT_TO_TEAM', status: 'APPROVED' }],
    })
    expect(groups.toSend).toHaveLength(1)
    expect(groups.receivedFromTeam).toHaveLength(1)
    expect(groups.submittedAndReviewed).toHaveLength(1)
  })

  it('não considera endereço ou lista invisível como conclusão documental', () => {
    expect(operationalChecklist({ configuredDocuments: [{ documentCode: 'CRLV' }], requests: [] })).toMatchObject({ state: 'UNAVAILABLE', complete: false, pendingCount: 0 })
    expect(operationalChecklist({ configuredDocuments: [{ documentCode: 'CRLV' }], requests: [{ requirementType: 'REQUIRED', status: 'RECEIVED' }] })).toMatchObject({ state: 'COMPLETE', complete: true, receivedCount: 1 })
    expect(operationalChecklist({ configuredDocuments: [{ documentCode: 'CRLV' }], requests: [{ requirementType: 'REQUIRED', status: 'PENDING' }] })).toMatchObject({ state: 'PENDING', complete: false, pendingCount: 1 })
  })

  it('não expõe a chave privada de armazenamento na visão pública', () => {
    expect(documentRequestView({ id: 'request-1', order_id: 'order-1', document_code: 'CRLV', document_name: 'CRLV', status: 'PENDING', purpose: 'FOR_REVIEW', requirement_type: 'REQUIRED', requires_signature: 0 })).not.toHaveProperty('storageKey')
  })

  it('mantém a ficha operacional separada e limitada aos grupos previstos', () => {
    expect(normalizeOperationalData({ data: { veiculo: { placa: 'AAA0000' }, segredo: { token: 'x' } }, sourceMetadata: { veiculo: { source: 'CRLV' } } })).toEqual({ data: { veiculo: { placa: 'AAA0000' } }, sourceMetadata: { veiculo: { source: 'CRLV' } } })
  })

  it('mantém exigências futuras no checklist, mas só conta etapas executáveis', () => {
    const requests = [
      { documentCode: 'VEHICLE_REGISTRATION', status: 'PENDING', requirementType: 'REQUIRED' },
      { documentCode: 'OWNER_IDENTIFICATION', status: 'PENDING', requirementType: 'REQUIRED' },
      { documentCode: 'POWER_OF_ATTORNEY', status: 'PENDING', requirementType: 'REQUIRED' },
      { documentCode: 'ENGINE_ORIGIN_DECLARATION', status: 'PENDING', requirementType: 'REQUIRED' },
      { documentCode: 'ECV_REPORT', status: 'PENDING', requirementType: 'REQUIRED' },
    ]
    const journey = operationalDocumentJourney({ order: { financial_status: 'PAID' }, configuredDocuments: requests, requests, documents: [] })
    expect(journey).toMatchObject({ pendingCount: 3, futurePendingCount: 2, powerOfAttorney: { available: false }, declaration: { available: false } })
    expect(operationalChecklist({ configuredDocuments: requests, requests, journey })).toMatchObject({ requiredCount: 5, pendingCount: 3, internalPendingCount: 5, futurePendingCount: 2, complete: false })
    expect(operationalNextAction({ order: { financial_status: 'PAID' }, checklist: { pendingCount: 3 }, requests, journey })).toMatchObject({ code: 'DOCUMENTS' })
  })

  it('libera procuração após CRLV e identificação, mas mantém declaração bloqueada até ECV', () => {
    const requests = [
      { documentCode: 'VEHICLE_REGISTRATION', status: 'RECEIVED', requirementType: 'REQUIRED' },
      { documentCode: 'OWNER_IDENTIFICATION', status: 'RECEIVED', requirementType: 'REQUIRED' },
      { documentCode: 'POWER_OF_ATTORNEY', status: 'PENDING', requirementType: 'REQUIRED' },
      { documentCode: 'ENGINE_ORIGIN_DECLARATION', status: 'PENDING', requirementType: 'REQUIRED' },
      { documentCode: 'ECV_REPORT', status: 'PENDING', requirementType: 'REQUIRED' },
    ]
    const documents = [{ documentCode: 'VEHICLE_REGISTRATION', status: 'RECEIVED' }, { documentCode: 'OWNER_IDENTIFICATION', status: 'RECEIVED' }]
    const journey = operationalDocumentJourney({ order: { financial_status: 'PAID' }, configuredDocuments: requests, requests, documents })
    expect(journey.powerOfAttorney.available).toBe(true)
    expect(journey.declaration.available).toBe(false)
    expect(journey.availableRequestCodes).toContain('POWER_OF_ATTORNEY')
    expect(journey.blockedRequestCodes).toContain('ENGINE_ORIGIN_DECLARATION')
  })

  it('libera a declaração após os três documentos e não cria dependência de endereço para upload', () => {
    const requests = [
      { documentCode: 'VEHICLE_REGISTRATION', status: 'RECEIVED', requirementType: 'REQUIRED' },
      { documentCode: 'OWNER_IDENTIFICATION', status: 'RECEIVED', requirementType: 'REQUIRED' },
      { documentCode: 'ECV_REPORT', status: 'RECEIVED', requirementType: 'REQUIRED' },
      { documentCode: 'POWER_OF_ATTORNEY', status: 'PENDING', requirementType: 'REQUIRED' },
      { documentCode: 'ENGINE_ORIGIN_DECLARATION', status: 'PENDING', requirementType: 'REQUIRED' },
    ]
    const documents = requests.slice(0, 3).map(({ documentCode, status }) => ({ documentCode, status }))
    const journey = operationalDocumentJourney({ order: { financial_status: 'PAID' }, configuredDocuments: requests, requests, documents })
    expect(journey.powerOfAttorney.available).toBe(true)
    expect(journey.declaration.available).toBe(true)
    expect(journey.availableRequestCodes).toEqual(expect.arrayContaining(['POWER_OF_ATTORNEY', 'ENGINE_ORIGIN_DECLARATION']))
    expect(documentGenerationAvailability({ documentType: 'POWER_OF_ATTORNEY', journey }).available).toBe(true)
    expect(documentGenerationAvailability({ documentType: 'LEGAL_DECLARATION', journey }).available).toBe(true)
  })

  it('não cria declaração para pedido com nota fiscal', () => {
    const requests = [{ documentCode: 'ENGINE_INVOICE', status: 'PENDING', requirementType: 'REQUIRED' }, { documentCode: 'POWER_OF_ATTORNEY', status: 'PENDING', requirementType: 'REQUIRED' }]
    const journey = operationalDocumentJourney({ order: { financial_status: 'PAID' }, configuredDocuments: requests, requests, documents: [] })
    expect(journey.declaration.requested).toBe(false)
    expect(journey.availableRequestCodes).toContain('ENGINE_INVOICE')
    expect(journey.blockedRequestCodes).not.toContain('ENGINE_ORIGIN_DECLARATION')
  })
})
