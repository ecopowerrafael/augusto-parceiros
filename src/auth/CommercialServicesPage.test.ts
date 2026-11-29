import { describe, expect, it } from 'vitest'
import { parseBrazilianMoney } from './CommercialServicesPage'

describe('valores monetários do editor comercial', () => {
  it('converte formatos brasileiros sem interpretar 300 como centavos', () => {
    expect(parseBrazilianMoney('300')).toBe(30000)
    expect(parseBrazilianMoney('300,00')).toBe(30000)
    expect(parseBrazilianMoney('1.300,00')).toBe(130000)
  })

  it('rejeita entrada ambígua ou inválida', () => {
    expect(() => parseBrazilianMoney('1,300.00')).toThrow()
    expect(parseBrazilianMoney('')).toBeNull()
  })
})
