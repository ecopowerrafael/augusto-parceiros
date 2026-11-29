import { randomUUID } from 'node:crypto'
import { getDatabasePool, withTransaction } from '../database.js'
import { normalizeFuel, normalizePlate } from '../simulator-normalizers.js'
import { fetchSimplesVehicle } from './simples-api.js'

export const VEHICLE_LOOKUP_PROVIDER = 'SIMPLES_API'
export const VEHICLE_LOOKUP_TYPE = 'PLATE'
export const VEHICLE_NORMALIZER_VERSION = 'vehicle-lookup-v1'

const text = (value) => typeof value === 'string' && value.trim() ? value.trim() : null
const positiveNumber = (value) => { const number = typeof value === 'number' ? value : Number(String(value ?? '').replace(',', '.')); return Number.isFinite(number) && number > 0 ? number : null }

export function normalizeVehiclePlate(plate) { return normalizePlate(plate) }

function categoryFromVehicleInfo(info) {
  const source = `${info?.vehicle_type || ''} ${info?.species || ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
  if (source.includes('MOTO')) return 'MOTORCYCLE'
  if (source.includes('CAMINHAO') || source.includes('TRUCK')) return 'TRUCK'
  if (source.includes('ONIBUS') || source.includes('BUS')) return 'BUS'
  if (source.includes('AUTOMOVEL') || source.includes('CARRO') || source.includes('PASSAGEIRO')) return 'AUTOMOBILE'
  return 'OTHER'
}

function powerCandidates(value, fuel = null) {
  if (value === null || value === undefined || value === '') return []
  if (typeof value === 'number') return positiveNumber(value) ? [{ value: positiveNumber(value), fuel, source: 'fipe.specs.power_cv' }] : []
  if (Array.isArray(value)) return value.flatMap((item) => powerCandidates(item, fuel))
  if (typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => powerCandidates(item, key.toUpperCase()))
  return positiveNumber(value) ? [{ value: positiveNumber(value), fuel, source: 'fipe.specs.power_cv' }] : []
}

export function normalizeVehicleResponse(payload, requestedPlate) {
  if (!payload || typeof payload !== 'object' || !payload.vehicle_info || typeof payload.vehicle_info !== 'object') { const error = new Error('SIMPLES_API_INVALID_RESPONSE'); error.code = 'SIMPLES_API_INVALID_RESPONSE'; throw error }
  const info = payload?.vehicle_info && typeof payload.vehicle_info === 'object' ? payload.vehicle_info : {}
  const specs = payload?.fipe?.specs && typeof payload.fipe.specs === 'object' ? payload.fipe.specs : {}
  const fuelResult = normalizeFuel(info.fuel || '')
  const candidates = powerCandidates(specs.power_cv)
  const normalized = {
    plate: text(payload?.plate) || requestedPlate,
    vehicle: {
      brand: text(info.brand), model: text(info.model), version: text(info.version),
      year: positiveNumber(info.year), model_year: positiveNumber(info.model_year), color: text(info.color),
      fuel: fuelResult.valid ? fuelResult.value : null, vehicle_type: text(info.vehicle_type), species: text(info.species),
      passenger_capacity: positiveNumber(info.passenger_capacity), engine_cc: positiveNumber(info.engine_cc),
      max_traction_capacity: positiveNumber(info.max_traction_capacity), axles: positiveNumber(info.axles),
      assembly_type: text(info.assembly_type), gross_weight: positiveNumber(info.gross_weight), city: text(info.city),
      state: text(info.state)?.toUpperCase() || null, origin: text(info.origin), category: categoryFromVehicleInfo(info),
    },
    technical_reference: { power_cv_candidates: candidates, requires_power_confirmation: candidates.length !== 1, source: candidates.length ? 'FIPE_TECHNICAL_SHEET' : null },
    provenance: { cadastral: 'SIMPLES_API.vehicle_info', technical_reference: candidates.length ? 'SIMPLES_API.fipe.specs' : null, exact_fipe_match: Boolean(payload?.fipe?.code), requested_plate: requestedPlate },
  }
  return normalized
}

export async function readLookupSettings(pool = getDatabasePool()) {
  try {
    const [[settings]] = await pool.execute('SELECT simples_api_enabled, simples_cache_found_ttl_seconds, simples_cache_negative_ttl_seconds, simples_rate_limit_user_daily, simples_rate_limit_partner_daily, simples_rate_limit_app_daily FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001'])
    if (!settings) return null
    return { enabled: Boolean(settings.simples_api_enabled), foundTtlSeconds: Number(settings.simples_cache_found_ttl_seconds), negativeTtlSeconds: Number(settings.simples_cache_negative_ttl_seconds), userDailyLimit: Number(settings.simples_rate_limit_user_daily), partnerDailyLimit: Number(settings.simples_rate_limit_partner_daily), appDailyLimit: Number(settings.simples_rate_limit_app_daily) }
  } catch (error) {
    if (['ER_NO_SUCH_TABLE', 'ER_NO_SUCH_COLUMN'].includes(error.code)) return null
    throw error
  }
}

export async function findValidCachedVehicle(pool, plate) {
  const [rows] = await pool.execute('SELECT id, status, normalized_data, provenance, external_request_id, normalizer_version, queried_at, expires_at FROM vehicle_lookup_cache WHERE normalized_plate = ? AND provider = ? AND lookup_type = ? AND status IN (\'FOUND\', \'NOT_FOUND\') AND expires_at > UTC_TIMESTAMP() LIMIT 1', [plate, VEHICLE_LOOKUP_PROVIDER, VEHICLE_LOOKUP_TYPE])
  const row = rows[0]
  if (!row) return null
  return { ...row, normalized_data: typeof row.normalized_data === 'string' ? JSON.parse(row.normalized_data) : row.normalized_data, provenance: typeof row.provenance === 'string' ? JSON.parse(row.provenance) : row.provenance }
}

async function claimCacheRow(plate, transactionRunner = withTransaction) {
  return transactionRunner(async (connection) => {
    await connection.execute('INSERT INTO vehicle_lookup_cache (id, normalized_plate, provider, lookup_type, status, normalizer_version) VALUES (?, ?, ?, ?, \'IN_FLIGHT\', ?) ON DUPLICATE KEY UPDATE id = id', [randomUUID(), plate, VEHICLE_LOOKUP_PROVIDER, VEHICLE_LOOKUP_TYPE, VEHICLE_NORMALIZER_VERSION])
    const [[row]] = await connection.execute('SELECT id, status, normalized_data, provenance, external_request_id, expires_at, updated_at FROM vehicle_lookup_cache WHERE normalized_plate = ? AND provider = ? AND lookup_type = ? LIMIT 1 FOR UPDATE', [plate, VEHICLE_LOOKUP_PROVIDER, VEHICLE_LOOKUP_TYPE])
    if (row.status === 'FOUND' || row.status === 'NOT_FOUND') {
      const expiresAt = new Date(row.expires_at).getTime()
      if (Number.isFinite(expiresAt) && expiresAt > Date.now()) return { kind: 'cache', row }
    }
    if (row.status === 'IN_FLIGHT' && row.updated_at && Date.now() - new Date(row.updated_at).getTime() < 120000) return { kind: 'in_flight' }
    await connection.execute('UPDATE vehicle_lookup_cache SET status = \'IN_FLIGHT\', normalized_data = NULL, provenance = NULL, last_error_code = NULL, updated_at = UTC_TIMESTAMP() WHERE id = ?', [row.id])
    return { kind: 'claim', id: row.id }
  })
}

export async function lookupVehicleByPlate(plate, { pool = getDatabasePool(), apiKey, settings, fetchImpl, externalClient = fetchSimplesVehicle, transactionRunner = withTransaction } = {}) {
  const normalized = normalizeVehiclePlate(plate)
  if (!normalized.valid || !normalized.value) { const error = new Error('INVALID_PLATE'); error.code = 'INVALID_PLATE'; throw error }
  const cached = await findValidCachedVehicle(pool, normalized.value)
  if (cached) return { cached: true, status: cached.status, data: cached.normalized_data, provenance: cached.provenance, queriedAt: cached.queried_at, expiresAt: cached.expires_at }
  if (!settings?.enabled) { const error = new Error('SIMPLES_API_DISABLED'); error.code = 'SIMPLES_API_DISABLED'; throw error }
  const claim = await claimCacheRow(normalized.value, transactionRunner)
  if (claim.kind === 'cache') return { cached: true, status: claim.row.status, data: typeof claim.row.normalized_data === 'string' ? JSON.parse(claim.row.normalized_data) : claim.row.normalized_data, provenance: typeof claim.row.provenance === 'string' ? JSON.parse(claim.row.provenance) : claim.row.provenance, expiresAt: claim.row.expires_at }
  if (claim.kind === 'in_flight') { const error = new Error('VEHICLE_LOOKUP_IN_PROGRESS'); error.code = 'VEHICLE_LOOKUP_IN_PROGRESS'; throw error }
  try {
    const response = await externalClient(normalized.value, { apiKey, fetchImpl })
    const data = normalizeVehicleResponse(response.body, normalized.value)
    await pool.execute('UPDATE vehicle_lookup_cache SET status = \'FOUND\', normalized_data = ?, provenance = ?, external_request_id = ?, normalizer_version = ?, queried_at = UTC_TIMESTAMP(), expires_at = DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND), updated_at = UTC_TIMESTAMP() WHERE id = ?', [JSON.stringify(data), JSON.stringify(data.provenance), response.requestId, VEHICLE_NORMALIZER_VERSION, Math.max(60, settings.foundTtlSeconds), claim.id])
    return { cached: false, status: 'FOUND', data, provenance: data.provenance, externalRequestId: response.requestId }
  } catch (error) {
    const status = error.code === 'VEHICLE_NOT_FOUND' ? 'NOT_FOUND' : 'FAILED'
    const expires = status === 'NOT_FOUND' ? Math.max(60, settings.negativeTtlSeconds) : null
    await pool.execute('UPDATE vehicle_lookup_cache SET status = ?, normalized_data = NULL, provenance = ?, external_request_id = ?, last_error_code = ?, queried_at = UTC_TIMESTAMP(), expires_at = IF(? IS NULL, NULL, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND)), updated_at = UTC_TIMESTAMP() WHERE id = ?', [status, JSON.stringify({ provider: VEHICLE_LOOKUP_PROVIDER, charged: Boolean(error.charged) }), error.requestId || null, error.code || 'SIMPLES_API_ERROR', expires, expires || 0, claim.id])
    throw error
  }
}
