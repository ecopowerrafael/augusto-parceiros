import { describe, expect, it } from 'vitest'
import { commercialCopy } from './commercial-copy'

describe('comunicação comercial', () => {
  it('mantém os títulos e chamadas oficiais dos serviços', () => {
    expect(commercialCopy.serviceTitles).toEqual({
      motor: 'Regularize seu motor junto ao Detran.',
      suspension: 'Legalize a suspensão do seu veículo.',
      modifications: 'Regularize as modificações do seu veículo junto ao Detran.',
    })
    expect(commercialCopy.subtitle).toBe('Consulte as taxas e serviços para regularizar seu veículo.')
  })

  it('orienta o cliente para preenchimento manual quando a consulta não está disponível', () => {
    expect(commercialCopy.manualLookup).toContain('informar os dados do veículo manualmente')
    expect(commercialCopy.manualLookup).not.toContain('homologação')
  })
})
