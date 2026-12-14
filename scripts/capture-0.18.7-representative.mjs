/* global console, URL, document, innerWidth */
import express from 'express'
import { mkdirSync } from 'node:fs'
import { once } from 'node:events'
import path from 'node:path'
import { chromium } from 'playwright'

const output = path.resolve('docs/homologacao/0.18.7-representative-registration')
mkdirSync(output, { recursive: true })
const admin = { id: 'admin-fixture', name: 'Marina Costa', email: 'marina@example.org', role: 'ADMINISTRATOR', status: 'ACTIVE' }
const roles = { CLIENT: 'clientes', PARTNER: 'parceiros', REPRESENTATIVE: 'representantes' }
const rows = [
  ['client-1', 'CLIENT', 'ACTIVE', 'Ana Souza', 'ana@example.org'],
  ['partner-1', 'PARTNER', 'ACTIVE', 'Oficina Horizonte', 'oficina@example.org'],
  ['rep-1', 'REPRESENTATIVE', 'PENDING', 'Clara Lima', 'clara@example.org'],
].map(([id, role, status, name, email], index) => ({ id, role, status, name, email, whatsapp: `1199999000${index + 1}`, company_name: role === 'PARTNER' ? 'Oficina Horizonte' : null, created_at: `2026-12-0${index + 1}T12:00:00.000Z`, last_login_at: '2026-12-13T12:00:00.000Z', referral_code: role === 'REPRESENTATIVE' ? 'REP1001' : null, public_referral_number: role === 'REPRESENTATIVE' ? 1001 : null }))

const app = express()
app.use(express.static('dist'))
app.get('*', (_request, response) => response.sendFile('index.html', { root: 'dist' }))
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = `http://127.0.0.1:${server.address().port}`
const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const report = []

try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    for (const [route, suffix] of [['/admin/usuarios', 'usuarios'], ['/admin/clientes', 'clientes'], ['/admin/parceiros', 'parceiros'], ['/admin/representantes', 'representantes'], ['/seja-representante', 'seja-representante']]) {
      const page = await browser.newPage({ viewport: { width, height }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block' })
      const errors = []
      page.on('pageerror', (event) => errors.push(event.message))
      await page.route('**/*', async (requestRoute) => {
        const request = requestRoute.request(); const url = new URL(request.url())
        if (url.origin !== origin || !url.pathname.startsWith('/api/')) return requestRoute.continue()
        if (url.pathname === '/api/auth/me') return requestRoute.fulfill({ json: { user: admin } })
        if (url.pathname === '/api/runtime-config') return requestRoute.fulfill({ json: { version: '0.18.7', allowIndexing: false } })
        if (url.pathname === '/api/notifications') return requestRoute.fulfill({ json: { items: [], unread: 0 } })
        if (url.pathname === '/api/admin/user-management') {
          const role = url.searchParams.get('role')
          const items = role ? rows.filter((item) => item.role === role) : rows
          return requestRoute.fulfill({ json: { items, page: 1, pageSize: 20, total: items.length, metrics: { total: 3, clients: 1, partners: 1, representatives: 1, active: 2, pending: 1, suspended: 0 } } })
        }
        if (url.pathname.includes('/users/')) return requestRoute.fulfill({ json: { user: rows[2], companies: [], representative: { referral_code: 'REP1001', public_referral_number: 1001 }, links: [], wallets: [], ledger: [], withdrawals: [], counts: { budgets: 0, orders: 0, direct_referrals: 0 }, audit: [] } })
        return requestRoute.fulfill({ json: {} })
      })
      await page.goto(`${origin}${route}`, { waitUntil: 'networkidle' })
      await page.screenshot({ path: path.join(output, `${suffix}-${width}.png`), fullPage: true })
      if (route.startsWith('/admin/')) {
        await page.getByRole('button', { name: /Novo (cliente|parceiro|representante|usuário)/ }).click()
        await page.locator('.um-modal').waitFor()
        if (route === '/admin/usuarios') await page.screenshot({ path: path.join(output, `novo-usuario-${width}.png`), fullPage: true })
        else await page.screenshot({ path: path.join(output, `novo-${roles[route.includes('clientes') ? 'CLIENT' : route.includes('parceiros') ? 'PARTNER' : 'REPRESENTATIVE']}-${width}.png`), fullPage: true })
      }
      const metrics = await page.evaluate(() => ({ documentWidth: document.documentElement.scrollWidth, viewport: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth, h1: Boolean(document.querySelector('h1')) }))
      report.push({ route, width, ...metrics, errors })
      await page.close()
    }
  }
} finally {
  await browser.close(); server.close()
}
console.log(JSON.stringify(report, null, 2))
