import { describe, expect, it } from 'vitest'
import { getPaymentPresentation } from './payment-messages'

describe('mensagens financeiras do Mercado Pago', () => {
  it.each([
    ['APRO', 'success'], ['OTHE', 'declined'], ['CONT', 'pending'], ['CALL', 'declined'],
    ['FUND', 'declined'], ['SECU', 'declined'], ['EXPI', 'declined'], ['FORM', 'declined']
  ])('mapeia o cenário de teste %s sem usar o nome do titular', (detail, kind) => {
    const result = getPaymentPresentation({ status: detail === 'APRO' ? 'PROCESSED' : detail === 'CONT' ? 'PENDING' : 'REJECTED', statusDetail: detail, financialStatus: detail === 'APRO' ? 'PAID' : 'PENDING' })
    expect(result.kind).toBe(kind)
    expect(result.title).not.toContain(detail)
  })

  it('trata falha de criação como falha técnica, não como recusa do cartão', () => {
    expect(getPaymentPresentation({ errorCode: 'MERCADO_PAGO_ORDER_FAILED' }).kind).toBe('technical')
  })

  it('só permite celebração quando o pagamento está confirmado', () => {
    expect(getPaymentPresentation({ status: 'PENDING' }).celebrate).toBe(false)
    expect(getPaymentPresentation({ status: 'PROCESSED', statusDetail: 'accredited', financialStatus: 'PAID' }).celebrate).toBe(true)
  })
})
