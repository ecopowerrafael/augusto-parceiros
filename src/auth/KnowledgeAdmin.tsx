import { useEffect, useState } from 'react'
import { api, upload } from './api'
import './KnowledgeAdmin.css'

type Entry = {
  id?: string; revision: number; kind: 'article'|'category'; operation: string
  slug:string; category:string; title:string; scope:string; service:string; indexable:boolean
  answer:string; body:string; requirements:string; documents:string; steps:string; blocks:string
  faq:string; sources:string; related:string; author:string; reviewer:string; primaryKeyword:string; semanticKeywords:string; seoTitle:string
  description:string; canonical:string; image:string; views?:number; clicks?:number; editor?:string; date?:string
}
const empty:Entry={revision:0,kind:'article',operation:'draft',slug:'',category:'',title:'',scope:'SP',service:'CATALOG',indexable:true,
  answer:'',body:'',requirements:'',documents:'',steps:'',blocks:'',faq:'',sources:'',related:'',author:'',reviewer:'',primaryKeyword:'',semanticKeywords:'',seoTitle:'',description:'',canonical:'',image:''}
type Catalog={entries:Entry[];live:{id:string;path:string}[]}
type AuthorityReport={publishedCount:number;routes:Array<{intent:string;keyword:string;page:string;reason:string;knownRoute:boolean;hasEditorial:boolean}>;missingMetadata:Array<{path:string;title:string}>;duplicatedMetadataIds:string[];missingSources:Array<{path:string;title:string}>;brokenRelated:Array<{id:string;slug:string}>;searchConsole:{configured:boolean;note:string}}
const endpoint='/api/admin/knowledge'
const labels:Record<string,string>={draft:'Rascunho',review:'Revisado',publish:'Publicado',withdraw:'Retirado'}
const seoSuggestion=(item:Entry)=>({seoTitle:(item.title?`${item.title} | Guia veicular`:'').slice(0,60),description:(item.answer||item.body||'').replace(/\s+/g,' ').trim().slice(0,157).replace(/[.,;:!?\s]+$/,'')+' Saiba quais documentos, etapas e cuidados considerar.'})
export function KnowledgeAdmin(){
  const [catalog,setCatalog]=useState<Catalog>({entries:[],live:[]})
  const [entry,setEntry]=useState<Entry|null>(null)
  const [message,setMessage]=useState('')
  const [query,setQuery]=useState('')
  const [busy,setBusy]=useState(false)
  const [preview,setPreview]=useState('')
  const [mobile,setMobile]=useState(false)
  const [history,setHistory]=useState<Entry[]>([])
  const [authority,setAuthority]=useState<AuthorityReport|null>(null)
  useEffect(()=>{void api<Catalog>(endpoint).then(setCatalog).catch(()=>setMessage('Não foi possível carregar o acervo. Confira a instalação da versão 042.'))},[])
  useEffect(()=>{void api<AuthorityReport>('/api/admin/seo-authority').then(setAuthority).catch(()=>undefined)},[])
  const open=(item:Entry|null)=>{setEntry(item);setPreview('');setHistory([]);setMessage('')}
  const change=(patch:Partial<Entry>)=>{if(entry)setEntry({...entry,...patch});setPreview('');setMessage('')}
  const suggestSeo=()=>{if(!entry)return;const suggestion=seoSuggestion(entry);change({seoTitle:entry.seoTitle.trim()?entry.seoTitle:suggestion.seoTitle,description:entry.description.trim()?entry.description:suggestion.description});setMessage('Sugestões aplicadas somente aos campos de SEO vazios. Revise antes de salvar.')}
  async function run(action:()=>Promise<void>){
    setBusy(true)
    setMessage('')
    try{await action()}catch(error){
      const details=error instanceof Error&&'details' in error?error.details:null
      setMessage(details&&typeof details==='object'&&'message' in details?String(details.message):error instanceof Error?error.message:'Falha na operação.')
    }finally{setBusy(false)}
  }
  const live=catalog.live.find(v=>v.id===entry?.id)
  const save=(operation:string)=>run(async()=>{
    if(!entry)return
    const result=await api<{id:string}>(endpoint,{method:'POST',body:JSON.stringify({id:entry.id,revision:entry.revision,operation,entry})})
    const updated=await api<Catalog>(endpoint)
    setCatalog(updated)
    open(updated.entries.find(v=>v.id===result.id)??null)
    setMessage(labels[operation]+' · versão salva.')
  })
  const field=(key:keyof Entry,label:string,rows=0)=>{
    const props={value:String(entry?.[key]??''),onChange:(event:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>change({[key]:event.target.value})}
    return <label className={rows?'wide':''}>{label}{rows?<textarea rows={rows} {...props}/>:<input {...props}/>}</label>
  }
  const article=entry?.kind==='article'
  return <section className="knowledge-admin">
    <div className="kbar"><strong>Guia veicular</strong>{entry?<button disabled={busy} onClick={()=>open(null)}>Voltar ao acervo</button>:<>
      <input aria-label="Filtrar acervo" placeholder="Buscar no acervo" value={query} onChange={e=>setQuery(e.target.value)}/>
      <button onClick={()=>open({...empty,kind:'category'})}>Nova categoria</button><button onClick={()=>open(empty)}>Novo artigo</button></>}</div>
    {message&&<p role="status">{message}</p>}
    {!entry&&authority&&<section className="knowledge-authority"><div><strong>Oportunidades estratégicas</strong><small>{authority.publishedCount} conteúdos avaliados · Search Console ainda não conectado</small></div><div className="knowledge-authority-grid"><span><b>{authority.missingMetadata.length}</b> sem SEO completo</span><span><b>{authority.duplicatedMetadataIds.length}</b> com metadados duplicados</span><span><b>{authority.missingSources.length}</b> sem referência oficial</span><span><b>{authority.brokenRelated.length}</b> links relacionados quebrados</span></div><details><summary>Mapa editorial por intenção</summary><div className="knowledge-authority-map">{authority.routes.map(route=><div key={route.keyword}><strong>{route.keyword}</strong><span>{route.page}</span><small>{route.reason}</small></div>)}</div></details></section>}
    {!entry?catalog.entries.filter(v=>(v.title+' '+v.category).toLowerCase().includes(query.toLowerCase())).map(v=>
      <button className="krow" key={v.id} onClick={()=>open(v)}>
        <strong>{v.title}</strong><span>{v.kind==='article'?v.category:'Categoria'} · {labels[v.operation]}{v.operation!=='publish'&&catalog.live.some(p=>p.id===v.id)?' · versão anterior no ar':''}</span>
        <small>{v.views||0} visualizações · {v.clicks||0} cliques</small>
      </button>):<fieldset disabled={busy}>
      <legend>{article?'Artigo':'Categoria'} · v{entry.revision} · {labels[entry.operation]}</legend>
      <div className="kfields">
        {field('title','Título')}{field('slug','Slug (minúsculas e hífens)')}
        {article&&<>{field('primaryKeyword','Palavra-chave principal')}{field('semanticKeywords','Variações semânticas')}</>}
        {article&&<label>Categoria<select value={entry.category} onChange={e=>change({category:e.target.value})}><option value="">Selecione</option>{catalog.entries.filter(v=>v.kind==='category').map(v=><option key={v.id} value={v.slug}>{v.title}</option>)}</select></label>}
        <label>Abrangência<select value={entry.scope} onChange={e=>change({scope:e.target.value})}><option value="BR">Nacional</option><option value="SP">São Paulo</option></select></label>
        {field('answer','Resposta inicial ou introdução',3)}{field('body','Explicação · separe regras nacionais de procedimentos estaduais',6)}
        {article&&<>{field('requirements','Requisitos',2)}{field('documents','Documentos',2)}{field('steps','Etapas',4)}{field('blocks','Impedimentos',2)}
        <label>Oferta em SP<select value={entry.service} onChange={e=>change({service:e.target.value})}><option value="CATALOG">Catálogo</option><option value="ENGINE_REGISTRATION">Cadastro de motor</option><option value="LOWERED_SUSPENSION">Suspensão</option><option value="OTHER_MODIFICATIONS">Modificações</option><option value="VEHICLE_TRANSFER">Transferência de veículo</option><option value="CONSULTATIONS">Consultas</option></select></label>
        {field('related','Relacionados · um slug por linha',2)}{field('author','Autor público')}{field('reviewer','Revisor público')}</>}
        {field('faq','Perguntas e respostas · Pergunta? Resposta por linha',6)}
        {field('sources','Referências oficiais · Nome | https://…gov.br/… por linha',4)}
        <section className="knowledge-seo-panel"><div className="knowledge-seo-heading"><strong>SEO e compartilhamento</strong><button type="button" onClick={suggestSeo}>Sugerir campos ausentes</button></div>
        {field('seoTitle','Título SEO')}<small className={String(entry.seoTitle||'').length>60?'knowledge-seo-warning':''}>{String(entry.seoTitle||'').length}/60 caracteres · recomendado entre 30 e 60</small>
        {field('canonical','Canonical local · vazio para automático')}
        {field('description','Meta description',2)}<small className={String(entry.description||'').length>160?'knowledge-seo-warning':''}>{String(entry.description||'').length}/160 caracteres · recomendado entre 120 e 160</small>
        <div className="knowledge-search-preview"><small>Prévia de pesquisa</small><strong>{entry.seoTitle||entry.title||'Título do artigo'}</strong><span>{window.location.origin}{entry.canonical||`/guia-veicular/${entry.category||'categoria'}/${entry.slug||'artigo'}`}</span><p>{entry.description||entry.answer||'A descrição aparecerá aqui.'}</p></div></section>
        <label>Imagem social e capa<input type="file" accept="image/jpeg,image/png" onChange={e=>{
          const file=e.target.files?.[0]
          if(file)void run(async()=>change({image:(await upload<{path:string}>( '/api/admin/brand-config/assets?slot=socialImage',file)).path}))
        }}/></label>
        {entry.image&&<button onClick={()=>change({image:''})}>Remover imagem</button>}
        <label><input type="checkbox" checked={entry.indexable} onChange={e=>change({indexable:e.target.checked})}/> Permitir indexação se habilitada na instalação</label>
      </div>
      <div className="kbar">
        <button onClick={()=>run(async()=>setPreview((await api<{html:string}>(endpoint+'/preview',{method:'POST',body:JSON.stringify(entry)})).html))}>Prévia</button>
        <button onClick={()=>save('draft')}>Salvar rascunho</button>
        <button onClick={()=>save('review')}>Confirmar revisão</button>
        {(entry.operation==='draft'||entry.operation==='review'||entry.operation==='publish')&&<button onClick={()=>save('publish')}>Publicar conteúdo</button>}
        {live&&<><a href={live.path} target="_blank" rel="noreferrer">Ver publicação</a><button onClick={()=>{if(window.confirm('Retirar esta página do ar?'))void save('withdraw')}}>Despublicar</button></>}
        {entry.id&&<button onClick={()=>run(async()=>setHistory((await api<{versions:Entry[]}>(endpoint+'/'+entry.id+'/history')).versions))}>Histórico</button>}
      </div>
      {message&&<p>{message}</p>}
      {preview&&<><button onClick={()=>setMobile(!mobile)}>{mobile?'Ver desktop':'Ver celular'}</button><iframe title="Prévia editorial" sandbox="" srcDoc={preview} style={{width:mobile?390:'100%'}}/></>}
      {history.map(v=><details key={v.revision}><summary>v{v.revision} · {labels[v.operation]} · {new Date(v.date||'').toLocaleString('pt-BR')}</summary><p>{v.title} · Administrador {v.editor}</p><button onClick={()=>change({...v,id:entry.id,revision:entry.revision,operation:'draft'})}>Carregar versão para edição</button></details>)}
    </fieldset>}
  </section>
}
