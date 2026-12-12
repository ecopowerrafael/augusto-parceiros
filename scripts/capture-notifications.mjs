/* global console, URL, document, getComputedStyle, innerWidth */
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import express from 'express'
import { once } from 'node:events'
import { categories, emailVariables, manualPaths } from '../server/notification-policy.js'
import { notificationEmail } from '../server/email-templates.js'

// Run after npm run build. Only static files are served, exclusively on loopback.
const app = express()
app.use(express.static('dist'))
app.get('/admin/notificacoes', (_, res) => res.sendFile('index.html', { root: 'dist' }))
const admin = { id: 'admin-local', name: 'Marina Costa', role: 'ADMINISTRATOR', status: 'ACTIVE', email: 'marina@example.org' }
const title = 'Acompanhe sua regularização'
const message = 'Confira as próximas etapas e os documentos solicitados no seu painel.'
const campaign = { id: 'local', author: admin.name, title, message, audience: 'CLIENT', channels: ['PUSH', 'EMAIL', 'INTERNAL'], created_at: '2026-12-12T12:30:00Z', recipients: 24, accepted: 19, failed: 1, simulated: 4, unknown: 0 }
const responses = {
  '/api/auth/me': { user: admin },
  '/api/runtime-config': { allowIndexing: false, version: '0.18.1' },
  '/api/notifications': { unread: 0, items: [] },
  '/api/admin/notifications/settings': {
    categories, emailVariables, paths: manualPaths, live: false, retentionDays: 90, smtpConfigured: true,
    metrics: { devices: 32, queue: 2, accepted: 148, failed: 1, unknown: 0, simulated: 4 },
    vapid: { configured: true, source: 'database', subject: 'contato@example.org', unsubscribeConfigured: true },
    events: [{ id: 'WELCOME', label: 'Boas-vindas', channels: campaign.channels }],
  },
  '/api/admin/notifications/templates': { templates: [{ id: 'WELCOME', label: 'Boas-vindas', subject: title, message }] },
  '/api/admin/notifications/campaigns': { items: [campaign], hasMore: false },
  '/api/admin/notifications/deliveries': { items: [{ id: 'sample', title, channel: 'EMAIL', recipient: 'Ana', status: 'SIMULATED', attempts: 1 }] },
}
const browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = 'http://127.0.0.1:' + server.address().port
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' })
    page.setDefaultTimeout(4500)
    page.on('pageerror', error => console.error(error.message))
    await page.context().route('**/*', route => {
      const request = route.request()
      const url = new URL(request.url())
      if (url.origin !== origin) return route.abort()
      const path = url.pathname
      if (path === '/api/admin/notifications/preview') {
        const data = request.postDataJSON()
        return route.fulfill({ json: { eligible: 24, ...notificationEmail({ ...data, name: admin.name, publicBaseUrl: origin, destination: origin + data.destination }) } })
      }
      if (request.method() !== 'GET') return route.abort()
      if (path.startsWith('/api/')) return route.fulfill({ json: responses[path] || {} })
      return route.continue()
    })
    const shot = async name => {
      await page.screenshot({ path: 'docs/homologacao/0.18.1/' + name + '-' + width + '.png' })
      const report = await page.evaluate(() => {
        const root = document.querySelector('dialog[open]') || document.querySelector('.notification-admin')
        const issues = []
        if (root.matches('dialog')) {
          const bounds = root.getBoundingClientRect()
          const composer = root.querySelector('.notification-composer')
          const actions = root.querySelector('.notification-composer-actions').getBoundingClientRect()
          if (bounds.width > 900 || Math.abs(bounds.left * 2 + bounds.width - innerWidth) > 1) issues.push('Centralização')
          if (getComputedStyle(composer).rowGap !== '12px' || actions.bottom > bounds.bottom + 1) issues.push('Espaçamento ou rodapé')
          const [audience, category] = root.querySelectorAll('.notification-composer-grid select')
          if (innerWidth > 900 && audience.offsetTop !== category.offsetTop) issues.push('Público e categoria')
        }
        for (const selector of ['.notification-channel-option', '.notification-composer-actions button']) {
          const rows = [...root.querySelectorAll(selector)].map(el => el.getBoundingClientRect().top)
          if (new Set(rows).size > 1) issues.push(selector)
        }
        const sizes = [...root.querySelectorAll('button, input, textarea, select, iframe')].map(el => {
          const r = el.getBoundingClientRect()
          const checkbox = el.type === 'checkbox'
          const target = checkbox ? 17 : el.matches('button') ? 38 : el.matches('textarea') ? 110 : 40
          if (!el.matches('iframe') && (r.height !== target || (checkbox && r.width !== 17))) issues.push(el.outerHTML.slice(0,80))
          if (innerWidth > 900 && el.matches('button') && r.width > 300) issues.push('Botão esticado')
          return [el.tagName, el.type, Math.round(r.width), Math.round(r.height), getComputedStyle(el).fontSize].join(' ')
        })
        if (document.documentElement.scrollWidth > innerWidth || root.scrollWidth > root.clientWidth) issues.push('Overflow')
        return { issues, sizes: [...new Set(sizes)] }
      })
      console.log(width, name, report.sizes.join(', '))
      assert.deepEqual(report.issues, [])
    }
    await page.goto(origin + '/admin/notificacoes')
    await page.locator('.notification-new-button').waitFor()
    await page.evaluate(() => document.fonts.ready)
    await shot('central')
    await page.locator('.notification-new-button').click()
    const modal = page.getByRole('dialog')
    assert.equal(await modal.locator('.notification-channel-option input:checked').count(), 3)
    await modal.locator('input[maxlength="140"]').fill(title)
    await modal.locator('textarea').fill(message)
    await shot('editor')
    await modal.getByText('Visualizar', { exact: true }).click()
    await modal.locator('iframe').waitFor()
    await page.frameLocator('iframe').locator('img').evaluate(img => img.decode())
    await page.frameLocator('iframe').getByText(title, { exact: true }).waitFor()
    await modal.locator('iframe').screenshot()
    await shot('previa')
    await modal.locator('.notification-channel-option').filter({ hasText: 'E-mail' }).click()
    assert.equal(await modal.locator('iframe').count(), 0)
    await modal.getByText('Visualizar', { exact: true }).click()
    await modal.locator('details[open]').waitFor()
    assert.equal(await modal.locator('iframe').count(), 0)
    await shot('push')
    await modal.locator('summary').filter({ hasText: 'Central' }).click()
    await modal.locator('details').filter({ hasText: 'Central' }).getByText(message).waitFor()
    await modal.evaluate(el => el.scrollTop = el.scrollHeight)
    await shot('interna')
    await page.keyboard.press('Escape')
    for (const [name, label] of [['historico', 'Histórico de disparos'], ['configuracoes', 'Configurações']]) {
      await page.getByRole('button', { name: label, exact: true }).click()
      if (name === 'historico') await page.locator('.notification-admin article').first().waitFor()
      await shot(name)
      if (width === 390) {
        await page.evaluate(() => document.scrollingElement.scrollTo(0, document.scrollingElement.scrollHeight))
        await shot(name + '-fim')
        await page.evaluate(() => document.scrollingElement.scrollTo(0, 0))
      }
    }
    await page.close()
  }
} finally { server.close(); await browser.close() }
