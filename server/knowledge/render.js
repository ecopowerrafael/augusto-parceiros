import { escapeHtml as e, canonicalUrl } from '../public-seo.js'
import {entryPath, questions, sources, lines} from './store.js'

export const root='/guia-veicular'
export const faqPath='/perguntas-frequentes'
export const destinations={ENGINE_REGISTRATION:'/orcamento/cadastro-de-motor',LOWERED_SUSPENSION:'/orcamento/suspensao',OTHER_MODIFICATIONS:'/orcamento/outras-modificacoes',VEHICLE_TRANSFER:'/orcamento/transferencia-de-veiculo',CONSULTATIONS:'/consultas',CATALOG:'/servicos'}
export function paths(entries){
  return [root,faqPath,...entries.filter(v=>v.indexable&&(!v.canonical||v.canonical===entryPath(v))).map(entryPath)]
}
export function sitemapEntries(entries){
  return [
    { path: root },
    { path: faqPath },
    ...entries.filter(v=>v.indexable&&(!v.canonical||v.canonical===entryPath(v))).map(entry=>({ path: entryPath(entry), ...(entry.date||entry.published ? { lastmod: new Date(entry.date||entry.published).toISOString() } : {}) })),
  ]
}
const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const link=(path,name)=>`<a href="${e(path)}">${e(name)}</a>`
const faqList=items=>items.map(({name,text})=>`<details><summary>${e(name)}</summary><p>${e(text)}</p></details>`).join('')
const cards=items=>`<div class="cards">${items.map(v=>`<a href="${entryPath(v)}"><small>${v.kind==='category'?'Categoria':v.scope==='SP'?'São Paulo':'Brasil'} ↗</small><strong>${e(v.title)}</strong><span>${e(v.answer)}</span></a>`).join('')}</div>`
const date=d=>new Date(d).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})
export function renderGuide({brand,entries,path,query='',base,cta,preview=false}){
  const entry=entries.find(v=>entryPath(v)===path)
  const categories=entries.filter(v=>v.kind==='category')
  const articles=entries.filter(v=>v.kind==='article')
  const article=entry?.kind==='article'
  const parent=categories.find(v=>v.slug===entry?.category)
  const faq=path===faqPath
  const name=entry?.title||(faq?'Perguntas frequentes':'Guia veicular')
  const title=(entry?.seoTitle||name)+' | '+brand.siteName
  const description=entry?.description||entry?.answer||(faq?'Respostas sobre documentos, vistorias, registros e habilitação.':'Consulte orientações nacionais e procedimentos de São Paulo sobre documentação e regularização de veículos.')
  const canonical=entry?.canonical||path
  const url=canonicalUrl(base,canonical)
  const crumbs=[['/','Início'],[root,'Guia veicular']]
  if(parent) crumbs.push([entryPath(parent),parent.title])
  if(path!==root) crumbs.push([path,name])
  const org={'@type':'Organization','@id':canonicalUrl(base,'/')+'#organization',name:brand.siteName,url:canonicalUrl(base,'/')}
  const graph=[org,{'@type':'BreadcrumbList',itemListElement:crumbs.map(([p,n],i)=>({'@type':'ListItem',position:i+1,name:n,item:canonicalUrl(base,p)}))}]
  const matches=v=>normalize([v.title,v.answer,v.body,v.faq,v.documents,v.requirements,v.steps,v.blocks].join(' ')).includes(normalize(query))
  const results=entries.filter(matches)
  let content=''
  if(article){
    const related=articles.filter(v=>v.id!==entry.id&&(lines(entry.related).includes(v.slug)||v.category===entry.category))
      .sort((a,b)=>Number(lines(entry.related).includes(b.slug))-Number(lines(entry.related).includes(a.slug))).slice(0,3)
    const stamp=entry.date||new Date()
    graph.push({'@type':'Article',headline:name,description,mainEntityOfPage:url,author:{'@type':'Person',name:entry.author},publisher:{'@id':org['@id']},datePublished:entry.published||stamp,dateModified:stamp,...(entry.image?{image:canonicalUrl(base,entry.image)}:{})})
    graph.push({'@type':'FAQPage',mainEntity:questions(entry).map(q=>({'@type':'Question',name:q.name,acceptedAnswer:{'@type':'Answer',text:q.text}}))})
    const section=(label,value)=>`<h2>${label}</h2>${lines(value).map(l=>'<p>'+e(l)+'</p>').join('')}`
    content=`<article><small>Por ${e(entry.author)} · Revisão de ${e(entry.reviewer)} · ${preview?'Prévia':'Publicado em '+date(entry.published||stamp)+' · Atualizado em '+date(stamp)}</small>
      ${entry.image?`<img class="cover" src="${e(entry.image)}" alt="">`:''}
      ${section('Entenda o caso',entry.body)}${section('Requisitos',entry.requirements)}${section('Documentos para conferir',entry.documents)}${section('Como proceder',entry.steps)}${section('Possíveis impedimentos',entry.blocks)}
      <h2>Perguntas sobre este caso</h2>${faqList(questions(entry))}</article>
      <aside><small>Atendimento comercial · São Paulo</small><h2>${e(cta.label)}</h2><p>A orientação é gratuita. Vistorias necessárias são contratadas e pagas separadamente.</p>
      ${preview?'Prévia sem contratação':link('/guia-veicular/ir/'+entry.id,cta.service?'Consultar serviço →':'Explorar catálogo →')}${cta.service?link(destinations[entry.service]||'/servicos','Abrir serviço →'):''}${entry.service==='VEHICLE_TRANSFER'?link('/transferencia-de-veiculo','Conheça o serviço →')+link('/guia/transferencia-sem-recibo','Guia relacionado →'):''}${entry.service==='LOWERED_SUSPENSION'?link('/suspensao-rebaixada','Suspensão rebaixada →')+link('/suspensao-elevada','Suspensão elevada →'):''}${entry.service==='OTHER_MODIFICATIONS'?link('/modificacoes-veiculares','Modificações veiculares →')+link('/rodas-e-pneus','Rodas e pneus →')+link('/parceiros/oficinas','Oficinas parceiras →'):''}${entry.service==='CONSULTATIONS'?link('/consultas','Consultar situação →')+link('/servicos','Ver serviços →'):''}${['licenciamento','documentacao','gravames','multas','veiculos-apreendidos'].includes(entry.category)?link('/despachante-online','Atendimento online →')+link('/despachante-sp','Despachante SP →'):''}${entry.service==='CATALOG'?link('/','Despachante.Autos →')+link('/despachante-online','Despachante online →')+link('/despachante-perto-de-mim','Despachante perto de mim →')+link('/despachante-sp','Despachante SP →')+link('/guia-veicular','Guia veicular →')+link('/cadastro-parceiro','Quero ser parceiro →')+link('/seja-representante/cadastro','Quero ser representante →'):''}</aside>
      ${related.length?'<h2>Continue a leitura</h2>'+cards(related):''}`
  }else if(faq){
    const groups=entries.filter(v=>v.indexable&&(!v.canonical||v.canonical===entryPath(v))).map(v=>({v,items:questions(v).filter(q=>normalize(v.title+' '+q.name+' '+q.text).includes(normalize(query)))})).filter(g=>g.items.length)
    if(groups.length)graph.push({'@type':'FAQPage',mainEntity:groups.flatMap(g=>g.items.map(q=>({'@type':'Question',name:q.name,acceptedAnswer:{'@type':'Answer',text:q.text}})))})
    content=groups.map(({v,items})=>'<section><h2>'+link(entryPath(v),v.title)+'</h2>'+faqList(items)+'</section>').join('')||'<p>Nenhuma pergunta encontrada.</p>'
  }else if(entry){
    const list=articles.filter(v=>v.category===entry.slug)
    content=lines(entry.body).map(p=>'<p>'+e(p)+'</p>').join('')+faqList(questions(entry))+(list.length?'<h2>Artigos</h2>'+cards(list):'')+'<h2>Explore outros assuntos</h2>'+cards(categories.filter(v=>v!==entry).slice(0,3))
  }else content=query?'<h2>Resultados para “'+e(query)+'”</h2>'+(results.length?cards(results):'<p>Nenhum resultado. Tente outro termo.</p>'):'<h2>Encontre seu assunto</h2>'+cards(categories)+(articles.length?'<h2>Artigos recentes</h2>'+cards(articles.sort((a,b)=>b.date-a.date).slice(0,6)):'')
  const refs=entry?sources(entry).filter(v=>/^https:\/\/[a-z0-9.-]+\.gov\.br\//i.test(v.url)):[]
  const color=/^#[\da-f]{6}$/i.test(brand.colors.primary)?brand.colors.primary:'#142e54'
  const html=`<body style="--primary:${color}"><header><a href="/">${brand.logoPrimary?`<img src="${e(brand.logoPrimary)}" alt="${e(brand.siteName)}">`:e(brand.siteName)}</a><nav>${link(root,'Guia veicular')}${link(faqPath,'Perguntas frequentes')}${link('/servicos','Serviços')}</nav></header>
  <main><nav aria-label="Caminho">${crumbs.map(([p,n])=>link(p,n)).join(' / ')}</nav>
  <div class="intro"><small>${entry?.scope==='SP'?'Procedimento em São Paulo':'Orientação veicular · Brasil e São Paulo'}</small><h1>${e(name)}</h1><p>${e(entry?.answer||description)}</p>
  ${!article?`<form action="${faq?faqPath:root}"><input type="search" name="q" value="${e(query)}" placeholder="Ex. motor, gravame, CRLV" aria-label="Buscar conteúdo" maxlength="90"><button>Buscar</button></form>`:''}</div>
  ${content}${refs.length?'<section><h2>Fontes oficiais</h2>'+refs.map(r=>'<p>'+link(r.url,r.name)+'</p>').join('')+'</section>':''}
  <footer>${e(brand.siteName)} · Atendimento comercial em São Paulo · ${link('/politica-de-privacidade','Privacidade')}</footer></main></body>`
  return {title,description,canonical,html,article,structured:JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}
}
