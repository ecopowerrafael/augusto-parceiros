/* global console, URL, document, innerWidth, process */
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { once } from 'node:events'
import express from 'express'
import assert from 'node:assert/strict'

const stats = {
  gross:9863250,own:6726500,result:4762980,ticket:102742,pending:1435000,fees:163520,
  taxes:2736750,thirdParty:400000,honoraria:1200000,commissions:600000,external:320000,refunds:125000,disputes:0,
  obligations:838000,free:713000,reserved:125000,withdrawn:962000,partnerCredits:940000,repCredits:475000,payments:96,missingFees:0,unclassified:0,
  approvals:3,review:14,inProgress:21,requests:4,unpaid:12,due:5,failures:1,
  partners:85,newPartners:9,agents:14,newAgents:2,direct:32,referred:51,conversion:60,contracted:108,completed:75,
  quotes:180,converted:108,paidQuotes:96,doneQuotes:75,
}
const rows = [38,60,49,72,59,81,64,95,78,98,85,105].map((v,i)=>({
  label:'2026-12-'+String(i+1).padStart(2,'0'),gross:v*11000,operating:v*5600-50000+(i%3)*40000,
  clients:i%6+4,partners:i%2,agents:i%6===0?1:0,contracts:Math.round(v/9),completed:Math.round(v/13),
}))
const ranked=labels=>labels.map((label,i)=>({label,contracts:19-2*i,revenue:2014000-285000*i,conversion:75-4*i,earnings:140000-i*25000}))
const data={period:{from:'2026-12-01',to:'2026-12-12'},environment:'TEST',stats,
  cash:rows,activity:rows,registrationsByTime:rows,methods:[{label:'PIX',revenue:6086000},{label:'CARD',revenue:3777250}],
  byService:[{label:'Cadastro de motor',revenue:5014000},{label:'Regularização de suspensão',revenue:3036500},{label:'Outras modificações',revenue:1812750}],
  origins:[{label:'DIRECT',contracts:50},{label:'PARTNER_QUOTE',contracts:41},{label:'AFFILIATE_REFERRAL',contracts:17}],
  rankings:{partner:ranked(['Oficina Central','Auto Center Sul','Oficina Horizonte']),representative:ranked(['Clara Lima','Diego Alves','Alice Santos'])}}
const responses={
  '/api/auth/me':{user:{id:'admin-local',name:'Marina Costa',email:'marina@example.org',role:'ADMINISTRATOR',status:'ACTIVE'}},
  '/api/runtime-config':{version:'0.18.3',allowIndexing:false},'/api/notifications':{items:[],unread:0},
  '/api/orders/admin/list':{stats:{operational:{IN_ANALYSIS:12,IN_PROCESSING:8}}},
  '/api/wallet/admin/withdrawals':{items:Array.from({length:4},()=>({status:'REQUESTED'}))},
}
const app=express()
app.use(express.static('dist'))
app.get('/admin',(_,res)=>res.sendFile('index.html',{root:'dist'}))
const browser=await chromium.launch(existsSync(chromium.executablePath())?{}:{channel:'chrome'})
const server=app.listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
try {
  for(const [width,height] of [[1440,900],[1920,1080],[390,844],[1024,768],[801,910]]){
    const page=await browser.newPage({viewport:{width,height},locale:'pt-BR',timezoneId:'America/Sao_Paulo',serviceWorkers:'block'})
    const errors=[],queries=[]
    let partial=false
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(6000)
    await page.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.origin!==origin||route.request().method()!=='GET')return route.abort()
      if(url.pathname==='/api/admin/bi'){
        queries.push(url.search)
        if(url.searchParams.has('detail'))return route.fulfill({json:{area:'orders',items:[{id:'local',label:'Pedido local · Cadastro de motor',cents:90000}],more:false}})
        if(url.searchParams.has('lookup'))return route.fulfill({json:{items:[{id:'MOTOR',label:'Cadastro de motor'}]}})
        if(partial){
          const unavailable=['free','gross','ticket','payments','conversion','cash','rankings.partner']
          return route.fulfill({json:{...data,unavailable,requestId:'01234567-89ab-4def-8123-0123456789ab',
            stats:{...stats,free:null,gross:null,ticket:null,payments:null,conversion:null},
            cash:null,rankings:{...data.rankings,partner:null}}})
        }
        return route.fulfill({json:data})
      }
      if(url.pathname.startsWith('/api/'))return route.fulfill({json:responses[url.pathname]||{}})
      return route.continue()
    })
    await page.goto(origin+'/admin')
    const mobile=width===390
    await page.locator(mobile?'.mobile-admin-dashboard':'.bi-kpis').waitFor()
    await page.evaluate(()=>document.fonts.ready)
    const root=mobile?'.mobile-admin-dashboard':'.admin-bi'
    const check=async()=>page.evaluate(selector=>{
      const scope=document.querySelector(selector)
      const issues=[]
      if(document.documentElement.scrollWidth>innerWidth)issues.push('horizontal')
      for(const el of scope.querySelectorAll('button,select,input,.bi-card,.bi-kpis,.bi-row,.bi-head,table,.bi-controls,.bi-legend')){
        const box=el.getBoundingClientRect()
        if(!box.width)continue
        if(box.right>innerWidth+1||box.left<0||el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)issues.push([el.className,el.innerText.slice(0,30),el.scrollWidth,el.clientWidth])
        if(el.matches('button:not(.bi-kpis button),input,select')&&box.height>55)issues.push(['height',el.innerText,box.height])
      }
      return issues
    },root)
    const shot=async(name,fullPage=false)=>!process.argv.includes('--check-only')&&page.screenshot({path:'docs/homologacao/0.18.3/'+name+'-'+width+'.png',fullPage})
    if([390,1440,1920].includes(width))await shot('admin')
    if(width===1440)await shot('completo',true)
    console.log(width,await check())
    assert.deepEqual(await check(),[])
    if(mobile)assert.equal(queries.length,0)
    else{
      await page.locator('.bi-kpis button').first().click()
      await page.getByText('Pedido local · Cadastro de motor').waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('button',{name:'Filtros'}).click()
      await page.getByPlaceholder('Todos',{exact:true}).first().click()
      await page.getByRole('button',{name:'Cadastro de motor',exact:true}).click()
      await page.locator('.bi-kpis').waitFor()
      assert.ok(queries.some(q=>q.includes('service=MOTOR')))
      assert.deepEqual(await check(),[])
      partial=true
      await page.getByRole('button',{name:'Atualizar',exact:true}).click()
      await page.getByText(/Alguns indicadores/).waitFor()
      const balance=page.getByRole('button',{name:/Saldo disponível/})
      assert.ok(await balance.isDisabled())
      assert.match(await balance.innerText(),/indisponível/i)
      assert.equal(await page.getByText(/Nenhum recebimento/).count(),0)
      assert.ok(await page.getByText('Ranking indisponível.').isVisible())
      assert.ok(await page.getByText('Clara Lima').isVisible())
      assert.deepEqual(await check(),[])
      if(width===1440)await shot('parcial',true)
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
} finally {server.close();await browser.close()}
