import { describe, expect, it } from 'vitest'
import { isCommercialVersionIntegrityComplete, parseCommercialPriceChanges } from './services.js'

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

  it('aceita um serviço persistido quando o endpoint fornece o catálogo ativo', () => {
    expect(parseCommercialPriceChanges({ changes: [{ serviceCode: 'CUSTOM_SERVICE', billingItemCode: 'SERVICE_FEE', amountOverrideCents: 30000 }] }, new Set(['CUSTOM_SERVICE']))).toEqual([{ serviceCode: 'CUSTOM_SERVICE', billingItemCode: 'SERVICE_FEE', amountOverrideCents: 30000 }])
  })

  it('não considera source_version_id suficiente para um rascunho vazio', () => {
    const published = { sections: 2, fields: 7, options: 12, billing: 7, externalQueries: 2, queryMappings: 8, rules: 11, ruleActions: 3, documents: 4, messages: 4 }
    const emptyDraft = Object.fromEntries(Object.keys(published).map((key) => [key, 0]))
    expect(isCommercialVersionIntegrityComplete(published, emptyDraft)).toBe(false)
    expect(isCommercialVersionIntegrityComplete(published, published)).toBe(true)
  })

  it('não aceita perda de componentes durante a clonagem', () => {
    const complete = { sections: 1, fields: 2, options: 3, billing: 2, externalQueries: 1, queryMappings: 1, rules: 1, ruleActions: 1, documents: 1, messages: 1 }
    expect(isCommercialVersionIntegrityComplete(complete, complete)).toBe(true)
    expect(isCommercialVersionIntegrityComplete(complete, { ...complete, billing: 1 })).toBe(false)
  })
})
