/* global process, innerWidth, innerHeight, document, URL, console */
import { chromium } from 'playwright'
import fs from 'node:fs/promises'
import path from 'node:path'

const baseUrl = process.env.DOC_MOTOR_VISUAL_URL || 'http://127.0.0.1:5174'
const outputDir = path.resolve('docs/homologacao/0.15.2')
const widths = [360, 390]
const order = { order: { id: 'fixture-order', commercialNumber: 'OS-TEST-000001', serviceName: 'Cadastro de motor', vehiclePlate: 'ABC1D23', operationalStatus: 'DOCUMENTATION_PENDING', financialStatus: 'PAID', totalCents: 127580, contractingMode: 'CLIENT_CHECKOUT' }, requestedDocuments: [{ id: 'req-crlv', documentCode: 'VEHICLE_REGISTRATION', name: 'CRLV do veículo', requirementType: 'REQUIRED' }, { id: 'req-cnh', documentCode: 'OWNER_IDENTIFICATION', name: 'CNH ou documento oficial', requirementType: 'REQUIRED' }], operationalRequests: [{ id: 'req-crlv', documentCode: 'VEHICLE_REGISTRATION', documentName: 'CRLV do veículo', status: 'PENDING', requirementType: 'REQUIRED' }, { id: 'req-cnh', documentCode: 'OWNER_IDENTIFICATION', documentName: 'CNH ou documento oficial', status: 'PENDING', requirementType: 'REQUIRED' }], checklist: { state: 'PENDING', complete: false, requiredCount: 2, pendingCount: 2, receivedCount: 0, rejectedCount: 0 }, nextAction: { code: 'DOCUMENTS', label: 'Próxima ação: envie os documentos solicitados.', detail: 'A equipe seguirá com a análise após o recebimento.' }, documents: [], events: [{ id: 'event-payment', event_type: 'PAYMENT_CONFIRMED', created_at: '2026-12-09T12:00:00.000Z' }], payments: [], paymentMethods: ['PIX', 'CARD'], mercadoPagoPublicKey: null }
const budget = { budget: { id: 'fixture-budget', status: 'AVAILABLE', commercialNumber: 'ORC-TEST-000001', serviceName: 'Cadastro de motor', vehiclePlate: 'ABC1D23', validUntil: '2026-12-31T23:59:59.000Z', totalCents: 127580, result: { total_cents: 127580, viability: 'VIABLE', commercial_available: true, values: { plate: 'ABC1D23' }, fields: [], items: [] } } }
const routes = [['catalogo', '/servicos'], ['orcamento', '/orcamento/cadastro-de-motor'], ['resultado', '/cliente/orcamento/fixture-budget'], ['contratacao', '/cliente/orcamento/revisar/fixture-budget'], ['checkout', '/cliente/pedido/fixture-order/pagamento'], ['pix-pendente', '/cliente/pedido/fixture-order/pagamento?state=pix'], ['documentos', '/cliente/pedido/fixture-order'], ['acompanhamento', '/cliente/regularizacoes']]
const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })

await fs.mkdir(outputDir, { recursive: true })
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--disable-gpu', '--no-sandbox'] })
try {
  const page = await browser.newPage()
  await page.route('**/api/**', async (route) => {
    const pathname = new URL(route.request().url()).pathname
    if (pathname === '/api/services/catalog') return json(route, { items: [{ code: 'ENGINE_REGISTRATION' }, { code: 'LOWERED_SUSPENSION' }, { code: 'OTHER_MODIFICATIONS' }] })
    if (pathname === '/api/auth/me') return json(route, { user: { id: 'fixture-client', name: 'Cliente Fixture', role: 'CLIENT', status: 'ACTIVE' } })
    if (pathname === '/api/auth/csrf') return json(route, { csrfToken: 'fixture-csrf-token' })
    if (pathname.startsWith('/api/orders/fixture-order')) { const state = new URL(page.url()).searchParams.get('state'); return json(route, state === 'pix' ? { ...order, order: { ...order.order, financialStatus: 'PENDING' }, payments: [{ id: 'fixture-payment', status: 'PENDING', method: 'PIX', pixQrCode: '00020126360014BR.GOV.BCB.PIX0114fixture@example' }] } : order) }
    if (pathname.startsWith('/api/budgets/id/') || pathname.startsWith('/api/budgets/public/')) return json(route, budget)
    if (pathname.startsWith('/api/legal/')) return json(route, { version: 'fixture-v1' })
    if (pathname.startsWith('/api/public/')) return json(route, { items: [], fields: [], available: true })
    return json(route, {})
  })
  const reports = []
  for (const width of widths) for (const [name, route] of routes) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(250)
    if (name === 'documentos') { const tab = page.getByRole('tab', { name: 'Documentos' }); if (await tab.count()) await tab.click() }
    const metrics = await page.evaluate(() => ({ width: innerWidth, height: innerHeight, documentWidth: document.documentElement.scrollWidth, bodyWidth: document.body.scrollWidth, pageHeight: document.documentElement.scrollHeight, firstCtaTop: [...document.querySelectorAll('button,a')].map((node) => ({ node, rect: node.getBoundingClientRect() })).find(({ node }) => /prosseguir|continuar|enviar|abrir|gerar|pix|documento/i.test(node.textContent || ''))?.rect.top ?? null, duplicateVerifyButtons: [...document.querySelectorAll('button')].filter((node) => /verificar pagamento/i.test(node.textContent || '')).length }))
    const fileName = `${name}-${width}.png`; await page.screenshot({ path: path.join(outputDir, fileName), fullPage: true }); reports.push({ name, route, fileName, ...metrics, overflow: metrics.documentWidth > width || metrics.bodyWidth > width })
  }
  await fs.writeFile(path.join(outputDir, 'visual-results.json'), JSON.stringify({ baseUrl, widths, routes: reports, before: 'docs/homologacao/0.15.1-complete/visual-results.json' }, null, 2) + '\n')
  if (reports.some((item) => item.overflow)) throw new Error('Overflow horizontal detectado')
  console.log(JSON.stringify({ captures: reports.length, widths, overflow: false }, null, 2))
} finally { await browser.close() }
