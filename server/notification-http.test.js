/* global fetch */
import express from 'express'
import { createHash } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
const { execute } = vi.hoisted(() => ({ execute: vi.fn() }))
vi.mock('./database.js', () => ({ getDatabasePool: () => ({ execute }), withTransaction: (callback) => callback({ execute }) }))
import { loadSession } from './auth.js'
import { createNotificationRouter } from './notification-routes.js'

const hash = (value) => createHash('sha256').update(value).digest('hex')
describe('notificações HTTP com autenticação e CSRF canônicos', () => {
  let server
  let base
  const requests = []
  beforeAll(async () => {
    execute.mockImplementation(async (sql, params) => {
      requests.push([sql, params])
      if (sql.includes('FROM sessions s JOIN users')) {
        const role = params[0] === hash('admin-token') ? 'ADMINISTRATOR' : params[0] === hash('client-token') ? 'CLIENT' : null
        return [role ? [{id:role === 'CLIENT' ? 'client-id' : 'admin-id',session_id:'session',csrf_token_hash:hash('csrf'),role,status:'ACTIVE',name:'Ana',email:'ana@example.test'}] : []]
      }
      if (sql.includes('SELECT ns.started_at')) return [[{started_at:new Date(),automatic_channels:{}}]]
      if (sql.includes('SELECT attempts')) return [[{attempts:1}]]
      if (sql.includes('COUNT(*) AS unread')) return [[{unread:0}]]
      if (sql.startsWith('UPDATE notifications')) return [{affectedRows:0}]
      return [[]]
    })
    const app = express()
    app.use(express.json())
    app.use(async (request,_response,next) => { request.auth=await loadSession(request);next() })
    app.use(createNotificationRouter({databaseRequired:(_req,_res,next)=>next()}))
    app.use((error,_request,response,next)=>{ if (response.headersSent) return next(error); response.status(500).json({error:error.code || error.message}) })
    server=await new Promise((resolve)=>{const instance=app.listen(0,'127.0.0.1',()=>resolve(instance))})
    base='http://127.0.0.1:'+server.address().port
  })
  afterAll(async()=>{ await new Promise((resolve)=>server.close(resolve)) })
  const call = (path, token, method='GET', data, csrf) => fetch(base+path,{method,headers:{
    ...(token ? {Cookie:'doc_motor_session='+token}:{}),
    Origin:base,'Content-Type':'application/json',...(csrf ? {'X-CSRF-Token':csrf}:{}),
  },...(data ? {body:JSON.stringify(data)}:{})})
  it('recusa visitante anônimo e cliente no módulo administrativo',async()=>{
    expect((await call('/api/notifications')).status).toBe(401)
    expect((await call('/api/admin/notifications/campaigns','client-token')).status).toBe(403)
  })
  it('consulta exclusivamente notificações da sessão autenticada',async()=>{
    requests.length=0
    const response=await call('/api/notifications?userId=other','client-token')
    expect(response.status).toBe(200)
    const scoped=requests.filter(([sql])=>sql.includes('FROM notifications'))
    expect(scoped.length).toBeGreaterThan(0)
    expect(scoped.every(([,params])=>params[0]==='client-id')).toBe(true)
  })
  it('recusa mutação sem CSRF e impede marcar notificação alheia',async()=>{
    const id='de894cd5-7d76-4e12-8491-f0402bbbaf79'
    expect((await call('/api/notifications/read','client-token','PATCH',{id})).status).toBe(403)
    requests.length=0
    const response=await call('/api/notifications/read','client-token','PATCH',{id},'csrf')
    expect(response.status).toBe(200)
    const update=requests.find(([sql])=>sql.startsWith('UPDATE notifications'))
    expect(update[1]).toEqual(['client-id',id])
    expect(update[0]).toContain('user_id=?')
  })
  it('rejeita campanha com destino externo ou sem confirmação',async()=>{
    const body={audience:'CLIENT',category:'ACCOUNT',channels:['EMAIL'],title:'Teste',message:'Mensagem',destination:'https://evil.test'}
    expect((await call('/api/admin/notifications/preview','admin-token','POST',body,'csrf')).status).toBe(400)
    expect((await call('/api/admin/notifications/campaigns','admin-token','POST',{...body,destination:'/'},'csrf')).status).toBe(400)
  })
  it('rejeita subscription para servidor arbitrário mesmo com sessão e CSRF',async()=>{
    const response=await call('/api/notifications/device','client-token','PUT',{endpoint:'https://127.0.0.1/a',keys:{p256dh:'A'.repeat(87),auth:'A'.repeat(22)}},'csrf')
    expect(response.status).toBe(400)
  })
})
