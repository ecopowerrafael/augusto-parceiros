import { getDatabasePool } from './database.js'
import { HYBRID_SERVICES, prepareOtherModificationsForActor, repairKnownLegacyCommercial, validateHybridPublication } from './commercial-config.js'
import { changeServiceVersionStatusOnConnection } from './service-version-publication.js'

const MAINTENANCE_LOCK = 'doc_motor_known_commercial_maintenance_0_8_4'
const INITIAL_VERSION_SUMMARIES = new Map([
  ['ENGINE_REGISTRATION', 'Configuração inicial no-code para validação administrativa.'],
  ['LOWERED_SUSPENSION', 'Configuração inicial declarativa da regularização de suspensão.'],
  ['OTHER_MODIFICATIONS', 'Configuração comercial híbrida'],
])

async function publishInitialVersion(connection, serviceCode, versionId) {
  const [[service]] = await connection.execute("SELECT id, code, is_active, available_to_client, available_to_partner FROM services WHERE code = ? LIMIT 1 FOR UPDATE", [serviceCode])
  const [[version]] = await connection.execute('SELECT id, service_id, version_number, status, change_summary FROM service_versions WHERE id = ? AND service_id = ? FOR UPDATE', [versionId, service?.id || ''])
  const expectedSummary = INITIAL_VERSION_SUMMARIES.get(serviceCode)
  if (!service || !version) return { published: false, skipped: 'SERVICE_OR_VERSION_NOT_FOUND' }
  if (!Number(service.is_active)) return { published: false, skipped: 'SERVICE_DISABLED' }
  if (!Number(service.available_to_client) && !Number(service.available_to_partner)) return { published: false, skipped: 'SERVICE_UNAVAILABLE' }
  if (Number(version.version_number) !== 1 || String(version.status).toUpperCase() !== 'DRAFT' || version.change_summary !== expectedSummary) return { published: false, skipped: 'NON_INITIAL_VERSION_PRESERVED' }
  const validation = await validateHybridPublication(connection, versionId)
  if (!validation || validation.issues.length) return { published: false, issues: validation?.issues || [{ code: 'SERVICE_NOT_FOUND' }] }
  await changeServiceVersionStatusOnConnection(connection, { versionId, serviceId: service.id, status: 'PUBLISHED', actorId: null, requestId: null })
  return { published: true, versionId, serviceCode }
}

export async function runCommercialMaintenance({ pool: providedPool } = {}) {
  const pool = providedPool || getDatabasePool()
  if (!pool) return { status: 'DATABASE_NOT_CONFIGURED' }
  const connection = await pool.getConnection()
  let lockAcquired = false
  try {
    const [[lockRow]] = await connection.execute('SELECT GET_LOCK(?, 10) AS acquired', [MAINTENANCE_LOCK])
    lockAcquired = Number(lockRow?.acquired) === 1
    if (!lockAcquired) return { status: 'SKIPPED_LOCK_NOT_ACQUIRED' }
    await connection.beginTransaction()
    try {
      const legacy = await repairKnownLegacyCommercial(null, connection)
      const initialServices = {}
      const prepared = await prepareOtherModificationsForActor(null, { initialOnly: true, executor: connection })
      if (prepared.createdService || prepared.createdVersion) {
        const published = await publishInitialVersion(connection, 'OTHER_MODIFICATIONS', prepared.versionId)
        initialServices.OTHER_MODIFICATIONS = { status: published.published ? 'PUBLISHED' : 'PENDING', prepared, published }
      } else {
        initialServices.OTHER_MODIFICATIONS = { status: prepared.skipped || 'UNCHANGED', prepared }
      }
      for (const service of HYBRID_SERVICES.filter((item) => item.code !== 'OTHER_MODIFICATIONS')) {
        const [[candidate]] = await connection.execute('SELECT s.id AS service_id, s.is_active, s.available_to_client, s.available_to_partner, v.id AS version_id, v.version_number, v.status, v.change_summary FROM services s LEFT JOIN service_versions v ON v.service_id = s.id AND v.version_number = 1 WHERE s.code = ? LIMIT 1 FOR UPDATE', [service.code])
        if (!candidate) {
          initialServices[service.code] = { status: 'SKIPPED_SERVICE_MISSING' }
          continue
        }
        if (!Number(candidate.is_active)) {
          initialServices[service.code] = { status: 'SKIPPED_SERVICE_DISABLED' }
          continue
        }
        const published = await publishInitialVersion(connection, service.code, candidate.version_id)
        initialServices[service.code] = { status: published.published ? 'PUBLISHED' : published.skipped || 'PENDING', published }
      }
      await connection.commit()
      return { status: 'COMPLETED', legacy, initialServices, services: HYBRID_SERVICES.map((service) => service.code) }
    } catch (error) {
      await connection.rollback()
      throw error
    }
  } finally {
    try {
      if (lockAcquired) await connection.execute('SELECT RELEASE_LOCK(?)', [MAINTENANCE_LOCK])
    } finally {
      connection.release()
    }
  }
}
