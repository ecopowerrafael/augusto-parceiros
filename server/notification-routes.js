import express from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { consumeRateLimit, requireAuth, requireCsrf, requireRole, writeAuditWithExecutor } from './auth.js'
import { config } from './config.js'
import { getDatabasePool, withTransaction } from './database.js'
import { estimateAudience, deviceEligible } from './notification-campaigns.js'
import { accountPaths, automaticEvents, categories, channels, digest, emailVariables, eventTypes, internalDestination, manualPaths, parseJson, roles, validEmailTemplate, validPushEndpoint, validPushKeys } from './notification-policy.js'
import { automaticChannels, enqueueNotification, eligibleSubscriptions, notificationsLive, notificationSettings, scopeAllows } from './notification-store.js'
import { ensureNotificationCredentials, notificationCredentialStatus, updateNotificationSubject } from './notification-credentials.js'
import { makeEmail, notificationBrand, readUnsubscribeToken, vapidConfiguration } from './notification-transports.js'
import { isSmtpConfigured, readSmtpConfiguration } from './integrations/smtp.js'
import { wakeNotificationWorker } from './notification-worker.js'

const uuid = z.string().uuid()
const channelList = z.array(z.enum(channels)).max(3).transform((values) => [...new Set(values)].sort())
const category = z.enum(Object.keys(categories))
const campaignSchema = z.object({
  audience: z.enum(['ALL', ...roles, 'SPECIFIC']),
  userIds: z.array(uuid).max(100).default([]).transform((ids) => [...new Set(ids)].sort()),
  channels: channelList.refine((values) => values.length > 0),
  category, title: z.string().trim().min(1).max(140), message: z.string().trim().min(1).max(1500),
  destination: z.string().max(300), testOnly: z.boolean().default(false),
}).strict().refine((value) => value.testOnly || value.audience !== 'SPECIFIC' || value.userIds.length > 0)
const preferenceSchema = z.object({ email: z.boolean(), push: z.boolean(), internal: z.boolean() }).strict()
const templateSchema = z.object({ subject: z.string().trim().min(1).max(180), message: z.string().trim().min(1).max(3000) }).strict()
const limit = (value, maximum = 35) => Math.min(maximum, Math.max(1, Number.parseInt(value, 10) || 20))
const handle = (action) => (request, response, next) => Promise.resolve(action(request, response, next)).catch(next)
const invalid = (response) => response.status(400).json({ error: 'NOTIFICATION_INPUT_INVALID' })
const noStore = (_request, response, next) => { response.set('Cache-Control', 'no-store'); next() }
const installed = handle(async (_request, response, next) => {
  try {
    if (await notificationSettings(getDatabasePool())) return next()
  } catch (error) {
    if (error.code !== 'ER_NO_SUCH_TABLE') throw error
  }
  return response.status(503).json({ error: 'NOTIFICATIONS_NOT_INSTALLED' })
})
const byUser = (request) => request.auth.user.id
const activeAdmin = (request, response, next) => request.auth.user.status === 'ACTIVE' ? next() : response.status(403).json({ error: 'ACCOUNT_NOT_ACTIVE' })
const rateLimit = (key, count, seconds = 900) => handle(async (request, response, next) =>
  await consumeRateLimit(`notifications:${key}:${request.auth?.user.id || request.ip}`, count, seconds)
    ? next() : response.status(429).json({ error: 'TOO_MANY_REQUESTS' }))

function publicNotification(row) {
  return { id: row.id, type: row.event_type, category: row.category, title: row.title, message: row.message,
    destination: row.destination, createdAt: row.created_at, readAt: row.read_at }
}

function parseCampaign(request) {
  const parsed = campaignSchema.safeParse(request.body)
  if (!parsed.success) return null
  const data = parsed.data
  const destination = internalDestination(data.destination, config.publicBaseUrl)
  const actor = request.auth.user
  const canUsePrivatePath = data.testOnly || roles.includes(data.audience)
  if (!destination || !manualPaths.includes(destination) || (Object.values(accountPaths).includes(destination) &&
      (!canUsePrivatePath || destination !== accountPaths[data.testOnly ? actor.role : data.audience]))) return null
  return { ...data, destination, actorId: actor.id, audience: data.testOnly ? 'SPECIFIC' : data.audience, userIds: data.testOnly ? [actor.id] : data.userIds }
}

async function savePreference(pool, userId, name, data) {
  await pool.execute(`INSERT INTO notification_preferences (user_id,category,email_enabled,push_enabled,internal_enabled)
    VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE email_enabled=VALUES(email_enabled),push_enabled=VALUES(push_enabled),internal_enabled=VALUES(internal_enabled)`,
  [userId, name, Number(data.email), Number(data.push), Number(data.internal)])
}

export function createNotificationRouter({ databaseRequired }) {
  const router = express.Router()
  const account = [requireAuth, installed]
  const admin = [requireAuth, requireRole('ADMINISTRATOR'), activeAdmin, installed]
  router.use(['/api/notifications', '/api/admin/notifications'], noStore, databaseRequired)

  router.get('/api/notifications', ...account, handle(async (request, response) => {
    const pool = getDatabasePool()
    const max = limit(request.query.limit)
    const page = Math.min(500, Math.max(1, Number.parseInt(request.query.page, 10) || 1))
    const user = request.auth.user
    const [[count]] = await pool.execute('SELECT COUNT(*) AS unread FROM notifications WHERE user_id=? AND internal_visible=1 AND read_at IS NULL', [user.id])
    if (request.query.summary === '1') return response.json({ unread: Number(count?.unread || 0) })
    const offset = (page - 1) * max
    const [rows] = await pool.execute(`SELECT id,event_type,category,title,message,destination,created_at,read_at,scope_kind,scope_id FROM notifications
      WHERE user_id=? AND internal_visible=1 ORDER BY created_at DESC,id DESC LIMIT ${max + 1} OFFSET ${offset}`, [user.id])
    const permitted = []
    for (const row of rows.slice(0, max)) {
      if (await scopeAllows(pool, user, row.scope_kind, row.scope_id)) permitted.push(publicNotification(row))
    }
    response.json({ unread: Number(count?.unread || 0), items: permitted, hasMore: rows.length > max })
  }))
  router.patch('/api/notifications/read', ...account, requireCsrf, rateLimit('read', 160), handle(async (request, response) => {
    const parsed = z.union([z.object({ all: z.literal(true) }).strict(), z.object({ id: uuid }).strict()]).safeParse(request.body)
    if (!parsed.success) return invalid(response)
    const id = parsed.data.id
    const [result] = await getDatabasePool().execute(`UPDATE notifications SET read_at=UTC_TIMESTAMP()
      WHERE user_id=? AND internal_visible=1 AND read_at IS NULL ${id ? 'AND id=?' : ''}`, id ? [byUser(request), id] : [byUser(request)])
    response.json({ marked: result.affectedRows })
  }))
  router.get('/api/notifications/preferences', ...account, handle(async (request, response) => {
    const [rows] = await getDatabasePool().execute('SELECT category,email_enabled,push_enabled,internal_enabled FROM notification_preferences WHERE user_id=?', [byUser(request)])
    const byCategory = Object.fromEntries(rows.map((row) => [row.category, { email: Boolean(row.email_enabled), push: Boolean(row.push_enabled), internal: Boolean(row.internal_enabled) }]))
    const credentials = await ensureNotificationCredentials(getDatabasePool()).catch(() => null)
    response.json({ categories: Object.entries(categories).map(([id, label]) => ({ id, label, ...byCategory[id] || { email: id !== 'PROMOTIONS', push: id !== 'PROMOTIONS', internal: id !== 'PROMOTIONS' } })), vapidPublicKey: credentials?.vapid.publicKey || vapidConfiguration()?.publicKey || null })
  }))
  router.put('/api/notifications/preferences/:category', ...account, requireCsrf, rateLimit('preferences', 70), handle(async (request, response) => {
    const data = preferenceSchema.safeParse(request.body)
    if (!category.safeParse(request.params.category).success || !data.success) return invalid(response)
    await savePreference(getDatabasePool(), byUser(request), request.params.category, data.data)
    response.sendStatus(204)
  }))
  router.put('/api/notifications/device', ...account, requireCsrf, rateLimit('device', 25), handle(async (request, response) => {
    const { endpoint, keys, expirationTime } = request.body || {}
    if (!validPushEndpoint(endpoint) || !validPushKeys(keys) ||
      (expirationTime != null && (!Number.isSafeInteger(expirationTime) || expirationTime <= Date.now() || expirationTime > Date.now() + 10 * 365 * 86400000))) return invalid(response)
    await ensureNotificationCredentials(getDatabasePool())
    if (!vapidConfiguration() && !(await notificationCredentialStatus(getDatabasePool())).configured) return response.status(503).json({ error: 'VAPID_CONFIGURATION_INCOMPLETE' })
    const pool = getDatabasePool()
    const userId = byUser(request)
    const endpointHash = digest(endpoint)
    await withTransaction(async (connection) => {
      await connection.execute('SELECT id FROM users WHERE id=? FOR UPDATE', [userId])
      const [[previous]] = await connection.execute('SELECT id,user_id,session_id FROM notification_subscriptions WHERE endpoint_hash=? FOR UPDATE', [endpointHash])
      const [[devices]] = await connection.execute('SELECT COUNT(*) AS total FROM notification_subscriptions WHERE user_id=?', [userId])
      const replacingOtherSession = previous && (previous.user_id !== userId || previous.session_id !== request.auth.sessionId)
      if (replacingOtherSession && Number(devices.total) >= 12) throw Object.assign(new Error('PUSH_DEVICE_LIMIT'), { status: 409, code: 'PUSH_DEVICE_LIMIT' })
      if (previous?.user_id === userId && previous?.session_id === request.auth.sessionId) {
        await connection.execute('UPDATE notification_subscriptions SET p256dh=?,auth_secret=?,expires_at=? WHERE id=?',
          [keys.p256dh, keys.auth, expirationTime ? new Date(expirationTime) : null, previous.id])
      } else {
        if (previous) await connection.execute('DELETE FROM notification_subscriptions WHERE id=?', [previous.id])
        await connection.execute(`INSERT INTO notification_subscriptions (id,endpoint_hash,user_id,session_id,endpoint,p256dh,auth_secret,expires_at)
          VALUES (?,?,?,?,?,?,?,?)`, [randomUUID(), endpointHash, userId, request.auth.sessionId, endpoint, keys.p256dh, keys.auth, expirationTime ? new Date(expirationTime) : null])
      }
    })
    const [[device]] = await pool.execute('SELECT id FROM notification_subscriptions WHERE endpoint_hash=? AND user_id=? AND session_id=?', [endpointHash, userId, request.auth.sessionId])
    response.json({ enabled: Boolean(device) })
  }))
  router.delete('/api/notifications/device', ...account, requireCsrf, rateLimit('device', 25), handle(async (request, response) => {
    const endpoint = request.body?.endpoint
    if (!validPushEndpoint(endpoint)) return invalid(response)
    await getDatabasePool().execute('DELETE FROM notification_subscriptions WHERE endpoint_hash=? AND user_id=? AND session_id=?', [digest(endpoint), byUser(request), request.auth.sessionId])
    response.sendStatus(204)
  }))
  router.get('/api/notifications/push/:id', ...account, handle(async (request, response) => {
    const { id } = request.params
    const deviceId = request.query.device
    if (!uuid.safeParse(id).success || !uuid.safeParse(deviceId).success) return response.sendStatus(404)
    const pool = getDatabasePool()
    const [[notification]] = await pool.execute(`SELECT n.id,n.category,n.destination,n.scope_kind,n.scope_id FROM notifications n
      JOIN notification_deliveries d ON d.notification_id=n.id AND d.channel='PUSH' AND d.device_key=?
      JOIN notification_subscriptions p ON p.id=d.device_key AND p.user_id=n.user_id AND p.session_id=?
      WHERE n.id=? AND n.user_id=? AND d.status IN ('SENDING','ACCEPTED')`, [deviceId, request.auth.sessionId, id, byUser(request)])
    if (!notification || !(await deviceEligible(pool, byUser(request), deviceId, notification.category)) ||
        !(await scopeAllows(pool, request.auth.user, notification.scope_kind, notification.scope_id))) return response.sendStatus(404)
    const brand = await notificationBrand(pool)
    response.json({ brand: brand.siteName, icon: brand.pwaIcon || brand.favicon, destination: notification.destination })
  }))

  router.use('/api/notifications/unsubscribe/:token', (_request, response, next) => { response.set('Referrer-Policy', 'no-referrer'); next() })
  router.get('/api/notifications/unsubscribe/:token', installed, rateLimit('unsubscribe', 30), handle(async (request, response) => {
    await ensureNotificationCredentials(getDatabasePool()).catch(() => null)
    if (!readUnsubscribeToken(request.params.token)) return response.sendStatus(404)
    // Ordinary link previews and security scanners only visit this confirmation page.
    response.type('html').send('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Preferências de e-mail</title><main><h1>Descadastrar e-mails desta categoria</h1><form method="post"><button name="List-Unsubscribe" value="One-Click">Confirmar descadastro</button></form></main></html>')
  }))
  router.post('/api/notifications/unsubscribe/:token', installed, rateLimit('unsubscribe', 30), express.urlencoded({ extended: false, limit: '1kb' }), handle(async (request, response) => {
    await ensureNotificationCredentials(getDatabasePool()).catch(() => null)
    const token = readUnsubscribeToken(request.params.token)
    if (!token || !category.safeParse(token.category).success || request.body?.['List-Unsubscribe'] !== 'One-Click') return invalid(response)
    await getDatabasePool().execute(`INSERT INTO notification_preferences (user_id,category,email_enabled,push_enabled,internal_enabled)
      SELECT id,?,0,0,? FROM users WHERE id=? ON DUPLICATE KEY UPDATE email_enabled=0`, [token.category, Number(token.category !== 'PROMOTIONS'), token.userId])
    response.type('text/plain').send('Descadastro registrado para esta categoria.')
  }))

  router.get('/api/admin/notifications/settings', ...admin, handle(async (_request, response) => {
    const pool = getDatabasePool()
    const [settings, smtp, credentials, devices, queue, deliveryStats] = await Promise.all([notificationSettings(pool), readSmtpConfiguration(pool).catch(() => null), notificationCredentialStatus(pool), pool.execute('SELECT COUNT(*) AS total FROM notification_subscriptions').then(([rows]) => Number(rows[0]?.total || 0)), pool.execute("SELECT COUNT(*) AS total FROM notification_deliveries WHERE status IN ('QUEUED','CLAIMED','SENDING','UNKNOWN')").then(([rows]) => Number(rows[0]?.total || 0)), pool.execute("SELECT status,COUNT(*) AS total FROM notification_deliveries GROUP BY status").then(([rows]) => Object.fromEntries(rows.map((row) => [String(row.status), Number(row.total || 0)])))])
    response.json({ live: config.appEnv === 'production' && notificationsLive, smtpConfigured: isSmtpConfigured(smtp), vapidConfigured: credentials.configured,
      metrics: { devices, queue, accepted: deliveryStats.ACCEPTED || 0, simulated: deliveryStats.SIMULATED || 0, failed: deliveryStats.FAILED || 0, unknown: deliveryStats.UNKNOWN || 0 },
      vapid: { configured: credentials.configured, source: credentials.source, subject: credentials.subject, partial: credentials.partial, canGenerate: !credentials.configured && !credentials.partial, unsubscribeConfigured: credentials.unsubscribeConfigured },
      retentionDays: 90, paths: manualPaths, events: automaticEvents.map((id) => ({ id, label: eventTypes[id][1], channels: automaticChannels(settings, id) })),
      categories, emailVariables })
  }))
  router.post('/api/admin/notifications/vapid/generate', ...admin, requireCsrf, rateLimit('vapid-generate', 3, 3600), handle(async (request, response) => {
    const current = await notificationCredentialStatus(getDatabasePool())
    if (current.configured || current.partial) return response.status(409).json({ error: current.configured ? 'VAPID_ALREADY_CONFIGURED' : 'VAPID_CONFIGURATION_PARTIAL' })
    const subject = typeof request.body?.subject === 'string' ? request.body.subject.trim() : ''
    if (subject && !/^mailto:[^\s@]+@[^\s@]+$/.test(subject)) return response.status(400).json({ error: 'VAPID_SUBJECT_INVALID' })
    const credentials = await ensureNotificationCredentials(getDatabasePool(), { subject: subject || undefined })
    await withTransaction(async (connection) => { await writeAuditWithExecutor(connection, byUser(request), 'NOTIFICATION_VAPID_GENERATED', 'notification_settings', '1', { source: credentials.source, subject: credentials.subject }) })
    response.status(201).json({ configured: true, source: credentials.source, subject: credentials.subject, unsubscribeConfigured: true })
  }))
  router.put('/api/admin/notifications/vapid/subject', ...admin, requireCsrf, rateLimit('vapid-subject', 20, 3600), handle(async (request, response) => {
    const subject = typeof request.body?.subject === 'string' ? request.body.subject.trim() : ''
    if (!/^mailto:[^\s@]+@[^\s@]+$/.test(subject)) return response.status(400).json({ error: 'VAPID_SUBJECT_INVALID' })
    const credentials = await updateNotificationSubject(getDatabasePool(), subject)
    await withTransaction(async (connection) => { await writeAuditWithExecutor(connection, byUser(request), 'NOTIFICATION_VAPID_SUBJECT_UPDATED', 'notification_settings', '1', { subject }) })
    response.json({ configured: true, subject: credentials.subject })
  }))
  router.post('/api/admin/notifications/self-test', ...admin, requireCsrf, rateLimit('self-test', 3, 3600), handle(async (request, response) => {
    const parsed = z.object({ channel: z.enum(['EMAIL', 'PUSH']), requestId: uuid, confirm: z.literal(true) }).strict().safeParse(request.body)
    if (!parsed.success) return invalid(response)
    const pool = getDatabasePool()
    await ensureNotificationCredentials(pool)
    if (parsed.data.channel === 'EMAIL' && !isSmtpConfigured(await readSmtpConfiguration(pool))) return response.status(409).json({ error: 'SMTP_CONFIGURATION_INCOMPLETE' })
    if (parsed.data.channel === 'PUSH' && !(await eligibleSubscriptions(pool, byUser(request))).length) return response.status(409).json({ error: 'PUSH_DEVICE_NOT_REGISTERED' })
    const eventKey = `admin-self-test:${byUser(request)}:${parsed.data.requestId}`
    const created = await withTransaction(async (connection) => {
      const event = { key: eventKey, type: 'MANUAL', category: 'ACCOUNT', title: 'Teste da central de notificações', message: 'Este é um teste solicitado pelo administrador para o próprio dispositivo ou e-mail.', destination: accountPaths.ADMINISTRATOR, testOnly: false, environment: config.appEnv === 'production' ? 'PRODUCTION' : 'TEST' }
      await enqueueNotification(connection, event, request.auth.user, [parsed.data.channel])
      const [[row]] = await connection.execute('SELECT id FROM notifications WHERE event_key=? AND user_id=? LIMIT 1', [eventKey, byUser(request)])
      await writeAuditWithExecutor(connection, byUser(request), 'NOTIFICATION_SELF_TEST_SCHEDULED', 'notification', row?.id || null, { channel: parsed.data.channel })
      return Boolean(row)
    })
    if (!created) return response.status(409).json({ error: 'NOTIFICATION_CHANNEL_NOT_ENABLED' })
    response.status(202).json({ scheduled: true, channel: parsed.data.channel, simulated: config.appEnv !== 'production' || !notificationsLive })
  }))
  router.put('/api/admin/notifications/automatic/:type', ...admin, requireCsrf, rateLimit('admin-config', 70), handle(async (request, response) => {
    const { type } = request.params
    const parsed = channelList.safeParse(request.body?.channels)
    if (!automaticEvents.includes(type) || !parsed.success) return invalid(response)
    await withTransaction(async (connection) => {
      const [[settings]] = await connection.execute('SELECT automatic_channels FROM notification_settings WHERE id=1 FOR UPDATE')
      const next = { ...parseJson(settings.automatic_channels), [type]: parsed.data }
      await connection.execute('UPDATE notification_settings SET automatic_channels=?,updated_by=? WHERE id=1', [JSON.stringify(next), byUser(request)])
      await writeAuditWithExecutor(connection, byUser(request), 'NOTIFICATION_AUTOMATIC_UPDATED', 'notification', null, { type, channels: parsed.data })
    })
    response.sendStatus(204)
  }))
  router.get('/api/admin/notifications/templates', ...admin, handle(async (_request, response) => {
    const [rows] = await getDatabasePool().execute('SELECT event_type,subject,message FROM notification_templates')
    const saved = Object.fromEntries(rows.map((row) => [row.event_type, row]))
    response.json({ templates: Object.keys(eventTypes).filter((id) => id !== 'MANUAL').map((id) =>
      ({ id, label: eventTypes[id][1], subject: saved[id]?.subject || '{{titulo}} — {{marca}}', message: saved[id]?.message || '{{mensagem}}' })) })
  }))
  for (const method of ['post', 'put']) {
    router[method]('/api/admin/notifications/templates/:type', ...admin, requireCsrf, rateLimit('admin-template', 60), handle(async (request, response) => {
      const { type } = request.params
      const template = templateSchema.safeParse(request.body)
      if (!Object.hasOwn(eventTypes, type) || type === 'MANUAL' || !template.success || !validEmailTemplate(template.data.subject, template.data.message)) return invalid(response)
      const pool = getDatabasePool()
      if (method === 'post') {
        const [, title, message] = eventTypes[type]
        const brand = await notificationBrand(pool)
        return response.json(makeEmail({ user: request.auth.user, brand, type, title, message, service: 'Regularização veicular', status: 'Em andamento', template: template.data }))
      }
      await withTransaction(async (connection) => {
        await connection.execute(`INSERT INTO notification_templates (event_type,subject,message,updated_by) VALUES (?,?,?,?)
          ON DUPLICATE KEY UPDATE subject=VALUES(subject),message=VALUES(message),updated_by=VALUES(updated_by)`, [type, template.data.subject, template.data.message, byUser(request)])
        await writeAuditWithExecutor(connection, byUser(request), 'NOTIFICATION_TEMPLATE_UPDATED', 'notification', null, { type })
      })
      response.sendStatus(204)
    }))
  }
  router.get('/api/admin/notifications/users', ...admin, rateLimit('user-search', 60), handle(async (request, response) => {
    const search = typeof request.query.q === 'string' ? request.query.q.trim().slice(0, 100) : ''
    if (search.length < 2) return response.json({ items: [] })
    const text = `%${search.replace(/[!%_]/g, '!$&')}%`
    const [items] = await getDatabasePool().execute("SELECT id,name,email,role FROM users WHERE status='ACTIVE' AND (name LIKE ? ESCAPE '!' OR email LIKE ? ESCAPE '!') ORDER BY name,id LIMIT 25", [text, text])
    response.json({ items })
  }))
  router.post('/api/admin/notifications/preview', ...admin, requireCsrf, rateLimit('preview', 60), handle(async (request, response) => {
    const data = parseCampaign(request)
    if (!data) return invalid(response)
    const pool = getDatabasePool()
    const [eligible, brand] = await Promise.all([estimateAudience(pool, data), notificationBrand(pool)])
    response.json({ eligible, ...makeEmail({ user: request.auth.user, brand, type: 'MANUAL', title: data.title, message: data.message, destination: data.destination }) })
  }))
  router.post('/api/admin/notifications/campaigns', ...admin, requireCsrf, rateLimit('campaign', 6), handle(async (request, response) => {
    const { confirm, requestId, ...body } = request.body || {}
    const data = parseCampaign({ ...request, body })
    if (!data || confirm !== true || !uuid.safeParse(requestId).success) return invalid(response)
    const idempotencyKey = digest(`${data.actorId}:${requestId}`)
    const result = await withTransaction(async (connection) => {
      await connection.execute('SELECT id FROM users WHERE id=? FOR UPDATE', [data.actorId])
      const [[existing]] = await connection.execute('SELECT id FROM notification_campaigns WHERE idempotency_key=?', [idempotencyKey])
      if (existing) return { id: existing.id, reused: true }
      // A changed request ID cannot duplicate the exact same communication in a short window.
      const selection = JSON.stringify(data.userIds)
      const picked = JSON.stringify(data.channels)
      const [[duplicate]] = await connection.execute(`SELECT id FROM notification_campaigns WHERE author_id=? AND audience=? AND selection=?
        AND channels=? AND category=? AND title=? AND message=? AND destination=? AND test_only=?
        AND created_at>=UTC_TIMESTAMP()-INTERVAL 5 MINUTE LIMIT 1`,
      [data.actorId, data.audience, selection, picked, data.category, data.title, data.message, data.destination, Number(data.testOnly)])
      if (duplicate) return { id: duplicate.id, reused: true }
      const id = randomUUID()
      await connection.execute(`INSERT INTO notification_campaigns (id,idempotency_key,author_id,audience,selection,channels,category,title,message,destination,test_only)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)`, [id, idempotencyKey, data.actorId, data.audience, selection, picked, data.category, data.title, data.message, data.destination, Number(data.testOnly)])
      await writeAuditWithExecutor(connection, data.actorId, 'NOTIFICATION_CAMPAIGN_SCHEDULED', 'notification_campaign', id, { audience: data.audience, channels: data.channels, testOnly: data.testOnly })
      return { id, reused: false }
    })
    if (!result.reused) wakeNotificationWorker(getDatabasePool())
    response.status(result.reused ? 200 : 202).json(result)
  }))
  router.get('/api/admin/notifications/campaigns', ...admin, handle(async (request, response) => {
    const max = limit(request.query.limit)
    const page = Math.min(500, Math.max(1, Number.parseInt(request.query.page, 10) || 1))
    const [items] = await getDatabasePool().execute(`SELECT c.id,c.audience,c.channels,c.category,c.title,c.message,c.destination,c.test_only,c.created_at,c.expanded_at,u.name AS author,
      (SELECT COUNT(*) FROM notifications n WHERE n.campaign_id=c.id) AS recipients,
      (SELECT COUNT(*) FROM notifications n JOIN notification_deliveries d ON d.notification_id=n.id WHERE n.campaign_id=c.id AND d.status='ACCEPTED') AS accepted,
      (SELECT COUNT(*) FROM notifications n JOIN notification_deliveries d ON d.notification_id=n.id WHERE n.campaign_id=c.id AND d.status='FAILED') AS failed,
      (SELECT COUNT(*) FROM notifications n JOIN notification_deliveries d ON d.notification_id=n.id WHERE n.campaign_id=c.id AND d.status='UNKNOWN') AS unknown,
      (SELECT COUNT(*) FROM notifications n JOIN notification_deliveries d ON d.notification_id=n.id WHERE n.campaign_id=c.id AND d.status='SIMULATED') AS simulated
      FROM notification_campaigns c LEFT JOIN users u ON u.id=c.author_id ORDER BY c.created_at DESC,c.id DESC LIMIT ${max + 1} OFFSET ${(page - 1) * max}`)
    response.json({ items: items.slice(0, max).map((item) => ({ ...item, channels: parseJson(item.channels, []) })), hasMore: items.length > max })
  }))
  router.get('/api/admin/notifications/deliveries', ...admin, handle(async (request, response) => {
    const max = limit(request.query.limit)
    const page = Math.min(500, Math.max(1, Number.parseInt(request.query.page, 10) || 1))
    const [items] = await getDatabasePool().execute(`SELECT d.id,d.channel,d.status,d.attempts,d.error_code,d.next_attempt_at,d.finished_at,
      n.title,n.event_type,n.created_at,u.name AS recipient FROM notification_deliveries d
      JOIN notifications n ON n.id=d.notification_id JOIN users u ON u.id=n.user_id
      ORDER BY n.created_at DESC,d.id DESC LIMIT ${max + 1} OFFSET ${(page - 1) * max}`)
    response.json({ items: items.slice(0, max), hasMore: items.length > max })
  }))
  return router
}
