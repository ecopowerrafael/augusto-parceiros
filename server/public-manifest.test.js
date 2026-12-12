/* global fetch, URL */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { fileURLToPath } from 'node:url'
import { config } from './config.js'
import { DEFAULT_BRAND_CONFIG, readPublishedBrandConfig } from './brand-config.js'

vi.mock('./brand-config.js', async (original) => {
  const module = await original()
  return {
    ...module,
    readPublishedBrandConfig: vi.fn(),
    resolveBrandAssetTarget: async (file) => ({
      'principal.png': fileURLToPath(new URL('../public/icons/icon-512x512.png', import.meta.url)),
      'mascara.png': fileURLToPath(new URL('../public/icons/icon-maskable-192x192.png', import.meta.url)),
    })[file] ?? null,
  }
})

describe('manifesto público multimarca', () => {
  let server
  let base
  beforeAll(async () => {
    const { default: app } = await import('./app.js')
    server = await new Promise((resolve) => {
      const instance = app.listen(0, '127.0.0.1', () => resolve(instance))
    })
    base = `http://127.0.0.1:${server.address().port}`
  })
  afterAll(async () => {
    if (server) await new Promise((resolve) => server.close(resolve))
  })

  const customBrand = {
    ...DEFAULT_BRAND_CONFIG,
    siteName: 'Despachante.Autos',
    description: 'Documentação veicular em São Paulo.',
    pwaIcon: '/media/brand/principal.png',
    pwaIconMaskable: '/media/brand/mascara.png',
    pwa: { name: 'Despachante.Autos — Documentação Veicular', shortName: 'Despachante.Autos', themeColor: '#061965', backgroundColor: '#000000' },
  }

  it.each([
    { domain: 'https://docmotor.online', brand: DEFAULT_BRAND_CONFIG, icons: ['/icons/icon-192x192.png', '/icons/icon-512x512.png'] },
    { domain: 'https://despachante.autos', brand: customBrand, icons: ['/media/brand/principal.png', '/media/brand/mascara.png'] },
  ])('serve o mesmo manifesto nos dois endereços para $domain', async ({ domain, brand, icons }) => {
    vi.mocked(readPublishedBrandConfig).mockResolvedValue(brand)
    const paths = ['/manifest.json', '/manifest.webmanifest']
    const responses = await Promise.all(paths.map((route) => fetch(base + route)))
    for (const response of responses) {
      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/^application\/manifest\+json/)
      expect(response.headers.get('cache-control')).toContain('no-store')
    }
    const [legacy, canonical] = await Promise.all(responses.map((response) => response.text()))
    expect(legacy).toBe(canonical)
    const manifest = JSON.parse(canonical)
    expect(manifest).toMatchObject({
      name: brand.pwa.name, short_name: brand.pwa.shortName, description: brand.description,
      theme_color: brand.pwa.themeColor, background_color: brand.pwa.backgroundColor,
      version: config.version, id: '/', start_url: '/', scope: '/',
    })
    expect(manifest.icons.map(({ src }) => src)).toEqual(icons)
    expect(manifest.icons.some(({ sizes }) => sizes === '512x512')).toBe(true)
    for (const route of paths) {
      const manifestUrl = new URL(route, domain)
      for (const key of ['id', 'start_url', 'scope']) expect(new URL(manifest[key], manifestUrl).href).toBe(domain + '/')
      for (const { src } of manifest.icons) expect(new URL(src, manifestUrl).origin).toBe(domain)
    }
  })

  it('reflete a marca publicada atual sem servir uma cópia antiga', async () => {
    vi.mocked(readPublishedBrandConfig).mockResolvedValue(customBrand)
    const first = await fetch(base + '/manifest.json')
    const initial = await first.json()
    vi.mocked(readPublishedBrandConfig).mockResolvedValue({ ...customBrand, pwa: { ...customBrand.pwa, name: 'Novo nome publicado' } })
    const next = await fetch(base + '/manifest.json', { headers: { 'If-None-Match': first.headers.get('etag') } })
    expect(next.status).toBe(200)
    expect((await next.json()).name).not.toBe(initial.name)
  })

  it('mantém a política de cache e o mesmo erro em falha de leitura da marca', async () => {
    vi.mocked(readPublishedBrandConfig).mockRejectedValue(Object.assign(new Error('unavailable'), { code: 'ECONNREFUSED' }))
    for (const route of ['/manifest.json', '/manifest.webmanifest']) {
      const response = await fetch(base + route)
      expect(response.status).toBe(503)
      expect(response.headers.get('cache-control')).toContain('no-store')
      expect((await response.json()).error).toBe('DATABASE_NOT_READY')
    }
  })
})
