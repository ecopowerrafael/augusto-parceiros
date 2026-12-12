/* global URL */
import { OAuth2Client } from 'google-auth-library'
import { randomBytes, randomInt } from 'node:crypto'
import { readPublishedBrandConfig } from './brand-config.js'
import { makeEmail, sendNotificationEmail } from './notification-transports.js'
import { z } from 'zod'
import { config } from './config.js'
import { getDatabasePool, withTransaction } from './database.js'
import { resolveIntegrationCredential, saveIntegrationCredential } from './integrations/credentials.js'
import {
  assertSameOrigin, consumeRateLimit, contactFields, createSession, googleRegistrationSchemas,
  hashToken, parseCookies, publicUser, requireAuth, requireCsrf, requireRole, validationError,
  verifyPassword, writeAuditWithExecutor,
} from './auth.js'

const integration = 'GOOGLE_CLIENT_ID'
const origin = new URL(config.publicBaseUrl).origin
const secure = origin.startsWith('https:')
const cookie = secure ? '__Host-gsi_challenge' : 'gsi_challenge'
const clientIdSchema = z.string().trim().max(255).regex(/^\d+-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i)
const tokenField = z.string().regex(/^[\w-]{43}$/)
const proof = z.object({ nonce: tokenField, credential: z.string().min(50).max(8192) }).strict()
const client = new OAuth2Client()
const idConfig = () => resolveIntegrationCredential(integration)
const fail = (code, status=400) => { throw Object.assign(new Error(code), { publicCode:code, status }) }
const requirePassword = z.string().min(1).max(128)
const contact = z.object(contactFields).strict().refine(fields => fields.cpf || fields.whatsapp)
const nonceKey = (browser, nonce, purpose, session) => hashToken([origin,browser,nonce,purpose,session || ''].join(':'))

// Never forward provider or SQL messages to the global debug middleware.
const safe = fn => async (req,res,next) => {
  res.set('Cache-Control','private, no-store')
  try { await fn(req,res,next) }
  catch (error) {
    if (error.publicCode) return res.status(error.status).json({error:error.publicCode})
    if (error.code==='ER_DUP_ENTRY') return res.status(409).json({error:'REGISTRATION_CONFLICT'})
    res.status(503).json({error:'ACCOUNT_SERVICE_UNAVAILABLE',requestId:req.requestId})
  }
}

export async function validateGoogleToken(credential, nonce, audience, verifier=client) {
  let payload
  try {
    const ticket = await verifier.verifyIdToken({idToken:credential,audience})
    payload = ticket.getPayload()
  } catch {
    // The library can include the JWT in errors.
    fail('GOOGLE_INVALID',401)
  }
  const result = z.object({
    sub:z.string().regex(/^[\x21-\x7e]{1,255}$/),
    iss:z.enum(['accounts.google.com','https://accounts.google.com']),
    aud:z.literal(audience), exp:z.number().int().gt(Date.now()/1000),
    nonce:z.literal(nonce), email_verified:z.literal(true),
    hd:z.string().trim().min(1).max(253).optional(),
    email:z.string().email().max(255), name:z.string().trim().max(180).optional(),
  }).safeParse(payload)
  if (!result.success) fail('GOOGLE_INVALID',401)
  const {sub, email, name, hd} = result.data
  return {sub, email:email.toLowerCase(), name, authoritative:/@gmail\.com$/i.test(email) || Boolean(hd)}
}

// A follow-up proof is bound to the original signed token, session and browser.
// Never store the token or e-mail code. The original login nonce stays consumed.
function continuationKey(req, purpose, ticket, code) {
  return nonceKey(parseCookies(req)[cookie], ticket, JSON.stringify([
    purpose, hashToken(req.body.google.credential), code,
  ]), req.auth?.sessionId)
}

async function authorize(req,purpose) {
  if (req.headers.origin!==origin || !req.is('application/json')) fail('ORIGIN_NOT_ALLOWED',403)
  if (!await consumeRateLimit('google-auth:'+req.ip,30,900)) fail('TOO_MANY_REQUESTS',429)
  const parsed = proof.safeParse(req.body?.google)
  const browser = parseCookies(req)[cookie]
  if (!parsed.success || !tokenField.safeParse(browser).success) fail('GOOGLE_EXPIRED',403)
  const {nonce,credential} = parsed.data
  const audience = await idConfig()
  if (!clientIdSchema.safeParse(audience).success) fail('GOOGLE_DISABLED',403)
  let key = nonceKey(browser,nonce,purpose,req.auth?.sessionId)
  if (req.body.ticket !== undefined) {
    if (purpose==='link' || !tokenField.safeParse(req.body.ticket).success) fail('GOOGLE_EXPIRED',403)
    const code = req.body.emailCode
    if (code !== undefined && !z.string().regex(/^\d{8}$/).safeParse(code).success) fail('GOOGLE_CODE_INVALID',403)
    key = continuationKey(req, purpose, req.body.ticket, code)
  }
  const [result] = await getDatabasePool().execute(
    'DELETE FROM google_auth_challenges WHERE challenge_hash=? AND expires_at>UTC_TIMESTAMP()', [key])
  if (result.affectedRows!==1) fail(req.body.emailCode ? 'GOOGLE_CODE_INVALID' : 'GOOGLE_EXPIRED',403)
  return validateGoogleToken(credential,nonce,audience)
}

export async function bindGoogle(db,id,sub) {
  await db.execute('INSERT INTO google_identities (user_id, google_sub) VALUES (?,?)',[id,sub])
  await writeAuditWithExecutor(db,id,'GOOGLE_LINKED','user',id)
}

async function continueRegistration(req, res, purpose, identity, needsCode) {
  const ticket = randomBytes(32).toString('base64url')
  const pool = getDatabasePool()
  let code
  if (needsCode) {
    if (!await consumeRateLimit('google-email:'+hashToken(identity.email),3,900)
      || !await consumeRateLimit('google-send:'+req.ip,5,900)) fail('TOO_MANY_REQUESTS',429)
    code = String(randomInt(10000000,100000000))
    const user = {email:identity.email,role:'CLIENT'}
    const email = makeEmail({user,brand:await readPublishedBrandConfig(),title:'Confirme seu e-mail',
      message:`Seu código para criar a conta é ${code}. Ele vale por até 5 minutos. Não compartilhe. Se não fez a solicitação, ignore esta mensagem.`})
    if (config.appEnv !== 'production') fail('GOOGLE_EMAIL_UNAVAILABLE',503)
    try { await sendNotificationEmail(pool,{user,email}) }
    catch { fail('GOOGLE_EMAIL_UNAVAILABLE',503) }
  }
  await pool.execute('INSERT INTO google_auth_challenges (challenge_hash,expires_at) VALUES (?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 5 MINUTE))',
    [continuationKey(req,purpose,ticket,code)])
  res.json({status:needsCode?'EMAIL_REQUIRED':'TERMS_REQUIRED',ticket,external:!identity.authoritative})
}

function checkAccess(row) {
  if (row.status==='ACTIVE' || (row.status==='PENDING' && ['PARTNER','REPRESENTATIVE'].includes(row.role))) return
  fail('INVALID_CREDENTIALS',401)
}

async function resolveAccount(db, identity) {
  const [[linked]] = await db.execute(
    `SELECT u.id,u.role,u.status,u.name,u.email,u.cpf,u.whatsapp FROM google_identities g
      JOIN users u ON u.id=g.user_id WHERE g.google_sub=? FOR UPDATE`,[identity.sub])
  if (linked) {
    checkAccess(linked)
    return linked
  }

  const [[row]] = await db.execute('SELECT id,role,status,name,email,cpf,whatsapp FROM users WHERE email=? FOR UPDATE',[identity.email])
  if (!row) return null
  checkAccess(row)
  // A database collation match alone is insufficient to prove ownership.
  if (row.email.toLowerCase() !== identity.email || !identity.authoritative ||
      !['CLIENT','PARTNER','REPRESENTATIVE'].includes(row.role)) fail('GOOGLE_CONFIRM_OWNERSHIP',401)
  const [[other]] = await db.execute('SELECT user_id FROM google_identities WHERE user_id=? FOR UPDATE',[row.id])
  if (other) fail('GOOGLE_LINK_CONFLICT',409)
  await bindGoogle(db,row.id,identity.sub)
  return row
}

// Independent challenges may race for the same unique email or sub. Re-read after rollback.
async function resolveTransaction(operation) {
  // Avoid locking gaps for absent identities before inserting. Unique constraints
  // serialize competing inserts and FOR UPDATE still protects existing accounts.
  const run = () => withTransaction(operation,{readCommitted:true})
  try { return await run() }
  catch (error) {
    if (!['ER_LOCK_DEADLOCK','ER_DUP_ENTRY'].includes(error.code)) throw error
    return run()
  }
}

export function registerGoogleAuth(app,{databaseRequired,activeAccount,attachVisitor,createClient}) {
  const account = [databaseRequired,requireAuth,activeAccount]
  const admin = [...account,requireRole('ADMINISTRATOR')]
  app.get('/api/admin/integrations/google',...admin,safe(async (_req,res)=>{
    res.json({clientId:await idConfig(),origin})
  }))
  app.put('/api/admin/integrations/google',...admin,requireCsrf,safe(async (req,res)=>{
    const parsed = z.object({clientId:clientIdSchema}).strict().safeParse(req.body)
    if (!parsed.success) fail('GOOGLE_CLIENT_INVALID')
    const actorUserId=req.auth.user.id
    await withTransaction(async pool=>{
      await saveIntegrationCredential(integration,parsed.data.clientId,{pool,actorUserId})
      await writeAuditWithExecutor(pool,actorUserId,'GOOGLE_CONFIGURED','integration',integration)
    })
    res.json({configured:true})
  }))

  app.get('/api/auth/google/status',databaseRequired,safe(async (req,res)=>{
    const configured=Boolean(await idConfig())
    if (!req.auth) return res.json({configured})
    const [[row]]=await getDatabasePool().execute(
      'SELECT u.password_hash IS NOT NULL AS hasPassword, g.user_id IS NOT NULL AS linked FROM users u LEFT JOIN google_identities g ON g.user_id=u.id WHERE u.id=?',[req.auth.user.id])
    res.json({configured,linked:Boolean(row.linked),hasPassword:Boolean(row.hasPassword)})
  }))

  app.post('/api/auth/google/challenge', databaseRequired, safe(async (req,res)=>{
    if (req.headers.origin!==origin || !req.is('application/json')) fail('ORIGIN_NOT_ALLOWED',403)
    const purpose=z.enum(['login','client','partner','representative','link']).safeParse(req.body?.purpose)
    if (!purpose.success || (purpose.data==='link' && !req.auth)) fail('GOOGLE_INVALID',403)
    const clientId=await idConfig()
    if (!clientIdSchema.safeParse(clientId).success) return res.json({configured:false})
    if (!await consumeRateLimit('google-nonce:'+req.ip,90,900)) fail('TOO_MANY_REQUESTS',429)
    const nonce=randomBytes(32).toString('base64url')
    const previous=tokenField.safeParse(parseCookies(req)[cookie])
    const browser=previous.success?previous.data:randomBytes(32).toString('base64url')
    const pool=getDatabasePool()
    await pool.execute('DELETE FROM google_auth_challenges WHERE expires_at<=UTC_TIMESTAMP() LIMIT 100')
    await pool.execute('INSERT INTO google_auth_challenges (challenge_hash, expires_at) VALUES (?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 10 MINUTE))',
      [nonceKey(browser,nonce,purpose.data,req.auth?.sessionId)])
    res.cookie(cookie,browser,{httpOnly:true,secure,sameSite:'strict',path:'/',maxAge:900000})
    res.json({configured:true,clientId,nonce})
  }))

  async function googleAccess(req,res,purpose) {
    const identity = await authorize(req,purpose)
    const accepted = req.body.acceptTerms === true && req.body.privacyAcknowledgement === true
    const confirmed = identity.authoritative || Boolean(req.body.ticket && req.body.emailCode)
    const result = await resolveTransaction(async db=>{
      const account = await resolveAccount(db,identity)
      if (account) {
        if (account.role==='CLIENT') await attachVisitor(db,req,account.id)
        await db.execute('UPDATE users SET last_login_at=UTC_TIMESTAMP() WHERE id=?',[account.id])
        return {user:publicUser(account)}
      }
      if (!accepted || !confirmed) return null
      const parsed = googleRegistrationSchemas.client.safeParse({
        name:identity.name,email:identity.email,acceptTerms:true,privacyAcknowledgement:true,
      })
      if (!parsed.success) fail('GOOGLE_NAME_REQUIRED')
      if (!await consumeRateLimit('register-client:'+req.ip,5,900,db)) fail('TOO_MANY_REQUESTS',429)
      const user = await createClient(db,req,parsed.data,identity)
      return {user,created:true}
    })
    if (!result) return continueRegistration(req,res,purpose,identity,accepted && !confirmed)
    const csrfToken = await createSession(result.user,req,res)
    res.status(result.created ? 201 : 200).json({user:result.user,csrfToken})
  }

  app.post('/api/auth/google/login',databaseRequired,safe((req,res)=>googleAccess(req,res,'login')))

  for (const action of ['link','unlink']) {
    app.post('/api/auth/google/'+action,...account,requireCsrf,safe(async (req,res)=>{
      const id=req.auth.user.id
      if (!await consumeRateLimit('google-change:'+id,8,900)) fail('TOO_MANY_REQUESTS',429)
      const identity=action==='link'?await authorize(req,'link'):null
      await withTransaction(async db=>{
        const [[user]]=await db.execute("SELECT password_hash,email FROM users WHERE id=? AND status='ACTIVE' FOR UPDATE",[id])
        if (!user?.password_hash) fail('GOOGLE_LAST_METHOD',409)
        if (!requirePassword.safeParse(req.body?.currentPassword).success || !await verifyPassword(req.body.currentPassword,user.password_hash)) fail('CURRENT_PASSWORD_INVALID',403)
        if (identity) {
          if (identity.email!==user.email.toLowerCase()) fail('GOOGLE_EMAIL_MISMATCH',409)
          await bindGoogle(db,id,identity.sub)
        } else {
          const [result]=await db.execute('DELETE FROM google_identities WHERE user_id=?',[id])
          if (result.affectedRows) await writeAuditWithExecutor(db,id,'GOOGLE_UNLINKED','user',id)
        }
      })
      res.json({linked:Boolean(identity)})
    }))
  }

  app.patch('/api/auth/contact',...account,requireCsrf,safe(async (req,res)=>{
    const parsed=contact.safeParse(req.body)
    if (!parsed.success) return res.status(400).json(validationError(parsed.error))
    const {cpf,whatsapp}=parsed.data
    const id=req.auth.user.id
    await withTransaction(async db=>{
      const [[user]]=await db.execute('SELECT cpf,role FROM users WHERE id=? FOR UPDATE',[id])
      if (cpf && (user.role!=='CLIENT'||(user.cpf && user.cpf!==cpf))) fail('PROFILE_CPF_LOCKED',409)
      await db.execute('UPDATE users SET cpf=COALESCE(cpf,?),whatsapp=COALESCE(?,whatsapp) WHERE id=?',[cpf??null,whatsapp??null,id])
      await writeAuditWithExecutor(db,id,'CONTACT_UPDATED','user',id,{fields:Object.keys(parsed.data)})
    })
    res.json({saved:true})
  }))

  // Purpose and schema come from fixed server routes. The payload never selects the role.
  return (purpose,passwordSchema)=>safe(async (req,res,next)=>{
    if (!assertSameOrigin(req)) fail('ORIGIN_NOT_ALLOWED',403)
    if (purpose==='client' && req.body?.google!==undefined) return googleAccess(req,res,purpose)
    const identity=req.body?.google!==undefined ? await authorize(req,purpose) : null
    const parsed=identity
      ? googleRegistrationSchemas[purpose].safeParse({...req.body,email:identity.email,name:identity.name,responsibleName:identity.name})
      : passwordSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json(validationError(parsed.error))
    if (identity && !identity.authoritative && !(req.body.ticket && req.body.emailCode)) {
      return continueRegistration(req,res,purpose,identity,true)
    }
    req.registration=parsed.data
    req.googleIdentity=identity
    next()
  })
}
