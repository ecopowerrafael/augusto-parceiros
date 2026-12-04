import express from 'express'
import { randomUUID } from 'node:crypto'
import { getDatabasePool } from './database.js'
import { requireAuth, requireCsrf, requireRole } from './auth.js'

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const eventLabels = { PAYMENT_CONFIRMED: ['Pagamento confirmado', 'Pagamento confirmado; iniciar atendimento operacional.'], DOCUMENT_REQUESTED: ['Documento solicitado', 'Há um documento aguardando envio.'], DOCUMENT_RECEIVED: ['Documento recebido', 'Há um documento aguardando análise.'], DOCUMENT_APPROVED: ['Documento aprovado', 'Um documento foi aprovado.'], DOCUMENT_REPLACEMENT_REQUIRED: ['Documento precisa ser substituído', 'Um documento precisa de correção e novo envio.'], DOCUMENT_GENERATED: ['Documento gerado', 'Um documento foi gerado e está disponível.'], DOCUMENT_REMINDER: ['Lembrete documental', 'Um prazo documental se aproxima ou exige acompanhamento.'], STATUS_CHANGED: ['Andamento alterado', 'O andamento do pedido foi atualizado.'] }

async function visibleOrderWhere(request) {
  if (request.auth.user.role === 'ADMINISTRATOR') return { clause: '1 = 1', params: [] }
  if (request.auth.user.role === 'CLIENT') return { clause: 'o.client_user_id = ?', params: [request.auth.user.id] }
  if (request.auth.user.role === 'PARTNER') return { clause: 'o.partner_company_id IN (SELECT company_id FROM company_members WHERE user_id = ?)', params: [request.auth.user.id] }
  return { clause: '1 = 0', params: [] }
}

export function deriveOperationalTasks({ order, pendingCount = 0, signatureCount = 0 }) {
  const tasks = []
  if (Number(pendingCount) > 0) tasks.push({ code: 'DOCUMENTS_PENDING', type: 'DOCUMENT_REVIEW', title: 'Conferir documentos pendentes', description: `${pendingCount} documento(s) aguardam envio ou substituição.`, priority: 'HIGH' })
  if (Number(signatureCount) > 0) tasks.push({ code: 'SIGNATURES_PENDING', type: 'SIGNATURE_REVIEW', title: 'Acompanhar assinaturas pendentes', description: `${signatureCount} documento(s) aguardam assinatura ou devolução.`, priority: 'HIGH' })
  if (order.financial_status === 'PAID' && !['COMPLETED', 'CANCELLED'].includes(order.operational_status)) tasks.push({ code: 'START_SERVICE', type: 'SERVICE_PROCESSING', title: 'Iniciar atendimento do pedido', description: 'Pagamento confirmado e pedido aguardando ação operacional.', priority: 'HIGH' })
  if (order.operational_status === 'IN_ANALYSIS') tasks.push({ code: 'TECHNICAL_REVIEW', type: 'SERVICE_PROCESSING', title: 'Revisar requisitos técnicos', description: 'O pedido está em análise e precisa de decisão operacional.', priority: 'NORMAL' })
  if (order.operational_status === 'IN_PROCESSING') tasks.push({ code: 'ADVANCE_SERVICE', type: 'SERVICE_PROCESSING', title: 'Atualizar próxima etapa', description: 'O pedido está em andamento e precisa de acompanhamento.', priority: 'NORMAL' })
  if (order.operational_status === 'AWAITING_INSPECTION') tasks.push({ code: 'INSPECTION_PENDING', type: 'INSPECTION', title: 'Acompanhar vistoria', description: 'A vistoria necessária ainda não foi concluída.', priority: 'HIGH' })
  if (order.operational_status === 'AWAITING_CSV') tasks.push({ code: 'AUTHORIZATION_PENDING', type: 'AUTHORIZATION', title: 'Acompanhar autorização ou CSV', description: 'Há uma exigência operacional aguardando conferência.', priority: 'HIGH' })
  if (order.operational_status === 'PROTOCOLLED') tasks.push({ code: 'COMPLETION_REVIEW', type: 'COMPLETION', title: 'Conferir conclusão do processo', description: 'O pedido está protocolado e aguarda encerramento operacional.', priority: 'NORMAL' })
  return tasks
}

async function syncOrderTasks(pool, order) {
  const [[pending]] = await pool.execute("SELECT COUNT(*) AS total FROM service_order_document_requests WHERE order_id = ? AND requirement_type = 'REQUIRED' AND status IN ('PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED')", [order.id])
  const [[signatures]] = await pool.execute("SELECT COUNT(*) AS total FROM service_order_document_requests WHERE order_id = ? AND requires_signature = 1 AND status NOT IN ('APPROVED', 'CANCELLED')", [order.id])
  const tasks = deriveOperationalTasks({ order, pendingCount: pending?.total || 0, signatureCount: signatures?.total || 0 })
  const taskCodes = tasks.map((task) => task.code)
  if (taskCodes.length) await pool.execute(`UPDATE service_order_tasks SET status = 'DONE', updated_at = UTC_TIMESTAMP() WHERE order_id = ? AND status IN ('OPEN', 'IN_PROGRESS') AND task_code NOT IN (${taskCodes.map(() => '?').join(', ')})`, [order.id, ...taskCodes])
  else await pool.execute("UPDATE service_order_tasks SET status = 'DONE', updated_at = UTC_TIMESTAMP() WHERE order_id = ? AND status IN ('OPEN', 'IN_PROGRESS')", [order.id])
  for (const task of tasks) {
    const stepCode = task.code === 'DOCUMENTS_PENDING' ? 'DOCUMENT_REVIEW' : task.code === 'SIGNATURES_PENDING' ? 'SIGNATURE' : task.code === 'START_SERVICE' || task.code === 'AUTHORIZATION_PENDING' ? 'AUTHORIZATION' : task.code === 'INSPECTION_PENDING' ? 'INSPECTION' : task.code === 'COMPLETION_REVIEW' ? 'COMPLETION' : 'TECHNICAL_REVIEW'
    const [[step]] = await pool.execute('SELECT id FROM operational_workflow_steps WHERE service_code = ? AND step_code = ? AND is_active = 1 LIMIT 1', [order.service_code, stepCode])
    await pool.execute('INSERT INTO service_order_tasks (id, order_id, step_id, task_code, task_type, title, description, status, priority, metadata_json) VALUES (?, ?, ?, ?, ?, ?, ?, \'OPEN\', ?, ?) ON DUPLICATE KEY UPDATE step_id = VALUES(step_id), title = VALUES(title), description = VALUES(description), priority = VALUES(priority), updated_at = UTC_TIMESTAMP()', [randomUUID(), order.id, step?.id || null, task.code, task.type, task.title, task.description, task.priority, JSON.stringify({ source: 'OPERATIONAL_AUTOMATION' })])
  }
}

async function syncNotifications(pool, request) {
  const visible = await visibleOrderWhere(request)
  const [events] = await pool.execute(`SELECT e.id, e.order_id, e.event_type, e.metadata, e.created_at, o.commercial_number FROM order_events e JOIN service_orders o ON o.id = e.order_id WHERE ${visible.clause} ORDER BY e.created_at DESC LIMIT 100`, visible.params)
  try {
    const [reminders] = await pool.execute(`SELECT e.id, e.order_id, 'DOCUMENT_REMINDER' AS event_type, e.metadata, e.created_at, o.commercial_number FROM service_order_document_events e JOIN service_orders o ON o.id = e.order_id WHERE e.event_type = 'DOCUMENT_REMINDER' AND ${visible.clause} ORDER BY e.created_at DESC LIMIT 100`, visible.params)
    events.push(...reminders)
  } catch (error) {
    if (error?.code !== 'ER_NO_SUCH_TABLE') throw error
  }
  for (const event of events) {
    const label = eventLabels[event.event_type]
    if (!label) continue
    const recipients = new Set()
    const [[order]] = await pool.execute('SELECT client_user_id, partner_company_id FROM service_orders WHERE id = ? LIMIT 1', [event.order_id])
    if (order?.client_user_id) recipients.add(order.client_user_id)
    if (order?.partner_company_id) {
      const [members] = await pool.execute('SELECT cm.user_id FROM company_members cm JOIN users u ON u.id = cm.user_id WHERE cm.company_id = ? AND u.status = \'ACTIVE\'', [order.partner_company_id])
      members.forEach((member) => recipients.add(member.user_id))
    }
    if (request.auth.user.role === 'ADMINISTRATOR') {
      const [admins] = await pool.execute("SELECT id FROM users WHERE role = 'ADMINISTRATOR' AND status = 'ACTIVE'")
      admins.forEach((admin) => recipients.add(admin.id))
    }
    for (const recipient of recipients) await pool.execute('INSERT IGNORE INTO user_notifications (id, user_id, order_id, event_key, title, body) VALUES (?, ?, ?, ?, ?, ?)', [randomUUID(), recipient, event.order_id, `${event.id}:${recipient}`, label[0], `${label[1]} Pedido ${event.commercial_number}.`])
  }
}

async function readOperationalMetrics(pool) {
  const [[summary]] = await pool.execute(`SELECT
    SUM(financial_status = 'PAID' AND operational_status NOT IN ('COMPLETED', 'CANCELLED')) AS paid_waiting,
    SUM(operational_status NOT IN ('COMPLETED', 'CANCELLED') AND financial_status = 'PAID') AS processes,
    SUM(operational_status NOT IN ('COMPLETED', 'CANCELLED') AND updated_at < UTC_TIMESTAMP() - INTERVAL 7 DAY) AS stalled,
    AVG(CASE WHEN operational_status = 'COMPLETED' THEN TIMESTAMPDIFF(HOUR, accepted_at, updated_at) END) AS average_processing_hours
    FROM service_orders`)
  const [[documents]] = await pool.execute(`SELECT
    SUM(status IN ('PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED')) AS documents_pending,
    SUM(status = 'RECEIVED') AS documents_awaiting_review,
    SUM(requires_signature = 1 AND status NOT IN ('APPROVED', 'CANCELLED')) AS signatures_pending
    FROM service_order_document_requests`)
  const [bottleneckRows] = await pool.execute("SELECT task_code, COUNT(*) AS total FROM service_order_tasks WHERE status IN ('OPEN', 'IN_PROGRESS') GROUP BY task_code ORDER BY total DESC, task_code ASC")
  return {
    paidWaiting: Number(summary?.paid_waiting || 0), processes: Number(summary?.processes || 0), stalled: Number(summary?.stalled || 0),
    averageProcessingHours: summary?.average_processing_hours == null ? null : Number(summary.average_processing_hours),
    documentsPending: Number(documents?.documents_pending || 0), documentsAwaitingReview: Number(documents?.documents_awaiting_review || 0), signaturesPending: Number(documents?.signatures_pending || 0),
    bottlenecks: bottleneckRows.map((row) => ({ taskCode: row.task_code, total: Number(row.total) }))
  }
}

export function createOperationalAutomationRouter({ databaseRequired }) {
  const router = express.Router()
  router.use(databaseRequired, requireAuth)
  router.get('/admin/operational-center/workflow', requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => {
    try {
      const [steps] = await getDatabasePool().execute('SELECT id, service_code, step_code, name, description, sequence_no, condition_json, required_document_codes_json, responsible_role, is_active FROM operational_workflow_steps ORDER BY service_code, sequence_no, step_code')
      response.json({ steps })
    } catch (error) {
      if (error?.code === 'ER_NO_SUCH_TABLE') return response.status(503).json({ error: 'OPERATIONAL_WORKFLOW_NOT_INSTALLED' })
      throw error
    }
  }))
  router.patch('/admin/operational-center/workflow/:stepId', requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const body = request.body || {}
    const name = String(body.name || '').trim().slice(0, 180)
    const description = String(body.description || '').trim().slice(0, 1000)
    const sequenceNo = Math.max(1, Math.min(999, Number.parseInt(String(body.sequenceNo || '1'), 10) || 1))
    const responsibleRole = String(body.responsibleRole || 'ADMINISTRATOR').trim().toUpperCase()
    if (!name || !['ADMINISTRATOR', 'PARTNER', 'CLIENT', 'COLLABORATOR'].includes(responsibleRole)) return response.status(400).json({ error: 'OPERATIONAL_WORKFLOW_INVALID' })
    let conditionJson = '{}'; let documentCodes = []
    try {
      const parsedCondition = body.conditionJson == null || body.conditionJson === '' ? {} : (typeof body.conditionJson === 'string' ? JSON.parse(body.conditionJson) : body.conditionJson)
      if (!parsedCondition || typeof parsedCondition !== 'object' || Array.isArray(parsedCondition)) throw new Error('condition')
      conditionJson = JSON.stringify(parsedCondition)
      const rawDocumentCodes = typeof body.requiredDocumentCodes === 'string' ? JSON.parse(body.requiredDocumentCodes) : body.requiredDocumentCodes
      documentCodes = Array.isArray(rawDocumentCodes) ? rawDocumentCodes.map((code) => String(code).trim().slice(0, 80)).filter(Boolean).slice(0, 50) : []
    } catch { return response.status(400).json({ error: 'OPERATIONAL_WORKFLOW_JSON_INVALID' }) }
    try {
      const [result] = await getDatabasePool().execute('UPDATE operational_workflow_steps SET name = ?, description = ?, sequence_no = ?, condition_json = ?, required_document_codes_json = ?, responsible_role = ?, is_active = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [name, description || null, sequenceNo, conditionJson, JSON.stringify(documentCodes), responsibleRole, body.isActive === false ? 0 : 1, request.params.stepId])
      if (!result.affectedRows) return response.status(404).json({ error: 'OPERATIONAL_WORKFLOW_STEP_NOT_FOUND' })
      response.json({ updated: true })
    } catch (error) {
      if (error?.code === 'ER_NO_SUCH_TABLE') return response.status(503).json({ error: 'OPERATIONAL_WORKFLOW_NOT_INSTALLED' })
      throw error
    }
  }))
  router.get('/admin/operational-center', requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const [orders] = await pool.execute('SELECT id, service_code, financial_status, operational_status FROM service_orders WHERE financial_status = \'PAID\' AND operational_status NOT IN (\'COMPLETED\', \'CANCELLED\') LIMIT 500'); for (const order of orders) await syncOrderTasks(pool, order)
    const status = String(request.query.status || '').trim().slice(0, 24); const priority = String(request.query.priority || '').trim().slice(0, 16); const serviceCode = String(request.query.serviceCode || '').trim().slice(0, 80); const assignedUserId = String(request.query.assignedUserId || '').trim().slice(0, 36); const filters = ['1 = 1']; const params = []; if (status) { filters.push('t.status = ?'); params.push(status) } if (priority) { filters.push('t.priority = ?'); params.push(priority) } if (serviceCode) { filters.push('o.service_code = ?'); params.push(serviceCode) } if (assignedUserId) { filters.push('t.assigned_user_id = ?'); params.push(assignedUserId) }
    const [tasks] = await pool.execute(`SELECT t.id, t.order_id, t.task_code, t.task_type, t.title, t.description, t.status, t.priority, t.assigned_user_id, t.due_at, t.created_at, o.commercial_number, o.service_code, o.service_name, o.operational_status, o.financial_status FROM service_order_tasks t JOIN service_orders o ON o.id = t.order_id WHERE ${filters.join(' AND ')} ORDER BY FIELD(t.priority, 'URGENT', 'HIGH', 'NORMAL', 'LOW'), t.created_at ASC LIMIT 200`, params)
    const [[metrics]] = await pool.execute("SELECT COUNT(*) AS total, SUM(status = 'OPEN') AS open_tasks, SUM(status = 'IN_PROGRESS') AS in_progress, SUM(status = 'DONE') AS done_tasks FROM service_order_tasks")
    const [responsibles] = await pool.execute("SELECT id, name FROM users WHERE role = 'ADMINISTRATOR' AND status = 'ACTIVE' ORDER BY name ASC")
    response.json({ tasks, responsibles, metrics: { total: Number(metrics?.total || 0), open: Number(metrics?.open_tasks || 0), inProgress: Number(metrics?.in_progress || 0), done: Number(metrics?.done_tasks || 0), ...(await readOperationalMetrics(pool)) } })
  }))
  router.patch('/admin/operational-center/tasks/:taskId', requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => { const status = String(request.body?.status || '').toUpperCase(); if (!['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED'].includes(status)) return response.status(400).json({ error: 'TASK_STATUS_INVALID' }); const pool = getDatabasePool(); const [result] = await pool.execute('UPDATE service_order_tasks SET status = ?, assigned_user_id = COALESCE(?, assigned_user_id), updated_at = UTC_TIMESTAMP() WHERE id = ?', [status, request.body?.assignedUserId || null, request.params.taskId]); if (!result.affectedRows) return response.status(404).json({ error: 'TASK_NOT_FOUND' }); response.json({ status }) }))
  router.get('/notifications', asyncRoute(async (request, response) => { const pool = getDatabasePool(); await syncNotifications(pool, request); const page = Math.max(1, Number.parseInt(String(request.query.page || '1'), 10) || 1); const [items] = await pool.execute('SELECT id, order_id, title, body, read_at, created_at FROM user_notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50 OFFSET ?', [request.auth.user.id, (page - 1) * 50]); const [[unread]] = await pool.execute('SELECT COUNT(*) AS total FROM user_notifications WHERE user_id = ? AND read_at IS NULL', [request.auth.user.id]); response.json({ items, unread: Number(unread?.total || 0), page }) }))
  router.patch('/notifications/:id/read', requireCsrf, asyncRoute(async (request, response) => { const [result] = await getDatabasePool().execute('UPDATE user_notifications SET read_at = COALESCE(read_at, UTC_TIMESTAMP()) WHERE id = ? AND user_id = ?', [request.params.id, request.auth.user.id]); if (!result.affectedRows) return response.status(404).json({ error: 'NOTIFICATION_NOT_FOUND' }); response.json({ read: true }) }))
  return router
}
