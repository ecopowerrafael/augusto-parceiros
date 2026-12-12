/* global console, URL, document, innerWidth, window, process */
import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import { once } from 'node:events'
import express from 'express'
import assert from 'node:assert/strict'

const app=express()
app.use(express.static('dist'))
app.get(/.*/,(_,res)=>res.sendFile('index.html',{root:'dist'}))
const server=app.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch(existsSync(chromium.executablePath())?{}:{channel:'chrome'})
const offline=process.argv.includes('--offline')
const screenshots='docs/homologacao/0.18.5'
if (!process.argv.includes('--check-only')) mkdirSync(screenshots,{recursive:true})
const user={id:'local',role:'CLIENT',name:'Pessoa Exemplo',email:'pessoa@example.org',status:'ACTIVE'}
try {
  for(const [width,height,mode] of [[1440,900,'desktop'],[390,844,'android'],[390,844,'pwa']]){
    const mobile=mode!=='desktop'
    const page=await browser.newPage({viewport:{width,height},locale:'pt-BR',serviceWorkers:'block',
      ...(mobile?{isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'}:{})})
    page.setDefaultTimeout(10000)
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    let enabled=true,scenario='new'
    const logins=[]
    if(mode==='pwa')await page.addInitScript(()=>{
      const media=window.matchMedia.bind(window)
      window.matchMedia=query=>query.includes('display-mode: standalone')?{matches:true,addEventListener(){},removeEventListener(){}}:media(query)
    })
    await page.route('**/*',route=>{
      const req=route.request(),url=new URL(req.url())
      if(url.origin!==base){
        if(!offline && ['accounts.google.com','www.gstatic.com','ssl.gstatic.com','fonts.gstatic.com','fonts.googleapis.com'].includes(url.hostname) && req.method()==='GET')return route.continue()
        if(offline&&url.pathname==='/gsi/client')return route.fulfill({contentType:'text/javascript',body:`
          window.google={accounts:{id:{initialize(options){this.options=options},renderButton(el,options){
            const button=document.createElement('button')
            button.type='button';button.textContent='Continuar com Google'
            button.style.cssText='width:100%;height:40px;background:white;border:1px solid #ccc;border-radius:20px'
            button.onclick=options.click_listener
            el.appendChild(button)
          }}}}`})
        return route.abort()
      }
      if(url.pathname==='/api/auth/google/challenge')return route.fulfill({json:enabled?{configured:true,clientId:'123456789-test.apps.googleusercontent.com',nonce:'x'.repeat(43)}:{configured:false}})
      if(url.pathname==='/api/auth/me')return route.fulfill({json:{user,authenticated:true}})
      if(url.pathname==='/api/auth/google/status')return route.fulfill({json:{linked:false,configured:true,hasPassword:true}})
      if(url.pathname==='/api/auth/google/login'){
        const data=req.postDataJSON()
        logins.push(data)
        if(scenario!=='returning' && !data.ticket)return route.fulfill({json:{status:'TERMS_REQUIRED',ticket:'test',external:scenario==='external'}})
        if(scenario==='external'&&!data.emailCode)return route.fulfill({json:{status:'EMAIL_REQUIRED',ticket:'code'}})
        return route.fulfill({json:{user,csrfToken:'local'}})
      }
      if(offline && ['/cliente','/cliente/orcamento/revisar/fixture'].includes(url.pathname))return route.fulfill({contentType:'text/html',body:'OK'})
      if(url.pathname.startsWith('/api/'))return route.fulfill({json:{}})
      return route.continue()
    })
    const check=async name=>{
      await page.evaluate(()=>document.fonts.ready)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' '+width)
      if(name&&!process.argv.includes('--check-only'))await page.screenshot({path:screenshots+'/'+name+'-'+mode+'.png'})
    }
    for(const [path,name] of [['login','login'],['cadastro-cliente','cadastro'],['cadastro-parceiro?representativeReferralCode=LEGACY',''],['cadastro-representante','']]){
      await page.goto(base+'/'+path)
      await page.locator(offline?'.gis-control button':'.gis-control iframe').waitFor({state:'attached'})
      if(!offline)await page.waitForTimeout(1000)
      assert.ok(await page.locator('.gis-control').evaluate(el=>el.offsetHeight>=38&&!!el.innerText.trim()||!!el.querySelector('iframe')?.offsetHeight))
      await check(name)
      if(offline){
        await page.locator('.gis-control button').click()
        await page.getByText(/Conclua na janela/).waitFor()
        await page.getByRole('button',{name:'Tentar novamente'}).click()
        await page.locator('.gis-control button').waitFor()
        scenario=path==='login'?'new':'external'
        await page.evaluate(()=>window.google.accounts.id.options.callback({credential:'synthetic'}))
        await page.locator('.gis-selected').waitFor()
        assert.equal(await page.locator('input[type=password]').count(),0)
        assert.equal(await page.locator('input[type=checkbox]:checked').count(),0)
        await check('')
        if(name){
          const consents=page.locator('form input[type=checkbox]')
          assert.equal(await consents.count(),2)
          await consents.first().check()
          await consents.last().check()
          await page.locator('.gis-enroll .auth-button').click()
          if(scenario==='external'){
            await page.getByLabel('Código de 8 dígitos').fill('12345678')
            await page.getByRole('button',{name:'Confirmar código'}).click()
          }
          await page.waitForURL(base+'/cliente')
          assert.deepEqual(logins.at(-1),{
            google:{credential:'synthetic',nonce:'x'.repeat(43)},ticket:'test',acceptTerms:true,privacyAcknowledgement:true,
            ...(scenario==='external'?{ticket:'code',emailCode:'12345678'}:{}),
          })
        }
      }
    }
    if(offline){
      scenario='returning'
      for (const pageName of ['login','cadastro-cliente']){
        await page.goto(base+'/'+pageName)
        await page.locator('.gis-control button').waitFor()
        await page.evaluate(()=>{
          window.sessionStorage.setItem('doc_motor_pending_budget_id','fixture')
          window.sessionStorage.setItem('doc_motor_pending_budget_token','local')
          window.google.accounts.id.options.callback({credential:'synthetic'})
        })
        await page.waitForURL(base+'/cliente/orcamento/revisar/fixture?claim=pending')
        assert.deepEqual(logins.at(-1),{google:{credential:'synthetic',nonce:'x'.repeat(43)}})
      }
    }
    enabled=false
    await page.goto(base+'/login')
    await page.locator('.auth-card input[type=password]').waitFor()
    await page.waitForLoadState('networkidle')
    assert.equal(await page.locator('.gis-access:visible').count(),0)
    assert.deepEqual(errors,[])
    console.log(mode,'OK',offline?'fixture':'GIS')
    await page.close()
  }
} finally {server.close();await browser.close()}
