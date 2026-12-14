/* global console, URL, document, innerWidth, getComputedStyle */
import express from 'express'
import { mkdirSync } from 'node:fs'
import { once } from 'node:events'
import path from 'node:path'
import { chromium } from 'playwright'

const output = path.resolve('docs/homologacao/0.18.8-representative-design')
mkdirSync(output, { recursive: true })
const app = express()
app.use(express.static('dist'))
app.get('*', (_request, response) => response.sendFile('index.html', { root: 'dist' }))
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = `http://127.0.0.1:${server.address().port}`
const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const brand = { siteName: 'Doc Motor', shortName: 'Doc Motor', logoPrimary: '/assets/brand/doc-motor-logo-retangular.png', logoDark: '/assets/brand/doc-motor-logo-retangular.png', logoFooter: '/assets/brand/doc-motor-logo-retangular.png', colors: { primary: '#1942E8', secondary: '#102A72', accent: '#E4B65D', background: '#F4F4F1' }, fontFamily: 'system', home: { title: '', highlightText: '', subtitle: '', ctaLabel: '', ctaPath: '', featuredServiceCodes: [], visibleSections: { services: true, faq: true, contact: true } }, contact: { companyName: 'Doc Motor', whatsapp: '', email: '' }, seo: { title: 'Doc Motor', description: 'Documentação veicular' }, pwa: { name: 'Doc Motor', shortName: 'Doc Motor', themeColor: '#1942E8', backgroundColor: '#F4F4F1' } }
const report = []
try {
  for (const [width, height, mode] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: 'pt-BR', serviceWorkers: 'block', ...(mode === 'mobile' ? { isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36' } : {}) })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('**/*', async (route) => {
      const request = route.request(); const url = new URL(request.url())
      if (url.origin !== origin) {
        if (url.pathname === '/gsi/client') return route.fulfill({ contentType: 'text/javascript', body: `window.google={accounts:{id:{initialize(o){this.options=o},renderButton(el,o){const b=document.createElement('button');b.type='button';b.textContent='Continuar com Google';b.style.cssText='width:100%;height:46px;background:#fff;border:1px solid #c9d4e3;border-radius:8px;font:700 14px system-ui;color:#14243c';b.onclick=o.click_listener;el.appendChild(b)}}}}` })
        return route.abort()
      }
      if (url.pathname === '/api/runtime-config') return route.fulfill({ json: { version: '0.18.8', allowIndexing: false, brand } })
      if (url.pathname === '/api/public/representative-program') return route.fulfill({ json: { commissionAmountCents: 7500 } })
      if (url.pathname === '/api/auth/google/challenge') return route.fulfill({ json: { configured: true, clientId: 'fixture.apps.googleusercontent.com', nonce: 'n'.repeat(43) } })
      if (url.pathname.startsWith('/api/')) return route.fulfill({ json: {} })
      return route.continue()
    })
    for (const [route, name] of [['/seja-representante', 'index'], ['/seja-representante/cadastro', 'cadastro']]) {
      await page.goto(`${origin}${route}`, { waitUntil: 'networkidle' })
      await page.locator('h1,h2').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      const metrics = await page.evaluate(() => ({ documentWidth: document.documentElement.scrollWidth, viewport: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth, checkboxSize: Array.from(document.querySelectorAll('input[type="checkbox"]')).map((item) => `${getComputedStyle(item).width}×${getComputedStyle(item).height}`) }))
      await page.screenshot({ path: path.join(output, `${name}-${mode}.png`), fullPage: true })
      report.push({ route, mode, ...metrics, errors })
    }
    await page.close()
  }
} finally {
  await browser.close(); server.close()
}
console.log(JSON.stringify(report, null, 2))
