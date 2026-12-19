/* global innerWidth, document, console */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { library, entryPath } from '../server/knowledge/store.js'
import { renderGuide } from '../server/knowledge/render.js'

const output = 'docs/homologacao/0.20.8'
const base = 'https://despachante.autos'
const brand = { siteName: 'Despachante.Autos', colors: { primary: '#1942E8' } }
const entries = await library(null)
const slugs = [
  'franquia-de-despachante-conheca-uma-alternativa-sem-taxa-de-adesao',
  'como-ser-um-representante-comercial-no-setor-automotivo',
]
const css = await readFile('public/guia.css', 'utf8')
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const report = []
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } })
    for (const slug of slugs) {
      const entry = entries.find(value => value.slug === slug)
      const rendered = renderGuide({ entries, path: entryPath(entry), brand, base, cta: { label: 'Conhecer condições', service: false } })
      await page.setContent(`<style>${css}</style>${rendered.html}`, { waitUntil: 'load' })
      const metrics = await page.evaluate(() => ({
        width: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        h1: document.querySelector('h1')?.textContent,
        sections: document.querySelectorAll('.editorial-block').length,
        simulator: Boolean(document.querySelector('.editorial-simulator')),
        overflow: document.documentElement.scrollWidth > innerWidth,
      }))
      const name = slug.includes('representante') ? 'representante' : 'franquia'
      const path = `${output}/${name}-${width}.png`
      await page.screenshot({ path, fullPage: true })
      report.push({ path, ...metrics })
    }
    await page.close()
  }
} finally {
  await browser.close()
}
await writeFile(`${output}/report.json`, `${JSON.stringify(report, null, 2)}\n`)
console.log(JSON.stringify(report, null, 2))
