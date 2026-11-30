import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ cached: null, lookup: vi.fn(), resolveCredential: vi.fn().mockResolvedValue('mock-api-key'), settings: { enabled: true, foundTtlSeconds: 2592000, negativeTtlSeconds: 86400, userDailyLimit: 20, partnerDailyLimit: 50, applicationDailyLimit: 100 }, pool: { execute: vi.fn() } }))

vi.mock('./auth.js', () => ({ consumeRateLimit: vi.fn().mockResolvedValue(true), requireCsrf: (_request, _response, next) => next(), requireRole: () => (_request, _response, next) => next(), writeAudit: vi.fn() }))
vi.mock('./database.js', () => ({ getDatabasePool: () => state.pool, withTransaction: vi.fn() }))
vi.mock('./integrations/credentials.js', () => ({ SIMPLES_API_INTEGRATION: 'SIMPLES_API', resolveIntegrationCredential: state.resolveCredential }))
vi.mock('./integrations/vehicle-lookup.js', async () => {
  const actual = await vi.importActual('./integrations/vehicle-lookup.js')
  return { ...actual, findValidCachedVehicle: vi.fn(async () => state.cached), lookupVehicleByPlate: state.lookup, readLookupSettings: vi.fn(async () => state.settings) }
})

const { createMotorRouter, createPublicMotorRouter } = await import('./motor-flow.js')
const router = createMotorRouter({ databaseRequired: (_request, _response, next) => next(), activeAccount: (_request, _response, next) => next(), role: 'ADMINISTRATOR' })
const publicRouter = createPublicMotorRouter({ databaseRequired: (_request, _response, next) => next() })

function invoke(body, targetRouter = router) {
  return new Promise((resolve, reject) => {
    const request = { method: 'POST', url: '/lookup', body, ip: '203.0.113.10', auth: { user: { id: 'admin-id' } }, headers: {}, get: () => '' }
    const response = { statusCode: 200, status(code) { this.statusCode = code; return this }, json(payload) { resolve({ status: this.statusCode, body: payload }); return this }, setHeader() {} }
    targetRouter.handle(request, response, (error) => error ? reject(error) : resolve({ status: response.statusCode, body: undefined }))
  })
}

describe('endpoint integrado de consulta de placa', () => {
  beforeEach(() => { state.cached = null; state.settings = { enabled: true, foundTtlSeconds: 2592000, negativeTtlSeconds: 86400, userDailyLimit: 20, partnerDailyLimit: 50, applicationDailyLimit: 100 }; state.pool.execute.mockResolvedValue([[{ id: 'engine-service-id' }], []]); state.lookup.mockReset(); state.lookup.mockResolvedValue({ cached: false, status: 'FOUND', data: { technical: { power_cv: 100, engine_cc: 1600, fuel: 'GASOLINE' } }, provenance: {} }); state.resolveCredential.mockClear() })
  async function post(plate, category = 'AUTOMOBILE') { return invoke({ plate, category }) }

  it.each([['DPS3654', 'DPS3654'], ['DPS3G54', 'DPS3G54'], ['DPS-3654', 'DPS3654'], ['dps3654', 'DPS3654'], ['EVL5171', 'EVL5171'], ['EVL5B71', 'EVL5B71']])('aceita %s e normaliza para %s', async (input, normalized) => {
    const response = await post(input); expect(response.status).toBe(200); expect(state.lookup).toHaveBeenCalledWith(normalized, expect.objectContaining({ category: 'AUTOMOBILE', apiKey: 'mock-api-key' }))
  })
  it.each(['DPS365', 'DPS36545', ''])('rejeita placa incompleta ou vazia: %s', async (plate) => { const response = await post(plate); expect(response.status).toBe(422); expect(state.lookup).not.toHaveBeenCalled() })
  it('bloqueia motocicleta antes da consulta externa', async () => { const response = await post('DPS3654', 'MOTORCYCLE'); expect(response.status).toBe(422); expect(response.body).toMatchObject({ error: 'VEHICLE_LOOKUP_CATEGORY_NOT_SUPPORTED' }); expect(state.lookup).not.toHaveBeenCalled() })
  it('reaproveita cache válido com o mesmo contrato da consulta externa, sem expor a origem', async () => { state.cached = { id: 'cache-id', status: 'FOUND', normalized_data: { technical: { engine_cc: 1600 } }, provenance: { fuel: 'legacy.cache.fuel' } }; const response = await post('DPS3654'); expect(response.status).toBe(200); expect(response.body).toMatchObject({ status: 'FOUND', data: { identity: null, technical: { engine_cc: 1600 }, provenance: { fuel: 'legacy.cache.fuel' } } }); expect(response.body.source).toBeUndefined(); expect(response.body.cached).toBeUndefined(); expect(state.lookup).not.toHaveBeenCalled() })
  it('consulta fornecedor simulado e resolve credencial cadastrada quando não há cache', async () => { const response = await post('DPS3654'); expect(response.status).toBe(200); expect(response.body).toMatchObject({ status: 'FOUND', data: { identity: null, technical: { power_cv: 100, engine_cc: 1600, fuel: 'GASOLINE' }, provenance: {} } }); expect(state.lookup).toHaveBeenCalledTimes(1); expect(state.resolveCredential).toHaveBeenCalledWith('SIMPLES_API', expect.objectContaining({ pool: state.pool })) })

  it('mantém a consulta pública manual quando a integração está desabilitada', async () => {
    state.settings.enabled = false
    const response = await invoke({ plate: 'DPS3654', category: 'AUTOMOBILE' }, publicRouter)
    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'PUBLIC_VEHICLE_LOOKUP_DISABLED' })
    expect(state.lookup).not.toHaveBeenCalled()
  })

  it('reutiliza cache público sem consumir limite ou consultar o fornecedor', async () => {
    state.cached = { id: 'public-cache-id', status: 'FOUND', normalized_data: { technical: { engine_cc: 1600 } }, provenance: {} }
    const response = await invoke({ plate: 'DPS3654', category: 'AUTOMOBILE' }, publicRouter)
    expect(response.status).toBe(200)
    expect(response.body.data.technical.engine_cc).toBe(1600)
    expect(state.lookup).not.toHaveBeenCalled()
  })
})
