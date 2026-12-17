/* global Buffer */

import { describe, expect, it } from 'vitest'
import { MAX_DOCUMENT_BYTES, basicOperationalDocumentsForService, canonicalOperationalDocumentCode, collapseEquivalentOperationalRequests, detectDocumentContentType, documentStorageKey, engineInvoiceAnswer, engineOriginDocumentForAnswer, operationalDocumentsForOrder, requestedDocumentSnapshot, shouldRequireVehicleSaleDocument, validateDocumentPayload } from './order-documents.js'
import { operationalNextAction } from './operational-documents.js'

describe('documentos privados de pedidos', () => {
  it('normaliza o checklist persistido sem aceitar formato arbitrário', () => {
    expect(requestedDocumentSnapshot('[{"document_code":"CRLV","name":"CRLV-e","requirement_type":"REQUIRED"}]')).toEqual([{ documentCode: 'CRLV', name: 'CRLV-e', description: null, purpose: 'FOR_REVIEW', requirementType: 'REQUIRED' }])
    expect(requestedDocumentSnapshot('{"document_code":"CRLV"}')).toEqual([])
  })

  it('valida assinatura real de PDF, JPEG e PNG', () => {
    expect(validateDocumentPayload({ contentType: 'application/pdf', contentBase64: Buffer.from('%PDF-1.7\n').toString('base64') }).size).toBeGreaterThan(0)
    expect(validateDocumentPayload({ contentType: 'image/jpeg', contentBase64: Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString('base64') }).size).toBe(4)
    expect(validateDocumentPayload({ contentType: 'image/png', contentBase64: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).toString('base64') }).size).toBe(8)
  })

  it('rejeita extensão declarada sem assinatura correspondente e excesso de tamanho', () => {
    expect(() => validateDocumentPayload({ contentType: 'application/pdf', contentBase64: Buffer.from('texto').toString('base64') })).toThrow('DOCUMENT_SIGNATURE_INVALID')
    const oversized = Buffer.alloc(MAX_DOCUMENT_BYTES + 1).toString('base64')
    expect(() => validateDocumentPayload({ contentType: 'application/pdf', contentBase64: oversized })).toThrow('DOCUMENT_SIZE_INVALID')
  })

  it('mantém a chave privada sem URL público', () => {
    expect(documentStorageKey({ orderId: 'order-1', documentId: 'doc-1', contentType: 'image/jpeg' })).toBe('order-1/doc-1.jpg')
  })

  it('identifica o MIME pelos bytes para arquivos antigos', () => {
    expect(detectDocumentContentType(Buffer.from('%PDF-1.7\n'))).toBe('application/pdf')
    expect(detectDocumentContentType(Buffer.from([0xff, 0xd8, 0xff, 0xd9]))).toBe('image/jpeg')
    expect(detectDocumentContentType(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe('image/png')
  })

  it('prepara CRLV e CNH somente para processos de regularização', () => {
    expect(basicOperationalDocumentsForService('OTHER_MODIFICATIONS').map((item) => item.documentCode)).toEqual(['VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION', 'POWER_OF_ATTORNEY'])
    expect(basicOperationalDocumentsForService('ENGINE_NO_INVOICE').map((item) => item.documentCode)).toEqual(['VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION', 'POWER_OF_ATTORNEY', 'ECV_REPORT'])
    expect(basicOperationalDocumentsForService('CONSULTATION')).toEqual([])
  })

  it('combina snapshot e requisitos básicos sem duplicar códigos', () => {
    const documents = operationalDocumentsForOrder({ serviceCode: 'ENGINE_NO_INVOICE', snapshot: JSON.stringify([{ document_code: 'VEHICLE_REGISTRATION', name: 'CRLV-e', requirement_type: 'REQUIRED' }]) })
    expect(documents.map((item) => item.documentCode)).toEqual(['VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION', 'POWER_OF_ATTORNEY', 'ECV_REPORT', 'ENGINE_ORIGIN_DECLARATION'])
    expect(documents.filter((item) => item.documentCode === 'VEHICLE_REGISTRATION')).toHaveLength(1)
  })

  it('cria somente a exigência condicional correspondente à resposta persistida', () => {
    const yes = operationalDocumentsForOrder({ serviceCode: 'ENGINE_REGISTRATION', inputSnapshot: JSON.stringify({ 'engine.has_invoice': 'YES' }) })
    const no = operationalDocumentsForOrder({ serviceCode: 'ENGINE_REGISTRATION', inputSnapshot: JSON.stringify({ values: { engine: { has_invoice: 'NO' } } }) })
    expect(yes.map((item) => item.documentCode)).toContain('ENGINE_INVOICE')
    expect(yes.map((item) => item.documentCode)).not.toContain('ENGINE_ORIGIN_DECLARATION')
    expect(no.map((item) => item.documentCode)).toContain('ENGINE_ORIGIN_DECLARATION')
    expect(no.map((item) => item.documentCode)).not.toContain('ENGINE_INVOICE')
    expect(engineInvoiceAnswer({ serviceCode: 'ENGINE_NO_INVOICE' })).toBe('NO')
    expect(engineOriginDocumentForAnswer({ answer: 'YES' })).toMatchObject({ documentCode: 'ENGINE_INVOICE', requirementType: 'REQUIRED' })
  })

  it('não exige ATPV-e quando a comunicação de venda ainda precisa ser emitida', () => {
    expect(shouldRequireVehicleSaleDocument('UNKNOWN')).toBe(false)
    const documents = operationalDocumentsForOrder({ serviceCode: 'VEHICLE_TRANSFER', inputSnapshot: JSON.stringify({ 'transfer.document_type': 'UNKNOWN' }) })
    expect(documents.map((item) => item.documentCode)).not.toContain('SALE_DOCUMENT')
    expect(documents.map((item) => item.documentCode)).toEqual(expect.arrayContaining(['VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION', 'POWER_OF_ATTORNEY']))
  })

  it('mantém a ATPV-e fora da checklist inicial, inclusive para o recibo digital', () => {
    expect(operationalDocumentsForOrder({ serviceCode: 'VEHICLE_TRANSFER', inputSnapshot: JSON.stringify({ 'transfer.document_type': 'ATPV_E_DIGITAL' }) }).map((item) => item.documentCode)).not.toContain('SALE_DOCUMENT')
    expect(basicOperationalDocumentsForService('VEHICLE_TRANSFER', { transferDocumentType: 'CRV_PAPER' }).map((item) => item.documentCode)).not.toContain('SALE_DOCUMENT')
  })

  it('preserva SALE_DOCUMENT em snapshots históricos', () => {
    const documents = operationalDocumentsForOrder({ serviceCode: 'VEHICLE_TRANSFER', snapshot: JSON.stringify([{ document_code: 'SALE_DOCUMENT', name: 'ATPV-e histórica', requirement_type: 'REQUIRED' }]) })
    expect(documents.map((item) => item.documentCode)).toContain('SALE_DOCUMENT')
  })

  it('deriva a próxima ação do checklist persistido sem usar estado visual antigo', () => {
    expect(operationalNextAction({ order: { financial_status: 'PAID' }, checklist: { pendingCount: 1 }, requests: [{ documentCode: 'ENGINE_INVOICE', documentName: 'Nota fiscal do motor', status: 'PENDING', requirementType: 'REQUIRED' }] })).toMatchObject({ code: 'DOCUMENTS', label: 'Envie os documentos solicitados' })
    expect(operationalNextAction({ order: { financial_status: 'PAID' }, checklist: { pendingCount: 1 }, requests: [{ documentCode: 'ENGINE_ORIGIN_DECLARATION_SIGNED', documentName: 'Declaração assinada', status: 'PENDING', requirementType: 'REQUIRED' }] })).toMatchObject({ code: 'SIGNATURE' })
    expect(operationalNextAction({ order: { financial_status: 'PAID', operational_status: 'COMPLETED' } })).toMatchObject({ code: 'COMPLETED' })
  })

  it('mantém CRLV e CNH obrigatórios mesmo quando o snapshot legado os marcou como opcionais', () => {
    const documents = operationalDocumentsForOrder({ serviceCode: 'ENGINE_NO_INVOICE', snapshot: JSON.stringify([
      { document_code: 'VEHICLE_REGISTRATION', name: 'CRLV-e', requirement_type: 'OPTIONAL' },
      { document_code: 'OWNER_IDENTIFICATION', name: 'CNH', requirement_type: 'OPTIONAL' },
      { document_code: 'CUSTOM_DOCUMENT', name: 'Documento complementar', requirement_type: 'OPTIONAL' },
    ]) })
    expect(documents.filter((item) => ['VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION', 'POWER_OF_ATTORNEY'].includes(item.documentCode)).every((item) => item.requirementType === 'REQUIRED')).toBe(true)
    expect(documents.find((item) => item.documentCode === 'CUSTOM_DOCUMENT')?.requirementType).toBe('OPTIONAL')
  })

  it('unifica laudo legado e ECV apenas no Cadastro de Motor', () => {
    expect(canonicalOperationalDocumentCode({ serviceCode: 'ENGINE_REGISTRATION', documentCode: 'INSPECTION_REPORT' })).toBe('ECV_REPORT')
    expect(canonicalOperationalDocumentCode({ serviceCode: 'SUSPENSION_V1', documentCode: 'INSPECTION_REPORT' })).toBe('INSPECTION_REPORT')
    const documents = operationalDocumentsForOrder({ serviceCode: 'ENGINE_REGISTRATION', snapshot: JSON.stringify([{ document_code: 'INSPECTION_REPORT', name: 'Laudo de vistoria', requirement_type: 'REQUIRED' }]) })
    expect(documents.filter((item) => item.documentCode === 'ECV_REPORT')).toHaveLength(1)
  })

  it('colapsa a apresentação de exigências equivalentes sem apagar o histórico', () => {
    const requests = collapseEquivalentOperationalRequests({ serviceCode: 'ENGINE_REGISTRATION', requests: [{ id: 'old', documentCode: 'INSPECTION_REPORT', status: 'PENDING' }, { id: 'new', documentCode: 'ECV_REPORT', status: 'RECEIVED' }] })
    expect(requests).toHaveLength(1)
    expect(requests[0]).toMatchObject({ id: 'new', documentCode: 'ECV_REPORT', documentName: 'Laudo de vistoria veicular (ECV)' })
  })
})
