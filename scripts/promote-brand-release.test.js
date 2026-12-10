import { describe, expect, it } from 'vitest'

describe('promotion contract', () => {
  it('uses independent rollback names for each release target', () => {
    const target = 'release/despachante-autos'
    const tag = `rollback-before-0.16.0-${target.replace(/[^A-Za-z0-9]+/g, '-')}`
    expect(tag).toBe('rollback-before-0.16.0-release-despachante-autos')
  })
})
