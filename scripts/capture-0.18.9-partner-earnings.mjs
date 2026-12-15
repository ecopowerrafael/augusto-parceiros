/* global console, URL, document, innerWidth */
import express from 'express'
import { mkdirSync } from 'node:fs'
import { once } from 'node:events'
import path from 'node:path'
import { chromium } from 'playwright'

const output = path.resolve('docs/homologacao/0.18.9-partner-earnings')
mkdirSync(output, { recursive: true })
const app = express()
app.use(express.static('dist'))
app.get('*', (_request, response) => response.sendFile('index.html', { root: 'dist' }))
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = `http://127.0.0.1:${server.address().port}`
const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const brand = { siteName: 'Despachante.Autos', shortName: 'Despachante.Autos', slogan: 'Documentação veicular', description: 'Regularização veicular online.', logoPrimary: '/assets/brand/doc-motor-logo-retangular.png', logoDark: '/assets/brand/doc-motor-logo-retangular.png', logoFooter: '/assets/brand/doc-motor-logo-retangular.png', heroDesktop: '', heroMobile: '', footerBanner: '', favicon: '/icons/favicon-32x32.png', pwaIcon: '/icons/icon-192x192.png', pwaIconMaskable: '', socialImage: '', colors: { primary: '#1942E8', secondary: '#102A72', accent: '#E2BD73', background: '#F4F7FC' }, fontFamily: 'system', home: { title: '', highlightText: '', subtitle: '', ctaLabel: '', ctaPath: '', featuredServiceCodes: [], visibleSections: { services: true, faq: true, contact: true } }, contact: { companyName: 'Despachante.Autos', whatsapp: '', email: '' }, seo: { title: 'Despachante.Autos', description: 'Regularização veicular online.' }, pwa: { name: 'Despachante.Autos', shortName: 'Despachante.Autos', themeColor: '#1942E8', backgroundColor: '#F4F7FC' } }
const examples = { examples: [
  { serviceCode: 'ENGINE_REGISTRATION', serviceName: 'Cadastro de motor', scenario: 'Automóvel em SP', commissionCents: 7500, mode: 'commercial' },
  { serviceCode: 'ENGINE_REGISTRATION', serviceName: 'Cadastro de motor', scenario: 'Automóvel em SP', commissionCents: 7500, mode: 'affiliate' },
] }
const report = []
try {
  for (const [width, height, mode] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: 'pt-BR', serviceWorkers: 'block', ...(mode === 'mobile' ? { isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36' } : {}) })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('**/*', async (route) => {
      const request = route.request(); const url = new URL(request.url())
      if (url.origin !== origin) return route.abort()
      if (!url.pathname.startsWith('/api/')) return route.continue()
      if (url.pathname === '/api/runtime-config') return route.fulfill({ json: { version: '0.18.9', allowIndexing: false, brand } })
      if (url.pathname === '/api/services/catalog') return route.fulfill({ json: { items: [{ code: 'ENGINE_REGISTRATION', name: 'Cadastro de motor' }, { code: 'LOWERED_SUSPENSION', name: 'Regularização de suspensão' }, { code: 'OTHER_MODIFICATIONS', name: 'Modificações veiculares' }] } })
      if (url.pathname === '/api/budgets/partner-earnings') return route.fulfill({ json: examples })
      if (url.pathname === '/api/auth/me') return route.fulfill({ json: { user: null } })
      return route.fulfill({ json: {} })
    })
    await page.goto(`${origin}/parceiros`, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { name: 'Pequenas metas. Grandes possibilidades.' }).waitFor()
    const metrics = await page.evaluate(() => ({ documentWidth: document.documentElement.scrollWidth, viewport: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth, chartColumns: document.querySelectorAll('.partner-program__chart-column').length, projectionRows: document.querySelectorAll('.partner-program__projection-table tbody tr').length, monthlyTotal: document.querySelector('.partner-program__chart-heading output')?.textContent || '' }))
    await page.screenshot({ path: path.join(output, `partner-earnings-${mode}.png`), fullPage: true })
    report.push({ route: '/parceiros', mode, ...metrics, errors })
    await page.close()
  }
} finally {
  await browser.close(); server.close()
}
console.log(JSON.stringify(report, null, 2))
