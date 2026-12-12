/* global process, URL */
import { lookup } from 'node:dns'
import { Buffer } from 'node:buffer'
import { Agent } from 'node:https'
import { BlockList, isIP } from 'node:net'
import { createHmac, timingSafeEqual } from 'node:crypto'
import webPush from 'web-push'
import { config } from './config.js'
import { DEFAULT_BRAND_CONFIG, readPublishedBrandConfig } from './brand-config.js'
import { notificationEmail } from './email-templates.js'
import { classifySmtpError, createSmtpTransport, isSmtpConfigured, readSmtpConfiguration, smtpFrom } from './integrations/smtp.js'
import { accountPaths, applyEmailTemplate, eventTypes, internalDestination, validPushEndpoint, validPushKeys } from './notification-policy.js'
import { activeUnsubscribeSecret, activeVapidConfiguration } from './notification-credentials.js'

const restricted = new BlockList()
for (const [address, prefix] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]]) restricted.addSubnet(address, prefix, 'ipv4')
for (const [address, prefix] of [['::', 96], ['::ffff:0:0', 96], ['64:ff9b::', 96], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['2001:db8::', 32], ['2002::', 16]]) restricted.addSubnet(address, prefix, 'ipv6')
export function isPublicPushAddress(address) {
  const family = isIP(address)
  return Boolean(family && !restricted.check(address, family === 6 ? 'ipv6' : 'ipv4'))
}
const agent = new Agent({
  lookup(host, options, callback) {
    lookup(host, { all: true, family: options.family || 0 }, (error, records) => {
      if (error) return callback(error)
      const allowed = records.filter(({ address }) => isPublicPushAddress(address))
      if (!allowed.length || allowed.length !== records.length) return callback(Object.assign(new Error('PUSH_DNS_INVALID'), { code: 'PUSH_DNS_INVALID' }))
      if (options.all) return callback(null, allowed)
      callback(null, allowed[0].address, allowed[0].family)
    })
  },
})

export function vapidConfiguration(env = process.env) {
  const { VAPID_SUBJECT: subject, VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey } = env
  return /^mailto:[^\s@]+@[^\s@]+$/.test(subject || '') && /^[A-Za-z0-9_-]{87}$/.test(publicKey || '') && /^[A-Za-z0-9_-]{43}$/.test(privateKey || '')
    ? { subject, publicKey, privateKey } : null
}

const signature = (body, secret) => createHmac('sha256', secret).update(`${config.publicBaseUrl}\n${body}`).digest('base64url')
export function unsubscribeToken(userId, category, secret = activeUnsubscribeSecret() || process.env.NOTIFICATIONS_UNSUBSCRIBE_SECRET) {
  if (!secret || secret.length < 32) return null
  const body = Buffer.from(JSON.stringify([userId, category, Date.now() + 90 * 86400000])).toString('base64url')
  return `${body}.${signature(body, secret)}`
}

export function readUnsubscribeToken(token, secret = activeUnsubscribeSecret() || process.env.NOTIFICATIONS_UNSUBSCRIBE_SECRET) {
  if (!secret || secret.length < 32 || !/^[A-Za-z0-9_-]{1,220}\.[A-Za-z0-9_-]{43}$/.test(token || '')) return null
  const [body, received] = token.split('.')
  if (!timingSafeEqual(Buffer.from(received), Buffer.from(signature(body, secret)))) return null
  try {
    const [userId, category, expires] = JSON.parse(Buffer.from(body, 'base64url'))
    return expires > Date.now() ? { userId, category } : null
  } catch { return null }
}

export async function notificationBrand(pool) {
  return readPublishedBrandConfig(pool).catch(() => DEFAULT_BRAND_CONFIG)
}

export function makeEmail({ user, brand, type, title, message, service, status, destination, template, resetUrl, preferences }) {
  const vars = { nome: user.name?.trim().split(/\s+/)[0] || 'cliente', marca: brand.siteName, titulo: title, mensagem: message, servico: service || '', status: status || '' }
  const subject = applyEmailTemplate(template?.subject || '{{titulo}} — {{marca}}', vars).replace(/[\r\n]+/g, ' ').slice(0, 180)
  const body = applyEmailTemplate(template?.message || '{{mensagem}}', vars)
  const path = internalDestination(destination || accountPaths[user.role] || '/', config.publicBaseUrl) || '/'
  return {
    subject,
    ...notificationEmail({
      name: user.name, brand, publicBaseUrl: config.publicBaseUrl, title, message: body.trim() ? body : message, service, status, preferences,
      destination: resetUrl || new URL(path, config.publicBaseUrl).href,
      cta: type === 'PASSWORD_RESET' ? 'Redefinir minha senha' : 'Acessar plataforma',
      note: type === 'PASSWORD_RESET' ? 'O link é válido por 30 minutos e pode ser usado uma única vez. Se você não solicitou a alteração, ignore esta mensagem.' : '',
    }),
  }
}

export async function passwordNotificationEmail(pool, user, brand, resetUrl) {
  let template
  try { [[template]] = await pool.execute("SELECT subject, message FROM notification_templates WHERE event_type = 'PASSWORD_RESET'") } catch (error) {
    if (error.code !== 'ER_NO_SUCH_TABLE') throw error
  }
  const [, title, message] = eventTypes.PASSWORD_RESET
  return makeEmail({ user, brand, type: 'PASSWORD_RESET', title, message, template, resetUrl })
}

export async function sendNotificationEmail(pool, { user, email, headers, messageId }) {
  const smtp = await readSmtpConfiguration(pool)
  if (!isSmtpConfigured(smtp)) throw Object.assign(new Error('SMTP_CONFIGURATION_INCOMPLETE'), { code: 'SMTP_CONFIGURATION_INCOMPLETE' })
  const info = await createSmtpTransport(smtp).sendMail({ from: smtpFrom(smtp), to: user.email, ...email, headers, messageId, disableFileAccess: true, disableUrlAccess: true })
  if (!info.accepted?.length) throw Object.assign(new Error('SMTP_RECIPIENT_REJECTED'), { code: 'SMTP_RECIPIENT_REJECTED', responseCode: 550 })
}

export async function sendNotificationPush({ device, notificationId }) {
  const keys = { p256dh: device.p256dh, auth: device.auth_secret }
  if (!validPushEndpoint(device.endpoint) || !validPushKeys(keys)) throw Object.assign(new Error('PUSH_SUBSCRIPTION_INVALID'), { code: 'PUSH_SUBSCRIPTION_INVALID' })
  const vapidDetails = activeVapidConfiguration() || vapidConfiguration()
  if (!vapidDetails) throw Object.assign(new Error('PUSH_CONFIGURATION_INCOMPLETE'), { code: 'PUSH_CONFIGURATION_INCOMPLETE' })
  await webPush.sendNotification({ endpoint: device.endpoint, keys }, JSON.stringify({ notificationId, deviceId: device.id }), {
    vapidDetails, agent, timeout: 10000, TTL: 120, urgency: 'normal', topic: notificationId.replaceAll('-', '').slice(0, 32),
  })
}

export function classifyDeliveryFailure(channel, error) {
  if (channel === 'PUSH') {
    const status = Number(error.statusCode || 0)
    if ([404, 410].includes(status) || error.code === 'PUSH_SUBSCRIPTION_INVALID') return { code: 'PUSH_SUBSCRIPTION_INVALID', removeDevice: true, outcome: 'FAILED' }
    if (status === 429 || status >= 500) return { code: status === 429 ? 'PUSH_RATE_LIMITED' : 'PUSH_UNAVAILABLE', outcome: 'RETRY' }
    if (!status && ['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN'].includes(error.code)) return { code: 'PUSH_CONNECTION_FAILED', outcome: 'RETRY' }
    return { code: status ? 'PUSH_REJECTED' : 'PUSH_TRANSPORT_ERROR', outcome: status || String(error.code).startsWith('PUSH_') ? 'FAILED' : 'UNKNOWN' }
  }
  const status = Number(error.responseCode || 0)
  const code = classifySmtpError(error)
  if ((status >= 400 && status < 500) || ['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN'].includes(error.code)) return { code, outcome: 'RETRY' }
  return { code, outcome: status || ['SMTP_CONFIGURATION_INCOMPLETE', 'SMTP_AUTH_FAILED', 'SMTP_CREDENTIAL_INVALID', 'SMTP_TLS_FAILED'].includes(code) ? 'FAILED' : 'UNKNOWN' }
}
