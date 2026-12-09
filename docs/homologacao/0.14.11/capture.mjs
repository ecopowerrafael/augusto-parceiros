/* global setTimeout, fetch, WebSocket, Buffer, console */
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'docmotor-admin-visual-'))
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
  socket.addEventListener('message', ({ data }) => { const value = JSON.parse(data); const task = pending.get(value.id); if (task) { pending.delete(value.id); if (value.error) task.reject(new Error(value.error.message)); else task.resolve(value.result) } })
  const command = (method, params = {}) => new Promise((resolve, reject) => { const id = ++sequence; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })) })
  await command('Page.enable')
  const reports = []
  for (const [name, width, height] of [['desktop', 1440, 1100], ['mobile', 390, 1000]]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: name === 'mobile' })
    await command('Page.navigate', { url: 'http://127.0.0.1:5174/docs/homologacao/0.14.11/admin-order-fixture.html' })
    await new Promise((resolve) => setTimeout(resolve, 3000))
    const { result } = await command('Runtime.evaluate', { expression: `JSON.stringify({ width:innerWidth, documentWidth:document.documentElement.scrollWidth, ready:!!document.querySelector('.admin-order-overview'), elements:[...document.querySelectorAll('.dashboard-content,.admin-order-management,.admin-order-overview,.detail-tabs,.dm-card')].map(e=>({name:e.className,width:e.getBoundingClientRect().width})) })`, returnByValue: true })
    const report = JSON.parse(result.value); reports.push({ name, ...report })
    if (!report.ready) throw new Error('Order fixture failed to render')
    if (report.documentWidth > width) throw new Error(`Horizontal overflow: ${report.documentWidth} > ${width}`)
    const image = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    await fs.writeFile(path.join(dir, `admin-${name}.png`), Buffer.from(image.data, 'base64'))
  }
  console.log(JSON.stringify(reports, null, 2))
  await command('Browser.close')
} finally {
  socket?.close()
  chrome.kill()
}
