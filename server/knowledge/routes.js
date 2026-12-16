/* global console */
import { Router } from 'express'
import { requireRole, requireCsrf } from '../auth.js'
import { readPublishedBrandConfig } from '../brand-config.js'
import { config } from '../config.js'
import { canonicalUrl } from '../public-seo.js'
import { clientVisibleService } from '../services.js'
import { count, entryPath, history, library, previewEntry, saveVersion } from './store.js'
import { root, faqPath, renderGuide, destinations } from './render.js'

const asyncHandler=fn=>(req,res,next)=>fn(req,res).catch(next)
const adminPath='/api/admin/knowledge'
async function offer(entry){
  const catalog={label:'Serviços disponíveis',destination:'/servicos'}
  if(!entry||entry.kind!=='article'||entry.service==='CATALOG')return catalog
  if(entry.service==='CONSULTATIONS')return {label:'Consultas veiculares',destination:destinations.CONSULTATIONS,service:true}
  const service=await clientVisibleService(entry.service)
  return service?{label:service.name,destination:destinations[entry.service],service:true}:catalog
}
function record(entry,metric){
  if(entry)void count(entry,metric).catch(error=>console.warn('knowledge_metric',error.code))
}
export function knowledgeRouter({databaseRequired,activeAccount,metadata}){
  const router=Router()
  const base=config.publicBaseUrl
  async function page(entries,path,query,preview=false){
    const brand=await readPublishedBrandConfig()
    const entry=entries.find(v=>entryPath(v)===path)
    const guide=renderGuide({brand,entries,path,query,base,preview,cta:await offer(entry)})
    const indexable=!preview&&config.allowIndexing&&!query&&entry?.indexable!==false&&guide.canonical===path
    const robots=indexable?'index, follow':'noindex, nofollow'
    const template='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/guia.css"><meta name="robots" content="'+robots+'"></head>'
    const head=await metadata(template,{path,guide},{...brand,socialImage:entry?.image||brand.socialImage})
    return {html:head+guide.html+'</html>',robots}
  }
  router.use(adminPath,databaseRequired,requireRole('ADMINISTRATOR'),activeAccount,(_req,res,next)=>{
    res.set('Cache-Control','private, no-store')
    next()
  })
  router.get(adminPath,asyncHandler(async(_req,res)=>{
    const entries=await library(undefined,true), published=await library()
    res.json({entries,live:published.map(v=>({id:v.id,path:entryPath(v)}))})
  }))
  router.get(adminPath+'/:id/history',asyncHandler(async(req,res)=>res.json({versions:await history(req.params.id)})))
  router.post(adminPath+'/preview',requireCsrf,asyncHandler(async(req,res)=>{
    const result=previewEntry(req.body)
    if(!result.success)return res.status(422).json({error:'INVALID_INPUT'})
    const {html}=await page([result.data,...await library()],entryPath(result.data),'',true)
    res.json({html})
  }))
  router.post(adminPath,requireCsrf,asyncHandler(async(req,res)=>{
    const result=await saveVersion(req.body,req.auth.user.id)
    res.status(result.message?422:200).json(result.message?{error:'INVALID_INPUT',details:result}:result)
  }))
  router.get(root+'/ir/:id',asyncHandler(async(req,res)=>{
    const entry=(await library()).find(v=>v.id===req.params.id&&v.kind==='article')
    res.set('X-Robots-Tag','noindex, nofollow').set('Cache-Control','no-store')
    if(!entry)return res.sendStatus(404)
    const {destination}=await offer(entry)
    if(req.method==='GET')record(entry,'clicks')
    res.redirect(302,destination)
  }))
  router.get([root,root+'/:category',root+'/:category/:slug',faqPath],asyncHandler(async(req,res)=>{
    const entries=await library()
    const path=req.path.replace(/\/+$/,'')
    const entry=entries.find(v=>entryPath(v)===path)
    res.set('Cache-Control','no-store').set('X-Robots-Tag','noindex, nofollow')
    if(!entry&&path!==root&&path!==faqPath)return res.status(404).type('html').send('<a href="/guia-veicular">Página não encontrada. Voltar ao guia</a>')
    if(req.path!==path)return res.redirect(301,canonicalUrl(base,path))
    const q=!entry&&typeof req.query.q==='string'?req.query.q.trim().slice(0,90):''
    const {html,robots}=await page(entries,path,q)
    if(req.method==='GET')record(entry,'views')
    res.set('X-Robots-Tag',robots).type('html').send(html)
  }))
  return router
}
