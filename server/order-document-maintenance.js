import { randomUUID } from 'node:crypto'

export function reminderStageForDueDate({ dueAt, now = new Date() }) {
  const due = new Date(dueAt).getTime(); const current = new Date(now).getTime(); if (!Number.isFinite(due) || !Number.isFinite(current)) return null
  const days = Math.ceil((due - current) / 86400000)
  if (days <= 1) return '1_DAY'
  if (days <= 7) return '7_DAYS'
  if (days <= 15) return '15_DAYS'
  return null
}

export async function runDocumentReminderMaintenance(pool, { now = new Date(), actorUserId = null } = {}) {
  const [[table]] = await pool.execute(`SELECT COUNT(*) AS present FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'service_order_document_events'`)
  if (Number(table?.present || 0) !== 1) return { status: 'DOCUMENT_MAINTENANCE_NOT_INSTALLED', scanned: 0, remindersCreated: 0 }
  const [documents] = await pool.execute(`SELECT d.id, d.order_id, d.document_name, d.due_at
    FROM service_order_documents d JOIN service_orders o ON o.id = d.order_id
    WHERE d.status IN ('RECEIVED', 'REPLACEMENT_REQUIRED') AND d.due_at IS NOT NULL
      AND d.due_at >= UTC_TIMESTAMP() - INTERVAL 1 DAY AND d.due_at <= UTC_TIMESTAMP() + INTERVAL 15 DAY`)
  let created = 0
  for (const document of documents) {
    const stage = reminderStageForDueDate({ dueAt: document.due_at, now }); if (!stage) continue
    const [[existing]] = await pool.execute(`SELECT id FROM service_order_document_events
      WHERE document_id = ? AND event_type = 'DOCUMENT_REMINDER'
        AND JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.stage')) = ? LIMIT 1`, [document.id, stage])
    if (existing) continue
    await pool.execute(`INSERT INTO service_order_document_events
      (id, document_id, order_id, event_type, actor_user_id, metadata)
      VALUES (?, ?, ?, 'DOCUMENT_REMINDER', ?, ?)`, [randomUUID(), document.id, document.order_id, actorUserId, JSON.stringify({ stage, documentName: document.document_name })])
    created += 1
  }
  return { scanned: documents.length, remindersCreated: created }
}
