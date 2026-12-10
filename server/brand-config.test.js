/* global Buffer */
import { describe, expect, it } from 'vitest'
import { DEFAULT_BRAND_CONFIG, normalizeBrandConfig, resolveBrandAssetsDirectory, validateBrandAsset } from './brand-config.js'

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

  it('resolves explicit assets before the private documents fallback', () => {
    expect(resolveBrandAssetsDirectory({ BRAND_ASSETS_DIR: 'C:/brands/current', PRIVATE_DOCUMENTS_DIR: 'C:/private-documents', APP_ENV: 'staging' })).toBe('C:\\brands\\current')
    expect(resolveBrandAssetsDirectory({ PRIVATE_DOCUMENTS_DIR: 'C:/private-documents', APP_ENV: 'staging' })).toBe('C:\\private-documents\\brand-assets')
  })

  it('rejects public asset roots and validates raster content signatures', () => {
    expect(() => resolveBrandAssetsDirectory({ BRAND_ASSETS_DIR: 'C:/workspace/public/brand-assets' })).toThrow('BRAND_ASSET_STORAGE_INVALID')
    expect(() => validateBrandAsset({ type: 'image/png', body: Buffer.from('not-a-png') })).toThrow('BRAND_ASSET_INVALID')
    expect(validateBrandAsset({ type: 'image/jpeg', body: Buffer.from([0xff, 0xd8, 0xff, 0xe0]) })).toMatchObject({ type: 'image/jpeg', extension: 'jpg' })
    expect(() => validateBrandAsset({ type: 'image/svg+xml', body: Buffer.from('<svg />') })).toThrow('BRAND_ASSET_INVALID')
  })
})
