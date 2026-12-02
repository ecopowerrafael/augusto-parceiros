import { describe, expect, it } from 'vitest'
import catalog from '../docs/catalogos/docmotor-catalogo-consultas-v2.json' with { type: 'json' }
import { consultationPriceFromOrigin, partnerPriceFromClient } from './consultations.js'

describe('consultation catalog commercial rules', () => {
  it('applies the official consultation bands in cents', () => {
    expect(consultationPriceFromOrigin(0)).toBe(2000)
    expect(consultationPriceFromOrigin(49)).toBe(2000)
    expect(consultationPriceFromOrigin(50)).toBe(4900)
    expect(consultationPriceFromOrigin(149)).toBe(7900)
    expect(consultationPriceFromOrigin(150)).toBe(12000)
    expect(consultationPriceFromOrigin(1999)).toBe(16000)
    expect(consultationPriceFromOrigin(2000)).toBeNull()
  })

  it('calculates the partner reference without creating a commission', () => {
    expect(partnerPriceFromClient(16000, 30)).toBe(11200)
    expect(partnerPriceFromClient(7990, 30)).toBe(5593)
    expect(7990 - partnerPriceFromClient(7990, 30)).toBe(2397)
    expect(partnerPriceFromClient(null, 30)).toBeNull()
    expect(partnerPriceFromClient(16000, 101)).toBeNull()
  })

  it('keeps the catalog count and the motor consultation exception', () => {
    expect(catalog.consultas).toHaveLength(89)
    const motor = catalog.consultas.find((item) => item.id === 'veicular-simples-input-motor')
    expect(motor).toMatchObject({ nomeOriginal: 'Consulta por Motor', categoriaOriginal: 'Veicular', precoClienteCentavos: 7990, tiposEntrada: ['MOTOR'] })
  })
})
