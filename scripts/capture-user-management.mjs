/* global console, URL, document, innerWidth */
import express from 'express'
import { existsSync, mkdirSync } from 'node:fs'
import { once } from 'node:events'
import path from 'node:path'
import { chromium } from 'playwright'

const output = path.resolve('docs/homologacao/0.18.6-user-management')
mkdirSync(output, { recursive: true })
const admin = { id: 'admin-fixture', name: 'Marina Costa', email: 'marina@example.org', role: 'ADMINISTRATOR', status: 'ACTIVE' }
const rows = [
  ['client-1', 'CLIENT', 'ACTIVE', 'Ana Souza', 'ana@example.org', '11999990001', null],
  ['client-2', 'CLIENT', 'PENDING', 'Bruno Lima', 'bruno@example.org', '11999990002', null],
  ['partner-1', 'PARTNER', 'ACTIVE', 'Oficina Horizonte', 'oficina@example.org', '11999990003', 'Oficina Horizonte'],
  ['partner-2', 'PARTNER', 'SUSPENDED', 'Auto Center Sul', 'auto@example.org', '11999990004', 'Auto Center Sul'],
  ['rep-1', 'REPRESENTATIVE', 'ACTIVE', 'Clara Lima', 'clara@example.org', '11999990005', null],
  ['rep-2', 'REPRESENTATIVE', 'PENDING', 'Diego Alves', 'diego@example.org', '11999990006', null],
].map(([id, role, status, name, email, whatsapp, company], index) => ({ id, role, status, name, email, whatsapp, company_name: company, created_at: `2026-12-${String(index + 1).padStart(2, '0')}T12:00:00.000Z`, last_login_at: '2026-12-13T12:00:00.000Z', referral_code: role === 'REPRESENTATIVE' ? `REP${100 + index}` : null, public_referral_number: role === 'REPRESENTATIVE' ? 1001 + index : null, linked_partners: role === 'REPRESENTATIVE' ? index + 2 : 0 }))
const detail = {
  user: { ...rows[4], cpf: '12345678901', google_linked: true },
  companies: [{ id: 'company-1', trade_name: 'Rede Horizonte', legal_name: 'Rede Horizonte Ltda.', company_role: 'OWNER', status: 'ACTIVE' }],
  representative: { referral_code: 'REP105', public_referral_number: 1005, commission_amount_cents: 7500 },
  links: [{ id: 'link-1', status: 'ACTIVE', company_name: 'Oficina Horizonte' }, { id: 'link-2', status: 'ENDED', company_name: 'Auto Center Sul' }],
  wallets: [{ financial_environment: 'PRODUCTION', available_cents: 15000, reserved_cents: 0 }],
  ledger: [{ id: 'ledger-1', amount_cents: 7500, description: 'Comissão de serviço', financial_environment: 'PRODUCTION' }],
  withdrawals: [{ id: 'withdrawal-1', amount_cents: 5000, status: 'PAID', financial_environment: 'PRODUCTION' }],
  counts: { budgets: 12, orders: 8, direct_referrals: 4 },
  audit: [{ action: 'REPRESENTATIVE_CREATED_ADMIN', created_at: '2026-10-05T12:00:00.000Z' }, { action: 'USER_PROFILE_UPDATED_ADMIN', created_at: '2026-11-12T12:00:00.000Z' }],
}
const app = express()
app.use(express.static('dist'))
app.get('*', (_request, response) => response.sendFile('index.html', { root: 'dist' }))
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = `http://127.0.0.1:${server.address().port}`
const browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
const report = []
try {
  for (const [width, height] of [[1440, 900], [1920, 1080], [390, 844]]) {
    for (const [route, suffix] of [['/admin/usuarios', 'usuarios'], ['/admin/parceiros', 'parceiros'], ['/admin/representantes', 'representantes']]) {
      const page = await browser.newPage({ viewport: { width, height }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo', serviceWorkers: 'block' })
      const errors = []
      page.on('pageerror', (event) => errors.push(event.message))
      await page.route('**/*', async (requestRoute) => {
        const request = requestRoute.request(); const url = new URL(request.url())
        if (url.origin !== origin) return requestRoute.abort()
        if (!url.pathname.startsWith('/api/')) return requestRoute.continue()
        if (url.pathname === '/api/auth/me') return requestRoute.fulfill({ json: { user: admin } })
        if (url.pathname === '/api/runtime-config') return requestRoute.fulfill({ json: { version: '0.18.6', allowIndexing: false } })
        if (url.pathname === '/api/notifications') return requestRoute.fulfill({ json: { items: [], unread: 0 } })
        if (url.pathname === '/api/admin/user-management') return requestRoute.fulfill({ json: { items: url.searchParams.get('role') === 'REPRESENTATIVE' ? rows.filter((item) => item.role === 'REPRESENTATIVE') : url.searchParams.get('role') === 'PARTNER' ? rows.filter((item) => item.role === 'PARTNER') : url.searchParams.get('role') === 'CLIENT' ? rows.filter((item) => item.role === 'CLIENT') : rows, page: 1, pageSize: 20, total: rows.length, metrics: { total: rows.length, clients: 2, partners: 2, representatives: 2, active: 4, pending: 2, suspended: 1 } } })
        if (url.pathname.endsWith('/role-impact')) return requestRoute.fulfill({ json: { currentRole: 'REPRESENTATIVE', targetRole: 'PARTNER', currentStatus: 'ACTIVE', requiresRepresentativeLinkPolicy: true, impacts: { activeRepresentativeLinks: 1, companyMemberships: 1, ownedCompanies: 1, pendingWithdrawals: 0, financialEnvironments: ['PRODUCTION'] }, preserved: ['user_id', 'pedidos', 'carteiras', 'ledger'] } })
        if (url.pathname.includes('/users/')) return requestRoute.fulfill({ json: detail })
        return requestRoute.fulfill({ json: {} })
      })
      await page.goto(`${origin}${route}`, { waitUntil: 'networkidle' })
      try { await page.locator('.um-table-wrap').waitFor({ timeout: 8000 }) } catch (error) { console.log('CAPTURE_PAGE_FAILED', route, width, page.url(), await page.locator('body').innerText().catch(() => ''), errors, error.message); await page.screenshot({ path: path.join(output, `failure-${suffix}-${width}.png`), fullPage: true }); throw error }
      await page.screenshot({ path: path.join(output, `${suffix}-${width}.png`), fullPage: true })
      if (suffix === 'usuarios') {
        await page.locator('.um-icon-button').first().click()
        await page.locator('.um-drawer').waitFor()
        await page.screenshot({ path: path.join(output, `detalhes-${width}.png`), fullPage: true })
        await page.getByRole('button', { name: 'Alterar função' }).click()
        await page.locator('.um-modal').waitFor()
        await page.screenshot({ path: path.join(output, `alterar-funcao-${width}.png`), fullPage: true })
      }
      const metrics = await page.evaluate(() => ({ documentWidth: document.documentElement.scrollWidth, viewport: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth }))
      report.push({ route, width, ...metrics, errors })
      await page.close()
    }
  }
} finally {
  await browser.close(); server.close()
}
console.log(JSON.stringify(report, null, 2))
