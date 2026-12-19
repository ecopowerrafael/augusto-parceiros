/* global URL */
import express from 'express'
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { getDatabasePool, withTransaction } from './database.js'
import { requireAuth, requireCsrf, requireRole, writeAuditWithExecutor } from './auth.js'
import { assertPrivateStoragePath, ensurePrivateDocumentsStorage, privateDocumentsRoot } from './private-storage.js'
import { readMetadata } from './marketing-media.js'

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const SETTINGS_ID = '44000000-0000-4000-8000-000000000001'
const mediaRoot = () => path.join(privateDocumentsRoot(), 'vehicle-transfer', 'tutorial')
const tableMissing = (error) => ['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR'].includes(error?.code)
const fail = (code, status = 400) => { const error = Object.assign(new Error(code), { code, status }); throw error }
const officialUrl = (value) => { let url; try { url = new URL(String(value || '').trim()) } catch { fail('VEHICLE_TRANSFER_OFFICIAL_LINK_INVALID') } if (url.protocol !== 'https:' || !url.hostname.toLowerCase().endsWith('.gov.br')) fail('VEHICLE_TRANSFER_OFFICIAL_LINK_INVALID'); return url.toString().slice(0, 1000) }
const buyerSchema = z.object({
  personType: z.enum(['PF', 'PJ']), name: z.string().trim().min(2).max(180), document: z.string().trim().min(11).max(18), identificationDocument: z.string().trim().max(40).optional().nullable(),
  email: z.string().trim().email().max(255).optional().nullable(), phone: z.string().trim().min(8).max(32).optional().nullable(), cep: z.string().trim().max(9).optional().nullable(), logradouro: z.string().trim().max(180).optional().nullable(), numero: z.string().trim().max(30).optional().nullable(), complemento: z.string().trim().max(120).optional().nullable(), bairro: z.string().trim().max(120).optional().nullable(), municipio: z.string().trim().max(120).optional().nullable(), uf: z.string().trim().length(2).optional().nullable(), saleValueCents: z.number().int().nonnegative().max(999999999999).optional().nullable(), saleDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(), mileage: z.number().int().nonnegative().max(9999999).optional().nullable(), notes: z.string().trim().max(2000).optional().nullable(),
}).strict()
const normalizeBuyer = (value) => { const parsed = buyerSchema.safeParse(value || {}); if (!parsed.success) fail('VEHICLE_TRANSFER_BUYER_INVALID'); const buyer = parsed.data; if ((buyer.personType === 'PF' && buyer.document.replace(/\D/g, '').length !== 11) || (buyer.personType === 'PJ' && buyer.document.replace(/\D/g, '').length !== 14)) fail('VEHICLE_TRANSFER_BUYER_DOCUMENT_INVALID'); return { ...buyer, document: buyer.document.trim(), uf: buyer.uf ? buyer.uf.toUpperCase() : null } }
async function readBuyer(orderId) { const [[row]] = await getDatabasePool().execute('SELECT data_json FROM service_order_operational_data WHERE order_id = ? LIMIT 1', [orderId]); if (!row?.data_json) return null; try { const data = typeof row.data_json === 'string' ? JSON.parse(row.data_json) : row.data_json; return data?.transfer?.buyer || null } catch { return null } }
async function atpvProduced(orderId) { const [[row]] = await getDatabasePool().execute("SELECT COUNT(*) AS count FROM service_order_documents WHERE order_id = ? AND document_code = 'SALE_DOCUMENT' AND direction = 'ADMIN_TO_USER' AND status <> 'REJECTED'", [orderId]); return Number(row?.count || 0) > 0 }

async function readSettings() {
  const pool = getDatabasePool()
  const [[settings]] = await pool.execute(`SELECT s.*, r.full_name AS procurator_full_name, r.cpf AS procurator_cpf
    FROM vehicle_transfer_settings s LEFT JOIN document_representatives r ON r.id = s.procurator_id WHERE s.id = ?`, [SETTINGS_ID])
  const [steps] = await pool.execute('SELECT id, title, description, sort_order, mime_type, width, height FROM vehicle_transfer_tutorial_steps WHERE settings_id = ? ORDER BY sort_order ASC, created_at ASC', [SETTINGS_ID])
  return { settings: settings ? { id: settings.id, procuratorId: settings.procurator_id, procuratorName: settings.procurator_name || settings.procurator_full_name, procuratorDocument: settings.procurator_document || settings.procurator_cpf, officialLink: settings.official_link, validity: settings.validity, powers: settings.powers, instructions: settings.instructions, updatedAt: settings.updated_at } : null, steps: steps.map((step) => ({ ...step, imageUrl: `/api/admin/vehicle-transfer/tutorial/${step.id}/image` })) }
}
async function orderForUser(request, orderId) {
  const pool = getDatabasePool()
  const [[order]] = await pool.execute('SELECT id, client_user_id, partner_company_id, service_code, financial_status FROM service_orders WHERE id = ? AND service_code = ? LIMIT 1', [orderId, 'VEHICLE_TRANSFER'])
  if (!order) return null
  const user = request.auth.user
  if (user.role === 'ADMINISTRATOR' || order.client_user_id === user.id) return order
  if (user.role === 'PARTNER') { const [[membership]] = await pool.execute("SELECT cm.user_id FROM company_members cm JOIN partner_companies pc ON pc.id = cm.company_id WHERE cm.user_id = ? AND cm.company_id = ? AND pc.status = 'ACTIVE' LIMIT 1", [user.id, order.partner_company_id]); if (membership) return order }
  return null
}
async function sendImage(response, step) { const file = await fs.readFile(await assertPrivateStoragePath({ root: await ensureTutorialStorage(), storageKey: step.storage_key })); response.set({ 'Cache-Control': 'private, no-store', 'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(step.title || 'etapa')}.${step.mime_type === 'image/png' ? 'png' : step.mime_type === 'image/webp' ? 'webp' : 'jpg'}` }).type(step.mime_type).send(file) }
async function ensureTutorialStorage() { const root = await ensurePrivateDocumentsStorage({ root: mediaRoot() }); return root.configuredPath }

export function createVehicleTransferRouter({ databaseRequired }) {
  const router = express.Router()
  const admin = [databaseRequired, requireAuth, requireRole('ADMINISTRATOR')]
  const workflow = " FROM operational_workflow_steps WHERE service_code='VEHICLE_TRANSFER' AND is_active=1"
  router.get('/api/admin/vehicle-transfer/workflow', ...admin, asyncRoute(async (_request, response) => {
    const [steps] = await getDatabasePool().execute('SELECT step_code, name, description' + workflow + ' ORDER BY sequence_no')
    response.json({ steps })
  }))
  router.put('/api/admin/vehicle-transfer/debt', ...admin, requireCsrf, asyncRoute(async (request, response) => {
    const instructions = String(request.body?.instructions || '').trim()
    if (!instructions || instructions.length > 1000) return response.sendStatus(400)
    await withTransaction(async connection => {
      const [[step]] = await connection.execute('SELECT id' + workflow + " AND step_code='DEBT_REVIEW' FOR UPDATE")
      if (!step) fail('DEBT_STEP_NOT_FOUND', 404)
      await connection.execute('UPDATE operational_workflow_steps SET description=? WHERE id=?', [instructions, step.id])
      await writeAuditWithExecutor(connection, request.auth.user.id, 'DEBT_INSTRUCTIONS_UPDATED', 'operational_workflow_step', step.id, {})
    })
    response.json({ok:true})
  }))
  const user = [databaseRequired, requireAuth, requireRole('CLIENT', 'PARTNER', 'ADMINISTRATOR')]
  router.get('/api/admin/vehicle-transfer/settings', ...admin, asyncRoute(async (_request, response) => { try { response.json(await readSettings()) } catch (error) { if (tableMissing(error)) return response.status(503).json({ error: 'MIGRATION_044_REQUIRED' }); throw error } }))
  router.put('/api/admin/vehicle-transfer/settings', ...admin, requireCsrf, asyncRoute(async (request, response) => {
    const body = request.body || {}; const link = officialUrl(body.officialLink); let procuratorId = String(body.procuratorId || '').trim() || null
    if (!procuratorId) { const [[active]] = await getDatabasePool().execute('SELECT id FROM document_representatives WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1'); procuratorId = active?.id || null }
    if (procuratorId) { const [[representative]] = await getDatabasePool().execute('SELECT id, full_name, cpf FROM document_representatives WHERE id = ? AND is_active = 1 LIMIT 1', [procuratorId]); if (!representative) return response.status(400).json({ error: 'VEHICLE_TRANSFER_PROCURATOR_INVALID' }) }
    await getDatabasePool().execute(`INSERT INTO vehicle_transfer_settings (id, service_code, procurator_id, procurator_name, procurator_document, official_link, validity, powers, instructions, updated_by)
      VALUES (?, 'VEHICLE_TRANSFER', ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE procurator_id=VALUES(procurator_id), procurator_name=VALUES(procurator_name), procurator_document=VALUES(procurator_document), official_link=VALUES(official_link), validity=VALUES(validity), powers=VALUES(powers), instructions=VALUES(instructions), updated_by=VALUES(updated_by), updated_at=UTC_TIMESTAMP()`, [SETTINGS_ID, procuratorId, String(body.procuratorName || '').trim().slice(0, 180) || null, String(body.procuratorDocument || '').trim().slice(0, 32) || null, link, String(body.validity || '').trim().slice(0, 180) || null, String(body.powers || '').trim().slice(0, 2000) || null, String(body.instructions || '').trim().slice(0, 5000) || null, request.auth.user.id])
    response.json(await readSettings())
  }))
  router.post('/api/admin/vehicle-transfer/tutorial', ...admin, requireCsrf, express.raw({ type: ['image/png', 'image/jpeg', 'image/webp'], limit: '12mb' }), asyncRoute(async (request, response) => {
    const metadata = readMetadata(request.body, request.headers['content-type']); const root = await ensureTutorialStorage(); const id = randomUUID(); const storageKey = `${id}.${metadata.extension}`; const file = await assertPrivateStoragePath({ root, storageKey }); await fs.writeFile(file, request.body, { flag: 'wx', mode: 0o600 })
    try { await getDatabasePool().execute('INSERT INTO vehicle_transfer_tutorial_steps (id, settings_id, storage_key, mime_type, width, height, title, description, sort_order, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [id, SETTINGS_ID, storageKey, metadata.type, metadata.width, metadata.height, String(request.query.title || '').trim().slice(0, 180) || 'Etapa da procuração', String(request.query.description || '').trim().slice(0, 1000) || null, Math.max(0, Number(request.query.sortOrder) || 0), request.auth.user.id]) } catch (error) { await fs.rm(file, { force: true }); throw error }
    response.status(201).json({ id, imageUrl: `/api/admin/vehicle-transfer/tutorial/${id}/image`, ...metadata })
  }))
  router.patch('/api/admin/vehicle-transfer/tutorial/:id', ...admin, requireCsrf, asyncRoute(async (request, response) => { const fields = [String(request.body?.title || '').trim().slice(0, 180) || 'Etapa da procuração', String(request.body?.description || '').trim().slice(0, 1000) || null, Math.max(0, Number(request.body?.sortOrder) || 0), request.params.id]; const [result] = await getDatabasePool().execute('UPDATE vehicle_transfer_tutorial_steps SET title=?, description=?, sort_order=?, updated_at=UTC_TIMESTAMP() WHERE id=? AND settings_id=?', [...fields, SETTINGS_ID]); if (!result.affectedRows) return response.sendStatus(404); response.json({ ok: true }) }))
  router.delete('/api/admin/vehicle-transfer/tutorial/:id', ...admin, requireCsrf, asyncRoute(async (request, response) => { const [[step]] = await getDatabasePool().execute('SELECT storage_key FROM vehicle_transfer_tutorial_steps WHERE id=? AND settings_id=? LIMIT 1', [request.params.id, SETTINGS_ID]); if (!step) return response.sendStatus(404); await getDatabasePool().execute('DELETE FROM vehicle_transfer_tutorial_steps WHERE id=? AND settings_id=?', [request.params.id, SETTINGS_ID]); await fs.rm(await assertPrivateStoragePath({ root: await ensureTutorialStorage(), storageKey: step.storage_key }), { force: true }); response.json({ ok: true }) }))
  router.get('/api/admin/vehicle-transfer/tutorial/:id/image', ...admin, asyncRoute(async (request, response) => { const [[step]] = await getDatabasePool().execute('SELECT storage_key, mime_type, title FROM vehicle_transfer_tutorial_steps WHERE id=? AND settings_id=? LIMIT 1', [request.params.id, SETTINGS_ID]); if (!step) return response.sendStatus(404); await sendImage(response, step) }))
  router.get('/api/orders/:id/vehicle-transfer-tutorial', ...user, asyncRoute(async (request, response) => { const order = await orderForUser(request, request.params.id); if (!order) return response.sendStatus(404); if (String(order.financial_status).toUpperCase() !== 'PAID') return response.status(409).json({ error: 'PAYMENT_NOT_CONFIRMED' }); try { const tutorial = await readSettings(); const [[task]] = await getDatabasePool().execute("SELECT status FROM service_order_tasks WHERE order_id = ? AND task_code = 'TRANSFER_POWER_OF_ATTORNEY_REVIEW' ORDER BY created_at DESC LIMIT 1", [order.id]); const taskStatus = String(task?.status || '').toUpperCase(); response.json({ ...tutorial, configurationState: tutorial.settings?.officialLink && (tutorial.settings.procuratorName || tutorial.settings.procuratorDocument) ? 'READY' : 'INCOMPLETE', procurationStatus: ['DONE', 'COMPLETED', 'APPROVED', 'VALIDATED'].includes(taskStatus) ? 'VALIDATED' : task ? 'SUBMITTED' : 'PENDING' }) } catch (error) { if (tableMissing(error)) return response.status(503).json({ error: 'MIGRATION_044_REQUIRED' }); throw error } }))
  router.get('/api/orders/:id/vehicle-transfer-buyer', ...user, asyncRoute(async (request, response) => { const order = await orderForUser(request, request.params.id); if (!order) return response.sendStatus(404); if (String(order.financial_status).toUpperCase() !== 'PAID') return response.status(409).json({ error: 'PAYMENT_NOT_CONFIRMED' }); response.json({ buyer: await readBuyer(order.id), editable: request.auth.user.role === 'ADMINISTRATOR' || !(await atpvProduced(order.id)) }) }))
  router.put('/api/orders/:id/vehicle-transfer-buyer', ...user, requireCsrf, asyncRoute(async (request, response) => {
    const order = await orderForUser(request, request.params.id); if (!order) return response.sendStatus(404); if (String(order.financial_status).toUpperCase() !== 'PAID') return response.status(409).json({ error: 'PAYMENT_NOT_CONFIRMED' });
    if (request.auth.user.role !== 'ADMINISTRATOR' && await atpvProduced(order.id)) return response.status(409).json({ error: 'VEHICLE_TRANSFER_BUYER_LOCKED_AFTER_ATPV' })
    let buyer; try { buyer = normalizeBuyer(request.body) } catch (error) { return response.status(400).json({ error: error.code || 'VEHICLE_TRANSFER_BUYER_INVALID' }) }
    const reviewStatus = request.auth.user.role === 'ADMINISTRATOR' && ['REVIEWED', 'CONFLICT', 'PENDING'].includes(String(request.body?.humanReviewStatus || '').toUpperCase()) ? String(request.body.humanReviewStatus).toUpperCase() : 'PENDING'
    const result = await withTransaction(async (connection) => {
      const [[current]] = await connection.execute('SELECT data_json, source_metadata_json FROM service_order_operational_data WHERE order_id = ? FOR UPDATE', [order.id])
      const parse = (value) => { try { return value && typeof value === 'string' ? JSON.parse(value) : value || {} } catch { return {} } }
      const data = parse(current?.data_json); const sources = parse(current?.source_metadata_json); data.transfer = { ...(data.transfer || {}), buyer }; sources.transfer = { ...(sources.transfer || {}), buyer: { source: request.auth.user.role === 'ADMINISTRATOR' ? 'ADMIN_REVIEW' : 'CLIENT_CONFIRMED', actorUserId: request.auth.user.id, updatedAt: new Date().toISOString() } }
      await connection.execute(`INSERT INTO service_order_operational_data (id, order_id, data_json, source_metadata_json, human_review_status, updated_by) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE data_json=VALUES(data_json), source_metadata_json=VALUES(source_metadata_json), human_review_status=VALUES(human_review_status), updated_by=VALUES(updated_by), updated_at=UTC_TIMESTAMP()`, [randomUUID(), order.id, JSON.stringify(data), JSON.stringify(sources), reviewStatus, request.auth.user.id])
      await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, ?, ?)', [randomUUID(), order.id, 'VEHICLE_TRANSFER_BUYER_DATA_UPDATED', request.auth.user.id, JSON.stringify({ reviewStatus, fields: Object.keys(buyer) })])
      if (request.auth.user.role !== 'ADMINISTRATOR') await connection.execute("INSERT IGNORE INTO service_order_tasks (id, order_id, step_id, task_code, task_type, title, description, status, priority, metadata_json) VALUES (?, ?, NULL, 'TRANSFER_BUYER_DATA_REVIEW', 'DOCUMENT_REVIEW', 'Conferir dados do comprador', 'Conferir os dados informados pelo cliente antes da emissão da ATPV-e.', 'OPEN', 'HIGH', ?)", [randomUUID(), order.id, JSON.stringify({ source: 'CLIENT_SUBMISSION' })])
      await writeAuditWithExecutor(connection, request.auth.user.id, 'VEHICLE_TRANSFER_BUYER_DATA_UPDATED', 'service_order', order.id, { reviewStatus, fieldCount: Object.keys(buyer).length })
      return { buyer, reviewStatus }
    })
    response.json(result)
  }))
  router.get('/api/orders/:id/vehicle-transfer-tutorial/:stepId/image', ...user, asyncRoute(async (request, response) => { const order = await orderForUser(request, request.params.id); if (!order) return response.sendStatus(404); const [[step]] = await getDatabasePool().execute('SELECT storage_key, mime_type, title FROM vehicle_transfer_tutorial_steps WHERE id=? AND settings_id=? LIMIT 1', [request.params.stepId, SETTINGS_ID]); if (!step) return response.sendStatus(404); await sendImage(response, step) }))
  router.post('/api/orders/:id/vehicle-transfer-procuration-confirmation', ...user, requireCsrf, asyncRoute(async (request, response) => {
    const order = await orderForUser(request, request.params.id); if (!order) return response.sendStatus(404); if (String(order.financial_status).toUpperCase() !== 'PAID') return response.status(409).json({ error: 'PAYMENT_NOT_CONFIRMED' })
    const result = await withTransaction(async (connection) => { const [[existing]] = await connection.execute("SELECT id, status FROM service_order_tasks WHERE order_id=? AND task_code='TRANSFER_POWER_OF_ATTORNEY_REVIEW' FOR UPDATE", [order.id]); if (existing) return { taskId: existing.id, reused: true }; const taskId = randomUUID(); await connection.execute("INSERT INTO service_order_tasks (id, order_id, step_id, task_code, task_type, title, description, status, priority, metadata_json) VALUES (?, ?, NULL, 'TRANSFER_POWER_OF_ATTORNEY_REVIEW', 'DOCUMENT_REVIEW', 'Verificar procuração eletrônica', 'Cliente informou que realizou a procuração eletrônica. Conferir o procedimento oficial e aceitar somente após verificação.', 'OPEN', 'HIGH', ?)", [taskId, order.id, JSON.stringify({ source: 'CLIENT_CONFIRMATION', confirmedAt: new Date().toISOString(), actorUserId: request.auth.user.id })]); await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, ?, ?)', [randomUUID(), order.id, 'VEHICLE_TRANSFER_PROCURATION_SUBMITTED', request.auth.user.id, JSON.stringify({ taskId })]); await connection.execute("INSERT IGNORE INTO user_notifications (id, user_id, order_id, event_key, title, body) SELECT UUID(), id, ?, CONCAT('TRANSFER_POWER_OF_ATTORNEY_REVIEW:', ?), 'Procuração eletrônica aguardando conferência', 'O cliente informou que realizou a procuração eletrônica. Verifique a pendência antes de aceitar.' FROM users WHERE role='ADMINISTRATOR' AND status='ACTIVE'", [order.id, order.id]); return { taskId, reused: false } }); response.status(result.reused ? 200 : 201).json(result)
  }))
  return router
}
