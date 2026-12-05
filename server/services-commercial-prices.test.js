import { describe, expect, it } from 'vitest'
import { parseCommercialPriceChanges } from './services.js'

describe('contrato de publicação de valores comerciais', () => {
  it('aceita centavos inteiros não negativos por cobrança e serviço', () => {
    expect(parseCommercialPriceChanges({ changes: [{ serviceCode: 'ENGINE_REGISTRATION', billingItemCode: 'ENGINE_NO_INVOICE', amountOverrideCents: 40000 }] })).toEqual([{ serviceCode: 'ENGINE_REGISTRATION', billingItemCode: 'ENGINE_NO_INVOICE', amountOverrideCents: 40000 }])
  })

  it('aceita múltiplas cobranças em uma operação', () => {
    expect(parseCommercialPriceChanges({ changes: [{ serviceCode: 'ENGINE_REGISTRATION', billingItemCode: 'SERVICE_FEE', amountOverrideCents: 20000 }, { serviceCode: 'LOWERED_SUSPENSION', billingItemCode: 'SUSPENSION_REGULARIZATION', amountOverrideCents: 35000 }] })).toHaveLength(2)
  })

  it('rejeita valores fracionários, negativos e alterações duplicadas', () => {
    expect(() => parseCommercialPriceChanges({ changes: [{ serviceCode: 'ENGINE_REGISTRATION', billingItemCode: 'SERVICE_FEE', amountOverrideCents: 300.5 }] })).toThrow('INVALID_COMMERCIAL_PRICE_AMOUNT')
    expect(() => parseCommercialPriceChanges({ changes: [{ serviceCode: 'ENGINE_REGISTRATION', billingItemCode: 'SERVICE_FEE', amountOverrideCents: -1 }] })).toThrow('INVALID_COMMERCIAL_PRICE_AMOUNT')
    expect(() => parseCommercialPriceChanges({ changes: [{ serviceCode: 'ENGINE_REGISTRATION', billingItemCode: 'SERVICE_FEE', amountOverrideCents: 30000 }, { serviceCode: 'ENGINE_REGISTRATION', billingItemCode: 'SERVICE_FEE', amountOverrideCents: 40000 }] })).toThrow('INVALID_COMMERCIAL_PRICE_CHANGE')
  })

  it('não aceita códigos fora dos serviços híbridos', () => {
    expect(() => parseCommercialPriceChanges({ changes: [{ serviceCode: 'UNKNOWN_SERVICE', billingItemCode: 'SERVICE_FEE', amountOverrideCents: 30000 }] })).toThrow('INVALID_COMMERCIAL_PRICE_CHANGE')
  })
})
