/* global process, console, document, getComputedStyle, MutationObserver */
import { chromium } from 'playwright'

const domain = process.argv[2]
if (!['https://despachante.autos', 'https://docmotor.online'].includes(domain)) {
  throw new Error('Informe o domínio canônico da instalação de teste.')
}
process.env.APP_ENV = 'development'
process.env.PUBLIC_APP_URL = domain
process.env.ALLOW_INDEXING = 'false'
delete process.env.DATABASE_URL

const { default: app } = await import('../server/app.js')
const server = await new Promise((resolve) => {
  const instance = app.listen(0, '127.0.0.1', () => resolve(instance))
})
const base = `http://127.0.0.1:${server.address().port}`
const cases = domain.endsWith('despachante.autos') ? [
  ['/', 'Regularize seu veículo com segurança.'],
  ['/despachante-online', 'Seu despachante veicular online'],
  ['/despachante-perto-de-mim', 'Procurando um despachante perto de você?'],
  ['/despachante-sp', 'Regularização veicular em São Paulo'],
  ['/guias', 'Guias e informações'],
  ['/cadastro-de-motor-sem-nota-fiscal', 'Cadastro de motor sem nota fiscal'],
  ['/guia/baixa-de-gravame', 'Baixa de gravame após a quitação'],
] : [
  ['/', 'Regularize seu veículo com segurança.'],
  ['/cadastro-de-motor', 'Regularize seu motor junto ao Detran.'],
]

let browser
try {
  browser = await chromium.launch({ channel: process.env.SEO_BROWSER_CHANNEL || undefined, headless: true })
  for (const mobile of [false, true]) {
    for (const [path, heading] of cases) {
      const width = mobile ? 390 : 1440
      const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' })
      try {
        const page = await context.newPage()
        page.on('pageerror', (error) => console.error(error.message))
        page.on('requestfailed', (request) => console.error(request.url(), request.failure()?.errorText))
        const cdp = await context.newCDPSession(page)
        await cdp.send('Network.enable')
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 350, downloadThroughput: 125_000, uploadThroughput: 60_000 })
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
        await page.addInitScript(() => {
          const firstPaints = []
          globalThis.seoFirstPaints = firstPaints
          const observer = new MutationObserver(() => {
            const title = document.querySelector('h1')
            if (title && firstPaints.length === 0) {
              firstPaints.push({ text: title.textContent, cssLoaded: Array.from(document.styleSheets).some((sheet) => sheet.href?.includes('/assets/')), insideRoot: Boolean(title.closest('#root')), margin: getComputedStyle(document.body).margin })
            }
          })
          observer.observe(document, { subtree: true, childList: true })
        })
        const response = await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 60_000 })
        if (!response?.ok() || response.headers()['x-robots-tag'] !== 'noindex, nofollow') throw new Error(`HTTP/robots inválido: ${path}`)
        await page.getByRole('heading', { level: 1, name: heading, exact: true }).waitFor({ timeout: 45_000 }).catch(async (error) => {
          console.error(path, width, (await page.locator('body').innerText({ timeout: 2000 })).slice(0, 400))
          throw error
        })
        const first = await page.evaluate(() => globalThis.seoFirstPaints[0])
        if (first?.text !== heading || !first.cssLoaded || !first.insideRoot || first.margin !== '0px') throw new Error(`Renderização inicial inesperada: ${JSON.stringify(first)}`)
        if (await page.locator('body > :not(#root):not(script)').count()) throw new Error('Elemento inesperado fora do root')
        if (await page.locator('h1').count() !== 1) throw new Error('H1 duplicado')
        if (await page.locator('link[rel="canonical"]').getAttribute('href') !== domain + path) throw new Error('Canonical incorreto')
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
        if (overflow) throw new Error(`Overflow horizontal: ${path} ${width}px`)
        console.log(`${domain} ${path} ${width}px — primeiro H1 estilizado, canonical e noindex corretos`)
      } finally { await context.close() }
    }
  }
} finally {
  await browser?.close()
  await new Promise((resolve) => server.close(resolve))
}
