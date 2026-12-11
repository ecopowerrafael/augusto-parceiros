/* global process */

import { describe, expect, it } from 'vitest'
import { buildPartnerFinancialSnapshot, classifyMercadoPagoPaymentError, deriveOrderCommercialNumber, normalizePartnerContractPayload, paymentConfiguration, productionPaymentsAllowed } from './orders.js'

describe('configuração de pagamentos dos pedidos', () => {
  it.each([
    ['FUND', 'Saldo ou limite insuficiente'], ['CALL', 'Pagamento requer autorização'], ['SECU', 'Dados do cartão incorretos'], ['OTHE', 'Pagamento recusado']
  ])('classifica %s como recusa confirmada', (reason, expectedDetail) => {
    expect(classifyMercadoPagoPaymentError({ providerStatus: 402, providerPaymentStatus: 'rejected', providerPaymentStatusDetail: `cc_rejected_${reason === 'FUND' ? 'insufficient_amount' : reason === 'CALL' ? 'call_for_authorize' : reason === 'SECU' ? 'bad_filled_security_code' : 'other_reason'}` })).toMatchObject({ status: 'REJECTED', statusDetail: reason, code: 'MERCADO_PAGO_PAYMENT_DECLINED' })
    expect(expectedDetail).toBeTruthy()
  })

  it('mantém respostas 5xx e timeouts em PENDING para reconciliação', () => {
    expect(classifyMercadoPagoPaymentError({ providerStatus: 503 })).toMatchObject({ status: 'PENDING', code: 'MERCADO_PAGO_ORDER_UNCERTAIN' })
  })

  it('usa o ambiente persistido para o registro e a chamada do provedor', () => {
    expect(paymentConfiguration({ mercado_pago_enabled: 1, mercado_pago_environment: 'PRODUCTION', mercado_pago_methods_json: '["PIX"]' })).toEqual({ enabled: true, environment: 'PRODUCTION', methods: ['PIX'] })
  })

  it('mantém TEST como padrão e remove métodos desconhecidos', () => {
    expect(paymentConfiguration({ mercado_pago_methods_json: ['PIX', 'CARD', 'BOGUS'] })).toEqual({ enabled: false, environment: 'TEST', methods: ['PIX', 'CARD'] })
  })

  it('bloqueia pagamentos de produção fora de ambiente e aprovação explícitos', () => {
    const previous = { appEnv: process.env.APP_ENV, approved: process.env.ALLOW_PRODUCTION_PAYMENTS }
    process.env.APP_ENV = 'staging'; process.env.ALLOW_PRODUCTION_PAYMENTS = 'true'; expect(productionPaymentsAllowed()).toBe(false)
    process.env.APP_ENV = 'production'; process.env.ALLOW_PRODUCTION_PAYMENTS = 'false'; expect(productionPaymentsAllowed()).toBe(false)
    process.env.ALLOW_PRODUCTION_PAYMENTS = 'true'; expect(productionPaymentsAllowed()).toBe(true)
    if (previous.appEnv === undefined) delete process.env.APP_ENV; else process.env.APP_ENV = previous.appEnv
    if (previous.approved === undefined) delete process.env.ALLOW_PRODUCTION_PAYMENTS; else process.env.ALLOW_PRODUCTION_PAYMENTS = previous.approved
  })
})

describe('numeração comercial derivada do orçamento', () => {
  it('preserva o ano e o número do orçamento', () => {
    expect(deriveOrderCommercialNumber('DM-2026-000004')).toBe('OS-2026-000004')
    expect(deriveOrderCommercialNumber('DM-2025-000019')).toBe('OS-2025-000019')
  })

  it('rejeita números legados incompatíveis antes da persistência', () => {
    expect(() => deriveOrderCommercialNumber('DM-2026-42')).toThrow('BUDGET_COMMERCIAL_NUMBER_INVALID')
    expect(() => deriveOrderCommercialNumber('')).toThrow('BUDGET_COMMERCIAL_NUMBER_INVALID')
  })
})

describe('contratação comercial pelo parceiro', () => {
  const budget = {
    total_cents: 160000,
    commission_snapshot: JSON.stringify({ commissionCents: 48000, representative: { amountCents: 7500 } }),
  }

  it('preserva o bruto e calcula a honorária externa no pagamento líquido', () => {
    expect(buildPartnerFinancialSnapshot({ budget, mode: 'PARTNER_NET_PAYMENT' })).toMatchObject({
      contractingMode: 'PARTNER_NET_PAYMENT',
      grossCommercialCents: 160000,
      partnerHonorariaCents: 48000,
      externallyRetainedCents: 48000,
      platformDueCents: 112000,
      platformReceivedCents: 0,
      representativeCommissionCents: 7500,
      environment: 'TEST',
    })
  })

  it('cobra o bruto pelo link do cliente sem expor a honorária como desconto', () => {
    expect(buildPartnerFinancialSnapshot({ budget, mode: 'PARTNER_CUSTOMER_PAYMENT_LINK' })).toMatchObject({
      grossCommercialCents: 160000,
      partnerHonorariaCents: 48000,
      externallyRetainedCents: 0,
      platformDueCents: 160000,
    })
  })

  it('recusa honorária maior que o valor bruto', () => {
    expect(() => buildPartnerFinancialSnapshot({ budget: { ...budget, total_cents: 1000, commission_snapshot: JSON.stringify({ commissionCents: 1001 }) }, mode: 'PARTNER_NET_PAYMENT' })).toThrow('PARTNER_NET_MODE_UNAVAILABLE')
  })

  it('remove campos opcionais vazios sem remover o nome obrigatório', () => {
    expect(normalizePartnerContractPayload({ contractingMode: 'PARTNER_NET_PAYMENT', customer: { name: ' Cliente Teste ', document: '  ', whatsapp: '   ', email: '' } })).toEqual({ contractingMode: 'PARTNER_NET_PAYMENT', customer: { name: ' Cliente Teste ', document: undefined, whatsapp: undefined, email: undefined } })
  })

  it('preserva e normaliza os campos opcionais efetivamente preenchidos', () => {
    expect(normalizePartnerContractPayload({ customer: { name: 'Cliente', document: ' 123 ', whatsapp: ' 15999999999 ', email: ' cliente@example.com ' } })).toMatchObject({ customer: { document: '123', whatsapp: '15999999999', email: 'cliente@example.com' } })
  })
})
