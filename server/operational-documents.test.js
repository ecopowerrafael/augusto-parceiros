import { describe, expect, it } from 'vitest'
import { documentRequestView, normalizeDocumentPurpose, normalizeDocumentRequest, normalizeOperationalData, operationalChecklist, operationalDocumentGroups } from './operational-documents.js'

describe('centro documental operacional', () => {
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
})
