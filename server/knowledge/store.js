import { z } from 'zod'
import { URL } from 'node:url'
import { randomUUID } from 'node:crypto'
import { getDatabasePool, withTransaction } from '../database.js'
import initial from './initial.json' with { type: 'json' }
import motorExpansion from './initial-motor-expansion.json' with { type: 'json' }
import transferExpansion from './initial-transfer-expansion.json' with { type: 'json' }
import modificationsExpansion from './initial-modifications-expansion.json' with { type: 'json' }
import licensingExpansion from './initial-licensing-expansion.json' with { type: 'json' }
import dispatcherExpansion from './initial-dispatcher-expansion.json' with { type: 'json' }
import businessExpansion from './initial-business-expansion.json' with { type: 'json' }
import businessOverhaul from './business-editorial-overhaul.json' with { type: 'json' }

const slug = z.string().max(96).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const field = z.string().trim().max(12000).default('')
const editorialBlock = z.object({ title:z.string().trim().min(2).max(160), paragraphs:z.array(z.string().trim().min(1).max(12000)).default([]), bullets:z.array(z.string().trim().min(1).max(500)).default([]), image:z.string().regex(/^\/media\/brand\/[a-f0-9-]{36}\.(png|jpg|jpeg|webp)$/i).or(z.literal('')).default(''), cta:z.object({label:z.string().trim().min(2).max(120),path:z.string().regex(/^\/[a-z0-9][a-z0-9/-]*(?:\?[a-z0-9=&_%.-]+)?$/i)}).optional(), table:z.object({ headers:z.array(z.string().trim().min(1).max(120)).min(1).max(8), rows:z.array(z.array(z.string().trim().max(500)).max(8)).max(30) }).optional() })
const schema = z.object({
  kind:z.enum(['category','article']), slug, category:slug.or(z.literal('')).default(''),
  title:z.string().trim().min(3).max(160), answer:field, body:field, requirements:field, documents:field,
  steps:field, blocks:field, faq:field, sources:field, related:field,
  scope:z.enum(['SP','BR']).default('BR'), author:field, reviewer:field,
  primaryKeyword:field, semanticKeywords:field, date:z.string().max(30).default(''),
  seoTitle:field, description:field, canonical:z.string().regex(/^\/guia-veicular\/[a-z0-9-]+(?:\/[a-z0-9-]+)?$/).or(z.literal('')).default(''),
  image:z.string().regex(/^\/media\/brand\/[a-f0-9-]{36}\.(png|jpg|jpeg|webp)$/i).or(z.literal('')).default(''),
  editorialFormat:z.enum(['technical-tutorial','informational-guide','commercial-article','comparison','business-opportunity','illustrative-case','regional-guide']).default('informational-guide'),
  sections:z.array(editorialBlock).max(20).default([]),
  ctaLabel:field, ctaPath:z.string().regex(/^\/[a-z0-9][a-z0-9/-]*(?:\?[a-z0-9=&_%.-]+)?$/i).or(z.literal('')).default(''),
  simulator:z.enum(['none','partner','representative']).default('none'),
  indexable:z.boolean().default(true),
  service:z.enum(['ENGINE_REGISTRATION','LOWERED_SUSPENSION','OTHER_MODIFICATIONS','VEHICLE_TRANSFER','CONSULTATIONS','CATALOG']).default('CATALOG')
})
export const lines = value => value.split(/\r?\n/).map(v=>v.trim()).filter(Boolean)
export const questions = entry => lines(entry.faq).map(line=>{
  const end=line.indexOf('?')+1
  return {name:line.slice(0,end),text:line.slice(end).trim()}
})
export const sources = entry => lines(entry.sources).map(line=>{
  const [name,url]=line.split('|').map(s=>s.trim())
  return {name,url}
})
export const entryPath = entry => '/guia-veicular/'+(entry.kind==='article'?entry.category+'/':'')+entry.slug
const seoText = value => String(value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
export function seoSuggestions(entry) {
  const title = seoText(entry?.title)
  const answer = seoText(entry?.answer || entry?.body)
  return {
    seoTitle: title ? `${title} | Guia veicular`.slice(0, 60) : '',
    description: answer ? answer.slice(0, 157).replace(/[.,;:!?\s]+$/, '') + ' Saiba quais documentos, etapas e cuidados considerar.' : ''
  }
}
export function applySeoDefaults(entry) {
  const suggestions = seoSuggestions(entry)
  return { ...entry, seoTitle: String(entry?.seoTitle || '').trim() || suggestions.seoTitle, description: String(entry?.description || '').trim() || suggestions.description }
}
// O acervo inicial foi preparado com autoria, referências e perguntas completas.
// Ele entra publicado na primeira instalação; edições posteriores continuam versionadas.
const expansion=Object.fromEntries(motorExpansion.slice(0,20).map((value,index)=>[`motor-expansion-${String(index+1).padStart(2,'0')}`,{...value,author:value.author||'Equipe editorial Despachante.Autos',reviewer:value.reviewer||'Revisão técnica oficial'}]))
const transfer=Object.fromEntries(transferExpansion.map((value,index)=>[`transfer-expansion-${String(index+1).padStart(2,'0')}`,{...value,author:value.author||'Equipe editorial Despachante.Autos',reviewer:value.reviewer||'Revisão técnica oficial'}]))
const modifications=Object.fromEntries(modificationsExpansion.map((value,index)=>[`modifications-expansion-${String(index+1).padStart(2,'0')}`,{...value,author:value.author||'Equipe editorial Despachante.Autos',reviewer:value.reviewer||'Revisão técnica oficial'}]))
const licensing=Object.fromEntries(licensingExpansion.map((value,index)=>[`licensing-expansion-${String(index+1).padStart(2,'0')}`,{...value,author:value.author||'Equipe editorial Despachante.Autos',reviewer:value.reviewer||'Revisão técnica oficial'}]))
const dispatcher=Object.fromEntries(dispatcherExpansion.map((value,index)=>[`dispatcher-expansion-${String(index+1).padStart(2,'0')}`,{...value,author:value.author||'Equipe editorial Despachante.Autos',reviewer:value.reviewer||'Revisão técnica oficial'}]))
const businessEnhancements=Object.fromEntries(businessOverhaul.map(value=>[value.slug,value]))
const business=Object.fromEntries(businessExpansion.slice(0,21).map((value,index)=>{const enhancement=businessEnhancements[value.slug]||{};return [`business-expansion-${String(index+1).padStart(2,'0')}`,{...value,...enhancement,related:String(value.related||'').replace('como-oficinas-podem-ampliar-o-atendimento-documental','como-oferecer-servicos-de-documentacao-veicular-no-seu-comercio'),author:'Equipe editorial Despachante.Autos',reviewer:'Revisão editorial interna'}]}))
const base = Object.entries({...initial,...expansion,...transfer,...modifications,...licensing,...dispatcher,...business}).map(([id,value])=>({id,revision:0,operation:'publish',...applySeoDefaults(schema.parse(value))}))
const publicBase = base.filter(item=>item.operation==='publish')
const parse = row=>({...applySeoDefaults(schema.parse(JSON.parse(row.body))),id:row.entry_id,revision:row.revision,operation:row.operation,date:row.recorded_at})
export async function library(db=getDatabasePool(), admin=false) {
  if(!db) return admin?base:publicBase
  const entries=new Map((admin?base:publicBase).map(v=>[v.id,v]))
  let rows
  try {
    ;[rows]=await db.execute(`SELECT v.*, stats.views AS totalViews, stats.clicks AS totalClicks, stats.published
        FROM knowledge_versions v JOIN (
          SELECT entry_id,MAX(revision) AS latest,SUM(views) AS views,SUM(clicks) AS clicks,
          MIN(CASE WHEN operation='publish' THEN recorded_at END) AS published
          FROM knowledge_versions ${admin?'':"WHERE operation IN ('publish','withdraw')"} GROUP BY entry_id
        ) stats ON stats.entry_id=v.entry_id AND stats.latest=v.revision`)
  } catch (error) {
    if(!admin && error.code==='ER_NO_SUCH_TABLE') rows=[]
    else throw error
  }
  for(const row of rows){
    const entry=parse(row)
    if(!admin && entry.operation==='withdraw') entries.delete(entry.id)
    else entries.set(entry.id,{...entry,published:row.published,views:Number(row.totalViews),clicks:Number(row.totalClicks)})
  }
  return [...entries.values()]
}
function validate(entry,items,operation,live) {
  const previous=live.find(v=>v.id===entry.id)
  if(entry.kind==='category'&&entry.slug==='ir')return 'Este caminho é reservado para o acesso a serviços.'
  if(items.some(v=>v.id!==entry.id&&v.slug===entry.slug)) return 'Este slug já está em uso.'
  if(previous?.kind==='category' && (operation==='withdraw'||previous.slug!==entry.slug) && items.some(v=>v.category===previous.slug)) return 'Transfira os artigos antes de remover ou renomear a categoria.'
  if(operation==='withdraw'&&!previous) return 'Esta página não está publicada.'
  if(previous && (operation==='withdraw'||entryPath(previous)!==entryPath(entry)||!entry.indexable||entry.canonical) && live.some(v=>v.id!==entry.id&&v.canonical===entryPath(previous))) return 'Atualize as referências canônicas primeiro.'
  if(operation==='withdraw') return
  if(sources(entry).some(({name,url})=>{
    try {const u=new URL(url);const official=u.hostname.endsWith('.gov.br')||u.hostname.endsWith('.jus.br')||['detran.sp.gov.br','www.detran.sp.gov.br'].includes(u.hostname);return !name||u.protocol!=='https:'||!official||u.username||u.password}
    catch{return true}
  })) return 'Use referências no formato Nome | https://…gov.br/…'
  if(questions(entry).some(v=>!v.name||!v.text)) return 'Informe uma pergunta com ? e uma resposta por linha.'
  if(operation==='draft') return
  if(!entry.answer||!entry.faq||!entry.sources) return 'Preencha resposta, perguntas e referências.'
  if(entry.kind==='article'){
    if(!live.some(v=>v.kind==='category'&&v.slug===entry.category)) return 'Selecione uma categoria publicada.'
    if(!entry.body||!entry.requirements||!entry.documents||!entry.steps||!entry.blocks||!entry.author||!entry.reviewer) return 'Complete as seções, autoria e revisão.'
  }
  if(entry.canonical&&entry.canonical!==entryPath(entry)&&!live.some(v=>v.id!==entry.id&&entryPath(v)===entry.canonical&&v.indexable&&!v.canonical)) return 'Canonical deve apontar para uma página principal publicada.'

}
const reject = message=>({message})
export async function saveVersion(input,userId){
  const result=z.object({id:slug.optional(),revision:z.number().int().nonnegative(),operation:z.enum(['draft','review','publish','withdraw']),entry:schema}).safeParse(input)
  if(!result.success) return reject('Confira o título, slug, imagem e campos de SEO.')
  const {id=randomUUID(),revision,operation}=result.data
  const entry=applySeoDefaults(result.data.entry)
  return withTransaction(async db=>{
    // Serialize slug reservations, category moves and publication across editors.
    const [migration]=await db.query("SELECT name FROM schema_migrations WHERE name='042_knowledge.sql' FOR UPDATE")
    if(!migration.length) throw new Error('KNOWLEDGE_SCHEMA_MISSING')
    const all=await library(db,true), live=await library(db)
    const old=all.find(v=>v.id===id)
    if((input.id&&!old)||(old?.revision??0)!==revision) return reject('Versão desatualizada. Reabra o conteúdo antes de salvar.')
    if(old&&old.kind!==entry.kind) return reject('Tipo de conteúdo incompatível.')
    if(operation==='publish' && old && !['draft','review','publish'].includes(old.operation)) return reject('O conteúdo não pode ser publicado a partir deste estado.')
    const issue=validate({...entry,id},[...all,...live],operation,live)
    if(issue) return reject(issue)
    await db.execute('INSERT INTO knowledge_versions (entry_id,revision,operation,body,editor_id) VALUES (?,?,?,?,?)',[id,revision+1,operation,JSON.stringify(entry),userId])
    return {id}
  })
}
export async function history(id){
  const [rows]=await getDatabasePool().execute('SELECT * FROM knowledge_versions WHERE entry_id=? ORDER BY revision DESC',[id])
  return rows.map(v=>({...parse(v),editor:v.editor_id}))
}
export async function count(entry,column){
  if(!entry.revision) return
  const name=column==='clicks'?'clicks':'views'
  await getDatabasePool().execute('UPDATE knowledge_versions SET '+name+'='+name+'+1 WHERE entry_id=? AND revision=?',[entry.id,entry.revision])
}
export const previewEntry = value=>{ const result=schema.safeParse(value); return result.success ? { ...result, data: applySeoDefaults(result.data) } : result }
