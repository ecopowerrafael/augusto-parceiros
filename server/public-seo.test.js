/* global fetch */
import fs from 'node:fs/promises'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { normalizeBrandConfig } from './brand-config.js'
import { buildSeoAuthorityReport, isAppPage, isIndexable, isSeoPage, renderRobots, renderSitemap, renderStructuredData, resolveSeoPage } from './public-seo.js'

const { origin } = vi.hoisted(() => ({ origin: 'https://despachante.autos' }))
vi.mock('./brand-config.js', async (original) => ({
  ...await original(),
  resolveBrandAssetTarget: async (filename) => filename === 'exemplo.png' ? path.resolve('public/assets/service-motor.png') : null,
}))
vi.mock('./config.js', async (original) => {
  const { config, ...rest } = await original()
  return { ...rest, config: { ...config, publicBaseUrl: origin, allowIndexing: true } }
})
vi.mock('./database.js', async (original) => {
  const database = await original()
  return {
    ...database,
    isDatabaseConfigured: () => true,
    getDatabasePool: () => ({
      execute: async (query) => {
        if (query.includes('FROM brand_configurations')) return [[{ config_json: {
          siteName: 'Despachante.Autos',
          socialImage: '/media/brand/exemplo.png',
          seo: { pages: { '/': { title: 'Home comercial publicada', indexable: true }, '/servicos': { title: 'Catálogo local', indexable: false }, '/despachante-online': { indexable: true } } },
        } }]]
        if (query.includes('public_referral_number')) return [[{ referralCode: 'REP+TESTE' }]]
        return [[]]
      },
    }),
  }
})

describe('política de SEO por instalação', () => {
  it('permite prévias sociais em rotas públicas sem liberar rastreamento genérico ou páginas privadas', () => {
    const [social, defaults] = renderRobots(origin, false).trim().split('\n\n')
    expect(social).toContain('User-agent: WhatsApp')
    expect(social).toContain('Allow: /parceiros$')
    expect(social).toContain('Allow: /cadastro-parceiro?')
    expect(social).toContain('Allow: /media/brand/')
    expect(social).toContain('Allow: /rep1')
    expect(social).toContain('Allow: /ref')
    expect(social).toContain('Disallow: /')
    expect(social.split('\n').some(line => /^Allow: \/(?:admin|api|cliente|representante)(?:[/$?]|$)/.test(line))).toBe(false)
    expect(defaults).toBe('User-agent: *\nDisallow: /')
  })
  it('valida o JSON, restringe rotas e respeita a chave global', async () => {
    const brand = normalizeBrandConfig({ seo: { pages: {
      '/': { title: '  Título publicado  ', indexable: true, h1: 'Conflito', subtitle: 'Conflito', body: 'Conflito', faq: [{ question: 'Q?', answer: 'R.' }] },
      '/guia/baixa-de-gravame': { indexable: true, faq: [{ question: 'Q?', answer: 'R.' }, { question: 'Incompleta' }] },
      '/cadastro-parceiro': { indexable: true },
      '/admin': { indexable: true },
    } } })
    expect(brand.seo.pages['/']).toEqual({ title: 'Título publicado', indexable: true })
    expect(brand.seo.pages['/guia/baixa-de-gravame']?.faq).toEqual([{ question: 'Q?', answer: 'R.' }])
    expect(brand.seo.pages['/admin']).toBeUndefined()
    expect(isIndexable('/', brand, 'despachante', false)).toBe(false)
    expect(isIndexable('/cadastro-parceiro', brand, 'despachante', true)).toBe(false)
    expect(renderSitemap(brand, origin, false)).not.toContain('<loc>')
    expect(renderSitemap(brand, origin, true)).toContain(origin + '/guia/baixa-de-gravame')
    expect(renderSitemap(brand, 'https://docmotor.online', true)).not.toContain('/guia/')
    expect(resolveSeoPage('/', normalizeBrandConfig(), 'default')).not.toHaveProperty('h1')
    expect(resolveSeoPage('/', normalizeBrandConfig(), 'despachante')).not.toHaveProperty('h1')
    expect(resolveSeoPage('/despachante-online', brand, 'despachante')?.h1).toBe('Seu despachante veicular online')
    expect(resolveSeoPage('/despachante-online', brand, 'default')).toBeNull()
    expect(resolveSeoPage('/guias', brand, 'default')).toBeNull()
    expect(isSeoPage('/transferencia-de-veiculo', 'despachante')).toBe(true)
    expect(isSeoPage('/transferencia-de-veiculo', 'default')).toBe(false)
    expect(isSeoPage('/franquia-de-despachante', 'despachante')).toBe(true)
    expect(isSeoPage('/franquia-de-despachante', 'default')).toBe(false)
    expect(isIndexable('/transferencia-de-veiculo', brand, 'despachante', true)).toBe(true)
    expect(isIndexable('/franquia-de-despachante', brand, 'despachante', true)).toBe(true)
    expect(isIndexable('/seja-representante', brand, 'despachante', true)).toBe(false)
    expect(resolveSeoPage('/transferencia-de-veiculo', brand, 'despachante')?.h1).toContain('Transferência de veículo')
    expect(isAppPage('/orcamento/transferencia-de-veiculo')).toBe(true)
    expect(isAppPage('/admin/servicos/transferencia')).toBe(true)
    const dashboard = await fs.readFile(path.resolve('src/auth/AuthPages.tsx'), 'utf8')
    const pages = new Set([...dashboard.matchAll(/path === '(\/admin\/[^']+)'/g)].map(match => match[1]))
    expect(pages.has('/admin/servicos/transferencia/configuracoes')).toBe(true)
    for (const page of pages) {
      expect(isAppPage(page), page).toBe(true)
      expect(isIndexable(page, brand, 'despachante', true), page).toBe(false)
    }
  })
  it('inclui páginas públicas sem override explícito quando a instalação permite indexação', () => {
    const brand = normalizeBrandConfig()
    const sitemap = renderSitemap(brand, origin, true)
    expect(sitemap).toContain(`<loc>${origin}/</loc>`)
    expect(sitemap).toContain(`<loc>${origin}/servicos</loc>`)
    expect(sitemap).toContain(`<loc>${origin}/despachante-online</loc>`)
    expect(sitemap).toContain(`<loc>${origin}/transferencia-de-veiculo</loc>`)
    expect(sitemap).toContain(`<loc>${origin}/franquia-de-despachante</loc>`)
    expect(sitemap).toContain(`<loc>${origin}/representantes-comerciais</loc>`)
    expect(sitemap).toContain(`<loc>${origin}/ferramentas</loc>`)
    expect(sitemap).not.toContain(`${origin}/cadastro-parceiro`)
    expect(renderSitemap(brand, origin, false)).not.toContain('<loc>')
  })

  it('usa o título e a descrição estratégicos da home Despachante.Autos por padrão', () => {
    const page = resolveSeoPage('/', normalizeBrandConfig({ siteName: 'Despachante.Autos' }), 'despachante')
    expect(page?.title).toBe('Despachante Online | Despachante de Veículos em SP')
    expect(page?.description).toBe('Precisa de um despachante? Resolva a documentação do seu veículo online. Cadastro de motor, transferência, regularização de veículos e outros serviços em SP.')
  })
  it('publica SearchAction, logo institucional e FAQ estruturados sem alterar a apresentação da home', () => {
    const brand = normalizeBrandConfig({ siteName: 'Despachante.Autos', logoPrimary: '/media/brand/logo.png', seo: { pages: { '/despachante-sp': { faq: [{ question: 'Onde?', answer: 'Em São Paulo.' }] } } } })
    const graph = JSON.parse(renderStructuredData('/despachante-sp', brand, origin, 'Descrição'))['@graph']
    expect(graph[0].logo).toBe(`${origin}/media/brand/logo.png`)
    expect(graph[1].name).toBe('Despachante de Veículos')
    expect(graph[1].alternateName).toBe('Despachante.Autos')
    expect(graph[1].potentialAction['@type']).toBe('SearchAction')
    expect(graph.at(-1)['@type']).toBe('FAQPage')
  })
  it('mantém um mapa editorial único e diagnostica oportunidades sem inventar métricas', () => {
    const report = buildSeoAuthorityReport([
      { id: 'a', kind: 'article', category: 'motor', slug: 'um', title: 'Um', seoTitle: '', description: '', sources: '', related: 'inexistente', indexable: true, operation: 'publish' },
      { id: 'b', kind: 'article', category: 'motor', slug: 'dois', title: 'Dois', seoTitle: 'Mesmo', description: 'Mesma', sources: 'Detran | https://www.detran.sp.gov.br/', related: '', indexable: true, operation: 'publish' },
      { id: 'c', kind: 'article', category: 'motor', slug: 'tres', title: 'Três', seoTitle: 'Mesmo', description: 'Mesma', sources: 'Detran | https://www.detran.sp.gov.br/', related: '', indexable: true, operation: 'publish' },
    ])
    expect(report.routes.find(item => item.page === '/')?.keyword).toBe('despachante')
    expect(report.missingMetadata).toHaveLength(1)
    expect(report.missingSources).toHaveLength(1)
    expect(report.brokenRelated).toEqual([{ id: 'a', slug: 'inexistente' }])
    expect(report.duplicatedMetadataIds).toEqual(expect.arrayContaining(['b', 'c']))
    expect(report.searchConsole.configured).toBe(false)
  })
  it('entrega o SPA nas áreas autenticadas de mídias, divulgação e notificações', () => {
    for (const path of ['/admin/midias-divulgacao', '/parceiro/midias-divulgacao', '/representante/divulgacao', '/admin/notificacoes']) expect(isAppPage(path)).toBe(true)
  })
})

describe('SEO no servidor HTTP com o build de produção', () => {
  let server
  let base
  beforeAll(async () => {
    const readFile = fs.readFile.bind(fs)
    vi.spyOn(fs, 'readFile').mockImplementation(async (file, ...options) => {
      try { return await readFile(file, ...options) } catch (error) {
        if (error.code !== 'ENOENT' || !/[\\/]dist[\\/]index\.html$/.test(String(file))) throw error
        return readFile('index.html', ...options)
      }
    })
    const { default: app } = await import('./app.js')
    server = await new Promise((resolve) => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)) })
    base = `http://127.0.0.1:${server.address().port}`
  })
  afterAll(async () => {
    if (server) await new Promise((resolve) => server.close(resolve))
    vi.restoreAllMocks()
  })
  const crawler = (path, options) => fetch(base + path, { ...options, headers: { 'User-Agent': 'facebookexternalhit/1.1', Host: 'localhost' } })

  it('entrega metatags, JSON-LD e root vazio sem renderização antecipada', async () => {
    const home = await crawler('/?ref=TESTE')
    expect(home.status).toBe(200)
    expect(home.headers.get('x-robots-tag')).toBe('index, follow')
    const html = await home.text()
    expect(html).toContain('<title>Home comercial publicada</title>')
    expect(html).toContain('<link rel="canonical" href="https://despachante.autos/"')
    expect(html).toContain('<meta property="og:image" content="https://despachante.autos/media/brand/exemplo.png"')
    expect(html).toContain('<meta property="og:image:width" content="1672"')
    expect(html).toContain('<meta property="og:image:height" content="941"')
    expect(html).toContain('<div id="root"></div>')
    expect(html).not.toContain('<h1')
    expect(html).not.toContain('Seu despachante veicular online')
    const service = await crawler('/cadastro-de-motor-sem-nota-fiscal')
    expect(service.status).toBe(200)
    const serviceHtml = await service.text()
    expect(serviceHtml).toContain('"@type":"Service"')
    expect(serviceHtml).toContain('"@type":"BreadcrumbList"')
    expect((await crawler('/servicos')).headers.get('x-robots-tag')).toBe('noindex, nofollow')
    expect(await (await crawler('/servicos')).text()).toContain('<title>Catálogo local</title>')
  })

  it('publica canonicals próprios no head dos novos guias e mantém vazio o root', async () => {
    const titles = new Set()
    for (const path of ['/guias', '/ferramentas', '/despachante-online', '/despachante-perto-de-mim', '/despachante-sp', '/franquia-de-despachante', '/representantes-comerciais']) {
      const response = await crawler(path + '?ref=TESTE')
      expect(response.status).toBe(200)
      const html = await response.text()
      titles.add(html.match(/<title>([^<]+)<\/title>/)?.[1])
      expect(html).toContain(`<link rel="canonical" href="${origin + path}"`)
      expect(html).toContain(`<meta property="og:title" content="${html.match(/<title>([^<]+)<\/title>/)?.[1]}"`)
      if (path === '/ferramentas') {
        expect(html).toContain('Ferramentas para organizar sua regularização veicular')
      } else {
        expect(html).toContain('<div id="root"></div>')
        expect(html).not.toContain('<h1')
      }
      expect(html).toContain('"@type":"BreadcrumbList"')
    }
    expect(titles.size).toBe(7)
  })

  it('mantém os redirecionamentos e exclui parâmetros de indicação do canonical', async () => {
    const shortLink = await crawler('/rep1001', { redirect: 'manual' })
    expect(shortLink.status).toBe(200)
    const choiceHtml = await shortLink.text()
    expect(choiceHtml).toContain('href="/rep1001/cliente"')
    expect(choiceHtml).toContain('href="/rep1001/parceiro"')
    const clientChoice = await crawler('/rep1001/cliente', { redirect: 'manual' })
    expect(clientChoice.status).toBe(302)
    expect(clientChoice.headers.get('location')).toBe('/servicos?representativeReferralCode=REP%2BTESTE')
    const partnerChoice = await crawler('/rep1001/parceiro', { redirect: 'manual' })
    expect(partnerChoice.status).toBe(302)
    expect(partnerChoice.headers.get('location')).toBe('/parceiros/cadastro?representativeReferralCode=REP%2BTESTE')
    const oldLink = await crawler('/parceiros/cadastro?representativeReferralCode=REP%2BTESTE', { redirect: 'manual' })
    expect(oldLink.headers.get('location')).toBe('/cadastro-parceiro?representativeReferralCode=REP%2BTESTE')
    const registration = await crawler(oldLink.headers.get('location'))
    expect(registration.status).toBe(200)
    expect(await registration.text()).toContain('<link rel="canonical" href="https://despachante.autos/cadastro-parceiro"')
    const partner = await crawler('/ref0101', { redirect: 'manual' })
    expect(partner.headers.get('location')).toBe('/')
    expect(partner.headers.get('set-cookie')).toContain('doc_motor_referral_visitor')
  })

  it('entrega sitemap da instalação e mantém páginas privadas e inexistentes fora do índice', async () => {
    const sitemapResponse = await crawler('/sitemap.xml')
    expect(sitemapResponse.status).toBe(200)
    expect(sitemapResponse.headers.get('content-type')).toMatch(/application\/xml/)
    const sitemap = await sitemapResponse.text()
    expect(sitemap).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>/)
    expect(sitemap).toContain('<loc>https://despachante.autos/</loc>')
    expect(sitemap).not.toContain('/servicos')
    expect(await (await crawler('/robots.txt')).text()).toContain('Sitemap: https://despachante.autos/sitemap.xml')
    await expect(fs.access(path.resolve('dist/sitemap.xml'))).rejects.toMatchObject({ code: 'ENOENT' })
    for (const [path, status] of [['/perdido', 404], ['/admin/perdido', 404], ['/admin/servicos/transferencia/configuracoes',200], ['/admin/usuarios',200], ['/admin/servicos-e-precos',200], ['/admin/servicos-e-precos/transferencia',200], ['/cliente/pedido/PRIVADO', 200], ['/pagamento/TOKEN', 200]]) {
      const response = await crawler(path)
      expect(response.status).toBe(status)
      expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow')
      const html = await response.text()
      expect(html).not.toContain('property="og:url"')
      expect(html).not.toContain('rel="canonical"')
    }
  })
})
