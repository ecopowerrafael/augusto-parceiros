/* global process */

import { describe, expect, it } from 'vitest'
import { paymentConfiguration, productionPaymentsAllowed } from './orders.js'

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
