import { describe, expect, it } from 'vitest'
import { deriveOperationalTasks, shouldRequestVehicleDebtReview, shouldRequestVehicleSaleDocumentIssuance, summarizeRequiredDocumentRequests } from './operational-automation.js'

describe('automação operacional', () => {
  it('deriva tarefas de documentos, assinatura e revisão técnica', () => {
    const tasks = deriveOperationalTasks({ order: { financial_status: 'PAID', operational_status: 'IN_ANALYSIS' }, pendingCount: 2, receivedCount: 1, signatureCount: 1 })
    expect(tasks.map((task) => task.code)).toEqual(['DOCUMENTS_PENDING', 'DOCUMENTS_REVIEW', 'SIGNATURES_PENDING', 'TECHNICAL_REVIEW'])
  })

  it('cria a tarefa de início somente para pagamento aguardando atendimento', () => {
    expect(deriveOperationalTasks({ order: { financial_status: 'PAID', operational_status: 'PAID' } }).map((task) => task.code)).toContain('START_SERVICE')
    expect(deriveOperationalTasks({ order: { financial_status: 'PAID', operational_status: 'IN_PROCESSING' } }).map((task) => task.code)).not.toContain('START_SERVICE')
  })

  it('cria tarefas específicas para vistoria, autorização e conclusão', () => {
    expect(deriveOperationalTasks({ order: { financial_status: 'PAID', operational_status: 'AWAITING_INSPECTION' } }).map((task) => task.code)).toContain('INSPECTION_PENDING')
    expect(deriveOperationalTasks({ order: { financial_status: 'PAID', operational_status: 'AWAITING_CSV' } }).map((task) => task.code)).toContain('AUTHORIZATION_PENDING')
    expect(deriveOperationalTasks({ order: { financial_status: 'PAID', operational_status: 'PROTOCOLLED' } }).map((task) => task.code)).toContain('COMPLETION_REVIEW')
  })

  it('não cria tarefas financeiras para pedido não pago ou encerrado', () => {
    expect(deriveOperationalTasks({ order: { financial_status: 'PENDING', operational_status: 'AWAITING_PAYMENT' } })).toEqual([])
    expect(deriveOperationalTasks({ order: { financial_status: 'PAID', operational_status: 'COMPLETED' }, pendingCount: 0, signatureCount: 0 })).toEqual([])
  })

  it('não cria contagem ou pendência duplicada para laudos equivalentes do motor', () => {
    expect(summarizeRequiredDocumentRequests({ serviceCode: 'ENGINE_REGISTRATION', rows: [{ document_code: 'INSPECTION_REPORT', requirement_type: 'REQUIRED', status: 'PENDING' }, { document_code: 'ECV_REPORT', requirement_type: 'REQUIRED', status: 'RECEIVED' }] })).toEqual({ pending: 0, received: 1 })
  })

  it('identifica somente a solicitação explícita de consulta manual de débitos da transferência', () => {
    expect(shouldRequestVehicleDebtReview({ serviceCode: 'VEHICLE_TRANSFER', values: { 'transfer.debt_consultation': true } })).toBe(true)
    expect(shouldRequestVehicleDebtReview({ serviceCode: 'VEHICLE_TRANSFER', values: { 'transfer.debt_consultation': false } })).toBe(false)
    expect(shouldRequestVehicleDebtReview({ serviceCode: 'ENGINE_REGISTRATION', values: { 'transfer.debt_consultation': true } })).toBe(false)
  })

  it('identifica a necessidade de emitir ATPV-e sem transformar isso em documento obrigatório do cliente', () => {
    expect(shouldRequestVehicleSaleDocumentIssuance({ serviceCode: 'VEHICLE_TRANSFER', values: { 'transfer.document_type': 'UNKNOWN' } })).toBe(true)
    expect(shouldRequestVehicleSaleDocumentIssuance({ serviceCode: 'VEHICLE_TRANSFER', values: { 'transfer.document_type': 'ATPV_E_DIGITAL' } })).toBe(false)
  })
})
