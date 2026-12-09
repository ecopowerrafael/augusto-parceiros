/* global setTimeout, fetch, WebSocket, Buffer, console */
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'docmotor-partner-visual-'))
const chrome = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', ['--headless', '--disable-gpu', '--no-proxy-server', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' })
let socket
try {
  let port
  for (let attempt = 0; attempt < 60; attempt++) {
    try { port = (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; break } catch { await new Promise((resolve) => setTimeout(resolve, 100)) }
  }
  if (!port) throw new Error('Chrome did not expose a local test port')
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  socket = new WebSocket(tabs.find((tab) => tab.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }) })
  let sequence = 0
  const pending = new Map()
  const errors = []
  socket.addEventListener('message', ({ data }) => { const value = JSON.parse(data); if (value.method === 'Runtime.exceptionThrown') errors.push(value.params.exceptionDetails.exception?.description || value.params.exceptionDetails.text); const task = pending.get(value.id); if (task) { pending.delete(value.id); if (value.error) task.reject(new Error(value.error.message)); else task.resolve(value.result) } })
  const command = (method, params = {}) => new Promise((resolve, reject) => { const id = ++sequence; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })) })
  await command('Page.enable')
  await command('Runtime.enable')
  const reports = []
  for (const [name, width, height, view] of [['desktop', 1440, 1100, 'dashboard'], ['mobile', 390, 1000, 'dashboard'], ['wallet-desktop', 1440, 1100, 'wallet'], ['wallet-mobile', 390, 1000, 'wallet']]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: name.includes('mobile') })
    await command('Page.navigate', { url: `http://127.0.0.1:5174/docs/homologacao/0.14.13/partner-financial-fixture.html?view=${view}` })
    for (let attempt = 0; attempt < 40; attempt++) {
      const ready = await command('Runtime.evaluate', { expression: `!!document.querySelector('[data-testid="earned-total"]')`, returnByValue: true })
      if (ready.result.value) break
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
    const { result } = await command('Runtime.evaluate', { expression: `JSON.stringify({ width:innerWidth, documentWidth:document.documentElement.scrollWidth, ready:!!document.querySelector('[data-testid="earned-total"]'), elements:[...document.querySelectorAll('.dashboard-content,.pf-dashboard,.pf-overview,.pf-chart-grid,.dm-card')].map(e=>({name:e.className,width:e.getBoundingClientRect().width})) })`, returnByValue: true })
    const report = JSON.parse(result.value); reports.push({ name, ...report })
    if (!report.ready) throw new Error(`Financial fixture failed to render: ${errors.join('; ')}`)
    if (report.documentWidth > width) throw new Error(`Horizontal overflow: ${report.documentWidth} > ${width}`)
    const image = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    await fs.writeFile(path.join(dir, `partner-${name}.png`), Buffer.from(image.data, 'base64'))
    const full = await command('Page.getLayoutMetrics')
    const fullImage = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.ceil(full.cssContentSize.height), scale: 1 } })
    await fs.writeFile(path.join(dir, `partner-${name}-full.png`), Buffer.from(fullImage.data, 'base64'))
  }
  console.log(JSON.stringify(reports, null, 2))
  await fs.writeFile(path.join(dir, 'viewport-checks.json'), JSON.stringify(reports, null, 2) + '\n')
  await command('Browser.close')
} finally {
  socket?.close()
  chrome.kill()
}
