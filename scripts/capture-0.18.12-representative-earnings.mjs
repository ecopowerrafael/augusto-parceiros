/* global URL, document, innerWidth, window, console */
import express from 'express'
import { mkdirSync, writeFileSync } from 'node:fs'
import { once } from 'node:events'
import path from 'node:path'
import { chromium } from 'playwright'

const output = path.resolve('docs/homologacao/0.18.12-representative-earnings')
mkdirSync(output, { recursive: true })
const app = express()
app.use(express.static('dist'))
app.get('*', (_request, response) => response.sendFile('index.html', { root: 'dist' }))
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = `http://127.0.0.1:${server.address().port}`
const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const brand = { siteName: 'Despachante.Autos', shortName: 'Despachante.Autos', slogan: 'Documentação veicular', description: 'Regularização veicular online.', logoPrimary: '', logoDark: '', logoFooter: '', heroDesktop: '', heroMobile: '', footerBanner: '', favicon: '', pwaIcon: '', pwaIconMaskable: '', socialImage: '', colors: { primary: '#1942E8', secondary: '#102A72', accent: '#E2BD73', background: '#F4F7FC' }, fontFamily: 'system', home: { title: '', highlightText: '', subtitle: '', ctaLabel: '', ctaPath: '', featuredServiceCodes: [], visibleSections: { services: true, faq: true, contact: true } }, contact: { companyName: 'Despachante.Autos', whatsapp: '', email: '' }, seo: { title: 'Despachante.Autos', description: 'Regularização veicular online.' }, pwa: { name: 'Despachante.Autos', shortName: 'Despachante.Autos', themeColor: '#1942E8', backgroundColor: '#F4F7FC' } }
const report = []

try {
  for (const [width, height, mode] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: 'pt-BR', serviceWorkers: 'block', ...(mode === 'mobile' ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36' } : {}) })
    const errors = []
    const unexpectedPartnerEarningsCalls = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('**/*', async (route) => {
      const request = route.request(); const url = new URL(request.url())
      if (url.origin !== origin) return route.abort()
      if (!url.pathname.startsWith('/api/')) return route.continue()
      if (url.pathname === '/api/runtime-config') return route.fulfill({ json: { version: '0.18.12', allowIndexing: false, brand } })
      if (url.pathname === '/api/public/representative-program') return route.fulfill({ json: { commissionAmountCents: 7500 } })
      if (url.pathname === '/api/budgets/partner-earnings') { unexpectedPartnerEarningsCalls.push(url.pathname); return route.fulfill({ status: 500, json: { error: 'unexpected partner earnings request' } }) }
      if (url.pathname === '/api/services/catalog') return route.fulfill({ json: { items: [] } })
      if (url.pathname === '/api/auth/me') return route.fulfill({ json: { user: null } })
      return route.fulfill({ json: {} })
    })
    await page.goto(`${origin}/seja-representante#simulador`, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { name: 'Pequenas metas. Grandes possibilidades.' }).waitFor()
    await page.locator('#simulador').scrollIntoViewIfNeeded()
    const measure = () => page.evaluate(() => ({ documentWidth: document.documentElement.scrollWidth, viewport: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth, routeAnchor: window.location.hash, chartColumns: document.querySelectorAll('.representative-earnings__chart-column').length, projectionRows: document.querySelectorAll('.representative-earnings__table tbody tr').length, cumulative: document.querySelector('.representative-earnings__chart-heading output')?.textContent || '', monthly: Array.from(document.querySelectorAll('.representative-earnings__table tbody tr')).map((row) => row.querySelector('td:nth-child(4)')?.textContent || '') }))
    const initial = await measure()
    await page.screenshot({ path: path.join(output, `representative-earnings-${mode}.png`), fullPage: true })
    await page.getByRole('checkbox', { name: /Crescer serviços diretos/ }).check()
    const growthOn = await measure()
    await page.screenshot({ path: path.join(output, `representative-earnings-${mode}-direct-growth.png`), fullPage: true })
    await page.getByRole('button', { name: /Simular um novo parceiro por dia útil/ }).click()
    const workdayGoal = await measure()
    await page.screenshot({ path: path.join(output, `representative-earnings-${mode}-workday-goal.png`), fullPage: true })
    report.push({ route: '/seja-representante#simulador', mode, initial, growthOn, workdayGoal, unexpectedPartnerEarningsCalls, errors })
    await page.close()
  }
} finally {
  await browser.close()
  server.close()
}

writeFileSync(path.join(output, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)
console.log(JSON.stringify(report, null, 2))
