import { URL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { library, entryPath, questions, sources } from './store.js'
import { paths, renderGuide, faqPath, sitemapEntries } from './render.js'
import { renderSitemap,renderRobots } from '../public-seo.js'
const base='https://despachante.autos'
const brand={siteName:'Marca local',colors:{primary:'#192233'}}
describe('guia veicular',()=>{
  it('separa a pauta editorial das categorias públicas e valida perguntas e fontes',async()=>{
    const catalog=await library(null,true),live=await library(null)
    expect(live).toHaveLength(163)
    expect(catalog.filter(v=>v.kind==='article')).toHaveLength(150)
    expect(new Set(catalog.map(entryPath)).size).toBe(163)
    expect(live.some(v=>v.slug==='carro-com-motor-trocado-nao-regularizado-o-que-fazer')).toBe(true)
    expect(live.some(v=>v.slug==='como-fazer-a-comunicacao-de-venda-de-um-veiculo-pela-internet')).toBe(true)
    expect(live.some(v=>v.slug==='como-legalizar-um-carro-com-suspensao-a-ar-no-detran-sp')).toBe(true)
    expect(live.some(v=>v.slug==='como-regularizar-o-licenciamento-atrasado-de-um-veiculo')).toBe(true)
    expect(live.some(v=>v.slug==='o-que-faz-um-despachante-de-veiculos-e-quais-problemas-ele-resolve')).toBe(true)
    expect(live.some(v=>v.slug==='franquia-de-despachante-conheca-uma-alternativa-sem-taxa-de-adesao')).toBe(true)
    expect(live.some(v=>v.slug==='negocios-e-oportunidades-automotivas'&&v.kind==='category')).toBe(true)
    expect(catalog.filter(v=>v.kind==='article').every(v=>v.seoTitle&&v.description&&v.related&&v.sources)).toBe(true)
    expect(new Set(catalog.filter(v=>v.kind==='article').map(v=>v.slug)).size).toBe(150)
    expect(catalog.filter(v=>v.kind==='article').reduce((total,item)=>total+questions(item).length,0)).toBe(750)
    expect(catalog.reduce((total,item)=>total+questions(item).length,0)).toBe(767)
    for(const item of catalog){
      expect(sources(item).every(v=>{const hostname=new URL(v.url).hostname;return hostname.endsWith('.gov.br')||hostname.endsWith('.jus.br')||['detran.sp.gov.br','www.detran.sp.gov.br'].includes(hostname)})).toBe(true)
      if(item.kind==='article'){
        expect(questions(item)).toHaveLength(5)
        if(item.id.startsWith('motor-expansion-')||item.id.startsWith('transfer-expansion-')||item.id.startsWith('dispatcher-expansion-')){
          expect(item.primaryKeyword).toBeTruthy()
          expect(item.semanticKeywords).toBeTruthy()
          expect(item.date).toMatch(/^2026-12-17$/)
        }
        expect(live.some(v=>item.category===v.slug)).toBe(true)
        expect(item.related.length).toBeGreaterThan(0)
        expect(live).toContainEqual(item)
      }
    }
    expect(sitemapEntries(live).filter(item=>item.path.startsWith('/guia-veicular/transferencia/')).length).toBe(26)
    const suspensionArticle=live.find(v=>v.slug==='como-legalizar-um-carro-com-suspensao-a-ar-no-detran-sp')
    const rendered=renderGuide({entries:live,path:entryPath(suspensionArticle),brand,base,cta:{label:'Suspensão',service:true}})
    expect(rendered.html).toContain('/suspensao-rebaixada')
    expect(rendered.html).toContain('/orcamento/suspensao')
    const licensingArticle=live.find(v=>v.slug==='como-regularizar-o-licenciamento-atrasado-de-um-veiculo')
    const licensingRendered=renderGuide({entries:live,path:entryPath(licensingArticle),brand,base,cta:{label:'Consultas',service:true}})
    expect(licensingRendered.html).toContain('/consultas')
    expect(licensingRendered.html).toContain('/despachante-sp')
    const dispatcherArticle=live.find(v=>v.slug==='o-que-faz-um-despachante-de-veiculos-e-quais-problemas-ele-resolve')
    const dispatcherRendered=renderGuide({entries:live,path:entryPath(dispatcherArticle),brand,base,cta:{label:'Serviços',service:false}})
    expect(dispatcherRendered.html).toContain('/despachante-online')
    expect(dispatcherRendered.html).toContain('/guia-veicular')
    const businessArticle=live.find(v=>v.slug==='franquia-de-despachante-conheca-uma-alternativa-sem-taxa-de-adesao')
    expect(businessArticle.editorialFormat).toBe('business-opportunity')
    expect(businessArticle.sections.length).toBeGreaterThan(0)
    expect(businessArticle.reviewer).toBe('Revisão editorial interna')
    expect(businessArticle.simulator).toBe('partner')
    const businessRendered=renderGuide({entries:live,path:entryPath(businessArticle),brand,base,cta:{label:'Conheça o programa',service:false}})
    expect(businessRendered.html).toContain('/cadastro-parceiro')
    expect(businessRendered.html).toContain('A oportunidade por trás da busca por franquia')
    expect(businessRendered.html).toContain('editorial-simulator')
    expect(businessRendered.html).toContain('/parceiros')
    expect(rendered.html).toContain('Requisitos')
  })
  it('respeita indexação, canonical, instalação, rastreadores e conteúdo fora do índice',async()=>{
    const entries=await library(null)
    const privateTopic={...entries[0],indexable:false}
    const alias={...entries[1],canonical:entryPath(entries[2])}
    const items=[privateTopic,alias,...entries.slice(2)]
    const urls=paths(items)
    expect(urls).not.toContain(entryPath(privateTopic))
    expect(urls).not.toContain(entryPath(alias))
    expect(renderSitemap(brand,base,false,urls)).not.toContain('<loc>')
    expect(renderSitemap(brand,'https://example.org',true,urls)).not.toContain('/guia-veicular')
    expect(renderSitemap(brand,base,true,urls)).toContain('/guia-veicular/transferencia')
    expect(renderRobots(base,true)).toContain('User-agent: *\nAllow: /')
    expect(renderRobots(base,false)).toContain('User-agent: *\nDisallow: /')
    const faq=renderGuide({entries:items,path:faqPath,brand,base})
    expect(faq.html).not.toContain(privateTopic.faq)
    expect(faq.structured).not.toContain(questions(privateTopic)[0].name)
    expect(JSON.parse(faq.structured)['@graph'][2].mainEntity).toHaveLength(items.reduce((total,item)=>total+questions(item).length,0)-questions(privateTopic).length-questions(alias).length)
  })
  it('expõe lastmod somente quando o acervo possui data real', async()=>{
    const entries=await library(null)
    const dated=sitemapEntries([{...entries[0],date:'2026-12-17T12:00:00.000Z'}])
    expect(dated).toContainEqual(expect.objectContaining({path:entryPath(entries[0]),lastmod:'2026-12-17T12:00:00.000Z'}))
    expect(sitemapEntries(entries).some(item=>item.lastmod)).toBe(true)
  })
})
