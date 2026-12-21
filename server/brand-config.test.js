/* global Buffer, fetch, process */
import express from 'express'
import fs from 'node:fs/promises'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { ASSET_SLOTS, createBrandConfigRouter, DEFAULT_BRAND_CONFIG, normalizeBrandConfig, resolveBrandAssetsDirectory, resolveLegacyBrandAssetsDirectory, validateBrandAsset } from './brand-config.js'

const fixturePng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')

describe('brand configuration', () => {
  it('uses the Doc Motor defaults when no persisted configuration exists', () => {
    expect(normalizeBrandConfig()).toEqual(DEFAULT_BRAND_CONFIG)
    expect(normalizeBrandConfig({ seo: { title: 'Título', description: 'Descrição' } }).seo).toMatchObject({ shareTitle: 'Título', shareDescription: 'Descrição' })
  })

  it('separa o nome público do site da marca comercial Despachante.Autos', () => {
    expect(normalizeBrandConfig({ siteName: 'Despachante.Autos' })).toMatchObject({ siteName: 'Despachante.Autos', publicSiteName: 'Despachante de Veículos' })
    expect(normalizeBrandConfig({ siteName: 'Despachante.Autos', publicSiteName: 'Nome público personalizado' })).toMatchObject({ siteName: 'Despachante.Autos', publicSiteName: 'Nome público personalizado' })
  })

  it('rejects unsafe public paths, domains, CSS-like values and external CTA targets', () => {
    const brand = normalizeBrandConfig({ logoPrimary: 'https://evil.test/logo.png', home: { ctaPath: 'https://evil.test', visibleSections: {} }, colors: { primary: 'red' }, fontFamily: 'url(javascript:)' })
    expect(brand.logoPrimary).toBe(DEFAULT_BRAND_CONFIG.logoPrimary)
    expect(brand.home.ctaPath).toBe(DEFAULT_BRAND_CONFIG.home.ctaPath)
    expect(brand.colors.primary).toBe(DEFAULT_BRAND_CONFIG.colors.primary)
    expect(brand.fontFamily).toBe(DEFAULT_BRAND_CONFIG.fontFamily)
  })

  it('normalizes legacy institutional asset URLs to the public media route', () => {
    const brand = normalizeBrandConfig({ logoPrimary: '/api/brand-assets/example.png', logoDark: '/media/brand/example.webp' })
    expect(brand.logoPrimary).toBe('/media/brand/example.png')
    expect(brand.logoDark).toBe('/media/brand/example.webp')
  })

  it('serves public media and the legacy route without exposing other files', async () => {
    const previousEnvironment = { appEnv: process.env.APP_ENV, assetsDir: process.env.BRAND_ASSETS_DIR, privateDir: process.env.PRIVATE_DOCUMENTS_DIR }
    const root = await fs.mkdtemp(path.join(process.cwd(), '.brand-assets-test-'))
    const privateRoot = path.join(root, 'private-documents')
    const canonicalRoot = path.join(privateRoot, 'brand-assets')
    await fs.mkdir(canonicalRoot, { recursive: true })
    await fs.writeFile(path.join(canonicalRoot, 'fixture.png'), fixturePng, { flag: 'wx', mode: 0o640 })
    process.env.APP_ENV = 'development'
    process.env.BRAND_ASSETS_DIR = path.join(root, 'legacy-assets')
    process.env.PRIVATE_DOCUMENTS_DIR = privateRoot
    const app = express()
    app.use(createBrandConfigRouter({ databaseRequired: (_request, _response, next) => next(), activeAccount: (_request, _response, next) => next() }))
    const server = await new Promise((resolve) => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)) })
    const base = `http://127.0.0.1:${server.address().port}`
    try {
      const media = await fetch(`${base}/media/brand/fixture.png`)
      const head = await fetch(`${base}/media/brand/fixture.png`, { method: 'HEAD' })
      const legacy = await fetch(`${base}/api/brand-assets/fixture.png`)
      const missing = await fetch(`${base}/media/brand/missing.png`)
      expect(media.status).toBe(200)
      expect(media.headers.get('content-type')).toMatch(/^image\//)
      expect(head.status).toBe(200)
      expect(head.headers.get('content-type')).toMatch(/^image\//)
      expect(legacy.status).toBe(200)
      expect(missing.status).toBe(404)
    } finally {
      await new Promise((resolve) => server.close(resolve))
      await fs.rm(root, { recursive: true, force: true })
      if (previousEnvironment.appEnv === undefined) delete process.env.APP_ENV; else process.env.APP_ENV = previousEnvironment.appEnv
      if (previousEnvironment.assetsDir === undefined) delete process.env.BRAND_ASSETS_DIR; else process.env.BRAND_ASSETS_DIR = previousEnvironment.assetsDir
      if (previousEnvironment.privateDir === undefined) delete process.env.PRIVATE_DOCUMENTS_DIR; else process.env.PRIVATE_DOCUMENTS_DIR = previousEnvironment.privateDir
    }
  })

  it('keeps only internal paths and bounded featured service codes', () => {
    const brand = normalizeBrandConfig({ home: { ctaPath: '/servicos?brand=demo', featuredServiceCodes: ['MOTOR_V1', 2, '<script>'] } })
    expect(brand.home.ctaPath).toBe('/servicos?brand=demo')
    expect(brand.home.featuredServiceCodes).toEqual(['MOTOR_V1'])
  })

  it('uses the persistent private documents directory as the canonical location', () => {
    expect(resolveBrandAssetsDirectory({ BRAND_ASSETS_DIR: 'C:/brands/legacy', PRIVATE_DOCUMENTS_DIR: 'C:/private-documents', APP_ENV: 'staging' })).toBe('C:\\private-documents\\brand-assets')
    expect(resolveBrandAssetsDirectory({ PRIVATE_DOCUMENTS_DIR: 'C:/private-documents', APP_ENV: 'staging' })).toBe('C:\\private-documents\\brand-assets')
    expect(resolveLegacyBrandAssetsDirectory({ BRAND_ASSETS_DIR: 'C:/brands/legacy' })).toBe('C:\\brands\\legacy')
  })

  it('rejects public asset roots and validates raster content signatures', () => {
    expect(() => resolveLegacyBrandAssetsDirectory({ BRAND_ASSETS_DIR: 'C:/workspace/public/brand-assets' })).toThrow('BRAND_ASSET_STORAGE_INVALID')
    expect(() => resolveBrandAssetsDirectory({ PRIVATE_DOCUMENTS_DIR: 'C:/workspace/public' })).toThrow('PRIVATE_STORAGE_INVALID')
    expect(() => validateBrandAsset({ type: 'image/png', body: Buffer.from('not-a-png') })).toThrow('BRAND_ASSET_INVALID')
    expect(validateBrandAsset({ type: 'image/png', body: fixturePng })).toMatchObject({ type: 'image/png', extension: 'png' })
    const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAEFAqf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/AYf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/AYf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAY/Aqf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/IV//2gAMAwEAAgADAAAAEP/EABQRAQAAAAAAAAAAAAAAAAAAABD/2gAIAQMBAT8QH//EABQRAQAAAAAAAAAAAAAAAAAAABD/2gAIAQIBAT8QH//EABQQAQAAAAAAAAAAAAAAAAAAABD/2gAIAQEAAT8QH//Z', 'base64')
    expect(validateBrandAsset({ type: 'image/jpeg', body: jpeg })).toMatchObject({ type: 'image/jpeg', extension: 'jpg' })
    const webp = Buffer.from('UklGRiIAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==', 'base64')
    expect(validateBrandAsset({ type: 'image/webp', body: webp })).toMatchObject({ type: 'image/webp', extension: 'webp' })
    expect(() => validateBrandAsset({ slot: 'socialImage', type: 'image/webp', body: webp })).toThrow('BRAND_ASSET_INVALID')
    expect(() => validateBrandAsset({ type: 'image/svg+xml', body: Buffer.from('<svg />') })).toThrow('BRAND_ASSET_INVALID')
  })

  it('keeps every institutional slot mapped to a persisted configuration field', () => {
    expect(Object.keys(ASSET_SLOTS)).toEqual(['logoPrimary', 'logoDark', 'logoFooter', 'heroDesktop', 'heroMobile', 'footerBanner', 'favicon', 'pwaIcon', 'pwaIconMaskable', 'socialImage'])
    expect(Object.values(ASSET_SLOTS).every((slot) => typeof slot.field === 'string')).toBe(true)
  })
})
