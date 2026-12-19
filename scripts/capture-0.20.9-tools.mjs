/* global innerWidth, document, console */
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const output = 'docs/homologacao/0.20.9'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const report = []
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height } })
    const css = await readFile('src/commercial/ToolsPage.css', 'utf8')
    await page.setContent(`<style>${css}</style><main class="tools-page"><header class="tools-header"><strong>Despachante.Autos</strong><nav><a>Serviços</a><a>Guias</a><a>Ferramentas</a></nav></header><section class="tools-hero"><span>FERRAMENTAS GRATUITAS</span><h1>Ferramentas para organizar sua regularização veicular</h1><p>Simulações orientativas para organizar informações, comparar cenários e conhecer os serviços publicados pela Despachante.Autos.</p></section><section class="tools-grid">${['Custo inicial de transferência','Cadastro e regularização de motor','Alteração percentual de potência','Simulador de ganhos para oficinas','Simulador de faturamento para parceiros','Simulador de comissão para representantes'].map((title) => `<article class="tools-card"><div class="tools-icon">＋</div><h2>${title}</h2><p>Use esta ferramenta para organizar cenários e conhecer os próximos passos.</p><div class="tools-result"><span>Referência publicada</span><strong>Consulte o orçamento</strong><small>Taxas públicas e despesas complementares podem ser separadas.</small></div><a class="tools-cta">Conhecer o serviço →</a></article>`).join('')}</section></main>`, { waitUntil: 'load' })
    const metrics = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth, h1: document.querySelector('h1')?.textContent, cards: document.querySelectorAll('.tools-card').length, overflow: document.documentElement.scrollWidth > innerWidth }))
    const path = `${output}/ferramentas-${width}.png`
    await page.screenshot({ path, fullPage: true })
    report.push({ path, ...metrics })
    await page.close()
  }
} finally { await browser.close() }
await writeFile(`${output}/report.json`, `${JSON.stringify(report, null, 2)}\n`)
console.log(JSON.stringify(report, null, 2))
