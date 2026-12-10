/* global process, innerWidth, document, URL, console */
import { chromium } from 'playwright'
import fs from 'node:fs/promises'
import path from 'node:path'

const baseUrl = process.env.DOC_MOTOR_VISUAL_URL || 'http://127.0.0.1:5174'
const outputDir = path.resolve('docs/homologacao/0.15.1-complete')
const widths = [360, 390]
const catalog = { items: [{ code: 'ENGINE_REGISTRATION' }, { code: 'LOWERED_SUSPENSION' }, { code: 'OTHER_MODIFICATIONS' }, { code: 'CONSULTATIONS' }] }
const users = {
  CLIENT: { id: 'fixture-client', name: 'Maria da Silva', email: 'cliente.fixture@example.test', role: 'CLIENT', status: 'ACTIVE' },
  PARTNER: { id: 'fixture-partner', name: 'Empresa Parceira Teste', email: 'parceiro.fixture@example.test', role: 'PARTNER', status: 'ACTIVE' },
  REPRESENTATIVE: { id: 'fixture-representative', name: 'Representante Teste', email: 'representante.fixture@example.test', role: 'REPRESENTATIVE', status: 'ACTIVE' },
  ADMINISTRATOR: { id: 'fixture-admin', name: 'Administrador Teste', email: 'admin.fixture@example.test', role: 'ADMINISTRATOR', status: 'ACTIVE' },
}
const order = {
  order: { id: 'fixture-order', commercialNumber: 'OS-TEST-000001', serviceName: 'Cadastro de motor', vehiclePlate: 'ABC1D23', operationalStatus: 'DOCUMENTATION_PENDING', financialStatus: 'PAID', totalCents: 127580, contractingMode: 'CLIENT_CHECKOUT' },
  requestedDocuments: [{ id: 'req-crlv', documentCode: 'VEHICLE_REGISTRATION', name: 'CRLV do veículo', requirementType: 'REQUIRED' }, { id: 'req-cnh', documentCode: 'OWNER_IDENTIFICATION', name: 'CNH ou documento oficial', requirementType: 'REQUIRED' }],
  operationalRequests: [{ id: 'req-crlv', documentCode: 'VEHICLE_REGISTRATION', documentName: 'CRLV do veículo', status: 'PENDING', requirementType: 'REQUIRED' }, { id: 'req-cnh', documentCode: 'OWNER_IDENTIFICATION', documentName: 'CNH ou documento oficial', status: 'PENDING', requirementType: 'REQUIRED' }],
  checklist: { state: 'PENDING', complete: false, requiredCount: 2, pendingCount: 2, receivedCount: 0, rejectedCount: 0 },
  nextAction: { code: 'DOCUMENTS', label: 'Próxima ação: envie os documentos solicitados.', detail: 'A equipe seguirá com a análise após o recebimento.' },
  documents: [], events: [{ id: 'event-payment', event_type: 'PAYMENT_CONFIRMED', created_at: '2026-12-09T12:00:00.000Z' }], payments: [], paymentMethods: ['PIX', 'CARD'], mercadoPagoPublicKey: null,
}
const budget = { budget: { id: 'fixture-budget', status: 'AVAILABLE', commercialNumber: 'ORC-TEST-000001', serviceName: 'Cadastro de motor', vehiclePlate: 'ABC1D23', validUntil: '2026-12-31T23:59:59.000Z', totalCents: 127580, result: { totalCents: 127580, eligibleServiceCents: 100000, eligibleHonorariumCents: 27580, commissionCents: 7500, fields: [] } } }
const wallet = { environment: 'TEST', period: { key: 'month', from: null, to: null, timeZone: 'America/Sao_Paulo' }, company: { name: 'Empresa Parceira Teste', role: 'OWNER' }, wallet: { balanceCents: 16000, reservedCents: 0, spendableCents: 16000 }, metrics: { earnedCents: 32000, walletCents: 16000, externalCents: 16000, withdrawnCents: 0, expectedCents: 0, contracted: 2, completed: 2, averageCents: 16000 }, monthly: [{ month: '2026-12', walletCents: 16000, externalCents: 16000 }], history: { items: [], page: 1, totalPages: 1, total: 0, kind: 'all' }, orders: [] }
const withdrawals = { items: [{ id: 'fixture-withdrawal', amount_cents: 6000, status: 'REQUESTED', financial_environment: 'TEST', pix_key: 'fixture@example.test', pix_key_type: 'EMAIL', beneficiary_name: 'Empresa Parceira Teste', created_at: '2026-12-09T12:00:00.000Z' }], page: 1, totalPages: 1, total: 1, hasActive: true }
const routes = [
  ['home', '/'], ['catalogo', '/servicos'], ['parceiros', '/parceiros'], ['area-parceiro', '/area-do-parceiro'], ['orcamento-motor', '/orcamento/cadastro-de-motor'], ['orcamento-suspensao', '/orcamento/suspensao'], ['orcamento-modificacoes', '/orcamento/outras-modificacoes'], ['identificacao', '/cadastro-cliente'], ['cadastro-parceiro', '/cadastro-parceiro'], ['cadastro-representante', '/cadastro-representante'], ['termos', '/termos-de-uso'], ['login', '/login'],
  ['resultado', '/cliente/orcamento/fixture-budget'], ['aceite', '/cliente/orcamento/revisar/fixture-budget'], ['recuperacao-publica', '/orcamento/recuperar/fixture-token'], ['pagamento-publico', '/pagamento/fixture-token'], ['pagamento', '/cliente/pedido/fixture-order/pagamento'], ['pagamento-pix', '/cliente/pedido/fixture-order/pagamento?state=pix'], ['pagamento-cartao', '/cliente/pedido/fixture-order/pagamento?state=card'], ['documentos', '/cliente/pedido/fixture-order'], ['cliente-pedidos', '/cliente/orcamentos'], ['cliente-acompanhamento', '/cliente/regularizacoes'],
  ['parceiro-painel', '/parceiro'], ['parceiro-orcamentos', '/parceiro/orcamentos'], ['parceiro-servicos', '/parceiro/servicos-contratados'], ['parceiro-carteira', '/parceiro/carteira'], ['parceiro-acompanhamento', '/parceiro/servico/fixture-order'], ['parceiro-divulgacao', '/parceiro/divulgacao'], ['representante-painel', '/representante'],
]
const roleForPath = (route) => route.startsWith('/parceiro') ? 'PARTNER' : route.startsWith('/representante') ? 'REPRESENTATIVE' : route.startsWith('/cliente') ? 'CLIENT' : 'CLIENT'
const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })

await fs.mkdir(outputDir, { recursive: true })
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--disable-gpu', '--no-sandbox'] })
try {
  const page = await browser.newPage()
  await page.route('**/api/**', async (route) => {
    const requestUrl = new URL(route.request().url())
    const requestPath = requestUrl.pathname
    if (requestPath === '/api/services/catalog') return json(route, catalog)
    if (requestPath === '/api/auth/me') return json(route, { user: users[roleForPath(new URL(page.url()).pathname)] })
    if (requestPath === '/api/auth/csrf') return json(route, { csrfToken: 'fixture-csrf-token' })
    if (requestPath.startsWith('/api/orders/fixture-order')) {
      const state = new URL(page.url()).searchParams.get('state')
      if (state === 'pix') return json(route, { ...order, order: { ...order.order, financialStatus: 'PENDING' }, payments: [{ id: 'fixture-payment', status: 'PENDING', method: 'PIX', pixQrCode: '00020126360014BR.GOV.BCB.PIX0114fixture@example' }] })
      if (state === 'card') return json(route, { ...order, order: { ...order.order, financialStatus: 'PENDING' }, payments: [] })
      return json(route, order)
    }
    if (requestPath.startsWith('/api/budgets/id/')) return json(route, budget)
    if (requestPath.startsWith('/api/budgets/public/')) return json(route, budget)
    if (requestPath === '/api/budgets') return json(route, { items: [{ id: 'fixture-budget', status: 'AVAILABLE', serviceName: 'Cadastro de motor', vehiclePlate: 'ABC1D23', linkedOrder: { id: 'fixture-order' } }] })
    if (requestPath.startsWith('/api/legal/')) return json(route, { version: 'fixture-v1' })
    if (requestPath === '/api/wallet/report') return json(route, wallet)
    if (requestPath.startsWith('/api/wallet/withdrawals')) return json(route, withdrawals)
    if (requestPath.startsWith('/api/partner/referral')) return json(route, { referral: { referralCode: 'FIXTURE123', status: 'ACTIVE' } })
    if (requestPath.startsWith('/api/partner/members')) return json(route, { items: [] })
    if (requestPath.startsWith('/api/public/')) return json(route, { items: [], fields: [], available: true })
    return json(route, {})
  })
  const reports = []
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 })
    for (const [name, route] of routes) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(300)
      if (name === 'documentos' || name === 'parceiro-acompanhamento') {
        const documentsTab = page.getByRole('tab', { name: 'Documentos' })
        if (await documentsTab.count()) await documentsTab.click()
      }
      if (name === 'pagamento-cartao') {
        const cardTab = page.getByRole('button', { name: 'Cartão' })
        if (await cardTab.count()) await cardTab.click()
      }
      const metrics = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth, bodyWidth: document.body.scrollWidth, headings: document.querySelectorAll('h1,h2,h3').length, buttons: document.querySelectorAll('button,a.auth-button,.commercial-button,.dm-button').length, text: document.body.innerText.slice(0, 180) }))
      const fileName = `${name}-${width}.png`
      await page.screenshot({ path: path.join(outputDir, fileName), fullPage: true })
      reports.push({ name, route, ...metrics, overflow: metrics.documentWidth > width || metrics.bodyWidth > width, fileName })
    }
  }
  await fs.writeFile(path.join(outputDir, 'visual-results.json'), JSON.stringify({ baseUrl, widths, routes: reports }, null, 2) + '\n')
  const failures = reports.filter((item) => item.overflow)
  if (failures.length) throw new Error(`Overflow detected: ${JSON.stringify(failures)}`)
  console.log(JSON.stringify({ routes: routes.length, widths, captures: reports.length, overflow: false }, null, 2))
} finally {
  await browser.close()
}
