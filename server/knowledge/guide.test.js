import { URL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { library, entryPath, questions, sources } from './store.js'
import { paths, renderGuide, faqPath } from './render.js'
import { renderSitemap,renderRobots } from '../public-seo.js'
const base='https://despachante.autos'
const brand={siteName:'Marca local',colors:{primary:'#192233'}}
describe('guia veicular',()=>{
  it('separa a pauta editorial das categorias públicas e valida perguntas e fontes',async()=>{
    const catalog=await library(null,true),live=await library(null)
    expect(live).toHaveLength(12)
    expect(catalog.filter(v=>v.kind==='article')).toHaveLength(30)
    expect(new Set(catalog.map(entryPath)).size).toBe(42)
    for(const item of catalog){
      expect(sources(item).every(v=>new URL(v.url).hostname.endsWith('.gov.br'))).toBe(true)
      if(item.kind==='article'){
        expect(questions(item)).toHaveLength(5)
        expect(live.some(v=>item.category===v.slug)).toBe(true)
        expect(item.related.length).toBeGreaterThan(0)
        expect(live).not.toContain(item)
      }
    }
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
    expect(JSON.parse(faq.structured)['@graph'][2].mainEntity).toHaveLength(10)
  })
})
