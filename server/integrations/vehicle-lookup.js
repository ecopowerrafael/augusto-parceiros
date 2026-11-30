import { randomUUID } from 'node:crypto'
import { getDatabasePool, withTransaction } from '../database.js'
import { normalizeFuel, normalizePlate } from '../simulator-normalizers.js'
import { fetchSimplesVehicle } from './simples-api.js'

export const VEHICLE_LOOKUP_PROVIDER = 'SIMPLES_API'
export const VEHICLE_LOOKUP_TYPE = 'PLATE'
export const VEHICLE_NORMALIZER_VERSION = 'vehicle-lookup-v2'

const text = (value) => typeof value === 'string' && value.trim() ? value.trim() : null
const positiveNumber = (value) => { const number = typeof value === 'number' ? value : Number(String(value ?? '').replace(',', '.')); return Number.isFinite(number) && number > 0 ? number : null }
const transmissionLabel = (value) => ({ manual: 'Manual', automatico: 'Automática', automático: 'Automática', automatizado: 'Automatizada', cvt: 'CVT' }[String(value ?? '').trim().toLowerCase()] || null)
const identityText = (value) => text(value)

export function extractNominalEngineCc(version) {
  const source = text(version)
  if (!source) return null
  const matches = [...source.matchAll(/(?:^|[^0-9])([0-9]{1,2}[.,][0-9]{1,2})(?=\s*(?:L\b|[A-Za-z]{2,}|[0-9]+V\b|$))/gi)]
    .map((match) => positiveNumber(String(match[1]).replace(',', '.')))
    .filter((value) => value !== null && value >= 0.5 && value <= 20)
  const unique = [...new Set(matches)]
  return unique.length === 1 ? Math.round(unique[0] * 1000) : null
}

export function normalizeVehiclePlate(plate) { return normalizePlate(plate) }

const MERCOSUR_TO_OLD = new Map([['A', '0'], ['B', '1'], ['C', '2'], ['D', '3'], ['E', '4'], ['F', '5'], ['G', '6'], ['H', '7'], ['I', '8'], ['J', '9']])

export function canonicalPlateKey(plate) {
  const normalized = normalizeVehiclePlate(plate)
  if (!normalized.valid || !normalized.value || normalized.pattern === 'UNKNOWN') return null
  if (normalized.pattern === 'OLD') return normalized.value
  const replacement = MERCOSUR_TO_OLD.get(normalized.value[4])
  return replacement ? `${normalized.value.slice(0, 4)}${replacement}${normalized.value.slice(5)}` : normalized.value
}

export function areEquivalentPlates(first, second) {
  const firstNormalized = normalizeVehiclePlate(first)
  const secondNormalized = normalizeVehiclePlate(second)
  return Boolean(firstNormalized.valid && secondNormalized.valid && canonicalPlateKey(firstNormalized.value) === canonicalPlateKey(secondNormalized.value))
}

function fipeTechnicalCandidates(payload, key) {
  const raw = payload?.fipe?.specs?.[key]
  if (raw === null || raw === undefined || raw === '') return []
  if (typeof raw === 'object' && !Array.isArray(raw)) return Object.entries(raw).map(([fuel, value]) => ({ fuel: normalizeFuel(fuel), value: positiveNumber(value) })).filter((candidate) => candidate.value !== null)
  const value = positiveNumber(raw)
  return value === null ? [] : [{ fuel: null, value }]
}

function powerFromFipe(payload, fuel) {
  const level = String(payload?.fipe?.level || '').toLowerCase()
  const candidates = fipeTechnicalCandidates(payload, 'power_cv')
  if (!candidates.length) return { value: null, options: [], level }
  const options = candidates.map((candidate) => ({ fuel: candidate.fuel?.valid ? candidate.fuel.value : null, value: candidate.value, reference: true }))
  if (level !== 'exact') return { value: null, options, level }
  const validFuel = fuel.valid ? fuel.value : null
  if (validFuel) {
    if (candidates.length === 1 && !candidates[0].fuel?.valid) return { value: candidates[0].value, options, source: 'SIMPLES_API.fipe.specs.power_cv', reference: true, level }
    const compatible = candidates.filter((candidate) => candidate.fuel?.valid && candidate.fuel.value === validFuel)
    if (compatible.length === 1) return { value: compatible[0].value, options, source: 'SIMPLES_API.fipe.specs.power_cv', reference: true, level }
    if (compatible.length > 1 && new Set(compatible.map((candidate) => candidate.value)).size === 1) return { value: compatible[0].value, options, source: 'SIMPLES_API.fipe.specs.power_cv', reference: true, level }
    return { value: null, options, level }
  }
  if (candidates.length === 1) return { value: candidates[0].value, options, source: 'SIMPLES_API.fipe.specs.power_cv', reference: true, level }
  if (new Set(candidates.map((candidate) => candidate.value)).size === 1) return { value: candidates[0].value, options, source: 'SIMPLES_API.fipe.specs.power_cv', reference: true, level }
  return { value: null, options, level }
}

export function normalizeVehicleResponse(payload, requestedPlate) {
  if (!payload || typeof payload !== 'object' || !payload.vehicle_info || typeof payload.vehicle_info !== 'object') { const error = new Error('SIMPLES_API_INVALID_RESPONSE'); error.code = 'SIMPLES_API_INVALID_RESPONSE'; throw error }
  const info = payload?.vehicle_info && typeof payload.vehicle_info === 'object' ? payload.vehicle_info : {}
  const fuelResult = normalizeFuel(info.fuel || '')
  const returnedPlate = text(payload?.plate)
  if (returnedPlate && !areEquivalentPlates(requestedPlate, returnedPlate)) { const error = new Error('SIMPLES_API_PLATE_MISMATCH'); error.code = 'SIMPLES_API_PLATE_MISMATCH'; throw error }
  const directPower = positiveNumber(info.power_cv)
  const referencePower = directPower === null ? powerFromFipe(payload, fuelResult) : { value: null, options: [], level: null }
  const powerCv = directPower ?? referencePower?.value ?? null
  const directEngineCc = positiveNumber(info.engine_cc)
  const fipeEngineCc = directEngineCc === null && String(payload?.fipe?.level || '').toLowerCase() === 'exact' ? positiveNumber(payload?.fipe?.specs?.displacement_cc) : null
  const nominalEngineCc = directEngineCc === null && fipeEngineCc === null ? extractNominalEngineCc(info.version) : null
  const engineCc = directEngineCc ?? fipeEngineCc ?? nominalEngineCc
  const fipeLevel = String(payload?.fipe?.level || '').toLowerCase()
  const identity = {
    brand: identityText(info.brand),
    model: identityText(info.model),
    version: identityText(info.version),
    year: positiveNumber(info.year),
    model_year: positiveNumber(info.model_year),
    color: identityText(info.color),
    transmission: fipeLevel === 'exact' ? transmissionLabel(payload?.fipe?.specs?.transmission) : null,
  }
  const sourceTechnical = {
    vehicle_info: { power_cv: directPower, engine_cc: directEngineCc, fuel: fuelResult.valid ? fuelResult.value : null },
    fipe: { level: fipeLevel || null, power_cv: fipeTechnicalCandidates(payload, 'power_cv').map((candidate) => ({ fuel: candidate.fuel?.valid ? candidate.fuel.value : null, value: candidate.value })), displacement_cc: positiveNumber(payload?.fipe?.specs?.displacement_cc) },
  }
  const normalized = {
    plate: text(payload?.plate) || requestedPlate,
    identity,
    technical: { power_cv: powerCv, power_options: powerCv === null ? referencePower.options : [], engine_cc: engineCc, fuel: fuelResult.valid ? fuelResult.value : null },
    source_technical: sourceTechnical,
    provenance: {
      power_cv: powerCv === null ? null : directPower !== null ? 'SIMPLES_API.vehicle_info.power_cv' : referencePower?.source,
      engine_cc: engineCc === null ? null : directEngineCc !== null ? 'SIMPLES_API.vehicle_info.engine_cc' : fipeEngineCc !== null ? 'SIMPLES_API.fipe.specs.displacement_cc' : 'SIMPLES_API.vehicle_info.version',
      fuel: fuelResult.valid ? 'SIMPLES_API.vehicle_info.fuel' : null,
      requested_plate: requestedPlate,
      power_is_reference: directPower === null && Boolean(referencePower?.value !== null || referencePower?.options?.length),
      engine_cc_is_reference: directEngineCc === null && fipeEngineCc !== null,
      engine_cc_is_estimated: directEngineCc === null && fipeEngineCc === null && nominalEngineCc !== null,
      engine_cc_estimated_reason: nominalEngineCc !== null ? 'Cilindrada nominal estimada pela versão do veículo.' : null,
      identity: { transmission: identity.transmission ? 'SIMPLES_API.fipe.specs.transmission' : null },
      power_quality: referencePower.level === 'probable' ? 'PROBABLE' : powerCv === null && referencePower.options.length ? 'AMBIGUOUS' : powerCv === null ? 'MISSING' : directPower !== null ? 'CADASTRAL' : 'EXACT_REFERENCE',
    },
  }
  return normalized
}

export function formatVehicleLookupResponse({ status = 'FOUND', data, provenance = {} }) {
  const normalizedData = data && typeof data === 'object' ? data : {}
  const normalizedProvenance = normalizedData.provenance && typeof normalizedData.provenance === 'object' ? normalizedData.provenance : (provenance && typeof provenance === 'object' ? provenance : {})
  return {
    status,
    data: {
      ...normalizedData,
      identity: normalizedData.identity && typeof normalizedData.identity === 'object' ? normalizedData.identity : null,
      technical: normalizedData.technical && typeof normalizedData.technical === 'object' ? normalizedData.technical : {},
      provenance: normalizedProvenance,
    },
  }
}

export async function readLookupSettings(pool = getDatabasePool()) {
  try {
    const [[settings]] = await pool.execute('SELECT simples_api_enabled, simples_cache_found_ttl_seconds, simples_cache_negative_ttl_seconds, simples_rate_limit_user_daily, simples_rate_limit_partner_daily, simples_rate_limit_app_daily FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001'])
    if (!settings) return null
    const positiveInteger = (value) => { const number = Number(value); return Number.isSafeInteger(number) && number > 0 ? number : null }
    return { enabled: Boolean(settings.simples_api_enabled), foundTtlSeconds: Number(settings.simples_cache_found_ttl_seconds), negativeTtlSeconds: Number(settings.simples_cache_negative_ttl_seconds), userDailyLimit: positiveInteger(settings.simples_rate_limit_user_daily), partnerDailyLimit: positiveInteger(settings.simples_rate_limit_partner_daily), appDailyLimit: positiveInteger(settings.simples_rate_limit_app_daily) }
  } catch (error) {
    if (['ER_NO_SUCH_TABLE', 'ER_NO_SUCH_COLUMN'].includes(error.code)) return null
    throw error
  }
}

export async function findValidCachedVehicle(pool, plate) {
  const cacheKey = canonicalPlateKey(plate)
  if (!cacheKey) return null
  const [rows] = await pool.execute('SELECT id, status, normalized_data, provenance, external_request_id, normalizer_version, queried_at, expires_at FROM vehicle_lookup_cache WHERE normalized_plate = ? AND provider = ? AND lookup_type = ? AND normalizer_version = ? AND status IN (\'FOUND\', \'NOT_FOUND\') AND expires_at > UTC_TIMESTAMP() LIMIT 1', [cacheKey, VEHICLE_LOOKUP_PROVIDER, VEHICLE_LOOKUP_TYPE, VEHICLE_NORMALIZER_VERSION])
  const row = rows[0]
  if (!row) return null
  return { ...row, normalized_data: typeof row.normalized_data === 'string' ? JSON.parse(row.normalized_data) : row.normalized_data, provenance: typeof row.provenance === 'string' ? JSON.parse(row.provenance) : row.provenance }
}

async function claimCacheRow(plate, transactionRunner = withTransaction) {
  const cacheKey = canonicalPlateKey(plate)
  return transactionRunner(async (connection) => {
    const newId = randomUUID()
    await connection.execute('INSERT INTO vehicle_lookup_cache (id, normalized_plate, provider, lookup_type, status, normalizer_version) VALUES (?, ?, ?, ?, \'IN_FLIGHT\', ?) ON DUPLICATE KEY UPDATE id = id', [newId, cacheKey, VEHICLE_LOOKUP_PROVIDER, VEHICLE_LOOKUP_TYPE, VEHICLE_NORMALIZER_VERSION])
    const [[row]] = await connection.execute('SELECT id, status, normalized_data, provenance, external_request_id, expires_at, updated_at FROM vehicle_lookup_cache WHERE normalized_plate = ? AND provider = ? AND lookup_type = ? LIMIT 1 FOR UPDATE', [cacheKey, VEHICLE_LOOKUP_PROVIDER, VEHICLE_LOOKUP_TYPE])
    if (row.status === 'FOUND' || row.status === 'NOT_FOUND') {
      const expiresAt = new Date(row.expires_at).getTime()
      if (Number.isFinite(expiresAt) && expiresAt > Date.now()) return { kind: 'cache', row }
    }
    if (String(row.id).toLowerCase() === newId.toLowerCase()) return { kind: 'claim', id: newId }
    if (row.status === 'IN_FLIGHT' && row.updated_at && Date.now() - new Date(row.updated_at).getTime() < 120000) return { kind: 'in_flight' }
    await connection.execute('UPDATE vehicle_lookup_cache SET id = ?, status = \'IN_FLIGHT\', normalized_data = NULL, provenance = NULL, last_error_code = NULL, updated_at = UTC_TIMESTAMP() WHERE id = ?', [newId, row.id])
    return { kind: 'claim', id: newId }
  })
}

export async function lookupVehicleByPlate(plate, { category, pool = getDatabasePool(), apiKey, settings, fetchImpl, externalClient = fetchSimplesVehicle, transactionRunner = withTransaction } = {}) {
  const normalized = normalizeVehiclePlate(plate)
  if (!normalized.valid || !normalized.value) { const error = new Error('INVALID_PLATE'); error.code = 'INVALID_PLATE'; throw error }
  if (!['AUTOMOBILE', 'TRUCK', 'BUS'].includes(category)) { const error = new Error('VEHICLE_LOOKUP_CATEGORY_NOT_SUPPORTED'); error.code = 'VEHICLE_LOOKUP_CATEGORY_NOT_SUPPORTED'; throw error }
  const cached = await findValidCachedVehicle(pool, normalized.value)
  if (cached) return { cached: true, ...formatVehicleLookupResponse({ status: cached.status, data: cached.normalized_data, provenance: cached.provenance }), queriedAt: cached.queried_at, expiresAt: cached.expires_at }
  if (!settings?.enabled) { const error = new Error('SIMPLES_API_DISABLED'); error.code = 'SIMPLES_API_DISABLED'; throw error }
  const claim = await claimCacheRow(normalized.value, transactionRunner)
  if (claim.kind === 'cache') return { cached: true, ...formatVehicleLookupResponse({ status: claim.row.status, data: typeof claim.row.normalized_data === 'string' ? JSON.parse(claim.row.normalized_data) : claim.row.normalized_data, provenance: typeof claim.row.provenance === 'string' ? JSON.parse(claim.row.provenance) : claim.row.provenance }), expiresAt: claim.row.expires_at }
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
