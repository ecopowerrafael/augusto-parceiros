/* global process */

import { describe, expect, it } from 'vitest'
import { deriveOrderCommercialNumber, paymentConfiguration, productionPaymentsAllowed } from './orders.js'

describe('configuração de pagamentos dos pedidos', () => {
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
