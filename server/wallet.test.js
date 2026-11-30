import { describe, expect, it } from 'vitest'
import { commissionFromSnapshot } from './wallet.js'

describe('carteira de parceiro', () => {
  it('extrai somente comissão inteira positiva do snapshot', () => {
    expect(commissionFromSnapshot({ commissionCents: 16000 })).toBe(16000)
    expect(commissionFromSnapshot({ commissionCents: 0 })).toBe(0)
    expect(commissionFromSnapshot({ commissionCents: -1 })).toBe(0)
    expect(commissionFromSnapshot(null)).toBe(0)
  })
})
