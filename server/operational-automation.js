import express from 'express'
import { randomUUID } from 'node:crypto'
import { getDatabasePool, withTransaction } from './database.js'
import { requireAuth, requireCsrf, requireRole } from './auth.js'
import { evaluateCondition } from './service-config.js'
import { canonicalOperationalDocumentCode, shouldRequireVehicleSaleDocument } from './order-documents.js'

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const eventLabels = { PAYMENT_CONFIRMED: ['Pagamento confirmado', 'Pagamento confirmado; iniciar atendimento operacional.'], DOCUMENT_REQUESTED: ['Documento solicitado', 'Há um documento aguardando envio.'], DOCUMENT_RECEIVED: ['Documento recebido', 'Há um documento aguardando análise.'], DOCUMENT_APPROVED: ['Documento aprovado', 'Um documento foi aprovado.'], DOCUMENT_REPLACEMENT_REQUIRED: ['Documento precisa ser substituído', 'Um documento precisa de correção e novo envio.'], DOCUMENT_GENERATED: ['Documento gerado', 'Um documento foi gerado e está disponível.'], DOCUMENT_REMINDER: ['Lembrete documental', 'Um prazo documental se aproxima ou exige acompanhamento.'], STATUS_CHANGED: ['Andamento alterado', 'O andamento do pedido foi atualizado.'] }
const parseJson = (value, fallback = {}) => { try { return typeof value === 'string' ? JSON.parse(value) : value ?? fallback } catch { return fallback } }

export function shouldRequestVehicleDebtReview({ serviceCode, values } = {}) {
  return String(serviceCode || '').toUpperCase() === 'VEHICLE_TRANSFER' && ['YES', true].includes(values?.['transfer.debt_consultation'])
}

export function shouldRequestVehicleSaleDocumentIssuance({ serviceCode, values } = {}) {
  if (String(serviceCode || '').toUpperCase() !== 'VEHICLE_TRANSFER') return false
  const value = values?.['transfer.document_type'] || values?.transfer?.document_type
  return String(value || '').toUpperCase() === 'UNKNOWN'
}

async function visibleOrderWhere(request) {
  if (request.auth.user.role === 'ADMINISTRATOR') return { clause: '1 = 1', params: [] }
  if (request.auth.user.role === 'CLIENT') return { clause: 'o.client_user_id = ?', params: [request.auth.user.id] }
  if (request.auth.user.role === 'PARTNER') return { clause: 'o.partner_company_id IN (SELECT company_id FROM company_members WHERE user_id = ?)', params: [request.auth.user.id] }
  return { clause: '1 = 0', params: [] }
}

export function deriveOperationalTasks({ order, pendingCount = 0, receivedCount = 0, signatureCount = 0 }) {
  const tasks = []
  if (Number(pendingCount) > 0) tasks.push({ code: 'DOCUMENTS_PENDING', type: 'DOCUMENT_REVIEW', title: 'Conferir documentos pendentes', description: `${pendingCount} documento(s) aguardam envio ou substituição.`, priority: 'HIGH' })
  if (Number(receivedCount) > 0) tasks.push({ code: 'DOCUMENTS_REVIEW', type: 'DOCUMENT_REVIEW', title: 'Analisar documentos recebidos', description: `${receivedCount} documento(s) aguardam conferência da equipe.`, priority: 'HIGH' })
  if (Number(signatureCount) > 0) tasks.push({ code: 'SIGNATURES_PENDING', type: 'SIGNATURE_REVIEW', title: 'Acompanhar assinaturas pendentes', description: `${signatureCount} documento(s) aguardam assinatura ou devolução.`, priority: 'HIGH' })
  if (order.financial_status === 'PAID' && ['AWAITING_PAYMENT', 'PAID'].includes(order.operational_status)) tasks.push({ code: 'START_SERVICE', type: 'SERVICE_PROCESSING', title: 'Iniciar atendimento do pedido', description: 'Pagamento confirmado e pedido aguardando ação operacional.', priority: 'HIGH' })
  if (order.operational_status === 'IN_ANALYSIS') tasks.push({ code: 'TECHNICAL_REVIEW', type: 'SERVICE_PROCESSING', title: 'Revisar requisitos técnicos', description: 'O pedido está em análise e precisa de decisão operacional.', priority: 'NORMAL' })
  if (order.operational_status === 'IN_PROCESSING') tasks.push({ code: 'ADVANCE_SERVICE', type: 'SERVICE_PROCESSING', title: 'Atualizar próxima etapa', description: 'O pedido está em andamento e precisa de acompanhamento.', priority: 'NORMAL' })
  if (order.operational_status === 'AWAITING_INSPECTION') tasks.push({ code: 'INSPECTION_PENDING', type: 'INSPECTION', title: 'Acompanhar vistoria', description: 'A vistoria necessária ainda não foi concluída.', priority: 'HIGH' })
  if (order.operational_status === 'AWAITING_CSV') tasks.push({ code: 'AUTHORIZATION_PENDING', type: 'AUTHORIZATION', title: 'Acompanhar autorização ou CSV', description: 'Há uma exigência operacional aguardando conferência.', priority: 'HIGH' })
  if (order.operational_status === 'PROTOCOLLED') tasks.push({ code: 'COMPLETION_REVIEW', type: 'COMPLETION', title: 'Conferir conclusão do processo', description: 'O pedido está protocolado e aguarda encerramento operacional.', priority: 'NORMAL' })
  return tasks
}

export function summarizeRequiredDocumentRequests({ serviceCode, rows = [] } = {}) {
  const statusPriority = { APPROVED: 5, RECEIVED: 4, REPLACEMENT_REQUIRED: 3, PARTIALLY_RECEIVED: 2, PENDING: 1 }
  const states = new Map()
  for (const row of rows.filter((item) => item.requirement_type === 'REQUIRED' && String(item.status).toUpperCase() !== 'CANCELLED')) {
    const code = canonicalOperationalDocumentCode({ serviceCode, documentCode: row.document_code }); const current = states.get(code); const currentPriority = statusPriority[String(current?.status || '').toUpperCase()] || 0; const nextPriority = statusPriority[String(row.status || '').toUpperCase()] || 0
    if (!current || nextPriority > currentPriority) states.set(code, row)
  }
  const values = [...states.values()]
  return { pending: values.filter((row) => ['PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED'].includes(String(row.status).toUpperCase())).length, received: values.filter((row) => String(row.status).toUpperCase() === 'RECEIVED').length }
}

async function syncOrderTasks(pool, order) {
  const [documentRequests] = await pool.execute("SELECT document_code, requirement_type, status FROM service_order_document_requests WHERE order_id = ? AND status <> 'CANCELLED'", [order.id])
  const documentSummary = summarizeRequiredDocumentRequests({ serviceCode: order.service_code, rows: documentRequests }); const pending = { total: documentSummary.pending }; const received = { total: documentSummary.received }
  const [[signatures]] = await pool.execute("SELECT COUNT(*) AS total FROM service_order_document_requests WHERE order_id = ? AND requires_signature = 1 AND status NOT IN ('APPROVED', 'CANCELLED')", [order.id])
  const [workflowSteps] = await pool.execute('SELECT step_code, condition_json, required_document_codes_json, description FROM operational_workflow_steps WHERE service_code = ? AND is_active = 1 ORDER BY sequence_no, step_code', [order.service_code])
  const snapshot = parseJson(order.technical_snapshot, {})
  const values = snapshot && typeof snapshot === 'object' && snapshot.values && typeof snapshot.values === 'object' ? snapshot.values : snapshot
  const applicableSteps = workflowSteps.filter((step) => { const condition = parseJson(step.condition_json, null); return !condition || evaluateCondition(condition, values) })
  const tasks = deriveOperationalTasks({ order, pendingCount: pending?.total || 0, receivedCount: received?.total || 0, signatureCount: signatures?.total || 0 })
  if (shouldRequestVehicleDebtReview({ serviceCode: order.service_code, values })) tasks.push({ code: 'TRANSFER_DEBT_REVIEW', type: 'DOCUMENT_REVIEW', title: 'Consultar débitos do veículo', description: workflowSteps.find(step => step.step_code === 'DEBT_REVIEW')?.description || 'Consulta manual solicitada pelo cliente. Registre o resultado e eventuais valores complementares para aceite.', priority: 'HIGH' })
  if (shouldRequestVehicleSaleDocumentIssuance({ serviceCode: order.service_code, values })) tasks.push({ code: 'TRANSFER_SALE_DOCUMENT_ISSUANCE', type: 'DOCUMENT_REVIEW', title: 'Emitir ATPV-e ou orientar documento de venda', description: 'O cliente informou que ainda não possui ATPV-e ou documento físico. Anexe o documento produzido pela equipe quando disponível.', priority: 'HIGH' })
  const requiredDocumentCodes = [...new Set(applicableSteps.flatMap((step) => { const codes = parseJson(step.required_document_codes_json, []); return Array.isArray(codes) ? codes.map((code) => String(code)) : [] }))]
  if (requiredDocumentCodes.length) {
    const [documents] = await pool.execute('SELECT document_code, status FROM service_order_document_requests WHERE order_id = ? AND status <> \'CANCELLED\'', [order.id])
    const missingDocumentCodes = requiredDocumentCodes.filter((code) => { if (code === 'SALE_DOCUMENT' && !shouldRequireVehicleSaleDocument(values?.['transfer.document_type'] || values?.transfer?.document_type)) return false; const canonicalCode = canonicalOperationalDocumentCode({ serviceCode: order.service_code, documentCode: code }); return !documents.some((document) => canonicalOperationalDocumentCode({ serviceCode: order.service_code, documentCode: document.document_code }) === canonicalCode && ['RECEIVED', 'APPROVED'].includes(String(document.status).toUpperCase())) })
    if (missingDocumentCodes.length) tasks.push({ code: 'WORKFLOW_DOCUMENTS_PENDING', type: 'DOCUMENT_REVIEW', title: 'Solicitar documentos da etapa', description: `Documentos exigidos: ${missingDocumentCodes.join(', ')}.`, priority: 'HIGH' })
  }
  const allowedStepCodes = new Set(applicableSteps.map((step) => String(step.step_code)))
  const taskStepCodes = { DOCUMENTS_PENDING: 'DOCUMENT_REVIEW', DOCUMENTS_REVIEW: 'DOCUMENT_REVIEW', WORKFLOW_DOCUMENTS_PENDING: 'DOCUMENT_REVIEW', TRANSFER_DEBT_REVIEW: 'DEBT_REVIEW', TRANSFER_SALE_DOCUMENT_ISSUANCE: 'DOCUMENT_REVIEW', SIGNATURES_PENDING: 'SIGNATURE', START_SERVICE: 'AUTHORIZATION', TECHNICAL_REVIEW: 'TECHNICAL_REVIEW', ADVANCE_SERVICE: 'TECHNICAL_REVIEW', INSPECTION_PENDING: 'INSPECTION', AUTHORIZATION_PENDING: 'AUTHORIZATION', COMPLETION_REVIEW: 'COMPLETION' }
  const filteredTasks = tasks.filter((task) => !allowedStepCodes.size || allowedStepCodes.has(taskStepCodes[task.code]))
  const taskCodes = filteredTasks.map((task) => task.code)
  if (taskCodes.length) await pool.execute(`UPDATE service_order_tasks SET status = 'DONE', metadata_json = JSON_OBJECT('source', 'OPERATIONAL_AUTOMATION', 'autoResolved', true), updated_at = UTC_TIMESTAMP() WHERE order_id = ? AND status IN ('OPEN', 'IN_PROGRESS') AND task_code NOT IN (${taskCodes.map(() => '?').join(', ')})`, [order.id, ...taskCodes])
  else await pool.execute("UPDATE service_order_tasks SET status = 'DONE', updated_at = UTC_TIMESTAMP() WHERE order_id = ? AND status IN ('OPEN', 'IN_PROGRESS')", [order.id])
  for (const task of filteredTasks) {
    const stepCode = taskStepCodes[task.code] || 'TECHNICAL_REVIEW'
    const [[step]] = await pool.execute('SELECT id FROM operational_workflow_steps WHERE service_code = ? AND step_code = ? AND is_active = 1 LIMIT 1', [order.service_code, stepCode])
    await pool.execute('INSERT INTO service_order_tasks (id, order_id, step_id, task_code, task_type, title, description, status, priority, metadata_json) VALUES (?, ?, ?, ?, ?, ?, ?, \'OPEN\', ?, ?) ON DUPLICATE KEY UPDATE step_id = VALUES(step_id), title = VALUES(title), description = VALUES(description), priority = VALUES(priority), status = IF(status = \'DONE\' AND JSON_UNQUOTE(JSON_EXTRACT(metadata_json, \'$.autoResolved\')) = \'true\', \'OPEN\', status), metadata_json = JSON_OBJECT(\'source\', \'OPERATIONAL_AUTOMATION\', \'autoResolved\', false), updated_at = UTC_TIMESTAMP()', [randomUUID(), order.id, step?.id || null, task.code, task.type, task.title, task.description, task.priority, JSON.stringify({ source: 'OPERATIONAL_AUTOMATION', autoResolved: false })])
  }
  if (filteredTasks.some((task) => task.code === 'TRANSFER_DEBT_REVIEW')) await pool.execute("INSERT IGNORE INTO user_notifications (id, user_id, order_id, event_key, title, body) SELECT UUID(), id, ?, CONCAT('TRANSFER_DEBT_REVIEW:', ?), 'Consulta manual de débitos solicitada', 'O cliente solicitou consulta manual de débitos; registre o resultado e os próximos valores para aceite.' FROM users WHERE role = 'ADMINISTRATOR' AND status = 'ACTIVE'", [order.id, order.id])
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
  const adminRecipients = request.auth.user.role === 'ADMINISTRATOR'
    ? (await pool.execute("SELECT id FROM users WHERE role = 'ADMINISTRATOR' AND status = 'ACTIVE'"))[0].map((admin) => admin.id)
    : []
  const orderRecipientCache = new Map()
  const companyMemberCache = new Map()
  for (const event of events) {
    const label = eventLabels[event.event_type]
    if (!label) continue
    const recipients = new Set()
    let order = orderRecipientCache.get(event.order_id)
    if (!order) {
      [[order]] = await pool.execute('SELECT client_user_id, partner_company_id FROM service_orders WHERE id = ? LIMIT 1', [event.order_id])
      if (order) orderRecipientCache.set(event.order_id, order)
    }
    if (order?.client_user_id) recipients.add(order.client_user_id)
    if (order?.partner_company_id) {
      let members = companyMemberCache.get(order.partner_company_id)
      if (!members) {
        [members] = await pool.execute('SELECT cm.user_id FROM company_members cm JOIN users u ON u.id = cm.user_id WHERE cm.company_id = ? AND u.status = \'ACTIVE\'', [order.partner_company_id])
        companyMemberCache.set(order.partner_company_id, members)
      }
      members.forEach((member) => recipients.add(member.user_id))
    }
    adminRecipients.forEach((admin) => recipients.add(admin))
    for (const recipient of recipients) await pool.execute('INSERT IGNORE INTO user_notifications (id, user_id, order_id, event_key, title, body) VALUES (?, ?, ?, ?, ?, ?)', [randomUUID(), recipient, event.order_id, `${event.id}:${recipient}`, label[0], `${label[1]} Pedido ${event.commercial_number}.`])
  }
}

async function readOperationalMetrics(pool) {
  const [[summary]] = await pool.execute(`SELECT
    SUM(financial_status = 'PAID' AND operational_status IN ('AWAITING_PAYMENT', 'PAID')) AS paid_waiting,
    SUM(financial_status = 'PAID' AND operational_status IN ('DOCUMENTATION_PENDING', 'DOCUMENTS_RECEIVED', 'IN_ANALYSIS', 'IN_PROCESSING', 'AWAITING_INSPECTION', 'AWAITING_CSV', 'PROTOCOLLED', 'SUSPENDED')) AS processes,
    SUM(operational_status = 'DOCUMENTATION_PENDING') AS awaiting_client,
    SUM(operational_status = 'COMPLETED') AS completed,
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
    paidWaiting: Number(summary?.paid_waiting || 0), processes: Number(summary?.processes || 0), awaitingClient: Number(summary?.awaiting_client || 0), completed: Number(summary?.completed || 0), stalled: Number(summary?.stalled || 0),
    averageTotalProcessingHours: summary?.average_processing_hours == null ? null : Number(summary.average_processing_hours),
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
    const pool = getDatabasePool(); const page = Math.max(1, Number.parseInt(String(request.query.page || '1'), 10) || 1); const pageSize = Math.min(100, Math.max(10, Number.parseInt(String(request.query.pageSize || '50'), 10) || 50));
    await pool.execute("UPDATE service_order_tasks t JOIN service_orders o ON o.id = t.order_id SET t.status = 'DONE', t.metadata_json = JSON_OBJECT('source', 'OPERATIONAL_AUTOMATION', 'autoResolved', true), t.updated_at = UTC_TIMESTAMP() WHERE o.operational_status IN ('COMPLETED', 'CANCELLED') AND t.status IN ('OPEN', 'IN_PROGRESS')")
    const [[orderCount]] = await pool.execute("SELECT COUNT(*) AS total FROM service_orders WHERE financial_status = 'PAID'")
    const [orders] = await pool.execute('SELECT id, service_code, financial_status, operational_status, technical_snapshot FROM service_orders WHERE financial_status = \'PAID\' ORDER BY updated_at DESC, id ASC LIMIT ? OFFSET ?', [pageSize, (page - 1) * pageSize])
    for (const order of orders) await syncOrderTasks(pool, order)
    const status = String(request.query.status || '').trim().slice(0, 24); const priority = String(request.query.priority || '').trim().slice(0, 16); const serviceCode = String(request.query.serviceCode || '').trim().slice(0, 80); const assignedUserId = String(request.query.assignedUserId || '').trim().slice(0, 36); const filters = ['1 = 1']; const params = []; if (status) { filters.push('t.status = ?'); params.push(status) } if (priority) { filters.push('t.priority = ?'); params.push(priority) } if (serviceCode) { filters.push('o.service_code = ?'); params.push(serviceCode) } if (assignedUserId) { filters.push('t.assigned_user_id = ?'); params.push(assignedUserId) }
    const [tasks] = await pool.execute(`SELECT t.id, t.order_id, t.task_code, t.task_type, t.title, t.description, t.status, t.priority, t.assigned_user_id, t.due_at, t.created_at, t.metadata_json, o.commercial_number, o.service_code, o.service_name, o.operational_status, o.financial_status FROM service_order_tasks t JOIN service_orders o ON o.id = t.order_id WHERE ${filters.join(' AND ')} ORDER BY FIELD(t.priority, 'URGENT', 'HIGH', 'NORMAL', 'LOW'), t.created_at ASC LIMIT 200`, params)
    const [[metrics]] = await pool.execute("SELECT COUNT(*) AS total, SUM(status = 'OPEN') AS open_tasks, SUM(status = 'IN_PROGRESS') AS in_progress, SUM(status = 'DONE') AS done_tasks FROM service_order_tasks")
    const [responsibles] = await pool.execute("SELECT id, name FROM users WHERE role = 'ADMINISTRATOR' AND status = 'ACTIVE' ORDER BY name ASC")
    response.json({ tasks, responsibles, page, pageSize, totalOrders: Number(orderCount?.total || 0), metrics: { total: Number(metrics?.total || 0), open: Number(metrics?.open_tasks || 0), inProgress: Number(metrics?.in_progress || 0), done: Number(metrics?.done_tasks || 0), ...(await readOperationalMetrics(pool)) } })
  }))
  router.patch('/admin/operational-center/tasks/:taskId', requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const status = String(request.body?.status || '').toUpperCase()
    if (!['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED'].includes(status)) return response.status(400).json({ error: 'TASK_STATUS_INVALID' })
    const debtResults = new Set(['PENDING', 'NO_DEBTS', 'DEBTS_FOUND', 'UNAVAILABLE'])
    const hasDebtRecord = ['debtResult', 'observation', 'complementaryQuote'].some((key) => Object.prototype.hasOwnProperty.call(request.body || {}, key))
    const debtResult = String(request.body?.debtResult || '').trim().toUpperCase()
    if (hasDebtRecord && debtResult && !debtResults.has(debtResult)) return response.status(400).json({ error: 'DEBT_RESULT_INVALID' })
    const observation = Object.prototype.hasOwnProperty.call(request.body || {}, 'observation') ? String(request.body.observation || '').trim().slice(0, 2000) : null
    const complementaryQuote = Object.prototype.hasOwnProperty.call(request.body || {}, 'complementaryQuote') ? String(request.body.complementaryQuote || '').trim().slice(0, 1000) : null
    let taskCode = null
    await withTransaction(async (connection) => {
      const [[current]] = await connection.execute('SELECT task_code, metadata_json FROM service_order_tasks WHERE id = ? FOR UPDATE', [request.params.taskId])
      if (!current) return
      taskCode = current.task_code
      const metadata = parseJson(current.metadata_json, {})
      if (taskCode === 'TRANSFER_DEBT_REVIEW' && hasDebtRecord) {
        if (debtResult) metadata.debtResult = debtResult
        if (observation !== null) metadata.observation = observation
        if (complementaryQuote !== null) metadata.complementaryQuote = complementaryQuote
        metadata.updatedBy = request.auth.user.id
        metadata.updatedAt = new Date().toISOString()
      }
      await connection.execute('UPDATE service_order_tasks SET status = ?, assigned_user_id = COALESCE(?, assigned_user_id), metadata_json = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [status, request.body?.assignedUserId || null, JSON.stringify(metadata), request.params.taskId])
    })
    if (!taskCode) return response.status(404).json({ error: 'TASK_NOT_FOUND' })
    response.json({ status, taskCode })
  }))
  router.get('/notifications', asyncRoute(async (request, response) => { const pool = getDatabasePool(); await syncNotifications(pool, request); const page = Math.max(1, Number.parseInt(String(request.query.page || '1'), 10) || 1); const [items] = await pool.execute('SELECT id, order_id, title, body, read_at, created_at FROM user_notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50 OFFSET ?', [request.auth.user.id, (page - 1) * 50]); const [[unread]] = await pool.execute('SELECT COUNT(*) AS total FROM user_notifications WHERE user_id = ? AND read_at IS NULL', [request.auth.user.id]); response.json({ items, unread: Number(unread?.total || 0), page }) }))
  router.patch('/notifications/:id/read', requireCsrf, asyncRoute(async (request, response) => { const [result] = await getDatabasePool().execute('UPDATE user_notifications SET read_at = COALESCE(read_at, UTC_TIMESTAMP()) WHERE id = ? AND user_id = ?', [request.params.id, request.auth.user.id]); if (!result.affectedRows) return response.status(404).json({ error: 'NOTIFICATION_NOT_FOUND' }); response.json({ read: true }) }))
  return router
}
