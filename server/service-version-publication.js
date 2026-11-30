import { withTransaction } from './database.js'
import { writeAuditWithExecutor } from './auth.js'

export async function changeServiceVersionStatusOnConnection(connection, { versionId, serviceId, status, actorId = null, requestId = null, onStage = null }) {
  const [targetRows] = await connection.execute('SELECT id FROM service_versions WHERE id = ? AND service_id = ? FOR UPDATE', [versionId, serviceId])
  if (!targetRows[0]) {
    const error = new Error('SERVICE_VERSION_NOT_FOUND')
    error.code = 'SERVICE_VERSION_NOT_FOUND'
    throw error
  }

  if (status === 'PUBLISHED') {
    onStage?.('archive_previous_versions')
    await connection.execute("UPDATE service_versions SET status = 'ARCHIVED', archived_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP() WHERE service_id = ? AND status = 'PUBLISHED' AND id <> ?", [serviceId, versionId])
    onStage?.('update_target_version')
    await connection.execute("UPDATE service_versions SET status = 'PUBLISHED', published_at = UTC_TIMESTAMP(), archived_at = NULL, updated_by = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?", [actorId, versionId])
  } else if (status === 'ARCHIVED') {
    onStage?.('update_target_version')
    await connection.execute("UPDATE service_versions SET status = 'ARCHIVED', archived_at = UTC_TIMESTAMP(), updated_by = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?", [actorId, versionId])
  } else {
    onStage?.('update_target_version')
    await connection.execute("UPDATE service_versions SET status = 'DRAFT', published_at = NULL, archived_at = NULL, updated_by = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?", [actorId, versionId])
  }

  onStage?.('audit')
  await writeAuditWithExecutor(connection, actorId, `SERVICE_VERSION_${status}`, 'service_version', versionId, { requestId, serviceId, automated: !requestId })
  onStage?.('commit')
  return { status, versionId, serviceId }
}

export async function changeServiceVersionStatus({ versionId, serviceId, status, actorId = null, requestId = null, onStage = null }) {
  return withTransaction((connection) => changeServiceVersionStatusOnConnection(connection, { versionId, serviceId, status, actorId, requestId, onStage }))
}

