/* global fetch */
import express from 'express'
import { once } from 'node:events'
import { describe,it,expect,vi } from 'vitest'
import { biPeriod, registerBI } from './admin-bi.js'

describe('BI administrativo',()=>{
  it.each([
    ['today','2026-02-28','2026-03-01'],['yesterday','2026-02-27','2026-02-28'],
    ['7days','2026-02-22','2026-03-01'],['30days','2026-01-30','2026-03-01'],
    ['month','2026-02-01','2026-03-01'],['year','2026-01-01','2026-03-01'],
    ['previousMonth','2026-01-01','2026-02-01'],
  ])('intervalo semiaberto em São Paulo para %s',(period,start,end)=>{
    expect(biPeriod({period},new Date('2026-03-01T02:59:59Z'))).toMatchObject({start:start+' 03:00:00',end:end+' 03:00:00'})
  })

  it('protege a leitura, rejeita filtros inválidos e distingue erro de lista vazia',async()=>{
    const app=express()
    const execute=vi.fn(async()=>[[]])
    let user
    registerBI(app,{
      databaseRequired:(req,res,next)=>{if(user)req.auth={user};next()},
      activeAccount:(req,res,next)=>req.auth.user.status==='ACTIVE'?next():res.sendStatus(403),
      asyncRoute:handler=>(req,res,next)=>handler(req,res).catch(next),
      transaction:callback=>callback({execute}),environment:'PRODUCTION',
    })
    app.use((err,req,res,next)=>err?res.sendStatus(500):next())
    const server=app.listen(0,'127.0.0.1')
    await once(server,'listening')
    const get=(q='')=>fetch('http://127.0.0.1:'+server.address().port+'/api/admin/bi?'+q)
    try{
      expect((await get()).status).toBe(401)
      for(const role of ['PARTNER','REPRESENTATIVE','CLIENT','ADMINISTRATOR']){
        user={role,status:role==='ADMINISTRATOR'?'SUSPENDED':'ACTIVE'}
        expect((await get('lookup=partner')).status).toBe(403)
      }
      user={role:'ADMINISTRATOR',status:'ACTIVE'}
      for(const q of ['environment=TEST','period=custom&from=2026-01-02&to=2026-01-01','mode=unknown','detail=constructor','page=-1','sort=unexpected','partner=invalid']){
        expect((await get(q)).status).toBe(400)
      }
      expect(execute).not.toHaveBeenCalled()
      const result=await get('detail=pending&page=2&service=MOTOR&mode=CLIENT_CHECKOUT')
      expect(result.headers.get('Cache-Control')).toContain('no-store')
      expect(await result.json()).toEqual({area:'orders',items:[],more:false})
      expect(execute.mock.calls[0][0]).toContain('LIMIT 16 OFFSET 15')
      expect(execute.mock.calls[0][1].slice(2)).toEqual(['PRODUCTION','MOTOR',null,null,'CLIENT_CHECKOUT'])
      execute.mockResolvedValueOnce([Array.from({length:16},(_,id)=>({id,label:'Item',cents:'200'}))])
      const page=await (await get('detail=fees')).json()
      expect(page.more).toBe(true)
      expect(page.items).toHaveLength(15)
      expect(page.items[0].cents).toBe(200)
      execute.mockRejectedValueOnce(new Error('database unavailable'))
      expect((await get()).status).toBe(500)
    }finally{server.close()}
  })
})
