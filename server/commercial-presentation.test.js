import { describe, expect, it } from 'vitest'
import { presentCommercialItems } from './service-config.js'

describe('nomenclatura comercial pública', () => {
  it('apresenta Taxa de modificação sem alterar o identificador interno', () => {
    const [item] = presentCommercialItems([{ code: 'TRANSFER_FEE', name: 'Taxa de transferência', default_amount_cents: 29580 }], {})
    expect(item.code).toBe('TRANSFER_FEE')
    expect(item.name).toBe('Taxa de modificação')
    expect(item.default_amount_cents).toBe(29580)
  })
})
