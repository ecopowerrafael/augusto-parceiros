import { describe, expect, it } from 'vitest'
import { buildRepresentativeReferralUrl, buildRepresentativeShortReferralUrl, isValidRepresentativeDocument, normalizeRepresentativePeriod, parseRepresentativeAmount } from './representatives.js'

describe('validações administrativas de representantes', () => {
  it('aceita CPF/CNPJ válidos e rejeita documentos inválidos', () => {
    expect(isValidRepresentativeDocument('529.982.247-25')).toBe(true)
    expect(isValidRepresentativeDocument('04.252.011/0001-10')).toBe(true)
    expect(isValidRepresentativeDocument('111.111.111-11')).toBe(false)
  })

  it('converte apenas comissões inteiras e dentro do limite', () => {
    expect(parseRepresentativeAmount(7500)).toBe(7500)
    expect(parseRepresentativeAmount('7500')).toBe(7500)
    expect(parseRepresentativeAmount(-1)).toBeNull()
    expect(parseRepresentativeAmount('75,00')).toBeNull()
  })

  it('normaliza somente períodos comerciais suportados', () => {
    expect(normalizeRepresentativePeriod('30')).toBe('30')
    expect(normalizeRepresentativePeriod('999')).toBe('all')
  })

  it('gera o link do representante usando a instalação e preserva o código', () => {
    expect(buildRepresentativeReferralUrl('https://despachante.autos/', 'REP-0101')).toBe('https://despachante.autos/parceiros/cadastro?ref=REP-0101')
    expect(buildRepresentativeReferralUrl('https://docmotor.online', 'REP-0101')).toBe('https://docmotor.online/parceiros/cadastro?ref=REP-0101')
  })

  it('monta a URL curta somente para identificadores numéricos válidos', () => {
    expect(buildRepresentativeShortReferralUrl('https://despachante.autos/', 1001)).toBe('https://despachante.autos/rep1001')
    expect(buildRepresentativeShortReferralUrl('https://docmotor.online', 1000)).toBeNull()
  })
})
