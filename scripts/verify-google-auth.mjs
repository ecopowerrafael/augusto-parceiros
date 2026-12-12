/* global process, Buffer, fetch, console */
import assert from 'node:assert/strict'
import { generateKeyPairSync, randomBytes, sign } from 'node:crypto'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { OAuth2Client } from 'google-auth-library'
import bcrypt from 'bcryptjs'
import nodemailer from 'nodemailer'
import { withDisposableDatabase } from './disposable-database.mjs'

const read=file=>readFileSync(file,'utf8')
const origin='https://localhost:4137'
const outbox=[]
nodemailer.createTransport=()=>({sendMail:async mail=>{
  outbox.push(mail)
  return {accepted:[mail.to]}
}})
const clientId='123456789-test.apps.googleusercontent.com'
const password='Local-'+randomBytes(15).toString('hex')
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048})
// Replace only Google's certificate download in this process. The SDK verifies the signed JWT.
OAuth2Client.prototype.getFederatedSignonCertsAsync=async()=>({certs:{test:publicKey.export({type:'spki',format:'pem'})}})
const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url')
function token(nonce,sub,claims={}){
  const iat=Math.floor(Date.now()/1000)
  const body=encode({alg:'RS256',kid:'test'})+'.'+encode({iat,exp:iat+300,iss:'https://accounts.google.com',
    aud:clientId,sub,nonce,email_verified:true,name:'Pessoa Exemplo',email:sub+'@example.org',...claims})
  return body+'.'+sign('RSA-SHA256',Buffer.from(body),privateKey).toString('base64url')
}

await withDisposableDatabase(async ({connection,port})=>{
  const sql=async(stmt,params=[])=>(await connection.query(stmt,params))[0]
  const script=async(file)=>{
    let result
    for(const stmt of read(file).replace(/^--.*$/gm,'').split(';').filter(s=>s.trim())) result=await sql(stmt)
    return result
  }
  const hash=await bcrypt.hash(password,10)
  for(const [brand,db] of [['docmotor','u891593158_doc'],['despachante-autos','u891593158_despachante']]){
    await sql('CREATE DATABASE '+db+' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci')
    await sql('USE '+db)
    await sql('CREATE TABLE schema_migrations (name VARCHAR(255) PRIMARY KEY, applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)')
    for(const migration of ['001_initial','015_integration_credentials','023_partner_referrals','033_commercial_representatives','039_representative_direct_referrals']){
      for(const [ddl,table] of read('migrations/'+migration+'.sql').matchAll(/^CREATE TABLE IF NOT EXISTS (\w+)[^;]+;/gm)){
        if(table!=='representative_service_commissions') await sql(ddl.replace(' PERSISTENT',' STORED'))
      }
    }
    await sql('ALTER TABLE representative_profiles ADD COLUMN public_referral_number BIGINT UNSIGNED NULL UNIQUE')
    await sql(read('migrations/004_partner_commissions.sql').match(/CREATE TABLE IF NOT EXISTS commission_settings [^;]+;/)[0])
    await sql('ALTER TABLE commission_settings ADD COLUMN representative_default_amount_cents BIGINT UNSIGNED NOT NULL DEFAULT 7500')
    await sql("INSERT INTO users (id,name,email,role,password_hash) VALUES ('old','Admin','old@example.org','ADMINISTRATOR',?)",[hash])
    if (!process.argv.includes('--verify-migration')) {
      // Only the consolidated table definitions, without running the migration.
      await sql('ALTER TABLE users MODIFY password_hash VARCHAR(255) NULL')
      for (const table of ['google_identities','google_auth_challenges']) {
        const ddl = read('database/install.sql').replaceAll('`u891593158_doc`.','')
          .split(';').find(statement=>statement.includes('CREATE TABLE IF NOT EXISTS `'+table+'`'))
        await sql(ddl)
      }
      console.log((await sql('SELECT VERSION() AS v'))[0].v,brand,'schema fixture')
      continue
    }
    const prefix='database/hostinger/'+brand+'/041_google_auth'
    for(let i=0;i<2;i++){
      await script(prefix+'_precheck.sql')
      await script(prefix+'.sql')
      assert.equal((await script(prefix+'_verify.sql'))[0].result,'MIGRATION_041_OK')
      assert.equal((await sql("SELECT password_hash FROM users WHERE id='old'"))[0].password_hash,hash)
    }
    console.log((await sql('SELECT VERSION() AS v'))[0].v,brand,'MIGRATION_041_OK x2')
  }
  process.env.DATABASE_URL='mysql://root@127.0.0.1:'+port+'/u891593158_despachante'
  process.env.PUBLIC_APP_URL=origin
  Object.assign(process.env,{APP_ENV:'production',SMTP_HOST:'localhost',SMTP_USER:'fixture',SMTP_PASSWORD:password,SMTP_FROM:'test@example.org'})
  process.env.NOTIFICATIONS_LIVE_DELIVERY='false'
  process.env.API_CREDENTIALS_ENCRYPTION_KEY=randomBytes(32).toString('hex')
  process.env.APP_DEBUG='false'
  const {default:app}=await import('../server/app.js')
  const {closeDatabasePool}=await import('../server/database.js')
  const server=app.listen(0,'127.0.0.1')
  await once(server,'listening')
  const base='http://127.0.0.1:'+server.address().port
  const browser=()=>{
    const jar=new Map()
    let csrf=''
    const cookie=()=>[...jar].map(pair=>pair.join('=')).join('; ')
    const request=async(path,body,status=200,method=body?'POST':'GET',extra={})=>{
      const res=await fetch(base+path,{method,redirect:'manual',headers:{origin,'Content-Type':'application/json',
        cookie:cookie(),'x-csrf-token':csrf,...extra},body:JSON.stringify(body)})
      for(const item of res.headers.getSetCookie())jar.set(...item.split(';')[0].split('='))
      const data=res.headers.get('content-type')?.includes('application/json')?await res.json():{html:await res.text(),location:res.headers.get('location')}
      if(Array.isArray(status)){
        assert.ok(status.includes(res.status),path+' '+res.status)
        return res.status
      }
      assert.equal(res.status,status,path+' '+(data.error||''))
      if(data.csrfToken) csrf=data.csrfToken
      return data
    }
    return Object.assign(request,{cookie})
  }
  const challenge='/api/auth/google/challenge',login='/api/auth/google/login',adminPath='/api/admin/integrations/google'
  const google=async(call,purpose,sub,claims)=>{
    const {nonce}=await call(challenge,{purpose})
    return {nonce,credential:token(nonce,sub,claims)}
  }
  const terms={acceptTerms:true,privacyAcknowledgement:true}
  const clientPath='/api/auth/register/client'
  try{
    const admin=browser()
    assert.equal((await admin(challenge,{purpose:'login'})).configured,false)
    await admin('/api/auth/login',{email:'old@example.org',password})
    await admin(adminPath,{clientId},403,'PUT',{'x-csrf-token':''})
    await admin(adminPath,{clientId},200,'PUT')
    assert.equal((await admin(adminPath)).clientId,clientId)
    assert.equal((await sql('SELECT * FROM u891593158_doc.integration_credentials')).length,0)
    assert.ok(!(await sql('SELECT encrypted_secret FROM integration_credentials'))[0].encrypted_secret.includes(clientId))
    const a=browser(),b=browser()
    assert.equal((await b(clientPath,{...terms,google:await google(b,'client','old',{hd:'example.org'})},401)).error,'GOOGLE_CONFIRM_OWNERSHIP')
    assert.equal((await sql("SELECT * FROM google_identities WHERE user_id='old'")).length,0)
    const local={...terms,email:'local@example.org',name:'Pessoa Local',password,passwordConfirmation:password}
    const localUser=(await a(clientPath,local,201)).user
    assert.equal(localUser.cpf,null)
    await a(adminPath,undefined,403)
    await a('/api/auth/google/link',{currentPassword:password,google:await google(a,'link','local')},403,'POST',{'x-csrf-token':'invalid'})
    await a('/api/auth/google/link',{currentPassword:'wrong',google:await google(a,'link','local')},403)
    await b(login,{google:await google(b,'login','local')},401)
    await a('/api/auth/google/link',{currentPassword:password,google:await google(a,'link','local')})
    const signed=await google(b,'login','local',{email:'renamed@example.org'})
    await browser()(login,{google:signed},403)
    const OK=await b(login,{google:signed})
    assert.equal(OK.user.id,localUser.id)
    await b(login,{google:signed},403)
    await a('/api/auth/google/unlink',{currentPassword:password})
    await b(login,{google:await google(b,'login','local')},401)
    await a('/api/auth/contact',{cpf:'52998224725',whatsapp:'11999998888'},200,'PATCH')
    await a('/api/auth/contact',{cpf:'11111111111'},400,'PATCH')
    const c=browser()
    await c(challenge,{purpose:'login'},403,'POST',{origin:'https://other.invalid'})
    for(const claims of [{iss:'invalid'},{aud:'other'},{email_verified:false},{nonce:'wrong'},{exp:1}]){
      await c(login,{google:await google(c,'login','old',claims)},401)
    }
    const bad=await google(c,'login','old')
    bad.credential=bad.credential.split('.').slice(0,2).join('.')+'.'+randomBytes(256).toString('base64url')
    await c(login,{google:bad},401)
    await sql("INSERT INTO users (id,name,email,role,password_hash) VALUES ('rep','Representante','rep@example.org','REPRESENTATIVE',?)",[hash])
    await sql("INSERT INTO representative_profiles (user_id,referral_code,public_referral_number) VALUES ('rep','LEGACY',1001)")
    const choice=await c('/rep1001')
    for(const kind of ['cliente','parceiro'])assert.ok(choice.html.includes('/rep1001/'+kind))
    assert.match((await c('/rep1001/cliente',undefined,302)).location,/LEGACY/)
    const payload={google:await google(c,'login','direct',{hd:'example.org'}),role:'ADMINISTRATOR',name:'Spoof',email:'old@example.org'}
    const consent=await c(login,payload)
    assert.equal(consent.status,'TERMS_REQUIRED')
    assert.equal(consent.csrfToken,undefined)
    assert.equal((await sql("SELECT COUNT(*) AS n FROM users WHERE email='direct@example.org'"))[0].n,0)
    const completion={...terms,...payload,ticket:consent.ticket}
    await browser()(login,completion,403)
    const direct=(await c(login,completion,201)).user
    await c(login,completion,403)
    assert.equal(direct.cpf,null)
    assert.equal(direct.whatsapp,null)
    assert.equal(direct.name,'Pessoa Exemplo')
    assert.equal(direct.role,'CLIENT')
    assert.equal(direct.email,'direct@example.org')
    assert.equal((await sql('SELECT client_user_id FROM representative_client_referrals'))[0].client_user_id,direct.id)
    await c('/api/auth/google/unlink',{currentPassword:password},409)
    await c('/api/auth/contact',{cpf:'52998224725'},409,'PATCH')
    await c('/api/auth/login',{email:direct.email,password},401)
    const d=browser()
    const destination=(await d('/rep1001/parceiro',undefined,302)).location
    assert.equal((await d(destination,undefined,302)).location,'/cadastro-parceiro?representativeReferralCode=LEGACY')
    const partner=(await d('/api/auth/register/partner',{...terms,google:await google(d,'partner','partner',{hd:'example.org'}),representativeReferralCode:'LEGACY',
      cpfCnpj:'04252011000110',legalName:'Exemplo LTDA',whatsapp:'11999999999',state:'SP',segment:'Desmanche'},201)).user
    assert.equal(partner.status,'PENDING')
    assert.equal((await d(login,{google:await google(d,'login','partner')})).user.status,'PENDING')
    await d('/api/auth/contact',{whatsapp:'11999998888'},403,'PATCH')
    assert.equal((await sql('SELECT representative_user_id FROM representative_partner_links WHERE partner_company_id=?',[partner.companyId]))[0].representative_user_id,'rep')
    await sql("UPDATE partner_companies SET status='ACTIVE' WHERE id=?",[partner.companyId])
    await sql("INSERT INTO partner_referrals (id,partner_company_id,referral_code) VALUES ('ref',?,'0101')",[partner.companyId])
    const e=browser()
    await e('/ref0101',undefined,302)
    const proof=await google(e,'client','referred',{email:'referred@gmail.com'})
    const same={...terms,google:proof}
    const results=await Promise.all([e(clientPath,same,[201,403]),e(clientPath,same,[201,403])])
    assert.deepEqual(results.sort(),[201,403])
    assert.equal((await sql("SELECT COUNT(*) AS n FROM google_identities WHERE google_sub='referred'"))[0].n,1)
    assert.equal((await sql("SELECT COUNT(*) AS n FROM referral_attributions WHERE client_user_id IS NOT NULL AND referral_code='0101'"))[0].n,1)
    const f=browser()
    await f('/ref0101',undefined,302)
    await f(login,{google:await google(f,'login','direct')})
    const {currentReferralAttribution,readReferralVisitor}=await import('../server/referrals.js')
    assert.equal(await currentReferralAttribution(connection,{clientUserId:direct.id,visitorId:readReferralVisitor({headers:{cookie:f.cookie()}})}),null)
    await f('/ref0101',undefined,302)
    assert.equal((await sql('SELECT * FROM referral_attributions WHERE client_user_id=?',[direct.id])).length,0)
    await sql("UPDATE users SET status='SUSPENDED' WHERE id=?",[direct.id])
    await f(login,{google:await google(f,'login','direct')},401)
    const g=browser()
    await g('/rep1001/cliente',undefined,302)
    const referred=await g(login,{google:await google(g,'login','referred')})
    assert.equal((await sql('SELECT * FROM representative_client_referrals WHERE client_user_id=?',[referred.user.id])).length,0)
    const rep=browser()
    const repData={...terms,google:await google(rep,'representative','newrep'),cpfCnpj:'11144477735',state:'SP',whatsapp:'11999998888'}
    const repCheck=await rep('/api/auth/register/representative',repData)
    assert.equal(repCheck.status,'EMAIL_REQUIRED')
    assert.equal((await sql("SELECT * FROM users WHERE email='newrep@example.org'")).length,0)
    const repEmail=outbox.shift()
    assert.equal(repEmail.to,'newrep@example.org')
    const repAccount=await rep('/api/auth/register/representative',{...repData,ticket:repCheck.ticket,emailCode:repEmail.text.match(/\b\d{8}\b/)[0]},201)
    assert.equal(repAccount.user.status,'PENDING')
    assert.equal(repAccount.user.role,'REPRESENTATIVE')
    await rep(adminPath,undefined,403)
    const owner=browser()
    const wrongPurpose=await google(owner,'client','old')
    await owner(login,{google:wrongPurpose},403)
    const restored=await owner('/api/auth/login',{email:'old@example.org',password})
    assert.equal(restored.user.id,'old')
    assert.equal((await sql("SELECT COUNT(*) AS n FROM users WHERE password_hash IS NULL AND cpf IS NULL AND role='CLIENT'"))[0].n,2)
    // An authoritative email can link only to a matching, non-administrative account.
    await sql("DELETE FROM rate_limit_events WHERE bucket_key LIKE 'google-auth:%'")
    const returning=browser()
    const matched=await returning(login,{google:await google(returning,'login','local',{hd:'example.org'})})
    assert.equal(matched.user.id,localUser.id)
    assert.equal(matched.user.name,'Pessoa Local')
    assert.equal(matched.user.cpf,'52998224725')
    const conflict=await returning(login,{google:await google(returning,'login','alt',{email:local.email,hd:'example.org'})},409)
    assert.equal(conflict.error,'GOOGLE_LINK_CONFLICT')
    assert.equal((await returning(login,{google:await google(returning,'login','local',{email:'old@example.org'})})).user.id,localUser.id)
    const adminSession=browser()
    await adminSession(login,{google:await google(adminSession,'login','old',{hd:'example.org'})},401)
    await admin('/api/auth/google/link',{currentPassword:password,google:await google(admin,'link','old')})
    assert.equal((await adminSession(login,{google:await google(adminSession,'login','old')})).user.id,'old')
    const pending=browser()
    await sql("INSERT INTO users (id,name,email,role,status,password_hash) VALUES ('pending','Empresa','pending@gmail.com','PARTNER','PENDING',?),('blocked','Cliente','blocked@gmail.com','CLIENT','DISABLED',?)",[hash,hash])
    const pendingResult=await pending(login,{google:await google(pending,'login','pending',{email:'pending@gmail.com'})})
    assert.equal(pendingResult.user.status,'PENDING')
    assert.equal(pendingResult.user.role,'PARTNER')
    await pending(login,{google:await google(pending,'login','blocked',{email:'blocked@gmail.com'})},401)
    assert.equal((await sql("SELECT * FROM google_identities WHERE user_id='blocked'")).length,0)

    const external=browser()
    const emailProof=await google(external,'login','guest')
    const start=await external(login,{google:emailProof,hd:'example.org'})
    assert.equal(start.external,true)
    const challengeBody={google:emailProof,ticket:start.ticket,...terms}
    const confirm=await external(login,challengeBody)
    assert.equal(confirm.status,'EMAIL_REQUIRED')
    assert.equal(outbox.length,1)
    assert.equal(outbox[0].to,'guest@example.org')
    const emailCode=outbox[0].text.match(/\b\d{8}\b/)[0]
    assert.ok(!JSON.stringify(confirm).includes(emailCode))
    const finish={...challengeBody,ticket:confirm.ticket}
    await external(login,{...finish,emailCode:'00000000'},403)
    assert.equal((await sql("SELECT * FROM users WHERE email='guest@example.org'")).length,0)
    assert.equal((await external(login,{...finish,emailCode},201)).user.role,'CLIENT')
    await external(login,{...finish,emailCode},403)

    // Keep rate limits enabled and reset only the local fixture counters between trials.
    for (let i=0;i<10;i++) {
      await sql("DELETE FROM rate_limit_events WHERE bucket_key LIKE 'google-auth:%' OR bucket_key LIKE 'register-client:%'")
      const sub='race'+i,email=sub+'@gmail.com'
      const requests=await Promise.all([browser(),browser()].map(async call=>{
        const signed=await google(call,'login',sub,{email})
        const {ticket}=await call(login,{google:signed})
        return ()=>call(login,{...terms,google:signed,ticket},[200,201])
      }))
      assert.deepEqual((await Promise.all(requests.map(submit=>submit()))).sort(),[200,201])
      assert.equal((await sql('SELECT COUNT(*) AS n FROM users WHERE email=?',[email]))[0].n,1)
      assert.equal((await sql('SELECT COUNT(*) AS n FROM google_identities WHERE google_sub=?',[sub]))[0].n,1)
      assert.equal((await sql("SELECT COUNT(*) AS n FROM audit_logs a JOIN google_identities g ON a.actor_user_id=g.user_id WHERE g.google_sub=? AND a.action='GOOGLE_LINKED'",[sub]))[0].n,1)
    }
    console.log('Concurrent registrations OK x10')
    // The second subject cannot replace the winning identity.
    const rivals=await Promise.all([browser(),browser()].map(async (call,i)=>{
      const signed=await google(call,'login','rival'+i,{email:'rival@gmail.com'})
      const {ticket}=await call(login,{google:signed})
      return ()=>call(login,{...terms,google:signed,ticket},[201,409])
    }))
    assert.deepEqual((await Promise.all(rivals.map(submit=>submit()))).sort(),[201,409])
    assert.equal((await sql("SELECT COUNT(*) AS n FROM google_identities g JOIN users u ON u.id=g.user_id WHERE u.email='rival@gmail.com'"))[0].n,1)

    // Force a failure after profile and identity insertion to verify transaction rollback.
    const cancelled=browser()
    const signedRollback=await google(cancelled,'login','rollback',{email:'rollback@gmail.com'})
    await sql("CREATE TRIGGER reject_test BEFORE INSERT ON audit_logs FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='local fixture'")
    await cancelled(login,{...terms,google:signedRollback},503)
    assert.equal((await sql("SELECT COUNT(*) AS n FROM users WHERE email='rollback@gmail.com'"))[0].n,0)
    assert.equal((await sql("SELECT COUNT(*) AS n FROM google_identities WHERE google_sub='rollback'"))[0].n,0)
    console.log('Google local HTTP OK')
  }finally{server.close();await closeDatabasePool()}
})
