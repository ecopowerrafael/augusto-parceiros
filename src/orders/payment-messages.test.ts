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

  it.each([
    ['FUND', 'Saldo ou limite insuficiente', 'Seu cartão não possui saldo ou limite suficiente. Utilize outro cartão ou pague via Pix.'],
    ['CALL', 'Pagamento requer autorização', 'Entre em contato com o banco emissor para autorizar esta compra ou utilize outro cartão.'],
    ['SECU', 'Dados do cartão incorretos', 'Confira os dados do cartão, especialmente o código de segurança, e tente novamente.'],
    ['OTHE', 'Pagamento não aprovado', 'Não foi possível aprovar o pagamento com este cartão. Utilize outro cartão ou outra forma de pagamento.']
  ])('apresenta a mensagem específica de %s', (detail, title, description) => {
    expect(getPaymentPresentation({ status: 'REJECTED', statusDetail: detail })).toMatchObject({ kind: 'declined', title, description, retryable: true })
  })

  it('oferece reconciliação e não nova tentativa para resultado inconclusivo', () => {
    expect(getPaymentPresentation({ errorCode: 'MERCADO_PAGO_ORDER_UNCERTAIN' })).toMatchObject({ kind: 'technical', retryable: false, title: 'Não foi possível confirmar o pagamento' })
  })

  it('só permite celebração quando o pagamento está confirmado', () => {
    expect(getPaymentPresentation({ status: 'PENDING' }).celebrate).toBe(false)
    expect(getPaymentPresentation({ status: 'PROCESSED', statusDetail: 'accredited', financialStatus: 'PAID' }).celebrate).toBe(true)
  })
})
