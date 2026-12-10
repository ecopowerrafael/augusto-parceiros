import { describe, expect, it } from 'vitest'
import { DEFAULT_BRAND_CONFIG, normalizeBrandConfig } from './brand-config.js'

describe('brand configuration', () => {
  it('uses the Doc Motor defaults when no persisted configuration exists', () => {
    expect(normalizeBrandConfig()).toEqual(DEFAULT_BRAND_CONFIG)
  })

  it('rejects unsafe public paths, domains, CSS-like values and external CTA targets', () => {
    const brand = normalizeBrandConfig({ logoPrimary: 'https://evil.test/logo.png', home: { ctaPath: 'https://evil.test', visibleSections: {} }, colors: { primary: 'red' }, fontFamily: 'url(javascript:)' })
    expect(brand.logoPrimary).toBe(DEFAULT_BRAND_CONFIG.logoPrimary)
    expect(brand.home.ctaPath).toBe(DEFAULT_BRAND_CONFIG.home.ctaPath)
    expect(brand.colors.primary).toBe(DEFAULT_BRAND_CONFIG.colors.primary)
    expect(brand.fontFamily).toBe(DEFAULT_BRAND_CONFIG.fontFamily)
  })

  it('keeps only internal paths and bounded featured service codes', () => {
    const brand = normalizeBrandConfig({ home: { ctaPath: '/servicos?brand=demo', featuredServiceCodes: ['MOTOR_V1', 2, '<script>'] } })
    expect(brand.home.ctaPath).toBe('/servicos?brand=demo')
    expect(brand.home.featuredServiceCodes).toEqual(['MOTOR_V1'])
  })
})
