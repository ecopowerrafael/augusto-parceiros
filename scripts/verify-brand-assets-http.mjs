/* global Buffer, URL, console, fetch, process */

const baseUrl = new URL(process.env.BRAND_BASE_URL || 'https://despachante.autos')
const authless = { redirect: 'manual', headers: { 'User-Agent': 'DocMotor-brand-assets-integration/0.16.5' } }

async function request(path, options = {}) {
  const response = await fetch(new URL(path, baseUrl), { ...authless, ...options })
  return { status: response.status, contentType: response.headers.get('content-type') || '', contentLength: response.headers.get('content-length') || '', cacheControl: response.headers.get('cache-control') || '' }
}

const runtimeResponse = await fetch(new URL('/api/runtime-config', baseUrl), authless)
if (!runtimeResponse.ok) throw new Error(`runtime-config returned HTTP ${runtimeResponse.status}`)
const runtime = await runtimeResponse.json()
const assetPath = runtime.brand?.logoPrimary
if (!assetPath || !assetPath.startsWith('/media/brand/')) throw new Error('runtime-config did not publish the normalized institutional asset URL')
const filename = assetPath.slice('/media/brand/'.length)
const legacyAssetPath = `/api/brand-assets/${filename}`

const checks = [
  ['asset GET', () => request(assetPath), (result) => result.status === 200 && result.contentType.startsWith('image/')],
  ['asset HEAD', () => request(assetPath, { method: 'HEAD' }), (result) => result.status === 200 && result.contentType.startsWith('image/')],
  ['legacy asset GET', () => request(legacyAssetPath), (result) => result.status === 200 && result.contentType.startsWith('image/')],
  ['asset missing', () => request('/media/brand/00000000-0000-0000-0000-000000000000.png'), (result) => result.status === 404],
  ['asset missing HEAD', () => request('/media/brand/00000000-0000-0000-0000-000000000000.png', { method: 'HEAD' }), (result) => result.status === 404],
  ['traversal', () => request('/media/brand/%2e%2e/private_uploads/probe'), (result) => [400, 401, 403, 404].includes(result.status)],
  ['private document anonymous', () => request('/api/orders/00000000-0000-0000-0000-000000000000/documents/00000000-0000-0000-0000-000000000000/download'), (result) => [401, 403].includes(result.status)],
  ['upload anonymous', () => request('/api/admin/brand-config/assets?slot=logoPrimary', { method: 'POST', headers: { ...authless.headers, 'Content-Type': 'image/png' }, body: Buffer.from('89504e470d0a1a0a', 'hex') }), (result) => [401, 403].includes(result.status)],
]

const results = []
let failed = false
for (const [name, run, valid] of checks) {
  const result = await run()
  const passed = valid(result)
  results.push({ name, passed, ...result })
  if (!passed) failed = true
}
console.log(JSON.stringify({ baseUrl: baseUrl.origin, assetPath, results }, null, 2))
if (failed) process.exitCode = 1
