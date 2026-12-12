/* global process */
import { randomUUID } from 'node:crypto'
import { config } from './config.js'
import { withTransaction } from './database.js'
import { canAccessOperationalRow } from './operational-access.js'
import { accountPaths, channelAllowed, channels, eventTypes, internalDestination, parseJson } from './notification-policy.js'

export const migrationName = '038_notifications.sql'
export const notificationsLive = process.env.NOTIFICATIONS_LIVE_DELIVERY === 'true'

export async function notificationSettings(executor) {
  const [[row]] = await executor.execute(`SELECT ns.started_at, ns.automatic_channels FROM notification_settings ns
    WHERE ns.id = 1 AND EXISTS (SELECT 1 FROM schema_migrations WHERE name = ?)`, [migrationName])
  return row || null
}

export async function notificationAvailable(executor) {
  try { return Boolean(await notificationSettings(executor)) } catch (error) {
    if (error.code === 'ER_NO_SUCH_TABLE') return false
    throw error
  }
}

export const automaticChannels = (settings, type) => parseJson(settings?.automatic_channels)[type] ?? channels

export async function scopeAllows(executor, user, scopeKind, scopeId) {
  if (!scopeKind || !scopeId) return true
  if (user.role === 'ADMINISTRATOR') return user.status === 'ACTIVE'
  if (scopeKind === 'COMPANY') {
    if (user.role !== 'PARTNER') return false
    const [[member]] = await executor.execute(`SELECT 1 AS allowed FROM company_members m JOIN partner_companies c ON c.id = m.company_id
      WHERE m.user_id = ? AND m.company_id = ? AND c.status = 'ACTIVE' LIMIT 1`, [user.id, scopeId])
    return Boolean(member)
  }
  if (scopeKind === 'BUDGET') {
    const [[budget]] = await executor.execute('SELECT client_user_id, partner_company_id FROM budgets WHERE id = ?', [scopeId])
    return Boolean(budget && (user.role === 'CLIENT' ? budget.client_user_id === user.id : budget.partner_company_id && await scopeAllows(executor, user, 'COMPANY', budget.partner_company_id)))
  }
  let orderId = scopeId
  let document
  if (scopeKind === 'DOCUMENT' || scopeKind === 'REQUEST') {
    const table = scopeKind === 'DOCUMENT' ? 'service_order_documents' : 'service_order_document_requests'
    const [[row]] = await executor.execute(`SELECT order_id, recipient_user_id FROM ${table} WHERE id = ?`, [scopeId])
    if (!row) return false
    document = row
    orderId = row.order_id
  }
  if (!['ORDER', 'DOCUMENT', 'REQUEST'].includes(scopeKind)) return false
  const [[order]] = await executor.execute('SELECT client_user_id, partner_company_id, contracting_mode FROM service_orders WHERE id = ?', [orderId])
  if (!order) return false
  const hasOrder = user.role === 'CLIENT' ? order.client_user_id === user.id : user.role === 'PARTNER' && order.partner_company_id && await scopeAllows(executor, user, 'COMPANY', order.partner_company_id)
  return Boolean(hasOrder && (!document || canAccessOperationalRow({ user, order, row: document })))
}

export async function userPreference(executor, userId, category) {
  const [[row]] = await executor.execute('SELECT email_enabled, push_enabled, internal_enabled FROM notification_preferences WHERE user_id = ? AND category = ?', [userId, category])
  return row
}

export async function eligibleSubscriptions(executor, userId) {
  const [items] = await executor.execute(`SELECT p.id FROM notification_subscriptions p JOIN sessions s ON s.id = p.session_id AND s.user_id = p.user_id
    WHERE p.user_id = ? AND s.revoked_at IS NULL AND s.expires_at > UTC_TIMESTAMP()
      AND (p.expires_at IS NULL OR p.expires_at > UTC_TIMESTAMP()) ORDER BY p.updated_at DESC LIMIT 12`, [userId])
  return items
}

export function permittedAccount(status, type) {
  return status === 'ACTIVE' || (['PENDING', 'REJECTED'].includes(status) && eventTypes[type]?.[0] === 'ACCOUNT' && type !== 'MANUAL')
}

export async function enqueueNotification(connection, event, recipient, enabledChannels) {
  if (!permittedAccount(recipient.status, event.type)) return
  if (!(await scopeAllows(connection, recipient, event.scopeKind, event.scopeId))) return
  const [defaultCategory, defaultTitle, defaultMessage] = eventTypes[event.type]
  const category = event.category || defaultCategory
  const preference = await userPreference(connection, recipient.id, category)
  const internal = enabledChannels.includes('INTERNAL') && channelAllowed(category, 'INTERNAL', preference)
  const email = enabledChannels.includes('EMAIL') && recipient.email && channelAllowed(category, 'EMAIL', preference)
  const push = enabledChannels.includes('PUSH') && channelAllowed(category, 'PUSH', preference) ? await eligibleSubscriptions(connection, recipient.id) : []
  if (!internal && !email && !push.length) return
  const id = randomUUID()
  const path = internalDestination(event.destination || accountPaths[recipient.role] || '/', config.publicBaseUrl)
  if (!path) throw new Error('NOTIFICATION_DESTINATION_INVALID')
  const [insert] = await connection.execute(`INSERT INTO notifications
    (id,user_id,event_key,event_type,category,title,message,service_name,display_status,destination,scope_kind,scope_id,campaign_id,internal_visible,test_only,financial_environment)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE id = id`, [
    id, recipient.id, event.key, event.type, category, event.title || defaultTitle, event.message || defaultMessage, event.service || null, event.displayStatus || null,
    path, event.scopeKind || null, event.scopeId || null, event.campaignId || null, Number(internal), Number(Boolean(event.testOnly)), event.environment || null,
  ])
  if (insert.affectedRows !== 1) return
  const [[saved]] = await connection.execute('SELECT id FROM notifications WHERE id = ?', [id])
  if (!saved) return // Some clients report affectedRows=1 for an unchanged duplicate.
  if (internal) await connection.execute("INSERT INTO notification_deliveries (id,notification_id,channel,status,finished_at) VALUES (?,?,'INTERNAL','AVAILABLE',UTC_TIMESTAMP())", [randomUUID(), id])
  if (email) await connection.execute("INSERT INTO notification_deliveries (id,notification_id,channel) VALUES (?,?,'EMAIL')", [randomUUID(), id])
  for (const device of push) {
    await connection.execute("INSERT INTO notification_deliveries (id,notification_id,channel,device_key) VALUES (?,?,'PUSH',?)", [randomUUID(), id, device.id])
  }
}

export async function projectEvent(event, resolveRecipients, settings, transaction = withTransaction) {
  await transaction(async (connection) => {
    const [claim] = await connection.execute('INSERT IGNORE INTO notification_events (event_key) VALUES (?)', [event.key])
    if (claim.affectedRows !== 1) return
    const enabled = automaticChannels(settings, event.type)
    if (!enabled.length) return
    const recipients = new Map((await resolveRecipients(connection, event)).map((recipient) => [recipient.id, recipient]))
    for (const recipient of recipients.values()) {
      await enqueueNotification(connection, { ...event, ...recipient.notificationScope }, recipient, enabled)
    }
  })
}
