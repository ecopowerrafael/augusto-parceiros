import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateKeyPairSync } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { channelAllowed, internalDestination, simulatedTransport, validEmailTemplate, validPushEndpoint, validPushKeys } from './notification-policy.js'
import { classifyDeliveryFailure, isPublicPushAddress, makeEmail, readUnsubscribeToken, unsubscribeToken, vapidConfiguration } from './notification-transports.js'
import { claimDelivery, processDelivery, recoverDeliveries, retrySeconds } from './notification-worker.js'
import { enqueueNotification, projectEvent, scopeAllows } from './notification-store.js'
import { DEFAULT_BRAND_CONFIG } from './brand-config.js'
import { audienceQuery } from './notification-campaigns.js'
import { notificationCredentialStatus } from './notification-credentials.js'

describe('segurança, consentimento e isolamento das notificações', () => {
  it.each(['https://evil.test','//evil.test','/\\evil.test','/%2f%2fevil.test','/api/orders','/media/brand/a.png','/a%0d%0ab'])('rejeita destino %s', (path) => {
    expect(internalDestination(path, 'https://despachante.autos')).toBeNull()
  })
  it('preserva destino interno sem usar Host arbitrário', () => {
    expect(internalDestination('/cliente/minha-conta#notificacoes', 'https://despachante.autos')).toBe('/cliente/minha-conta#notificacoes')
  })
  it.each(['https://127.0.0.1/a','https://evil.test/a','https://fcm.googleapis.com.evil.test/a','http://fcm.googleapis.com/a','https://fcm.googleapis.com:444/a','https://user@fcm.googleapis.com/a','https://fcm.googleapis.com/'])('rejeita subscription %s', (endpoint) => expect(validPushEndpoint(endpoint)).toBe(false))
  it.each(['https://fcm.googleapis.com/fcm/send/abc','https://updates.push.services.mozilla.com/wpush/v2/abc','https://web.push.apple.com/abc'])('aceita provedor conhecido %s', (endpoint) => expect(validPushEndpoint(endpoint)).toBe(true))
  it('valida chave EC real e segredo de subscription', () => {
    const { publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
    const jwk = publicKey.export({ format: 'jwk' })
    const p256dh = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]).toString('base64url')
    expect(validPushKeys({ p256dh, auth: Buffer.alloc(16, 1).toString('base64url') })).toBe(true)
    expect(validPushKeys({ p256dh: 'A'.repeat(87), auth: 'A'.repeat(22) })).toBe(false)
  })
  it.each(['127.0.0.1','10.1.2.3','169.254.169.254','192.168.0.1','::1','::ffff:127.0.0.1','fe80::1','fc00::1'])('bloqueia DNS privado %s', (address) => expect(isPublicPushAddress(address)).toBe(false))
  it('só permite publicidade com autorização explícita por canal', () => {
    for (const channel of ['PUSH','EMAIL','INTERNAL']) expect(channelAllowed('PROMOTIONS', channel)).toBe(false)
    expect(channelAllowed('PROMOTIONS','EMAIL',{email_enabled:1})).toBe(true)
    expect(channelAllowed('ORDERS','EMAIL')).toBe(true)
    expect(channelAllowed('ORDERS','PUSH')).toBe(false)
    expect(channelAllowed('ORDERS','EMAIL',{email_enabled:0})).toBe(false)
  })
  it('usa simulação em TEST, staging, envio de teste e quando envio real está desativado', () => {
    const live = {appEnv:'production',enabled:true,environment:'PRODUCTION',testOnly:false}
    expect(simulatedTransport(live)).toBe(false)
    for (const change of [{appEnv:'staging'},{enabled:false},{environment:'TEST'},{testOnly:true}]) expect(simulatedTransport({...live,...change})).toBe(true)
  })
  it('reconhece VAPID completo sem exigir geração ou banco', async () => {
    vi.stubEnv('VAPID_SUBJECT', 'mailto:notificacoes@despachante.autos')
    vi.stubEnv('VAPID_PUBLIC_KEY', 'A'.repeat(87))
    vi.stubEnv('VAPID_PRIVATE_KEY', 'B'.repeat(43))
    vi.stubEnv('NOTIFICATIONS_UNSUBSCRIBE_SECRET', 'C'.repeat(32))
    await expect(notificationCredentialStatus(null)).resolves.toMatchObject({ configured: true, source: 'environment', unsubscribeConfigured: true, partial: false })
    vi.unstubAllEnvs()
  })
  it('não seleciona outro usuário em envio de teste', () => {
    expect(audienceQuery({testOnly:true,actorId:'admin',audience:'ALL',userIds:['other']})).toEqual({clause:'u.id = ?',params:['admin']})
  })
  it('valida templates e escapa todo conteúdo no HTML', () => {
    expect(validEmailTemplate('{{titulo}}','Olá {{nome}}, {{mensagem}}')).toBe(true)
    expect(validEmailTemplate('Teste\r\nBcc: outra pessoa','{{cpf}}')).toBe(false)
    const email = makeEmail({user:{name:'<Ana>',role:'CLIENT'},brand:{...DEFAULT_BRAND_CONFIG,siteName:'Despachante.Autos'},type:'PAYMENT_CONFIRMED',title:'Pagamento',message:'<script>x</script>',destination:'/cliente/minha-conta'})
    expect(email.html).toContain('&lt;script&gt;')
    expect(email.html).not.toContain('<script>')
    expect(email.html).toContain('Despachante.Autos')
    expect(email.text).toContain('<script>x</script>')
  })
  it('assina descadastro e recusa adulteração e segredo de outra instalação', () => {
    const secret = 'a'.repeat(40)
    const token = unsubscribeToken('user','PROMOTIONS',secret)
    expect(readUnsubscribeToken(token,secret)).toMatchObject({userId:'user',category:'PROMOTIONS'})
    expect(readUnsubscribeToken(token,'b'.repeat(40))).toBeNull()
    expect(readUnsubscribeToken(token + 'x',secret)).toBeNull()
    expect(unsubscribeToken('u','ORDERS','short')).toBeNull()
    expect(vapidConfiguration({})).toBeNull()
  })
  it('conserva timeouts inconclusivos e retenta somente falhas comprovadas', () => {
    expect(classifyDeliveryFailure('EMAIL',{code:'ETIMEDOUT'}).outcome).toBe('UNKNOWN')
    expect(classifyDeliveryFailure('PUSH',{statusCode:410})).toMatchObject({removeDevice:true,outcome:'FAILED'})
    expect(classifyDeliveryFailure('PUSH',{statusCode:429}).outcome).toBe('RETRY')
    expect(classifyDeliveryFailure('EMAIL',{responseCode:450}).outcome).toBe('RETRY')
    expect(retrySeconds(1)).toBe(30)
    expect(retrySeconds(10)).toBe(3600)
  })
})

describe('projeção, fila e permissões', () => {
  const execute = vi.fn()
  const connection = { execute }
  const transaction = (callback) => callback(connection)
  beforeEach(() => { execute.mockReset() })
  it('usa lock e lease distintos para cada reivindicação', async () => {
    execute.mockResolvedValueOnce([[{id:'job'}]]).mockResolvedValueOnce([{affectedRows:1}])
    const job = await claimDelivery(transaction)
    expect(job.id).toBe('job')
    expect(execute.mock.calls[0][0]).toContain('FOR UPDATE SKIP LOCKED')
    expect(execute.mock.calls[1][1][0]).toBe(job.lease)
  })
  it('recupera leases anteriores ao envio e registra resultado desconhecido após envio', async () => {
    execute.mockResolvedValue([{}])
    await recoverDeliveries(connection)
    expect(execute.mock.calls[0][0]).toContain("status='CLAIMED'")
    expect(execute.mock.calls[1][0]).toContain("status='UNKNOWN'")
    expect(execute.mock.calls[1][0]).toContain("status='SENDING'")
  })
  it('ignora evento já projetado antes de resolver destinatários', async () => {
    execute.mockResolvedValue([{affectedRows:0}])
    const recipients = vi.fn()
    await projectEvent({key:'event',type:'PAYMENT_CONFIRMED'},recipients,{},transaction)
    expect(recipients).not.toHaveBeenCalled()
    expect(execute).toHaveBeenCalledTimes(1)
  })
  it('não enfileira publicidade sem consentimento', async () => {
    execute.mockResolvedValue([[]])
    await enqueueNotification(connection,{key:'x',type:'MANUAL',category:'PROMOTIONS'}, {id:'u',status:'ACTIVE',role:'CLIENT',email:'test@example.test'}, ['EMAIL','INTERNAL','PUSH'])
    expect(execute.mock.calls.every(([sql])=>sql.startsWith('SELECT'))).toBe(true)
  })
  it('não permite documento de outro destinatário nem empresa alheia', async () => {
    execute.mockResolvedValueOnce([[{order_id:'o',recipient_user_id:'another'}]]).mockResolvedValueOnce([[{client_user_id:'u',contracting_mode:'CLIENT_CHECKOUT'}]])
    expect(await scopeAllows(connection,{id:'u',role:'CLIENT',status:'ACTIVE'},'DOCUMENT','d')).toBe(false)
    execute.mockResolvedValueOnce([[]])
    expect(await scopeAllows(connection,{id:'p',role:'PARTNER',status:'ACTIVE'},'COMPANY','foreign')).toBe(false)
  })
  it('simula transporte sem chamar SMTP ou Push e grava tentativa', async () => {
    const job = {id:'notice',delivery_id:'delivery',user_id:'u',role:'CLIENT',name:'Ana',email:'ana@example.test',account_status:'ACTIVE',event_type:'PAYMENT_CONFIRMED',category:'FINANCE',channel:'EMAIL',financial_environment:'TEST',attempts:0}
    execute.mockImplementation(async (sql) => {
      if (sql.includes('SELECT n.*')) return [[job]]
      if (sql.includes('SELECT email_enabled')) return [[]]
      return [{affectedRows:1}]
    })
    const sendEmail = vi.fn()
    await processDelivery(connection,{id:'delivery',lease:'lease'},{transaction,sendEmail,live:true,appEnv:'production'})
    expect(sendEmail).not.toHaveBeenCalled()
    expect(execute.mock.calls.some(([sql,args])=>sql.includes('UPDATE notification_deliveries SET status=?') && args[0]==='SIMULATED')).toBe(true)
    expect(execute.mock.calls.some(([sql])=>/wallet|ledger|service_orders/.test(sql))).toBe(false)
  })
  it.each([
    [{responseCode:450},'QUEUED'],
    [{responseCode:550,command:'RCPT'},'FAILED'],
    [{code:'ETIMEDOUT'},'UNKNOWN'],
  ])('registra falha SMTP sanitizada e decide repetição com segurança', async (error,status) => {
    execute.mockImplementation(async (sql) => {
      if (sql.includes('SELECT n.*')) return [[{id:'notice',delivery_id:'delivery',user_id:'u',role:'CLIENT',name:'Ana',email:'ana@example.test',account_status:'ACTIVE',event_type:'WELCOME',category:'ACCOUNT',channel:'EMAIL',financial_environment:'PRODUCTION',attempts:0}]]
      if (sql.includes('SELECT email_enabled') || sql.includes('SELECT subject,message') || sql.includes('FROM brand_configurations')) return [[]]
      return [{affectedRows:1}]
    })
    const sendEmail=vi.fn().mockRejectedValue({...error,message:'secret@private.example sensitive'})
    await processDelivery(connection,{id:'delivery',lease:'lease'},{transaction,sendEmail,live:true,appEnv:'production'})
    expect(sendEmail).toHaveBeenCalledTimes(1)
    const update=execute.mock.calls.find(([sql])=>sql.includes('UPDATE notification_deliveries SET status=?'))
    expect(update[1][0]).toBe(status)
    expect(JSON.stringify(execute.mock.calls)).not.toContain('secret@private')
  })
  it('retira subscription inválida somente do usuário e sessão do envio', async () => {
    execute.mockImplementation(async (sql) => {
      if (sql.includes('SELECT n.*')) return [[{id:'notice',delivery_id:'delivery',user_id:'u',role:'CLIENT',account_status:'ACTIVE',event_type:'WELCOME',category:'ACCOUNT',channel:'PUSH',device_key:'device',financial_environment:'PRODUCTION',attempts:0}]]
      if (sql.includes('SELECT email_enabled')) return [[{push_enabled:1}]]
      if (sql.includes('SELECT p.*')) return [[{id:'device',session_id:'s'}]]
      return [{affectedRows:1}]
    })
    await processDelivery(connection,{id:'delivery',lease:'lease'},{transaction,sendPush:vi.fn().mockRejectedValue({statusCode:410}),live:true,appEnv:'production'})
    const removal=execute.mock.calls.find(([sql])=>sql.startsWith('DELETE FROM notification_subscriptions'))
    expect(removal[1]).toEqual(['device','u','s'])
  })
})
