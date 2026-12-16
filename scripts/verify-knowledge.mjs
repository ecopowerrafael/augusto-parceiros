/* global process, fetch, console, document, innerWidth, getComputedStyle */
import { withDisposableDatabase } from './disposable-database.mjs'
import assert from 'node:assert/strict'
import { readFile, mkdir } from 'node:fs/promises'
import { once } from 'node:events'
import { chromium } from 'playwright'

await withDisposableDatabase(async({connection:db,port})=>{
  const sql=async q=>(await db.query(q))[0]
  console.log(await sql('SELECT VERSION()'))
  const name='u891593158_despachante'
  await sql('CREATE DATABASE '+name+' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci')
  await sql('USE '+name)
  await sql('CREATE TABLE schema_migrations(name VARCHAR(255) PRIMARY KEY,applied_at DATETIME DEFAULT CURRENT_TIMESTAMP)')
  await sql('CREATE TABLE users(id CHAR(36),role VARCHAR(40),status VARCHAR(16),name TEXT,email TEXT,cpf TEXT,whatsapp TEXT)')
  for(const suffix of ['_precheck','','','_verify']){
    const script=await readFile('database/hostinger/despachante-autos/042_knowledge'+suffix+'.sql','utf8')
    let result
    for(const statement of script.replace(/^--.*$/gm,'').split(';').filter(s=>s.trim()))result=await sql(statement)
    if(suffix==='_verify')assert.equal(result[0].result,'MIGRATION_042_OK')
  }
  Object.assign(process.env,{DATABASE_URL:'mysql://root@127.0.0.1:'+port+'/'+name,PUBLIC_APP_URL:'https://despachante.autos',APP_ENV:'production',ALLOW_INDEXING:'true',NOTIFICATIONS_LIVE_DELIVERY:'false'})
  const {default:app}=await import('../server/app.js')
  const {hashToken}=await import('../server/auth.js')
  const {closeDatabasePool}=await import('../server/database.js')
  await sql("CREATE TABLE brand_configurations AS SELECT 'PUBLISHED' status,1 version_no,JSON_OBJECT('siteName','Despachante.Autos','shortName','Despachante.Autos','seo',JSON_OBJECT('shareTitle','Compartilhamento geral')) config_json")
  await sql("INSERT INTO users VALUES ('a','ADMINISTRATOR','ACTIVE','Editor','local@example.org',NULL,NULL),('b','CLIENT','ACTIVE','Cliente','local2@example.org',NULL,NULL)")
  await sql("CREATE TABLE sessions(id CHAR(36),user_id CHAR(36),csrf_token_hash TEXT,token_hash TEXT,revoked_at DATETIME,expires_at DATETIME)")
  for(const id of ['a','b'])await db.execute('INSERT INTO sessions VALUES (?,?,?,?,NULL,UTC_TIMESTAMP()+INTERVAL 1 HOUR)',[id,id,hashToken('local'),hashToken(id)])
  await sql("CREATE TABLE services AS SELECT 1 id,'ENGINE_REGISTRATION' code,'Cadastro de motor' name,'motor' slug,'' short_description,'' detailed_description,'' category,'' service_type,1 display_order,1 is_active,1 available_to_client")
  await sql("CREATE TABLE service_versions AS SELECT 1 id,1 service_id,1 version_number,'PUBLISHED' status")
  await sql("CREATE TABLE billing_items(id INT,code TEXT,default_amount_cents INT DEFAULT 100,amount_status TEXT,charge_nature TEXT,payment_mode TEXT,valid_from DATE,valid_until DATE,status VARCHAR(12) DEFAULT 'ACTIVE')")
  await sql("INSERT INTO billing_items(id,code) VALUES (1,'SERVICE_FEE'),(2,'TRANSFER_FEE'),(3,'ENGINE_REGISTRATION')")
  await sql("CREATE TABLE service_billing_items AS SELECT id billing_item_id,1 service_version_id,NULL amount_override_cents,1 include_in_total,1 visible_to_client FROM billing_items")
  const server=app.listen(0,'127.0.0.1')
  await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port
  const admin='/api/admin/knowledge'
  const headers={Cookie:'doc_motor_session=a','Content-Type':'application/json','X-CSRF-Token':'local'}
  const get=path=>fetch(origin+path,{redirect:'manual'})
  const text=async path=>{const res=await get(path);assert.equal(res.status,200,path);return res.text()}
  const catalog=async()=> (await fetch(origin+admin,{headers})).json()
  const post=(data,path=admin,h=headers)=>fetch(origin+path,{method:'POST',body:JSON.stringify(data),headers:h})
  let browser
  try{
    assert.equal((await get(admin)).status,401)
    assert.equal((await fetch(origin+admin,{headers:{Cookie:'doc_motor_session=b'}})).status,403)
    assert.equal((await post({},admin,{...headers,'X-CSRF-Token':'bad'})).status,403)
    const {entries}=await catalog()
    const drafts=entries.filter(e=>e.kind==='article')
    assert.equal(drafts.length,30)
    assert.equal(new Set(drafts.flatMap(v=>v.faq.split('\n'))).size,150)
    const entry={...drafts[0],author:'Autoria de teste',reviewer:'Revisão local'}
    const path='/guia-veicular/'+entry.category+'/'+entry.slug
    const action=(operation,revision,patch={})=>post({id:entry.id,operation,revision,entry:{...entry,...patch}})
    assert.equal((await get(path)).status,404)
    assert.ok(!(await text('/sitemap.xml')).includes(entry.slug))
    assert.equal((await action('publish',0)).status,422)
    assert.equal((await action('review',0,{sources:'x | https://example.org/'})).status,422)
    assert.equal((await action('review',0)).status,200)
    assert.equal((await action('publish',1,{title:'Texto trocado'})).status,422)
    assert.deepEqual((await Promise.all([action('publish',1),action('publish',1)])).map(r=>r.status).sort(),[200,422])
    assert.equal((await action('draft',2,{title:'Teste de edição privada'})).status,200)
    const html=await text(path)
    assert.ok(html.includes('property="og:title" content="'+entry.title+' | Despachante.Autos"'))
    assert.ok(html.includes(entry.title)&&!html.includes('Teste de edição privada'))
    assert.ok(html.includes('https://despachante.autos'+path)&&html.includes('og:title')&&html.includes('index, follow'))
    const graph=JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1])['@graph']
    assert.deepEqual(graph.map(n=>n['@type']),['Organization','BreadcrumbList','Article','FAQPage'])
    assert.ok((await text('/perguntas-frequentes')).includes('FAQPage'))
    assert.ok((await text('/sitemap.xml')).includes(path))
    assert.ok((await text('/guia-veicular?q=troca')).includes(entry.title))
    assert.ok((await text('/guia-veicular?q=%3Cscript%3E')).includes('&lt;script&gt;'))
    assert.equal((await get('/admin/conteudo-seo')).headers.get('x-robots-tag'),'noindex, nofollow')
    assert.equal((await get('/guia-veicular/ir/'+entry.id)).headers.get('location'),'/orcamento/cadastro-de-motor')
    const preview=await post(entry,admin+'/preview')
    assert.ok((await preview.json()).html.includes(entry.title))
    const out='docs/homologacao/0.19.0'
    await mkdir(out,{recursive:true})
    browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-dev-shm-usage']})
    async function capture(page,path){
      for(let i=0;i<4;i++){
        try{await page.screenshot({path});return}
        catch(error){if(i===3)throw error;await page.waitForTimeout(500)}
      }
    }
    for(const [width,height] of [[1440,900],[390,844]]){
      const page=await browser.newPage({javaScriptEnabled:false,viewport:{width,height}})
      await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
      for(const [key,address] of Object.entries({guia:'/guia-veicular',categoria:'/guia-veicular/'+entry.category,artigo:path,faq:'/perguntas-frequentes'})){
        await page.goto(origin+address)
        assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('header')).display),'flex')
        assert.equal(await page.locator('h1').count(),1)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        await capture(page,out+'/'+key+'-'+width+'.png')
      }
      await page.close()
      const panel=await browser.newPage({viewport:{width,height},serviceWorkers:'block'})
      await panel.context().addCookies([{name:'doc_motor_session',value:'a',url:origin}])
      await panel.route('**/*',r=>{
        const url=r.request().url()
        if(!url.startsWith(origin+'/'))return r.abort()
        if(url.startsWith(origin+'/api/notifications'))return r.fulfill({json:{items:[]}})
        return r.continue()
      })
      panel.on('response',response=>{if(response.status()>=400)console.log(response.status(),response.url())})
      panel.on('pageerror',e=>console.log(e.message))
      await panel.goto(origin+'/admin/conteudo-seo')
      await panel.locator('.knowledge-admin .krow').first().waitFor({timeout:8000})
      assert.ok(await panel.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await capture(panel,out+'/admin-'+width+'.png')
      await panel.locator('.knowledge-admin .krow').filter({hasText:'Teste de edição privada'}).click()
      await panel.getByRole('button',{name:'Prévia',exact:true}).click()
      await panel.locator('iframe[title="Prévia editorial"]').waitFor({timeout:12000}).catch(async error=>{console.log((await panel.locator('body').innerText()).slice(-600));throw error})
      assert.ok(await panel.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await capture(panel,out+'/editor-'+width+'.png')
      await panel.close()
    }
    const saved=(await catalog()).entries.find(e=>e.id===entry.id)
    assert.ok(saved.views>=3&&saved.clicks===1)
    await db.execute("UPDATE sessions SET csrf_token_hash=? WHERE id='a'",[hashToken('local')])
    assert.equal((await action('withdraw',3)).status,200)
    assert.equal((await get(path)).status,404)
    assert.ok(!(await text('/sitemap.xml')).includes(path))
    for(const draft of drafts.slice(1)){
      const sample={...draft,author:'Exemplo',reviewer:'Teste local'}
      for(const [revision,operation] of ['review','publish'].entries()){
        const result=await post({id:draft.id,operation,revision,entry:sample})
        assert.equal(result.status,200,draft.title+' '+await result.text())
      }
      const detail=await text('/guia-veicular/'+draft.category+'/'+draft.slug)
      assert.ok(detail.includes(draft.title)&&detail.includes('Fontes oficiais'))
    }
    console.log('OK 042, autenticação, concorrência, 30 artigos, publicação, busca, HTML, SEO, CTA, métricas, Chromium sem JS, retirada')
  }finally{await browser?.close();server.close();await closeDatabasePool()}
})
