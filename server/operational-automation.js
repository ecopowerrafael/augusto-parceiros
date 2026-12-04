import express from 'express'
import { randomUUID } from 'node:crypto'
import { getDatabasePool } from './database.js'
import { requireAuth, requireCsrf, requireRole } from './auth.js'

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const eventLabels = { PAYMENT_CONFIRMED: ['Pagamento confirmado', 'Pagamento confirmado; iniciar atendimento operacional.'], DOCUMENT_REQUESTED: ['Documento solicitado', 'Há um documento aguardando envio.'], DOCUMENT_RECEIVED: ['Documento recebido', 'Há um documento aguardando análise.'], DOCUMENT_APPROVED: ['Documento aprovado', 'Um documento foi aprovado.'], DOCUMENT_REPLACEMENT_REQUIRED: ['Documento precisa ser substituído', 'Um documento precisa de correção e novo envio.'], DOCUMENT_GENERATED: ['Documento gerado', 'Um documento foi gerado e está disponível.'], STATUS_CHANGED: ['Andamento alterado', 'O andamento do pedido foi atualizado.'] }

async function visibleOrderWhere(request) {
  if (request.auth.user.role === 'ADMINISTRATOR') return { clause: '1 = 1', params: [] }
  if (request.auth.user.role === 'CLIENT') return { clause: 'o.client_user_id = ?', params: [request.auth.user.id] }
  if (request.auth.user.role === 'PARTNER') return { clause: 'o.partner_company_id IN (SELECT company_id FROM company_members WHERE user_id = ?)', params: [request.auth.user.id] }
  return { clause: '1 = 0', params: [] }
}

async function syncOrderTasks(pool, order) {
  const tasks = []
  const [[pending]] = await pool.execute("SELECT COUNT(*) AS total FROM service_order_document_requests WHERE order_id = ? AND requirement_type = 'REQUIRED' AND status IN ('PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED')", [order.id])
  if (Number(pending?.total || 0) > 0) tasks.push({ code: 'DOCUMENTS_PENDING', type: 'DOCUMENT_REVIEW', title: 'Conferir documentos pendentes', description: `${pending.total} documento(s) aguardam envio ou substituição.`, priority: 'HIGH' })
  if (order.financial_status === 'PAID' && !['COMPLETED', 'CANCELLED'].includes(order.operational_status)) tasks.push({ code: 'START_SERVICE', type: 'SERVICE_PROCESSING', title: 'Iniciar atendimento do pedido', description: 'Pagamento confirmado e pedido aguardando ação operacional.', priority: 'HIGH' })
  if (['IN_ANALYSIS', 'IN_PROCESSING'].includes(order.operational_status)) tasks.push({ code: 'ADVANCE_SERVICE', type: 'SERVICE_PROCESSING', title: 'Atualizar próxima etapa', description: 'O pedido está em andamento e precisa de acompanhamento.', priority: 'NORMAL' })
  for (const task of tasks) await pool.execute('INSERT INTO service_order_tasks (id, order_id, task_code, task_type, title, description, status, priority, metadata_json) VALUES (?, ?, ?, ?, ?, ?, \'OPEN\', ?, ?) ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), priority = VALUES(priority), updated_at = UTC_TIMESTAMP()', [randomUUID(), order.id, task.code, task.type, task.title, task.description, task.priority, JSON.stringify({ source: 'OPERATIONAL_AUTOMATION' })])
}

async function syncNotifications(pool, request) {
  const visible = await visibleOrderWhere(request)
  const [events] = await pool.execute(`SELECT e.id, e.order_id, e.event_type, e.metadata, e.created_at, o.commercial_number FROM order_events e JOIN service_orders o ON o.id = e.order_id WHERE ${visible.clause} ORDER BY e.created_at DESC LIMIT 100`, visible.params)
  for (const event of events) { const label = eventLabels[event.event_type]; if (!label) continue; const recipients = request.auth.user.role === 'ADMINISTRATOR' ? [request.auth.user.id] : [request.auth.user.id]; await pool.execute('INSERT IGNORE INTO user_notifications (id, user_id, order_id, event_key, title, body) VALUES (?, ?, ?, ?, ?, ?)', [randomUUID(), recipients[0], event.order_id, `${event.id}:${recipients[0]}`, label[0], `${label[1]} Pedido ${event.commercial_number}.`]) }
}

export function createOperationalAutomationRouter({ databaseRequired }) {
  const router = express.Router()
  router.use(databaseRequired, requireAuth)
  router.get('/admin/operational-center', requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const [orders] = await pool.execute('SELECT id, service_code, financial_status, operational_status FROM service_orders WHERE financial_status = \'PAID\' AND operational_status NOT IN (\'COMPLETED\', \'CANCELLED\') LIMIT 500'); for (const order of orders) await syncOrderTasks(pool, order)
    const status = String(request.query.status || '').trim().slice(0, 24); const priority = String(request.query.priority || '').trim().slice(0, 16); const serviceCode = String(request.query.serviceCode || '').trim().slice(0, 80); const filters = ['1 = 1']; const params = []; if (status) { filters.push('t.status = ?'); params.push(status) } if (priority) { filters.push('t.priority = ?'); params.push(priority) } if (serviceCode) { filters.push('o.service_code = ?'); params.push(serviceCode) }
    const [tasks] = await pool.execute(`SELECT t.id, t.order_id, t.task_code, t.task_type, t.title, t.description, t.status, t.priority, t.assigned_user_id, t.due_at, t.created_at, o.commercial_number, o.service_code, o.service_name, o.operational_status, o.financial_status FROM service_order_tasks t JOIN service_orders o ON o.id = t.order_id WHERE ${filters.join(' AND ')} ORDER BY FIELD(t.priority, 'URGENT', 'HIGH', 'NORMAL', 'LOW'), t.created_at ASC LIMIT 200`, params)
    const [[metrics]] = await pool.execute("SELECT COUNT(*) AS total, SUM(status = 'OPEN') AS open_tasks, SUM(status = 'IN_PROGRESS') AS in_progress, SUM(status = 'DONE') AS done_tasks FROM service_order_tasks")
    response.json({ tasks, metrics: { total: Number(metrics?.total || 0), open: Number(metrics?.open_tasks || 0), inProgress: Number(metrics?.in_progress || 0), done: Number(metrics?.done_tasks || 0) } })
  }))
  router.patch('/admin/operational-center/tasks/:taskId', requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => { const status = String(request.body?.status || '').toUpperCase(); if (!['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED'].includes(status)) return response.status(400).json({ error: 'TASK_STATUS_INVALID' }); const pool = getDatabasePool(); const [result] = await pool.execute('UPDATE service_order_tasks SET status = ?, assigned_user_id = COALESCE(?, assigned_user_id), updated_at = UTC_TIMESTAMP() WHERE id = ?', [status, request.body?.assignedUserId || null, request.params.taskId]); if (!result.affectedRows) return response.status(404).json({ error: 'TASK_NOT_FOUND' }); response.json({ status }) }))
  router.get('/notifications', asyncRoute(async (request, response) => { const pool = getDatabasePool(); await syncNotifications(pool, request); const page = Math.max(1, Number.parseInt(String(request.query.page || '1'), 10) || 1); const [items] = await pool.execute('SELECT id, order_id, title, body, read_at, created_at FROM user_notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50 OFFSET ?', [request.auth.user.id, (page - 1) * 50]); const [[unread]] = await pool.execute('SELECT COUNT(*) AS total FROM user_notifications WHERE user_id = ? AND read_at IS NULL', [request.auth.user.id]); response.json({ items, unread: Number(unread?.total || 0), page }) }))
  router.patch('/notifications/:id/read', requireCsrf, asyncRoute(async (request, response) => { const [result] = await getDatabasePool().execute('UPDATE user_notifications SET read_at = COALESCE(read_at, UTC_TIMESTAMP()) WHERE id = ? AND user_id = ?', [request.params.id, request.auth.user.id]); if (!result.affectedRows) return response.status(404).json({ error: 'NOTIFICATION_NOT_FOUND' }); response.json({ read: true }) }))
  return router
}
