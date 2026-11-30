import { describe, expect, it } from 'vitest'
import { paymentConfiguration } from './orders.js'

describe('configuração de pagamentos dos pedidos', () => {
  it('usa o ambiente persistido para o registro e a chamada do provedor', () => {
    expect(paymentConfiguration({ mercado_pago_enabled: 1, mercado_pago_environment: 'PRODUCTION', mercado_pago_methods_json: '["PIX"]' })).toEqual({ enabled: true, environment: 'PRODUCTION', methods: ['PIX'] })
  })

  it('mantém TEST como padrão e remove métodos desconhecidos', () => {
    expect(paymentConfiguration({ mercado_pago_methods_json: ['PIX', 'CARD', 'BOGUS'] })).toEqual({ enabled: false, environment: 'TEST', methods: ['PIX', 'CARD'] })
  })
})
