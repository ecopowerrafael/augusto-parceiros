import { describe, expect, it } from 'vitest'
import { representativeReferralUrl } from './RepresentativePages'

describe('jornada comercial do representante', () => {
  it('gera link absoluto estável para indicação sem expor dados adicionais', () => {
    expect(representativeReferralUrl('REP 0101')).toBe('https://docmotor.online/parceiros/cadastro?ref=REP%200101')
  })
})
