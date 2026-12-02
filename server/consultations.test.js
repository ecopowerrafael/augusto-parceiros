import { describe, expect, it } from 'vitest'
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
    expect(partnerPriceFromClient(null, 30)).toBeNull()
    expect(partnerPriceFromClient(16000, 101)).toBeNull()
  })
})
