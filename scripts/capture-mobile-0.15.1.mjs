/* global process, innerWidth, document, console */
import { chromium } from 'playwright'
import fs from 'node:fs/promises'
import path from 'node:path'

const baseUrl = process.env.DOC_MOTOR_VISUAL_URL || 'http://127.0.0.1:5174'
const outputDir = path.resolve('docs/homologacao/0.15.1')
const widths = [320, 360, 375, 390, 412, 430, 768, 1440]
const catalog = { items: [{ code: 'ENGINE_REGISTRATION' }, { code: 'LOWERED_SUSPENSION' }, { code: 'OTHER_MODIFICATIONS' }, { code: 'CONSULTATIONS' }] }
const order = {
  order: { commercialNumber: 'OS-TEST-000001', serviceName: 'Cadastro de motor', vehiclePlate: 'ABC1D23', operationalStatus: 'DOCUMENTATION_PENDING', financialStatus: 'PAID', totalCents: 127580 },
  requestedDocuments: [{ id: 'req-crlv', documentCode: 'VEHICLE_REGISTRATION', name: 'CRLV do veículo', requirementType: 'REQUIRED' }, { id: 'req-cnh', documentCode: 'OWNER_IDENTIFICATION', name: 'CNH ou documento oficial', requirementType: 'REQUIRED' }],
  operationalRequests: [{ id: 'req-crlv', documentCode: 'VEHICLE_REGISTRATION', documentName: 'CRLV do veículo', status: 'PENDING', requirementType: 'REQUIRED' }, { id: 'req-cnh', documentCode: 'OWNER_IDENTIFICATION', documentName: 'CNH ou documento oficial', status: 'PENDING', requirementType: 'REQUIRED' }],
  checklist: { state: 'PENDING', complete: false, requiredCount: 2, pendingCount: 2, receivedCount: 0, rejectedCount: 0 },
  nextAction: { code: 'DOCUMENTS', label: 'Próxima ação: envie os documentos solicitados.', detail: 'A equipe seguirá com a análise após o recebimento.' },
  documents: [], events: [{ id: 'event-payment', event_type: 'PAYMENT_CONFIRMED', created_at: '2026-12-09T12:00:00.000Z' }]
}
const paymentOrder = { ...order, order: { ...order.order, contractingMode: 'CLIENT_CHECKOUT' }, payments: [], paymentMethods: ['PIX', 'CARD'], mercadoPagoPublicKey: null }

await fs.mkdir(outputDir, { recursive: true })
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--disable-gpu', '--no-sandbox'] })
try {
  const page = await browser.newPage()
  await page.route('**/api/services/catalog', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(catalog) }))
  await page.route('**/api/orders/fixture-order', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(page.url().includes('/pagamento') ? paymentOrder : order) }))
  const reports = []
  for (const width of widths) {
    const height = width <= 430 ? 900 : width === 768 ? 1024 : 1100
    await page.setViewportSize({ width, height })
    for (const route of ['/servicos', '/cliente/pedido/fixture-order', '/cliente/pedido/fixture-order/pagamento']) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(350)
      const metrics = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth, bodyWidth: document.body.scrollWidth, headings: document.querySelectorAll('h1,h2,h3').length, buttons: document.querySelectorAll('button,a.auth-button,.commercial-button').length }))
      const name = `${route.slice(1).replaceAll('/', '-') || 'home'}-${width}`
      await page.screenshot({ path: path.join(outputDir, `${name}.png`), fullPage: true })
      reports.push({ route, ...metrics, overflow: metrics.documentWidth > width || metrics.bodyWidth > width })
    }
  }
  await fs.writeFile(path.join(outputDir, 'visual-results.json'), JSON.stringify(reports, null, 2) + '\n')
  const failures = reports.filter((item) => item.overflow)
  if (failures.length) throw new Error(`Overflow detected: ${JSON.stringify(failures)}`)
  console.log(JSON.stringify({ routes: 3, widths, captures: reports.length, overflow: false }, null, 2))
} finally {
  await browser.close()
}
