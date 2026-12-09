/* global Buffer, File, document, fetch, navigator, performance, process, setTimeout */
import { spawn } from 'node:child_process'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { chromium } from 'playwright'

const root = process.env.BENCHMARK_ROOT ? path.resolve(process.env.BENCHMARK_ROOT) : process.cwd()
const port = Number(process.env.BENCHMARK_PORT || 4175)
const baseUrl = `http://127.0.0.1:${port}`
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)) }
async function waitForServer() {
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    try { const response = await fetch(`${baseUrl}/`); if (response.ok) return } catch { /* Vite ainda iniciando. */ }
    await sleep(250)
  }
  throw new Error('Vite não iniciou no tempo esperado.')
}
function base64Bytes(value) { return Buffer.from(value.split(',')[1], 'base64') }
async function pdfWithText(lines) {
  const pdf = await PDFDocument.create(); const page = pdf.addPage([800, 560]); const font = await pdf.embedFont(StandardFonts.Helvetica)
  lines.forEach((line, index) => page.drawText(line, { x: 50, y: 500 - index * 55, size: 28, font, color: rgb(0, 0, 0) }))
  return pdf.save()
}
async function pdfWithImage(png, { textLines = [], pages = 1 } = {}) {
  const pdf = await PDFDocument.create(); const image = await pdf.embedPng(png)
  for (let index = 0; index < pages; index += 1) {
    const page = pdf.addPage([800, 560]); if (index === pages - 1) page.drawImage(image, { x: 0, y: 0, width: 800, height: 560 })
    textLines.forEach((line, lineIndex) => page.drawText(line, { x: 50, y: 500 - lineIndex * 55, size: 28, color: rgb(0, 0, 0) }))
  }
  return pdf.save()
}
function normalize(value, field) {
  const text = String(value || '').toUpperCase().replace(/\s+/g, ' ').trim()
  if (['cpf', 'renavam'].includes(field)) return text.replace(/\D/g, '')
  if (['placa', 'chassi', 'numeroMotor'].includes(field)) return text.replace(/[^A-Z0-9]/g, '')
  return text
}
function compare(result, expected) {
  const fields = result.fields || {}; const expectedKeys = Object.keys(expected)
  const incorrect = expectedKeys.filter((key) => fields[key] && normalize(fields[key], key) !== normalize(expected[key], key))
  const missing = expectedKeys.filter((key) => !fields[key])
  const falsePositives = Object.keys(fields).filter((key) => fields[key] && !expectedKeys.includes(key))
  const exact = expectedKeys.filter((key) => fields[key] && normalize(fields[key], key) === normalize(expected[key], key)).length
  return { exact, incorrect: incorrect.length, missing: missing.length, falsePositives: falsePositives.length, missingFields: missing, incorrectFields: incorrect, falsePositiveFields: falsePositives }
}

const server = spawn(npmCommand, ['run', 'dev', '--', '--host', '127.0.0.1', '--port', String(port)], { cwd: root, stdio: 'ignore', windowsHide: true, shell: process.platform === 'win32' })
let browser
try {
  await waitForServer()
  browser = await chromium.launch({ headless: true, executablePath: chromePath, args: ['--disable-gpu', '--no-sandbox'] })
  const page = await browser.newPage()
  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  const fixtures = await page.evaluate(() => {
    const make = ({ angle = 0, transform = false, blur = 0, lowLight = false, quality = 0.92 } = {}) => {
      const canvas = document.createElement('canvas'); canvas.width = 1600; canvas.height = 1000; const context = canvas.getContext('2d')
      context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height); context.save(); context.translate(800, 500); context.rotate(angle); if (transform) context.transform(1, 0.04, -0.03, 1, 0, 0); if (blur) context.filter = `blur(${blur}px)`
      context.fillStyle = '#fff'; context.fillRect(-700, -400, 1400, 800); context.strokeStyle = '#777'; context.lineWidth = 4; context.strokeRect(-700, -400, 1400, 800); context.fillStyle = lowLight ? '#555' : '#111'; context.font = 'bold 42px Arial'
      context.fillText('NOME: MARIA DA SILVA', -620, -250); context.fillText('CPF: 529.982.247-25', -620, -175); context.fillText('RG: 12.345.678', -620, -100); context.fillText('PLACA: ABC1D23', -620, 20); context.fillText('RENAVAM: 12345678901', -620, 95); context.fillText('CHASSI: 9BWZZZ377VT004251', -620, 170); context.fillText('NUMERO DO MOTOR: MTR00045', -620, 245); context.restore()
      return { png: canvas.toDataURL('image/png'), jpeg: canvas.toDataURL('image/jpeg', quality) }
    }
    return { original: make(), inclined: make({ angle: 0.07 }), perspective: make({ transform: true }), compressed: make({ quality: 0.35 }), lowLight: make({ lowLight: true }), blurred: make({ blur: 2 }) }
  })
  const digitalPdf = await pdfWithText(['PLACA: ABC1D23', 'RENAVAM: 12345678901', 'CHASSI: 9BWZZZ377VT004251', 'MARCA / MODELO: VW GOL 1.0', 'ANO FABRICAÇÃO: 2018', 'ANO MODELO: 2019'])
  const imagePdf = await pdfWithImage(base64Bytes(fixtures.original.png), { pages: 1 })
  const hybridPdf = await pdfWithImage(base64Bytes(fixtures.original.png), { textLines: ['PLACA: ABC1D23'], pages: 2 })
  const multipagePdf = await pdfWithImage(base64Bytes(fixtures.original.png), { pages: 2 })
  const scenarios = [
    { name: 'CNH JPEG', code: 'OWNER_IDENTIFICATION', bytes: base64Bytes(fixtures.original.jpeg), type: 'image/jpeg', expected: { nome: 'MARIA DA SILVA', cpf: '529.982.247-25', rg: '12.345.678' } },
    { name: 'CRLV PNG', code: 'VEHICLE_REGISTRATION', bytes: base64Bytes(fixtures.original.png), type: 'image/png', expected: { placa: 'ABC1D23', renavam: '12345678901', chassi: '9BWZZZ377VT004251' } },
    { name: 'ECV PNG', code: 'ECV_REPORT', bytes: base64Bytes(fixtures.original.png), type: 'image/png', expected: { numeroMotor: 'MTR00045' } },
    { name: 'PDF digital', code: 'VEHICLE_REGISTRATION', bytes: digitalPdf, type: 'application/pdf', expected: { placa: 'ABC1D23', renavam: '12345678901', chassi: '9BWZZZ377VT004251', marca_modelo: 'VW GOL 1.0', ano_fabricacao: '2018', ano_modelo: '2019' } },
    { name: 'PDF somente imagem', code: 'VEHICLE_REGISTRATION', bytes: imagePdf, type: 'application/pdf', expected: { placa: 'ABC1D23', renavam: '12345678901', chassi: '9BWZZZ377VT004251' } },
    { name: 'PDF híbrido', code: 'VEHICLE_REGISTRATION', bytes: hybridPdf, type: 'application/pdf', expected: { placa: 'ABC1D23', renavam: '12345678901', chassi: '9BWZZZ377VT004251' } },
    { name: 'PDF multipágina', code: 'VEHICLE_REGISTRATION', bytes: multipagePdf, type: 'application/pdf', expected: { placa: 'ABC1D23', renavam: '12345678901', chassi: '9BWZZZ377VT004251' } },
    { name: 'Foto inclinada', code: 'ECV_REPORT', bytes: base64Bytes(fixtures.inclined.jpeg), type: 'image/jpeg', expected: { numeroMotor: 'MTR00045' } },
    { name: 'Foto perspectiva', code: 'ECV_REPORT', bytes: base64Bytes(fixtures.perspective.jpeg), type: 'image/jpeg', expected: { numeroMotor: 'MTR00045' } },
    { name: 'Imagem comprimida', code: 'VEHICLE_REGISTRATION', bytes: base64Bytes(fixtures.compressed.jpeg), type: 'image/jpeg', expected: { placa: 'ABC1D23', renavam: '12345678901', chassi: '9BWZZZ377VT004251' } },
    { name: 'Iluminação irregular', code: 'OWNER_IDENTIFICATION', bytes: base64Bytes(fixtures.lowLight.jpeg), type: 'image/jpeg', expected: { nome: 'MARIA DA SILVA', cpf: '529.982.247-25' } },
    { name: 'Imagem desfocada', code: 'ECV_REPORT', bytes: base64Bytes(fixtures.blurred.jpeg), type: 'image/jpeg', expected: { numeroMotor: 'MTR00045' } },
  ]
  const results = []
  for (const scenario of scenarios) {
    const result = await page.evaluate(async ({ bytes, name, type, code }) => {
      const module = await import('/src/orders/document-extraction.ts'); const file = new File([Uint8Array.from(bytes)], name, { type }); const started = performance.now(); let progressEvents = 0
      const extracted = await module.extractDocumentData(file, () => { progressEvents += 1 }, undefined, code); return { elapsedMs: Math.round(performance.now() - started), progressEvents, method: extracted.method, confidence: extracted.confidence, fields: extracted.fields, imageQuality: extracted.imageQuality, textLength: extracted.text.length }
    }, { bytes: [...scenario.bytes], name: scenario.name, type: scenario.type, code: scenario.code })
    const comparison = compare(result, scenario.expected); const metadata = { name: scenario.name, code: scenario.code, type: scenario.type, expected: scenario.expected }
    results.push({ ...metadata, ...result, comparison }); globalThis.console.log(`${scenario.name}: ${JSON.stringify(comparison)} ${result.elapsedMs}ms`)
  }
  globalThis.console.log(JSON.stringify({ commit: process.env.GIT_COMMIT || execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), main: execFileSync('git', ['rev-parse', 'main'], { encoding: 'utf8' }).trim(), browser: await page.evaluate(() => navigator.userAgent), scenarios: results }, null, 2))
} finally {
  await browser?.close(); server.kill()
}
