import { projectEvent, notificationSettings } from './notification-store.js'
import { parseJson, walletPaths } from './notification-policy.js'

const orderTypes = {
  PAYMENT_CONFIRMED: 'PAYMENT_CONFIRMED',
  DOCUMENT_REQUESTED: 'DOCUMENT_REQUESTED',
  DOCUMENT_SENT: 'DOCUMENT_SENT',
  DOCUMENT_APPROVED: 'DOCUMENT_APPROVED',
  DOCUMENT_REJECTED: 'DOCUMENT_PENDING',
  DOCUMENT_REPLACEMENT_REQUIRED: 'DOCUMENT_PENDING',
  DOCUMENT_EXTERNAL_APPROVED: 'DOCUMENT_APPROVED',
  DOCUMENT_EXTERNAL_RECEIVED: 'DOCUMENT_SENT',
  STATUS_CHANGED: 'ORDER_UPDATED',
  STATUS_RECONCILED: 'ORDER_UPDATED',
  PARTNER_HONORARIA_AUTO_SETTLED: 'EXTERNAL_HONORARIA',
}
const progress = {
  COMPLETED: ['ORDER_COMPLETED', 'Concluído'],
  AWAITING_CSV: ['ORDER_AUTHORIZATION', 'Aguardando autorização ou CSV'],
  AWAITING_INSPECTION: ['ORDER_INSPECTION', 'Aguardando vistoria'],
  DOCUMENTATION_PENDING: ['ORDER_UPDATED', 'Aguardando documentos'],
  DOCUMENTS_RECEIVED: ['ORDER_UPDATED', 'Documentos recebidos'],
  IN_ANALYSIS: ['ORDER_UPDATED', 'Em análise'],
  IN_PROCESSING: ['ORDER_UPDATED', 'Em processamento'],
  PROTOCOLLED: ['ORDER_UPDATED', 'Protocolado'],
  CANCELLED: ['ORDER_UPDATED', 'Cancelado'],
}
const auditTypes = {
  PARTNER_ACTIVE: 'REGISTRATION_APPROVED', PARTNER_REJECTED: 'REGISTRATION_REJECTED',
  REPRESENTATIVE_ACTIVE: 'REGISTRATION_APPROVED', REPRESENTATIVE_REJECTED: 'REGISTRATION_REJECTED',
  WITHDRAWAL_REQUESTED: 'WITHDRAWAL_REQUESTED', REPRESENTATIVE_WITHDRAWAL_REQUESTED: 'WITHDRAWAL_REQUESTED',
  WITHDRAWAL_APPROVED: 'WITHDRAWAL_UPDATED', WITHDRAWAL_PAID: 'WITHDRAWAL_UPDATED',
  WITHDRAWAL_REJECTED: 'WITHDRAWAL_UPDATED', WITHDRAWAL_CANCELLED: 'WITHDRAWAL_UPDATED',
}
const columns = 'id, role, status, email'
const orderEnvironment = `COALESCE(
  (SELECT IF(MIN(p.environment) = 'PRODUCTION' AND MAX(p.environment) = 'PRODUCTION','PRODUCTION','TEST')
    FROM order_payments p WHERE p.order_id = o.id AND p.status IN ('APPROVED','PROCESSED') HAVING COUNT(*) > 0),
  'TEST')`
const userRows = async (connection, userId) => userId ? (await connection.execute(`SELECT ${columns} FROM users WHERE id = ?`, [userId]))[0] : []
const admins = async (connection) => (await connection.execute(`SELECT ${columns} FROM users WHERE role = 'ADMINISTRATOR' AND status = 'ACTIVE'`))[0]
const owners = async (connection, companyId, pending = false) => !companyId ? [] : (await connection.execute(`SELECT u.id, u.role, u.status, u.email FROM company_members m
  JOIN users u ON u.id = m.user_id JOIN partner_companies c ON c.id = m.company_id
  WHERE m.company_id = ? AND m.company_role = 'OWNER' AND u.role = 'PARTNER' ${pending ? '' : "AND c.status = 'ACTIVE' AND u.status = 'ACTIVE'"}`, [companyId]))[0]

function withScope(recipient, destination, scopeKind, scopeId) {
  return { ...recipient, notificationScope: { destination, scopeKind, scopeId } }
}

export async function orderRecipients(connection, event) {
  const [[order]] = await connection.execute('SELECT id, client_user_id, partner_user_id, partner_company_id, contracting_mode FROM service_orders WHERE id = ?', [event.orderId])
  if (!order) return []
  const adminRecipients = event.forAdmin ? await admins(connection) : []
  const people = event.recipientId
    ? await userRows(connection, event.recipientId)
    : event.partnerOnly
      ? await owners(connection, order.partner_company_id)
      : [...await userRows(connection, order.client_user_id), ...await userRows(connection, order.partner_user_id), ...await owners(connection, order.partner_company_id)]
  return [...people, ...adminRecipients].filter((user) => !event.excludeActor || user.id !== event.actorId).map((user) => {
    const scope = event.scopeKind || 'ORDER'
    const path = user.role === 'ADMINISTRATOR' ? '/admin/servicos-solicitados' : user.role === 'PARTNER' ? '/parceiro/servico' : '/cliente/pedido'
    return withScope(user, `${path}/${order.id}`, scope, event.scopeId || order.id)
  })
}

function orderEvent(row) {
  const metadata = parseJson(row.metadata)
  if (metadata.source === 'BASIC_OPERATIONAL_REQUIREMENT_BACKFILL' || metadata.recoveredFromFinancialStatus || metadata.source === 'AUTOMATIC_RECOVERY') return null
  const [type, displayStatus] = progress[row.event_type === 'STATUS_CHANGED' ? metadata.to : ''] || [orderTypes[row.event_type]]
  if (!type) return null
  const isDocument = ['DOCUMENT_REQUESTED', 'DOCUMENT_SENT', 'DOCUMENT_APPROVED', 'DOCUMENT_PENDING'].includes(type)
  const scopeKind = isDocument && metadata.documentId ? 'DOCUMENT' : isDocument && metadata.requestId ? 'REQUEST' : 'ORDER'
  return {
    key: row.event_type === 'PAYMENT_CONFIRMED' ? `payment:${row.order_id}` : `order:${row.id}`, type, displayStatus, orderId: row.order_id, service: row.service_name,
    environment: row.financial_environment || 'TEST', scopeKind, scopeId: scopeKind === 'DOCUMENT' ? metadata.documentId : scopeKind === 'REQUEST' ? metadata.requestId : row.order_id,
    actorId: row.actor_user_id, forAdmin: type === 'PAYMENT_CONFIRMED', partnerOnly: type === 'EXTERNAL_HONORARIA',
  }
}

// Source rows already participate in the business transaction. Projection never
// changes those rows, and the event marker and fan-out commit together.
export async function projectNotifications(pool, settings) {
  const start = settings.started_at
  const [orders] = await pool.execute(`SELECT e.*, o.service_name,
    ${orderEnvironment} AS financial_environment
    FROM order_events e JOIN service_orders o ON o.id=e.order_id
    WHERE e.created_at > ? AND e.created_at >= UTC_TIMESTAMP() - INTERVAL 90 DAY
      AND e.event_type IN (${Object.keys(orderTypes).map(() => '?').join(',')})
      AND NOT EXISTS (SELECT 1 FROM notification_events n WHERE n.event_key = IF(e.event_type='PAYMENT_CONFIRMED',CONCAT('payment:',e.order_id),CONCAT('order:',e.id)))
    ORDER BY e.created_at,e.id LIMIT 24`, [start, ...Object.keys(orderTypes)])
  for (const row of orders) {
    const event = orderEvent(row)
    if (event) await projectEvent(event, orderRecipients, settings)
    else await pool.execute('INSERT IGNORE INTO notification_events (event_key) VALUES (?)', [row.event_type === 'PAYMENT_CONFIRMED' ? `payment:${row.order_id}` : `order:${row.id}`])
  }
  const [documents] = await pool.execute(`SELECT e.id,e.order_id,e.document_id,e.event_type,e.actor_user_id,e.metadata,d.recipient_user_id,o.service_name,
    ${orderEnvironment} AS financial_environment
    FROM service_order_document_events e JOIN service_order_documents d ON d.id=e.document_id JOIN service_orders o ON o.id=e.order_id
    WHERE e.created_at > ? AND e.created_at >= UTC_TIMESTAMP() - INTERVAL 90 DAY AND e.event_type IN ('DOCUMENT_RECEIVED','DOCUMENT_REMINDER')
      AND NOT EXISTS (SELECT 1 FROM notification_events n WHERE n.event_key=IF(e.event_type='DOCUMENT_REMINDER',
        CONCAT('reminder:',e.document_id,':',COALESCE(JSON_UNQUOTE(JSON_EXTRACT(e.metadata,'$.stage')),'DUE')),CONCAT('document:',e.id))) ORDER BY e.created_at,e.id LIMIT 24`, [start])
  for (const row of documents) {
    const reminder = row.event_type === 'DOCUMENT_REMINDER'
    const event = {
      key: reminder ? `reminder:${row.document_id}:${parseJson(row.metadata).stage || 'DUE'}` : `document:${row.id}`, type: reminder ? 'DOCUMENT_REMINDER' : 'DOCUMENT_SENT', orderId: row.order_id,
      scopeKind: 'DOCUMENT', scopeId: row.document_id, service: row.service_name, recipientId: row.recipient_user_id,
      actorId: row.actor_user_id, excludeActor: !reminder, forAdmin: true, environment: row.financial_environment || 'TEST',
    }
    await projectEvent(event, orderRecipients, settings)
  }
  const [accounts] = await pool.execute(`SELECT u.id,u.role,u.status,u.email FROM users u
    WHERE u.created_at > ? AND u.created_at >= UTC_TIMESTAMP() - INTERVAL 90 DAY AND u.role IN ('CLIENT','PARTNER','REPRESENTATIVE')
      AND NOT EXISTS (SELECT 1 FROM notification_events n WHERE n.event_key=CONCAT('account:',u.id))
    ORDER BY u.created_at,u.id LIMIT 24`, [start])
  for (const user of accounts) {
    const client = user.role === 'CLIENT'
    await projectEvent({ key: `account:${user.id}`, type: client ? 'WELCOME' : user.status === 'ACTIVE' ? 'REGISTRATION_APPROVED' : 'REGISTRATION_REQUESTED' },
      async (connection) => [user, ...(!client ? (await admins(connection)).map((admin) => withScope(admin, user.role === 'PARTNER' ? '/admin/parceiros' : '/admin/representantes')) : [])], settings)
  }
  const [budgets] = await pool.execute(`SELECT b.id,b.client_user_id,b.partner_user_id,b.partner_company_id,b.service_name FROM budgets b
    WHERE b.created_at > ? AND b.created_at >= UTC_TIMESTAMP() - INTERVAL 90 DAY AND b.status = 'AVAILABLE'
      AND (b.client_user_id IS NOT NULL OR b.partner_user_id IS NOT NULL)
      AND NOT EXISTS (SELECT 1 FROM notification_events n WHERE n.event_key=CONCAT('budget:',b.id)) ORDER BY b.created_at,b.id LIMIT 24`, [start])
  for (const budget of budgets) {
    await projectEvent({ key: `budget:${budget.id}`, type: 'BUDGET_READY', service: budget.service_name }, async (connection) =>
      [...await userRows(connection, budget.client_user_id), ...await userRows(connection, budget.partner_user_id)].map((user) =>
        withScope(user, user.role === 'PARTNER' ? '/parceiro/orcamentos' : `/cliente/orcamento/${budget.id}`, 'BUDGET', budget.id)), settings)
  }
  await projectAudit(pool, settings)
  await projectFinancialAndReferrals(pool, settings)
}

async function projectAudit(pool, settings) {
  const actions = Object.keys(auditTypes)
  const [items] = await pool.execute(`SELECT a.id,a.action,a.entity_id,a.entity_type FROM audit_logs a
    WHERE a.created_at > ? AND a.created_at >= UTC_TIMESTAMP() - INTERVAL 90 DAY AND a.action IN (${actions.map(() => '?').join(',')})
      AND NOT EXISTS (SELECT 1 FROM notification_events n WHERE n.event_key=CONCAT('audit:',a.id)) ORDER BY a.id LIMIT 24`, [settings.started_at, ...actions])
  for (const row of items) {
    const type = auditTypes[row.action]
    const key = `audit:${row.id}`
    if (type.startsWith('REGISTRATION')) {
      await projectEvent({ key, type, destination: '/login' }, (connection) => row.entity_type === 'partner_company' ? owners(connection, row.entity_id, true) : userRows(connection, row.entity_id), settings)
      continue
    }
    const [[withdrawal]] = await pool.execute('SELECT partner_company_id, beneficiary_user_id, financial_environment FROM withdrawal_requests WHERE id = ?', [row.entity_id])
    const displayStatus = { APPROVED: 'Aprovado', PAID: 'Pago', REJECTED: 'Recusado', CANCELLED: 'Cancelado' }[row.action.split('_').at(-1)]
    await projectEvent({ key, type, displayStatus, environment: withdrawal?.financial_environment || 'TEST' }, async (connection) => {
      if (!withdrawal) return []
      return [...await owners(connection, withdrawal.partner_company_id), ...await userRows(connection, withdrawal.beneficiary_user_id), ...await admins(connection)]
        .map((user) => withScope(user, walletPaths[user.role], user.role === 'PARTNER' ? 'COMPANY' : null, withdrawal.partner_company_id))
    }, settings)
  }
}

async function projectFinancialAndReferrals(pool, settings) {
  const [ledger] = await pool.execute(`SELECT l.id,l.partner_company_id,l.beneficiary_user_id,l.financial_environment FROM wallet_ledger l
    WHERE l.created_at > ? AND l.created_at >= UTC_TIMESTAMP() - INTERVAL 90 DAY AND l.entry_type='COMMISSION_CREDIT'
      AND NOT EXISTS (SELECT 1 FROM notification_events n WHERE n.event_key=CONCAT('ledger:',l.id)) ORDER BY l.created_at,l.id LIMIT 24`, [settings.started_at])
  for (const entry of ledger) {
    await projectEvent({ key: `ledger:${entry.id}`, type: 'COMMISSION_RELEASED', environment: entry.financial_environment }, async (connection) =>
      (entry.beneficiary_user_id ? await userRows(connection, entry.beneficiary_user_id) : await owners(connection, entry.partner_company_id))
        .map((user) => withScope(user, walletPaths[user.role], user.role === 'PARTNER' ? 'COMPANY' : null, entry.partner_company_id)), settings)
  }
  const [referrals] = await pool.execute(`SELECT a.id,a.partner_company_id,a.client_user_id FROM referral_events a
    WHERE a.created_at > ? AND a.created_at >= UTC_TIMESTAMP() - INTERVAL 90 DAY AND a.accepted=1 AND a.client_user_id IS NOT NULL
      AND a.event_type IN ('ATTRIBUTED','CLIENT_ASSOCIATED')
      AND NOT EXISTS (SELECT 1 FROM notification_events n WHERE n.event_key=CONCAT('referral:',a.client_user_id,':',a.partner_company_id))
    ORDER BY a.created_at,a.id LIMIT 24`, [settings.started_at])
  for (const ref of referrals) {
    await projectEvent({ key: `referral:${ref.client_user_id}:${ref.partner_company_id}`, type: 'CLIENT_REFERRED' }, async (connection) =>
      (await owners(connection, ref.partner_company_id)).map((user) => withScope(user, '/parceiro/indicacoes', 'COMPANY', ref.partner_company_id)), settings)
  }
  const [links] = await pool.execute(`SELECT l.id,l.representative_user_id,l.partner_company_id FROM representative_partner_links l
    WHERE l.created_at > ? AND l.created_at >= UTC_TIMESTAMP() - INTERVAL 90 DAY AND l.status='ACTIVE'
      AND NOT EXISTS (SELECT 1 FROM notification_events n WHERE n.event_key=CONCAT('representative:',l.id))
    ORDER BY l.created_at,l.id LIMIT 24`, [settings.started_at])
  for (const link of links) {
    await projectEvent({ key: `representative:${link.id}`, type: 'PARTNER_LINKED' }, async (connection) =>
      (await userRows(connection, link.representative_user_id)).map((user) => withScope(user, '/representante/parceiros')), settings)
  }
  try {
    const [direct] = await pool.execute(`SELECT r.id, r.representative_user_id, r.client_user_id
      FROM representative_client_referrals r
      WHERE r.client_user_id IS NOT NULL AND r.created_at > ? AND r.created_at >= UTC_TIMESTAMP() - INTERVAL 90 DAY
        AND NOT EXISTS (SELECT 1 FROM notification_events n WHERE n.event_key = CONCAT('representative-direct:', r.id))
      ORDER BY r.created_at, r.id LIMIT 24`, [settings.started_at])
    for (const referral of direct) {
      await projectEvent({ key: `representative-direct:${referral.id}`, type: 'CLIENT_REFERRED' }, async (connection) =>
        (await userRows(connection, referral.representative_user_id)).map((user) => withScope(user, '/representante')), settings)
    }
  } catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error }
}

export async function projectInstalledNotifications(pool) {
  const settings = await notificationSettings(pool)
  if (settings) await projectNotifications(pool, settings)
}
