/* global URL, document, innerWidth, console */
import express from 'express'
import { mkdirSync, writeFileSync } from 'node:fs'
import { once } from 'node:events'
import path from 'node:path'
import { chromium } from 'playwright'

const output = path.resolve('docs/homologacao/0.20.11-transfer')
mkdirSync(output, { recursive: true })
const app = express()
app.use(express.static('dist'))
app.get('*', (_request, response) => response.sendFile('index.html', { root: 'dist' }))
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = `http://127.0.0.1:${server.address().port}`
const order = { order: { id: 'fixture-transfer', commercialNumber: 'OS-TRANSFER-001', serviceCode: 'VEHICLE_TRANSFER', serviceName: 'Transferência de veículo', vehiclePlate: 'ABC1D23', operationalStatus: 'DOCUMENTATION_PENDING', financialStatus: 'PAID', totalCents: 7000 }, requestedDocuments: [], operationalRequests: [], documents: [], events: [{ id: 'payment', event_type: 'PAYMENT_CONFIRMED', created_at: '2026-01-10T12:00:00.000Z' }], nextAction: { code: 'TRANSFER_BUYER_AND_POA', label: 'Autorize a procuração e informe os dados do comprador.', detail: 'A equipe seguirá após a conferência dessas informações.' } }
const tutorial = { settings: { procuratorName: 'Procurador de teste', procuratorDocument: '00.000.000/0001-00', officialLink: 'https://servicos.sp.gov.br/fcarta/E1D0F0ED-684A-4496-B716-F56FFE1D253A', validity: '12 meses', powers: 'Comunicação de venda', instructions: 'Acesse o link oficial usando sua própria conta. Nunca informe senha ou código.' }, steps: [{ id: 'step-1', title: 'Acesse o serviço oficial', description: 'Abra o link oficial e siga as instruções exibidas.', sort_order: 1 }, { id: 'step-2', title: 'Confirme a procuração', description: 'Revise o procurador e confirme a autorização.', sort_order: 2 }], configurationState: 'READY', procurationStatus: 'PENDING' }
const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const report = []
try {
  for (const [width, height, mode] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
    const page = await browser.newPage({ viewport: { width, height }, ...(mode === 'mobile' ? { isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36' } : {}) })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (url.origin !== origin) return route.abort()
      if (!url.pathname.startsWith('/api/')) return route.continue()
      if (url.pathname === '/api/runtime-config') return route.fulfill({ json: { version: '0.20.11', allowIndexing: false, brand: { siteName: 'Despachante.Autos', shortName: 'Despachante.Autos', colors: { primary: '#1942E8', secondary: '#102A72', accent: '#E2BD73' } } } })
      if (url.pathname === '/api/auth/me') return route.fulfill({ json: { user: { id: 'fixture-client', name: 'Cliente de teste', email: 'cliente@example.test', role: 'CLIENT', status: 'ACTIVE' } } })
      if (url.pathname === '/api/orders/fixture-transfer') return route.fulfill({ json: order })
      if (url.pathname === '/api/orders/fixture-transfer/vehicle-transfer-tutorial') return route.fulfill({ json: tutorial })
      if (url.pathname.includes('/vehicle-transfer-tutorial/') && url.pathname.endsWith('/image')) return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="100%" height="100%" fill="#eaf0f8"/><text x="30" y="190" font-size="32" fill="#102a72">Etapa ilustrativa</text></svg>' })
      if (url.pathname.includes('/vehicle-transfer-buyer')) return route.fulfill({ json: { buyer: null, editable: true } })
      if (url.pathname.includes('/operational-documents')) return route.fulfill({ json: { items: [] } })
      return route.fulfill({ json: {} })
    })
    await page.goto(`${origin}/cliente/pedido/fixture-transfer?etapa=transferencia`, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { name: 'Procuração eletrônica' }).waitFor()
    const tabs = ['summary', 'power', 'buyer', 'documents', 'progress', 'more']
    for (const tab of tabs) {
      const label = { summary: 'Resumo', power: 'Procuração digital', buyer: 'Dados do comprador', documents: 'Documentos emitidos', progress: 'Andamento', more: 'Mais' }[tab]
      await page.getByRole('tab', { name: new RegExp(label) }).click()
      await page.screenshot({ path: path.join(output, `${mode}-${tab}.png`), fullPage: true })
    }
    report.push({ mode, overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), errors, visible: await page.locator('body').innerText() })
    await page.close()
  }
} finally { await browser.close(); server.close() }
writeFileSync(path.join(output, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)
console.log(JSON.stringify(report.map(({ mode, overflow, errors }) => ({ mode, overflow, errors })), null, 2))
