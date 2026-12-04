import { describe, expect, it } from 'vitest'
import { deriveOperationalTasks } from './operational-automation.js'

describe('automação operacional', () => {
  it('deriva tarefas de documentos, assinatura e pagamento confirmado', () => {
    const tasks = deriveOperationalTasks({ order: { financial_status: 'PAID', operational_status: 'IN_ANALYSIS' }, pendingCount: 2, signatureCount: 1 })
    expect(tasks.map((task) => task.code)).toEqual(['DOCUMENTS_PENDING', 'SIGNATURES_PENDING', 'START_SERVICE', 'TECHNICAL_REVIEW'])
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
})
