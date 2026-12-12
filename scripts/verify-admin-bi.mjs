/* global console, process, fetch */
import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync, readFileSync, readdirSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { createServer } from 'node:net'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import mysql from 'mysql2/promise'
import express from 'express'
import { biPeriod, readBI, registerBI } from '../server/admin-bi.js'

// Dedicated, disposable process. Never read DATABASE_URL or use an existing instance.
const daemon = process.argv[2] || 'mysqld'
const maria = /^mariadbd(\.exe)?$/i.test(path.basename(daemon))
const probe = createServer().listen(0,'127.0.0.1')
await once(probe,'listening')
const port = probe.address().port
probe.close()
const dir = mkdtempSync(path.join(tmpdir(),'bi-check-'))
const args = ['--no-defaults','--datadir='+dir,'--skip-log-bin','--bind-address=127.0.0.1','--port='+port]
if (maria) {
  const installer = path.join(path.dirname(daemon), process.platform==='win32'?'mariadb-install-db.exe':'mariadb-install-db')
  execFileSync(installer,[...(process.platform==='win32'?[]:['--no-defaults','--auth-root-authentication-method=normal']),'--datadir='+dir],{windowsHide:true})
  args.push('--secure-file-priv='+dir)
} else {
  args.push('--secure-file-priv=NULL','--mysqlx=OFF')
  execFileSync(daemon,[...args,'--initialize-insecure'],{windowsHide:true})
}
const child = spawn(daemon,[...args,'--console'],{windowsHide:true,stdio:'inherit'})
let connection
let isolated = false
try {
  for (let i=0;i<80 && child.exitCode===null;i++) {
    try {
      connection=await mysql.createConnection({host:'127.0.0.1',port,user:'root',timezone:'Z',charset:'UTF8MB4_UNICODE_CI'})
      break
    } catch(error) { if (error.code!=='ECONNREFUSED') throw error }
    await wait(250)
  }
  assert.ok(connection)
  const [[local]]=await connection.query('SELECT @@datadir AS dir')
  assert.equal(path.normalize(realpathSync(local.dir)).replace(/[\\/]$/, ''),realpathSync(dir))
  isolated = true
  const sql = statement=>connection.query(statement)
  await sql('CREATE DATABASE sample CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci')
  await sql('USE sample')
  const tables={
    users:'id,role,name,status,created_at',partner_companies:'id,trade_name,legal_name,status,created_at',
    services:'code,name', referral_attributions:'client_user_id',representative_client_referrals:'client_user_id',
    budgets:'id,partner_company_id,service_code,service_name,commercial_number,commission_snapshot,issued_at',
    service_orders:'id,budget_id,partner_company_id,service_code,service_name,commercial_number,commission_snapshot,financial_snapshot,technical_snapshot,pricing_snapshot,operational_status,financial_status,total_cents,contracting_mode,created_at,updated_at',
    order_payments:'id,order_id,environment,method,status,amount_cents,currency,created_at,updated_at,external_order_id',
    payment_events:'order_id,environment,external_order_id,status,created_at',
    order_events:'order_id,event_type,metadata,created_at',order_external_settlements:'order_id,partner_company_id,status,amount_cents,declared_at',
    wallet_ledger:'order_id,entry_type,financial_environment,amount_cents,beneficiary_user_id,created_at',
    partner_wallet_balances:'id,partner_company_id,beneficiary_user_id,financial_environment,available_cents,reserved_cents',
    withdrawal_requests:'id,partner_company_id,beneficiary_user_id,financial_environment,amount_cents,status,paid_at,reviewed_at,updated_at',
    service_order_documents:'order_id,document_name,direction,status',service_order_document_requests:'order_id,document_name,status,due_at',
    notification_deliveries:'id,notification_id,status,channel,finished_at',notifications:'id,financial_environment,test_only,title',
  }
  if (maria) {
    // Only CREATE/ALTER statements for BI tables and FK dependencies. No migration DML.
    const required = new Set([...Object.keys(tables),'service_versions','notification_campaigns'])
    const created = new Set()
    for (const file of readdirSync('migrations').filter(name=>/^\d{3}_.*\.sql$/.test(name)&&Number(name.slice(0,3))<=40).sort()) {
      const source = readFileSync(path.join('migrations',file),'utf8')
      for (const [ddl,kind,table] of source.matchAll(/^(CREATE TABLE IF NOT EXISTS|ALTER TABLE) `?(\w+)`?\s[^;]*;/gm)) {
        if (!required.has(table)) continue
        await sql(ddl)
        if(kind.startsWith('CREATE')) created.add(table)
      }
    }
    assert.deepEqual(created,required)
    console.log('DDL',created.size,(await sql('SELECT VERSION() AS version,@@collation_connection AS collation_name'))[0])
  } else for (const [table,fields] of Object.entries(tables)) {
    const columns=fields.split(',').map(field=>field+' '+(field.endsWith('_at')?'DATETIME':field.endsWith('_cents')?'BIGINT':field.endsWith('snapshot')||field==='metadata'?'JSON':'VARCHAR(100)'))
    await sql(`CREATE TABLE ${table} (${columns.join(',')})`)
  }
  const period=biPeriod({period:'custom',from:'2026-12-01',to:'2026-12-31'})
  const read=async(query={},env='PRODUCTION')=>{
    const data=await readBI(connection,{sort:'revenue',page:1,search:'',...query},period,env)
    assert.equal(data.unavailable,undefined,'unexpected partial BI report')
    return data
  }
  assert.equal((await read()).stats.gross,0)
  const date='2026-12-01 03:00:00'
  const agent='12345678-1234-4234-8234-123456789012',company='12345678-1234-4234-8234-123456789013'
  const insert=async(table,...values)=>{
    const id=randomUUID()
    const extras={
      users:{email:id+'@example.org',password_hash:'unused'},
      services:{id:'svc',category:'Motor',slug:'motor'},
      partner_companies:{person_type:'PJ',responsible_name:'Local',email:'a@example.org',cpf_cnpj:'000',whatsapp:'000',segment:'Local'},
      representative_client_referrals:{id,representative_user_id:agent,referral_code:'REP',first_indication_at:date,last_indication_at:date,protected_until:date},
      budgets:{public_token_hash:id,service_id:'svc',service_version_id:'v',valid_until:date,technical_status:'OK',input_snapshot:'{}',result_snapshot:'{}',pricing_snapshot:'{}'},
      service_orders:{accepted_at:date},order_payments:{idempotency_key:id},payment_events:{id,event_type:'ORDER_UPDATED',external_event_id:id},
      order_events:{id},order_external_settlements:{id,idempotency_key:id},
      wallet_ledger:{id,idempotency_key:id,partner_company_id:values[4]?null:company,description:'Local'},
      withdrawal_requests:{pix_key:'local',beneficiary_name:'Local'},
      service_order_documents:{id,document_code:'CNH',content_type:'image/png',storage_key:id,file_size:1,sha256:id,uploaded_by:'u'},
      service_order_document_requests:{id,document_code:'CNH'},
      notifications:{user_id:'u',event_key:id,event_type:'LOCAL',category:'ACCOUNT',message:'Local',destination:'/'},
    }
    const row=Object.fromEntries(tables[table].split(',').map((key,i)=>[key,values[i]]))
    await connection.query('INSERT INTO '+table+' SET ?', {...(maria?extras[table]:{}),...row})
  }
  const snapshot=JSON.stringify({representative:{userId:agent,amountCents:7500},commissionCents:16000,origin:'PARTNER_QUOTE'})
  const pricing=JSON.stringify({items:[{charge_nature:'PUBLIC_FEE',total_cents:20000},{charge_nature:'THIRD_PARTY',total_cents:4000},{charge_nature:'HONORARY',total_cents:76000}]})
  await insert('services','MOTOR','Motor')
  if (maria) await sql("INSERT INTO service_versions (id,service_id,version_number) VALUES ('v','svc',1)")
  await insert('users',agent,'REPRESENTATIVE','Rita','ACTIVE',date)
  await insert('users','u','CLIENT','Ana','ACTIVE',date)
  await insert('representative_client_referrals','u')
  await insert('partner_companies',company,'Loja','Local','ACTIVE',date)
  for(const id of ['full','net','refunded','other','pending','quote']){
    await insert('budgets',id,company,'MOTOR','Motor',id,snapshot,date)
    if(id==='quote') continue
    const env=id==='other'?'TEST':'PRODUCTION'
    const net=id==='net'
    const total=net?84000:100000
    const financial=JSON.stringify({environment:env,externallyRetainedCents:net?16000:0,providerFeeCents:net?null:1200})
    await insert('service_orders',id,id,company,'MOTOR','Motor',id,snapshot,financial,pricing,pricing,id==='full'?'COMPLETED':'IN_ANALYSIS',
      id==='refunded'?'REFUNDED':id==='pending'?'PENDING':'PAID',total,net?'PARTNER_NET_PAYMENT':'CLIENT_CHECKOUT',date,date)
    if(id==='pending') continue
    await insert('order_payments',id,id,env,'PIX',id==='refunded'?'REFUNDED':'APPROVED',total,'BRL',date,net?'2027-01-01 03:00:00':date,id)
    if(net){
      await insert('payment_events',id,env,id,'APPROVED',date)
      await insert('payment_events',id,env,id,'APPROVED','2027-01-01 03:00:00')
      await insert('payment_events',id,'TEST',id,'APPROVED','2026-11-01 00:00:00')
    } else await insert('order_events',id,'PAYMENT_CONFIRMED',null,id==='refunded'?'2026-12-01 02:59:59':date)
  }
  await insert('order_events','refunded','PAYMENT_REFUNDED',null,date)
  await insert('order_events','full','PAYMENT_CONFIRMED',null,date)
  await insert('order_payments','z','full','TEST','PIX','REJECTED',100000,'BRL',date,date,'z')
  await insert('order_external_settlements','net',company,'EXTERNAL_SETTLED',16000,date)
  await insert('wallet_ledger','full','COMMISSION_CREDIT','PRODUCTION',16000,null,date)
  await insert('wallet_ledger','full','COMMISSION_CREDIT','PRODUCTION',7500,agent,date)
  await insert('wallet_ledger','full','COMMISSION_CREDIT','TEST',90000,null,date)
  await insert('partner_wallet_balances','a',company,null,'PRODUCTION',10000,3000)
  await insert('partner_wallet_balances','b',company,null,'TEST',90000,0)
  await insert('withdrawal_requests','w',company,null,'PRODUCTION',6000,'PAID',null,date,date)
  await insert('service_order_documents','net','CNH','CLIENT_TO_TEAM','RECEIVED')
  await insert('service_order_document_requests','net','CNH','PENDING',new Date(Date.now()+86400000))
  await insert('notifications','n','PRODUCTION',0,'Aviso')
  await insert('notification_deliveries','d','n','FAILED','EMAIL',date)
  const {stats,rankings,cash}=await read()
  const expected={gross:184000,own:136000,fees:1200,missingFees:1,thirdParty:8000,taxes:40000,result:103800,external:16000,commissions:15000,
    honoraria:16000,ticket:92000,obligations:10000,free:7000,reserved:3000,withdrawn:6000,refunds:100000,pending:100000,partnerCredits:16000,
    repCredits:7500,quotes:5,converted:4,conversion:80,completed:1,review:1,due:1,failures:1,referred:1}
  for(const [key,value] of Object.entries(expected)) assert.equal(stats[key],value,key)
  assert.equal(rankings.representative[0].earnings,7500)
  assert.equal(rankings.partner[0].earnings,32000)
  for(const sort of ['revenue','conversion','contracts','earnings']){
    const sorted=await read({sort})
    assert.equal(sorted.rankings.partner[0].conversion,80)
    assert.equal(sorted.rankings.representative[0].conversion,80)
  }
  const app=express()
  registerBI(app,{
    databaseRequired:(req,res,next)=>{req.auth={user:{role:'ADMINISTRATOR',status:'ACTIVE'}};next()},
    activeAccount:(req,res,next)=>next(),asyncRoute:handler=>(req,res,next)=>handler(req,res).catch(next),
    environment:'PRODUCTION',transaction:async callback=>{
      await connection.beginTransaction()
      try{return await callback(connection)} finally {await connection.rollback()}
    },
  })
  const server=app.listen(0,'127.0.0.1')
  await once(server,'listening')
  try {
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/admin/bi?period=month&sort=revenue')
    const body=await response.json()
    assert.equal(response.status,200)
    assert.equal(body.unavailable,undefined)
    assert.ok(Array.isArray(body.rankings.partner)&&Array.isArray(body.rankings.representative))
    console.log('GET /api/admin/bi?period=month&sort=revenue',response.status)
  } finally {server.close()}
  assert.equal(cash[0].operating,stats.result)
  // Exercise a real statement failure inside a transaction, without changing the schema.
  await connection.beginTransaction()
  try {
    const partial=await readBI({
      execute:(statement,args)=>connection.execute(statement.replace('FROM partner_wallet_balances w','FROM absent_wallet w'),args),
    },{sort:'revenue'},period,'PRODUCTION')
    assert.deepEqual(partial.unavailable,['obligations','free','reserved'])
    assert.equal(partial.stats.free,null)
    assert.equal(partial.stats.reserved,null)
    assert.equal(partial.stats.gross,expected.gross)
    assert.deepEqual(partial.rankings,rankings)
    assert.ok(!JSON.stringify(partial).includes('absent_wallet'))
  } finally {await connection.rollback()}
  assert.equal((await read({},'TEST')).stats.gross,100000)
  assert.equal((await read({partner:company,representative:agent,mode:'PARTNER_NET_PAYMENT',service:'MOTOR'})).stats.gross,84000)
  assert.equal((await read({service:'OTHER'})).stats.gross,0)
  for(const lookup of ['service','partner','representative']) assert.equal((await read({lookup})).items.length,1)
  for(const detail of Object.keys(stats).filter(key=>!['conversion','ticket'].includes(key))){
    const {items}=await read({detail})
    assert.equal(items.reduce((acc,row)=>acc+(row.cents??1),0),stats[detail],detail)
  }
  await sql("UPDATE service_orders SET financial_status='CHARGEBACK' WHERE id='net'")
  await insert('order_events','net','PAYMENT_CHARGEBACK',null,date)
  const reversed=await read()
  assert.equal(reversed.stats.disputes,84000)
  assert.equal(reversed.stats.external,0)
  assert.equal(reversed.rankings.partner[0].earnings,16000)
  await sql("UPDATE service_orders SET technical_snapshot='{}', pricing_snapshot='{}' WHERE id='full'")
  const incomplete=await read()
  assert.equal(incomplete.stats.unclassified,1)
  assert.equal(incomplete.stats.result,null)
  await sql("UPDATE service_orders SET technical_snapshot='null', pricing_snapshot='{\"items\":[{\"total_cents\":null}]}', financial_snapshot=NULL, commission_snapshot=NULL WHERE id='full'")
  const legacy=await read()
  assert.equal(legacy.stats.gross,184000)
  assert.equal(legacy.stats.result,null)
  assert.equal(legacy.stats.fees,null)
  console.log('BI OK',stats)
} finally {
  if (isolated) await connection.query('SHUTDOWN')
  await connection?.end()
  if (isolated && child.exitCode===null) await Promise.race([once(child,'exit'),wait(5000,undefined,{ref:false})])
  if(child.exitCode===null){const exited=once(child,'exit');child.kill();await exited}
  try { rmSync(dir,{recursive:true,force:true,maxRetries:6}) }
  catch (error) { console.warn('Temporary directory cleanup',error.code) }
}
