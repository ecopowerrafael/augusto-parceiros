/* global console, setInterval, clearInterval, URL */
import { randomUUID } from 'node:crypto'
import { config } from './config.js'
import { withTransaction } from './database.js'
import { expandCampaign } from './notification-campaigns.js'
import { projectNotifications } from './notification-events.js'
import { runDocumentReminderMaintenance } from './order-document-maintenance.js'
import { notificationsLive, notificationSettings, permittedAccount, scopeAllows, userPreference } from './notification-store.js'
import { ensureNotificationCredentials } from './notification-credentials.js'
import { accountPaths, channelAllowed, simulatedTransport } from './notification-policy.js'
import { classifyDeliveryFailure, makeEmail, notificationBrand, sendNotificationEmail, sendNotificationPush, unsubscribeToken } from './notification-transports.js'

const maximumAttempts = 5
const workerWakers = new WeakMap()
export const retrySeconds = (attempt) => Math.min(3600, 30 * 2 ** Math.max(0, attempt - 1))

export async function recoverDeliveries(pool) {
  await pool.execute(`UPDATE notification_deliveries SET status='QUEUED',lease_token=NULL,lease_until=NULL
    WHERE status='CLAIMED' AND lease_until < UTC_TIMESTAMP() LIMIT 100`)
  await pool.execute(`UPDATE notification_deliveries SET status='UNKNOWN',error_code='LEASE_EXPIRED_AFTER_DISPATCH',
    finished_at=UTC_TIMESTAMP(),lease_token=NULL,lease_until=NULL WHERE status='SENDING' AND lease_until < UTC_TIMESTAMP() LIMIT 100`)
  await pool.execute(`UPDATE notification_attempts a JOIN notification_deliveries d ON d.id=a.delivery_id AND d.attempts=a.attempt_no
    SET a.outcome='UNKNOWN',a.error_code='LEASE_EXPIRED_AFTER_DISPATCH' WHERE a.outcome='STARTED' AND d.status='UNKNOWN'`)
}

export async function claimDelivery(transaction = withTransaction) {
  return transaction(async (connection) => {
    const [[job]] = await connection.execute(`SELECT id FROM notification_deliveries WHERE status='QUEUED' AND next_attempt_at <= UTC_TIMESTAMP()
      ORDER BY next_attempt_at,id LIMIT 1 FOR UPDATE SKIP LOCKED`)
    if (!job) return null
    const lease = randomUUID()
    await connection.execute(`UPDATE notification_deliveries SET status='CLAIMED',lease_token=?,lease_until=UTC_TIMESTAMP()+INTERVAL 2 MINUTE WHERE id=?`, [lease, job.id])
    return { id: job.id, lease }
  })
}

async function beginAttempt(transaction, id, lease, attempt) {
  return transaction(async (connection) => {
    const [change] = await connection.execute(`UPDATE notification_deliveries SET status='SENDING', attempts=?,lease_until=UTC_TIMESTAMP()+INTERVAL 2 MINUTE
      WHERE id=? AND lease_token=? AND status='CLAIMED' AND lease_until >= UTC_TIMESTAMP()`, [attempt, id, lease])
    if (change.affectedRows !== 1) return false
    await connection.execute("INSERT INTO notification_attempts (delivery_id,attempt_no,outcome) VALUES (?,?,'STARTED')", [id, attempt])
    return true
  })
}

async function settleAttempt(transaction, job, lease, outcome, code = null, started = false) {
  const retry = outcome === 'RETRY' && job.attempts < maximumAttempts
  const final = outcome === 'RETRY' ? (retry ? 'QUEUED' : 'FAILED') : outcome
  await transaction(async (connection) => {
    const [change] = await connection.execute(`UPDATE notification_deliveries SET status=?,error_code=?,lease_token=NULL,lease_until=NULL,
      finished_at=IF(?,NULL,UTC_TIMESTAMP()), next_attempt_at=TIMESTAMPADD(SECOND,?,UTC_TIMESTAMP()) WHERE id=? AND lease_token=?`,
    [final, code, Number(retry), retrySeconds(job.attempts), job.id, lease])
    if (started && change.affectedRows === 1) await connection.execute(
      'UPDATE notification_attempts SET outcome=?,error_code=? WHERE delivery_id=? AND attempt_no=?',
      [retry ? 'RETRY' : final, code, job.id, job.attempts],
    )
  })
}

export async function processDelivery(pool, claim, { transaction = withTransaction, sendEmail = sendNotificationEmail, sendPush = sendNotificationPush, live = notificationsLive, appEnv = config.appEnv } = {}) {
  const { id, lease } = claim
  const [[job]] = await pool.execute(`SELECT n.*,d.id AS delivery_id,d.channel,d.device_key,d.attempts,u.email,u.name,u.role,u.status AS account_status
    FROM notification_deliveries d JOIN notifications n ON n.id=d.notification_id JOIN users u ON u.id=n.user_id
    WHERE d.id=? AND d.lease_token=? AND d.status='CLAIMED'`, [id, lease])
  if (!job) return
  const notificationId = job.id
  job.id = job.delivery_id
  const user = { id: job.user_id, name: job.name, email: job.email, role: job.role, status: job.account_status }
  const preference = await userPreference(pool, user.id, job.category)
  if (!permittedAccount(user.status, job.event_type) || !channelAllowed(job.category, job.channel, preference) ||
      !(await scopeAllows(pool, user, job.scope_kind, job.scope_id))) return settleAttempt(transaction, job, lease, 'SKIPPED', 'RECIPIENT_NOT_ELIGIBLE')
  let device
  if (job.channel === 'PUSH') {
    [[device]] = await pool.execute(`SELECT p.* FROM notification_subscriptions p JOIN sessions s ON s.id=p.session_id AND s.user_id=p.user_id
      WHERE p.id=? AND p.user_id=? AND s.revoked_at IS NULL AND s.expires_at>UTC_TIMESTAMP()
        AND (p.expires_at IS NULL OR p.expires_at>UTC_TIMESTAMP())`, [job.device_key, user.id])
    if (!device) return settleAttempt(transaction, job, lease, 'SKIPPED', 'PUSH_DEVICE_INACTIVE')
  }
  job.attempts = Number(job.attempts) + 1
  if (!(await beginAttempt(transaction, id, lease, job.attempts))) return
  if (simulatedTransport({ appEnv, enabled: live, environment: job.financial_environment, testOnly: job.test_only })) return settleAttempt(transaction, job, lease, 'SIMULATED', null, true)
  try {
    if (job.channel === 'PUSH') await sendPush({ device, notificationId })
    else {
      const brand = await notificationBrand(pool)
      const [[template]] = await pool.execute('SELECT subject,message FROM notification_templates WHERE event_type=?', [job.event_type])
      const token = unsubscribeToken(user.id, job.category)
      const unsubscribeUrl = token && `${config.publicBaseUrl}/api/notifications/unsubscribe/${token}`
      const preferences = unsubscribeUrl || `${config.publicBaseUrl}${accountPaths[user.role]}#notificacoes`
      if (job.category === 'PROMOTIONS' && !unsubscribeUrl) return settleAttempt(transaction, job, lease, 'FAILED', 'UNSUBSCRIBE_CONFIGURATION_INCOMPLETE', true)
      const email = makeEmail({ user, brand, type: job.event_type, title: job.title, message: job.message, service: job.service_name, status: job.display_status,
        destination: job.destination, template: job.campaign_id ? null : template, preferences })
      const headers = unsubscribeUrl ? { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined
      await sendEmail(pool, { user, email, headers, messageId: `<${job.id}@${new URL(config.publicBaseUrl).hostname}>` })
    }
  } catch (error) {
    const failure = classifyDeliveryFailure(job.channel, error)
    if (failure.removeDevice) await pool.execute('DELETE FROM notification_subscriptions WHERE id=? AND user_id=? AND session_id=?', [device.id, user.id, device.session_id])
    return settleAttempt(transaction, job, lease, failure.outcome, failure.code, true)
  }
  return settleAttempt(transaction, job, lease, 'ACCEPTED', null, true)
}

export async function pruneNotifications(pool) {
  await pool.execute('DELETE FROM notifications WHERE created_at < UTC_TIMESTAMP() - INTERVAL 90 DAY ORDER BY created_at LIMIT 300')
  await pool.execute('DELETE FROM notification_events WHERE created_at < UTC_TIMESTAMP() - INTERVAL 100 DAY ORDER BY created_at LIMIT 300')
  await pool.execute(`DELETE FROM notification_campaigns WHERE expanded_at < UTC_TIMESTAMP() - INTERVAL 180 DAY
    AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.campaign_id=notification_campaigns.id) LIMIT 100`)
  await pool.execute(`DELETE FROM notification_subscriptions WHERE expires_at <= UTC_TIMESTAMP()
    OR EXISTS (SELECT 1 FROM sessions s WHERE s.id=notification_subscriptions.session_id AND (s.revoked_at IS NOT NULL OR s.expires_at<=UTC_TIMESTAMP())) LIMIT 100`)
}

export function startNotificationWorker(pool, { interval = 15000, now = Date.now, transaction = withTransaction } = {}) {
  let busy = false
  let lastPrune = 0
  const run = async () => {
    if (busy) return
    busy = true
    try {
      await ensureNotificationCredentials(pool)
      const settings = await notificationSettings(pool)
      if (!settings) return
      // Each phase can recover independently from a transient projection failure.
      const phase = async (name, execute) => {
        try { await execute() } catch (error) { console.error(JSON.stringify({ event: 'notification_worker_failed', phase: name, code: String(error.code || error.name).slice(0, 64) })) }
      }
      await phase('project', () => projectNotifications(pool, settings))
      await phase('campaigns', () => expandCampaign(transaction))
      await phase('delivery', async () => {
        await recoverDeliveries(pool)
        for (let index = 0; index < 4; index++) {
          const claim = await claimDelivery(transaction)
          if (!claim) break
          await processDelivery(pool, claim, { transaction })
        }
      })
      if (now() - lastPrune > 3600000) {
        lastPrune = now()
        await phase('reminders', () => runDocumentReminderMaintenance(pool))
        await phase('retention', () => pruneNotifications(pool))
      }
    } catch (error) {
      if (error.code !== 'ER_NO_SUCH_TABLE') console.error(JSON.stringify({ event: 'notification_worker_unavailable', code: String(error.code || error.name).slice(0, 64) }))
    } finally { busy = false }
  }
  const timer = setInterval(() => void run(), interval)
  timer.unref()
  workerWakers.set(pool, run)
  void run()
  return () => { clearInterval(timer); workerWakers.delete(pool) }
}

export function wakeNotificationWorker(pool) {
  const run = workerWakers.get(pool)
  if (run) void run()
}
