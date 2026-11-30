import { getDatabasePool, withTransaction } from './database.js'
import { writeAuditWithExecutor } from './auth.js'
import { HYBRID_SERVICES, prepareOtherModificationsForActor, repairKnownLegacyCommercial, validateHybridPublication } from './commercial-config.js'

const MAINTENANCE_LOCK = 'doc_motor_known_commercial_maintenance_0_8_4'

async function publishInitialOtherModifications(pool, versionId) {
  const validation = await validateHybridPublication(pool, versionId)
  if (!validation || validation.issues.length) return { published: false, issues: validation?.issues || [{ code: 'SERVICE_NOT_FOUND' }] }
  return withTransaction(async (connection) => {
    const [result] = await connection.execute("UPDATE service_versions SET status = 'PUBLISHED', published_at = UTC_TIMESTAMP(), archived_at = NULL, updated_by = NULL, updated_at = UTC_TIMESTAMP() WHERE id = ? AND status = 'DRAFT'", [versionId])
    if (!result.affectedRows) return { published: false, skipped: 'VERSION_CHANGED' }
    await writeAuditWithExecutor(connection, null, 'SERVICE_VERSION_AUTO_PUBLISHED', 'service_version', versionId, { reason: 'INITIAL_COMMERCIAL_CONFIGURATION', service: 'OTHER_MODIFICATIONS' })
    return { published: true }
  })
}

export async function runCommercialMaintenance() {
  const pool = getDatabasePool()
  if (!pool) return { status: 'DATABASE_NOT_CONFIGURED' }
  const [[lockRow]] = await pool.execute('SELECT GET_LOCK(?, 10) AS acquired', [MAINTENANCE_LOCK])
  if (Number(lockRow?.acquired) !== 1) return { status: 'SKIPPED_LOCK_NOT_ACQUIRED' }
  try {
    const legacy = await repairKnownLegacyCommercial(null)
    let otherModifications = { status: 'SKIPPED' }
    const existing = await pool.execute("SELECT id, is_active FROM services WHERE code = 'OTHER_MODIFICATIONS' LIMIT 1")
    if (!existing[0][0] || Number(existing[0][0].is_active)) {
      const prepared = await prepareOtherModificationsForActor(null, { initialOnly: true })
      if (prepared.createdService || prepared.createdVersion) {
        const published = await publishInitialOtherModifications(pool, prepared.versionId)
        otherModifications = { status: published.published ? 'PUBLISHED' : 'PENDING', prepared, published }
      } else {
        otherModifications = { status: prepared.skipped || 'UNCHANGED', prepared }
      }
    } else {
      otherModifications = { status: 'SKIPPED_SERVICE_DISABLED' }
    }
    return { status: 'COMPLETED', legacy, otherModifications, services: HYBRID_SERVICES.map((service) => service.code) }
  } finally {
    await pool.execute('SELECT RELEASE_LOCK(?)', [MAINTENANCE_LOCK])
  }
}
