/* global fetch */
import { describe, expect, it } from 'vitest'
import express from 'express'
import { renderPublicMetadata } from './app.js'

const request = { path: '/', protocol: 'http', get: () => 'untrusted.example' }

describe('public social metadata', () => {
  it('renders complete absolute social tags from the trusted installation URL', () => {
    const html = '<html><head><title>old</title><meta name="description" content="old" /></head><body></body></html>'
    const brand = {
      siteName: 'Despachante.Autos',
      logoPrimary: '/media/brand/logo.png',
      socialImage: '/media/brand/share.jpg',
      seo: { title: 'Título SEO', description: 'Descrição SEO', shareTitle: 'Compartilhe Despachante.Autos', shareDescription: 'Regularize seu veículo.' },
    }
    const result = renderPublicMetadata(html, request, brand, 'https://despachante.autos')
    expect(result).toContain('<meta property="og:title" content="Compartilhe Despachante.Autos" />')
    expect(result).toContain('<meta property="og:description" content="Regularize seu veículo." />')
    expect(result).toContain('<meta property="og:image" content="https://despachante.autos/media/brand/share.jpg" />')
    expect(result).toContain('<meta property="og:image:width" content="1200" />')
    expect(result).toContain('<meta property="og:image:height" content="630" />')
    expect(result).toContain('<meta property="og:image:type" content="image/jpeg" />')
    expect(result).toContain('<meta property="og:url" content="https://despachante.autos/" />')
    expect(result).toContain('<meta property="og:site_name" content="Despachante.Autos" />')
    expect(result).toContain('<meta name="twitter:card" content="summary_large_image" />')
    expect(result).toContain('<meta name="twitter:image" content="https://despachante.autos/media/brand/share.jpg" />')
    expect(result).not.toContain('untrusted.example')
  })

  it('uses the page description and a safe fallback image for public partner pages', () => {
    const html = '<html><head></head><body></body></html>'
    const brand = { siteName: 'Despachante.Autos', logoPrimary: '/assets/brand/logo.png', socialImage: '', seo: { title: 'Site', description: 'Site description', shareTitle: 'Share title', shareDescription: 'Share description' } }
    const result = renderPublicMetadata(html, { ...request, path: '/parceiros' }, brand, 'https://despachante.autos')
    expect(result).toContain('Programa de parceiros | Despachante.Autos')
    expect(result).toContain('https://despachante.autos/assets/partner.png')
  })

  it('serves social metadata in the raw HTML response without JavaScript execution', async () => {
    const rawApp = express()
    rawApp.get('*', (_request, response) => response.type('html').send(renderPublicMetadata('<html><head></head><body></body></html>', request, { ...DEFAULT_TEST_BRAND, seo: { ...DEFAULT_TEST_BRAND.seo } }, 'https://despachante.autos')))
    const server = await new Promise((resolve) => { const instance = rawApp.listen(0, '127.0.0.1', () => resolve(instance)) })
    const base = `http://127.0.0.1:${server.address().port}`
    try {
      const response = await fetch(`${base}/`)
      const html = await response.text()
      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toMatch(/text\/html/)
      expect(html).toContain('property="og:image:width"')
      expect(html).toContain('property="og:image:height"')
      expect(html).toContain('name="twitter:card"')
    } finally {
      await new Promise((resolve) => server.close(resolve))
    }
  })
})

const DEFAULT_TEST_BRAND = { siteName: 'Despachante.Autos', logoPrimary: '/assets/brand/logo.png', socialImage: '/media/brand/share.png', seo: { title: 'Site', description: 'Descrição', shareTitle: 'Compartilhe', shareDescription: 'Descrição para compartilhar' } }
