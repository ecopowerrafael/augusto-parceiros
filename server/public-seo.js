import { URL } from 'node:url'
import routes from '../shared/seo-routes.json' with { type: 'json' }
import despachanteEditorial from '../shared/seo-editorial-despachante.json' with { type: 'json' }
import authorityMap from '../shared/seo-authority-map.json' with { type: 'json' }

const exactAppPaths = new Set(routes.applicationPages)
const parameterizedAppPaths = routes.parameterizedPages.map((pattern) => new RegExp(pattern))
export const isAppPage = (path) => exactAppPaths.has(path) || parameterizedAppPaths.some((pattern) => pattern.test(path))

export function seoPreset(publicBaseUrl) {
  const hostname = new URL(publicBaseUrl).hostname
  return ['despachante.autos', 'www.despachante.autos'].includes(hostname) ? 'despachante' : 'default'
}

export const seoAuthorityMap = authorityMap

export function buildSeoAuthorityReport(entries = []) {
  const editorialPages = new Set(Object.keys(despachanteEditorial))
  const routeMap = authorityMap.map(item => ({ ...item, knownRoute: Object.hasOwn(routes.pages, item.page), hasEditorial: editorialPages.has(item.page) }))
  const published = entries.filter(entry => entry.indexable !== false && entry.operation !== 'withdraw')
  const missingMetadata = published.filter(entry => !String(entry.seoTitle || '').trim() || !String(entry.description || '').trim()).map(entry => ({ id: entry.id, path: `/guia-veicular/${entry.kind === 'article' ? `${entry.category}/` : ''}${entry.slug}`, title: entry.title }))
  const titles = new Map(), descriptions = new Map()
  for (const entry of published) {
    for (const [value, target] of [[entry.seoTitle, titles], [entry.description, descriptions]]) {
      const normalized = String(value || '').trim().toLocaleLowerCase('pt-BR')
      if (normalized) target.set(normalized, [...(target.get(normalized) || []), entry.id])
    }
  }
  const duplicated = [...new Set([...titles.values(), ...descriptions.values()].filter(ids => ids.length > 1).flat())]
  const missingSources = published.filter(entry => entry.kind === 'article' && !String(entry.sources || '').trim()).map(entry => ({ id: entry.id, path: `/guia-veicular/${entry.category}/${entry.slug}`, title: entry.title }))
  const knownPaths = new Set(published.map(entry => `/guia-veicular/${entry.kind === 'article' ? `${entry.category}/` : ''}${entry.slug}`))
  const brokenRelated = published.flatMap(entry => String(entry.related || '').split(/\r?\n/).map(value => value.trim()).filter(Boolean).filter(slug => !knownPaths.has(`/guia-veicular/${entry.category ? `${entry.category}/` : ''}${slug}`)).map(slug => ({ id: entry.id, slug })))
  return { routes: routeMap, publishedCount: published.length, missingMetadata, duplicatedMetadataIds: duplicated, missingSources, brokenRelated, searchConsole: { configured: false, provider: 'Google Search Console', note: 'Integração futura; nenhuma métrica foi inventada.' } }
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
  const urls = Object.keys(routes.pages).filter((path) => isIndexable(path, brand, preset, allowIndexing)).map(path => ({ path }))
  if (allowIndexing && preset === 'despachante') urls.push(...published.map(item => typeof item === 'string' ? { path: item } : item))
  const unique = [...new Map(urls.map(item => [item.path, item])).values()]
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    unique.map((item) => `  <url><loc>${escapeHtml(canonicalUrl(publicBaseUrl, item.path))}</loc>${item.lastmod ? `<lastmod>${escapeHtml(item.lastmod)}</lastmod>` : ''}</url>\n`).join('') + '</urlset>'
}

export function renderStructuredData(path, brand, publicBaseUrl, description) {
  const origin = canonicalUrl(publicBaseUrl, '/')
  const url = canonicalUrl(publicBaseUrl, path)
  const publicSiteName = brand.publicSiteName || brand.siteName
  const organization = { '@type': 'Organization', '@id': `${origin}#organization`, name: brand.siteName, description: brand.description, url: origin, ...(brand.logoPrimary ? { logo: canonicalUrl(publicBaseUrl, brand.logoPrimary) } : {}) }
  const provider = { '@id': organization['@id'] }
  const graph = [organization, { '@type': 'WebSite', '@id': `${origin}#website`, name: publicSiteName, alternateName: brand.siteName, url: origin, publisher: provider, potentialAction: { '@type': 'SearchAction', target: `${canonicalUrl(publicBaseUrl, '/guia-veicular')}?q={search_term_string}`, 'query-input': 'required name=search_term_string' } }]
  const label = routes.pages[path]
  if (Object.hasOwn(routes.servicePages, path)) graph.push({ '@type': 'Service', name: label, description, url, provider })
  if (path !== '/') {
    const items = [{ name: 'Início', item: origin }]
    if (path.startsWith('/guia-veicular/') || routes.landingPages.includes(path) || path === '/guias' || path === '/ferramentas') items.push({ name: 'Guias e informações', item: canonicalUrl(publicBaseUrl, '/guias') })
    else if (Object.hasOwn(routes.servicePages, path)) items.push({ name: 'Serviços', item: canonicalUrl(publicBaseUrl, '/servicos') })
    if (path.startsWith('/parceiros/')) items.push({ name: 'Programa de parceiros', item: canonicalUrl(publicBaseUrl, '/parceiros') })
    items.push({ name: label, item: url })
    graph.push({ '@type': 'BreadcrumbList', itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, ...item })) })
  }
  const page = resolveSeoPage(path, brand, seoPreset(publicBaseUrl))
  if (page?.faq?.length) graph.push({ '@type': 'FAQPage', mainEntity: page.faq.map(item => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })) })
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')
}
