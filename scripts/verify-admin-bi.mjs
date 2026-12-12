/* global console, process */
import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { createServer } from 'node:net'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import mysql from 'mysql2/promise'
import { biPeriod, readBI } from '../server/admin-bi.js'

// Dedicated, disposable MySQL 8 process. Never read DATABASE_URL or use an existing instance.
const daemon = process.argv[2] || 'mysqld'
const probe = createServer().listen(0,'127.0.0.1')
await once(probe,'listening')
const port = probe.address().port
probe.close()
const dir = mkdtempSync(path.join(tmpdir(),'bi-check-'))
const args = ['--no-defaults','--datadir='+dir,'--secure-file-priv=NULL','--skip-log-bin','--mysqlx=OFF','--bind-address=127.0.0.1','--port='+port]
execFileSync(daemon,[...args,'--initialize-insecure'],{windowsHide:true})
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
  for (const [table,fields] of Object.entries(tables)) {
    const columns=fields.split(',').map(field=>field+' '+(field.endsWith('_at')?'DATETIME':field.endsWith('_cents')?'BIGINT':field.endsWith('snapshot')||field==='metadata'?'JSON':'VARCHAR(100)'))
    await sql(`CREATE TABLE ${table} (${columns.join(',')})`)
  }
  const period=biPeriod({period:'custom',from:'2026-12-01',to:'2026-12-31'})
  const read=(query={},env='PRODUCTION')=>readBI(connection,{sort:'revenue',page:1,search:'',...query},period,env)
  assert.equal((await read()).stats.gross,0)
  const insert=(table,...values)=>connection.query('INSERT INTO '+table+' VALUES (?)',[values])
  const date='2026-12-01 03:00:00'
  const agent='12345678-1234-4234-8234-123456789012',company='12345678-1234-4234-8234-123456789013'
  const snapshot=JSON.stringify({representative:{userId:agent,amountCents:7500},commissionCents:16000,origin:'PARTNER_QUOTE'})
  const pricing=JSON.stringify({items:[{charge_nature:'PUBLIC_FEE',total_cents:20000},{charge_nature:'THIRD_PARTY',total_cents:4000},{charge_nature:'HONORARY',total_cents:76000}]})
  await insert('services','MOTOR','Motor')
  await insert('users',agent,'REPRESENTATIVE','Rita','ACTIVE',date)
  await insert('users','u','CLIENT','Ana','ACTIVE',date)
  await insert('representative_client_referrals','u')
  await insert('partner_companies',company,'Loja',null,'ACTIVE',date)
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
  await sql("INSERT INTO service_order_document_requests VALUES ('net','CNH','PENDING',UTC_TIMESTAMP()+INTERVAL 1 DAY)")
  await insert('notifications','n','PRODUCTION',0,'Aviso')
  await insert('notification_deliveries','d','n','FAILED','EMAIL',date)
  const {stats,rankings,cash}=await read()
  const expected={gross:184000,own:136000,fees:1200,missingFees:1,thirdParty:8000,taxes:40000,result:103800,external:16000,commissions:15000,
    honoraria:16000,ticket:92000,obligations:10000,free:7000,reserved:3000,withdrawn:6000,refunds:100000,pending:100000,partnerCredits:16000,
    repCredits:7500,quotes:5,converted:4,conversion:80,completed:1,review:1,due:1,failures:1,referred:1}
  for(const [key,value] of Object.entries(expected)) assert.equal(stats[key],value,key)
  assert.equal(rankings.representative[0].earnings,7500)
  assert.equal(rankings.partner[0].earnings,32000)
  assert.equal(cash[0].operating,stats.result)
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
  console.log('BI OK',stats)
} finally {
  if (isolated) await connection.query('SHUTDOWN')
  await connection?.end()
  if (isolated && child.exitCode===null) await Promise.race([once(child,'exit'),wait(5000,undefined,{ref:false})])
  if(child.exitCode===null){const exited=once(child,'exit');child.kill();await exited}
  try { rmSync(dir,{recursive:true,force:true,maxRetries:6}) }
  catch (error) { console.warn('Temporary directory cleanup',error.code) }
}
