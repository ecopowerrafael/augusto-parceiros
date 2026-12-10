/* global Buffer, URL */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ASSET_SLOTS, DEFAULT_BRAND_CONFIG, normalizeBrandConfig, resolveBrandAssetsDirectory, validateBrandAsset } from './brand-config.js'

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
    const png = readFileSync(new URL('../public/icons/icon-maskable-192x192.png', import.meta.url))
    expect(validateBrandAsset({ type: 'image/png', body: png })).toMatchObject({ type: 'image/png', extension: 'png' })
    const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAEFAqf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/AYf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/AYf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAY/Aqf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/IV//2gAMAwEAAgADAAAAEP/EABQRAQAAAAAAAAAAAAAAAAAAABD/2gAIAQMBAT8QH//EABQRAQAAAAAAAAAAAAAAAAAAABD/2gAIAQIBAT8QH//EABQQAQAAAAAAAAAAAAAAAAAAABD/2gAIAQEAAT8QH//Z', 'base64')
    expect(validateBrandAsset({ type: 'image/jpeg', body: jpeg })).toMatchObject({ type: 'image/jpeg', extension: 'jpg' })
    const webp = Buffer.from('UklGRiIAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==', 'base64')
    expect(validateBrandAsset({ type: 'image/webp', body: webp })).toMatchObject({ type: 'image/webp', extension: 'webp' })
    expect(() => validateBrandAsset({ type: 'image/svg+xml', body: Buffer.from('<svg />') })).toThrow('BRAND_ASSET_INVALID')
  })

  it('keeps every institutional slot mapped to a persisted configuration field', () => {
    expect(Object.keys(ASSET_SLOTS)).toEqual(['logoPrimary', 'logoDark', 'logoFooter', 'heroDesktop', 'heroMobile', 'footerBanner', 'favicon', 'pwaIcon', 'pwaIconMaskable', 'socialImage'])
    expect(Object.values(ASSET_SLOTS).every((slot) => typeof slot.field === 'string')).toBe(true)
  })
})
