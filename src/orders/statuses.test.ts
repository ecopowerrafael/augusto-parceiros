import { describe, expect, it } from 'vitest'
import { commercialOperationalStatusLabel, financialStatusLabel, operationalStatusLabel, orderEventLabel, paymentAttemptStatusLabel } from './statuses'

describe('rótulos financeiros e operacionais', () => {
  it('distingue PAID financeiro de estados da tentativa', () => {
    expect(financialStatusLabel('PAID')).toBe('Pagamento confirmado')
    expect(paymentAttemptStatusLabel('APPROVED')).toBe('Pagamento aprovado')
    expect(financialStatusLabel('REFUNDED')).toBe('Pagamento estornado')
  })

  it('traduz andamento e confirmação na linha do tempo', () => {
    expect(operationalStatusLabel('IN_ANALYSIS')).toBe('Em análise')
    expect(orderEventLabel('PAYMENT_CONFIRMED')).toBe('Pagamento confirmado')
    expect(commercialOperationalStatusLabel('PAID', 'AWAITING_PAYMENT')).toBe('Aguardando análise')
  })
})
