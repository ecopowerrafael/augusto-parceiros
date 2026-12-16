import { URL } from 'node:url'
import routes from '../shared/seo-routes.json' with { type: 'json' }
import despachanteEditorial from '../shared/seo-editorial-despachante.json' with { type: 'json' }

const exactAppPaths = new Set(routes.applicationPages)
const parameterizedAppPaths = routes.parameterizedPages.map((pattern) => new RegExp(pattern))
export const isAppPage = (path) => exactAppPaths.has(path) || parameterizedAppPaths.some((pattern) => pattern.test(path))

export function seoPreset(publicBaseUrl) {
  const hostname = new URL(publicBaseUrl).hostname
  return ['despachante.autos', 'www.despachante.autos'].includes(hostname) ? 'despachante' : 'default'
}

export function isSeoPage(path, preset) {
  if (!Object.hasOwn(routes.pages, path)) return false
  return !routes.despachanteOnlyPages.includes(path) || preset === 'despachante'
}

export function resolveSeoPage(path, brand, preset) {
  if (!isSeoPage(path, preset)) return null
  const editorial = preset === 'despachante' ? despachanteEditorial[path] : undefined
  const overrides = Object.entries(brand.seo?.pages?.[path] || {}).filter(([key, value]) => value !== '' || key === 'body')
  return { ...editorial, ...Object.fromEntries(overrides) }
}

export function canonicalUrl(publicBaseUrl, path) {
  const url = new URL(publicBaseUrl)
  url.pathname = path
  url.search = ''
  url.hash = ''
  return url.toString()
}

export const escapeHtml = (value) => String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]))

export function isIndexable(path, brand, preset, allowIndexing) {
  const page = resolveSeoPage(path, brand, preset)
  return allowIndexing && path !== '/cadastro-parceiro' && Boolean(page) && page.indexable !== false
}

export function renderRobots(publicBaseUrl, allowIndexing) {
  if (allowIndexing) return `User-agent: *\nAllow: /\nSitemap: ${canonicalUrl(publicBaseUrl, '/sitemap.xml')}\n`
  const preset = seoPreset(publicBaseUrl)
  const publicPages = [...Object.keys(routes.pages).filter((path) => isSeoPage(path, preset)), '/parceiros/cadastro']
  const previewPaths = [
    ...publicPages.flatMap((path) => [`${path}$`, `${path}?`]),
    '/media/brand/', '/assets/', '/icons/', '/ref',
    ...Array.from({ length: 10 }, (_, digit) => `/rep${digit}`),
  ]
  return [
    'User-agent: facebookexternalhit', 'User-agent: Facebot', 'User-agent: WhatsApp',
    ...previewPaths.map((path) => `Allow: ${path}`), 'Disallow: /', '',
    'User-agent: *', 'Disallow: /', '',
  ].join('\n')
}

export function renderSitemap(brand, publicBaseUrl, allowIndexing, published = []) {
  const preset = seoPreset(publicBaseUrl)
  const urls = Object.keys(routes.pages).filter((path) => isIndexable(path, brand, preset, allowIndexing))
  if (allowIndexing && preset === 'despachante') urls.push(...published)
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((path) => `  <url><loc>${escapeHtml(canonicalUrl(publicBaseUrl, path))}</loc></url>\n`).join('') + '</urlset>'
}

export function renderStructuredData(path, brand, publicBaseUrl, description) {
  const origin = canonicalUrl(publicBaseUrl, '/')
  const url = canonicalUrl(publicBaseUrl, path)
  const organization = { '@type': 'Organization', '@id': `${origin}#organization`, name: brand.siteName, url: origin }
  const provider = { '@id': organization['@id'] }
  const graph = [organization, { '@type': 'WebSite', '@id': `${origin}#website`, name: brand.siteName, url: origin, publisher: provider }]
  const label = routes.pages[path]
  if (Object.hasOwn(routes.servicePages, path)) graph.push({ '@type': 'Service', name: label, description, url, provider })
  if (path !== '/') {
    const items = [{ name: 'Início', item: origin }]
    if (path.startsWith('/guia/') || routes.landingPages.includes(path)) items.push({ name: 'Guias e informações', item: canonicalUrl(publicBaseUrl, '/guias') })
    else if (Object.hasOwn(routes.servicePages, path)) items.push({ name: 'Serviços', item: canonicalUrl(publicBaseUrl, '/servicos') })
    if (path.startsWith('/parceiros/')) items.push({ name: 'Programa de parceiros', item: canonicalUrl(publicBaseUrl, '/parceiros') })
    items.push({ name: label, item: url })
    graph.push({ '@type': 'BreadcrumbList', itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, ...item })) })
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')
}
