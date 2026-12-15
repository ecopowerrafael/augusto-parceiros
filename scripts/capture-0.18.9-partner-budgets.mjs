/* global console, URL, document, innerWidth */
import express from 'express'
import { mkdirSync } from 'node:fs'
import { once } from 'node:events'
import path from 'node:path'
import { chromium } from 'playwright'

const output = path.resolve('docs/homologacao/0.18.9-partner-budgets')
mkdirSync(output, { recursive: true })
const user = { id: 'partner-fixture', name: 'Parceiro Horizonte', email: 'parceiro@example.org', role: 'PARTNER', status: 'ACTIVE' }
const items = [
  { id: 'budget-47', commercialNumber: 'DM-2026-000047', serviceName: 'Cadastro de motor', issuedAt: '2026-12-14T12:00:00.000Z', status: 'CONVERTED', totalCents: 75580, vehicleCategory: 'AUTOMOBILE', vehicleModel: 'Honda Civic', vehiclePlate: 'ABC1D23', linkedOrder: { id: 'order-47', commercialNumber: 'OS-2026-000021', financialStatus: 'PAID', operationalStatus: 'AWAITING_DOCUMENTS' } },
  { id: 'budget-46', commercialNumber: 'DM-2026-000046', serviceName: 'Cadastro de motor', issuedAt: '2026-12-13T12:00:00.000Z', status: 'AVAILABLE', totalCents: 97580, vehicleCategory: 'MOTORCYCLE', vehicleModel: 'Honda CG', vehiclePlate: 'ABC7G54' },
  { id: 'budget-45', commercialNumber: 'DM-2026-000045', serviceName: 'Regularizar suspensão', issuedAt: '2026-12-12T12:00:00.000Z', status: 'AVAILABLE', totalCents: 89000, vehicleCategory: 'AUTOMOBILE', vehicleModel: 'Volkswagen Golf', vehiclePlate: 'ADA1B11' },
  { id: 'budget-44', commercialNumber: 'DM-2026-000044', serviceName: 'Outras modificações', issuedAt: '2026-12-11T12:00:00.000Z', status: 'CONVERTED', totalCents: 68000, vehicleCategory: 'AUTOMOBILE', vehicleModel: 'Toyota Corolla', vehiclePlate: 'AAA1C23', linkedOrder: { id: 'order-44', commercialNumber: 'OS-2026-000020', financialStatus: 'PENDING', operationalStatus: 'AWAITING_PAYMENT', contractingMode: 'PARTNER_CUSTOMER_PAYMENT_LINK' } },
]
const brand = { siteName: 'Despachante.Autos', shortName: 'Despachante.Autos', slogan: 'Documentação veicular', description: 'Regularização veicular online.', logoPrimary: '/assets/brand/doc-motor-logo-retangular.png', logoDark: '/assets/brand/doc-motor-logo-retangular.png', logoFooter: '/assets/brand/doc-motor-logo-retangular.png', heroDesktop: '', heroMobile: '', footerBanner: '', favicon: '/icons/favicon-32x32.png', pwaIcon: '/icons/icon-192x192.png', pwaIconMaskable: '', socialImage: '', colors: { primary: '#1942E8', secondary: '#102A72', accent: '#E2BD73', background: '#F4F7FC' }, fontFamily: 'system', home: { title: '', highlightText: '', subtitle: '', ctaLabel: '', ctaPath: '', featuredServiceCodes: [], visibleSections: { services: true, faq: true, contact: true } }, contact: { companyName: 'Despachante.Autos', whatsapp: '', email: '' }, seo: { title: 'Despachante.Autos', description: 'Regularização veicular online.' }, pwa: { name: 'Despachante.Autos', shortName: 'Despachante.Autos', themeColor: '#1942E8', backgroundColor: '#F4F7FC' } }
const app = express()
app.use(express.static('dist'))
app.get('*', (_request, response) => response.sendFile('index.html', { root: 'dist' }))
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = `http://127.0.0.1:${server.address().port}`
const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const report = []
try {
  for (const [width, height, mode] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block', ...(mode === 'mobile' ? { isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36' } : {}) })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('**/*', async (route) => {
      const request = route.request(); const url = new URL(request.url())
      if (url.origin !== origin) return route.abort()
      if (!url.pathname.startsWith('/api/')) return route.continue()
      if (url.pathname === '/api/auth/me') return route.fulfill({ json: { user } })
      if (url.pathname === '/api/runtime-config') return route.fulfill({ json: { version: '0.18.9', allowIndexing: false, brand } })
      if (url.pathname === '/api/budgets') return route.fulfill({ json: { items, total: items.length, page: 1, pageSize: 25 } })
      if (url.pathname === '/api/notifications') return route.fulfill({ json: { items: [], unread: 0 } })
      if (url.pathname === '/api/notifications/preferences') return route.fulfill({ json: { preferences: {} } })
      return route.fulfill({ json: {} })
    })
    await page.goto(`${origin}/parceiro/orcamentos`, { waitUntil: 'networkidle' })
    await page.getByText('Carteira de orçamentos').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const metrics = await page.evaluate(() => ({ documentWidth: document.documentElement.scrollWidth, viewport: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth, cards: document.querySelectorAll('.partner-budget-mobile-card').length, rows: document.querySelectorAll('.partner-budget-table tbody tr').length }))
    await page.screenshot({ path: path.join(output, `partner-budgets-${mode}.png`), fullPage: true })
    const detailsButton = mode === 'mobile'
      ? page.getByRole('button', { name: 'Detalhes' }).first()
      : page.getByRole('button', { name: /Abrir detalhes de DM-2026-000047/ })
    await detailsButton.click()
    await page.locator('.partner-budget-drawer').waitFor()
    await page.screenshot({ path: path.join(output, `partner-budgets-details-${mode}.png`), fullPage: true })
    await page.getByRole('button', { name: /Fechar detalhes/ }).click()
    await page.getByRole('button', { name: '+ Novo orçamento' }).click()
    await page.getByRole('dialog', { name: 'Escolha um serviço' }).waitFor()
    await page.screenshot({ path: path.join(output, `partner-budgets-new-quote-${mode}.png`), fullPage: true })
    report.push({ mode, route: '/parceiro/orcamentos', ...metrics, errors })
    await page.close()
  }
} finally {
  await browser.close(); server.close()
}
console.log(JSON.stringify(report, null, 2))
