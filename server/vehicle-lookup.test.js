import { describe, expect, it, vi } from 'vitest'
import { fetchSimplesVehicle, SimplesApiError } from './integrations/simples-api.js'
import { lookupVehicleByPlate, normalizeVehicleResponse, normalizeVehiclePlate } from './integrations/vehicle-lookup.js'
import { simplesApiMissingFipeFixture } from './fixtures/simples-api-contract.js'

const response = (status, body, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: { get: (name) => headers[name] || null }, json: async () => body })
const settings = { enabled: true, foundTtlSeconds: 2592000, negativeTtlSeconds: 86400 }

describe('integração veicular Simples API', () => {
  it('normaliza placas antigas, Mercosul e entradas com hífen/minúsculas', () => {
    expect(normalizeVehiclePlate('abc-1234')).toMatchObject({ value: 'ABC1234', pattern: 'OLD', valid: true })
    expect(normalizeVehiclePlate('abc1d23')).toMatchObject({ value: 'ABC1D23', pattern: 'MERCOSUR', valid: true })
  })

  it('separa dados cadastrais, categoria e potência de referência sem escolher múltiplos valores', () => {
    const data = normalizeVehicleResponse({ plate: 'ABC1D23', vehicle_info: { brand: 'Marca', model: 'Modelo', fuel: 'Flex', vehicle_type: 'Automóvel', species: 'Passageiro', engine_cc: 1600, state: 'SP' }, fipe: { code: 'x', specs: { power_cv: { GASOLINE: 100, ETHANOL: 105 } } }, battery: { options: [{ model: 'não armazenar' }] } }, 'ABC1D23')
    expect(data.vehicle).toMatchObject({ brand: 'Marca', category: 'AUTOMOBILE', fuel: 'FLEX', engine_cc: 1600, state: 'SP' })
    expect(data.technical_reference.requires_power_confirmation).toBe(true)
    expect(data.technical_reference.power_cv_candidates).toHaveLength(2)
    expect(JSON.stringify(data)).not.toContain('bateria')
  })

  it('mapeia 404 como veículo não encontrado e preserva request id sem expor a chave', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(response(404, { error: 'not found' }, { 'x-request-id': 'req-1' }))
    await expect(fetchSimplesVehicle('ABC1234', { apiKey: 'secret-only-in-test', fetchImpl })).rejects.toMatchObject({ code: 'VEHICLE_NOT_FOUND', charged: true, requestId: 'req-1' })
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe('Bearer secret-only-in-test')
    expect(new SimplesApiError('x', 500)).toBeInstanceOf(Error)
  })

  it.each([[401, 'SIMPLES_API_UNAUTHORIZED'], [402, 'SIMPLES_API_INSUFFICIENT_BALANCE'], [403, 'SIMPLES_API_FORBIDDEN'], [422, 'INVALID_PLATE'], [429, 'SIMPLES_API_RATE_LIMITED'], [503, 'SIMPLES_API_UNAVAILABLE']])('mapeia o status HTTP %s para erro controlado', async (status, code) => {
    await expect(fetchSimplesVehicle('ABC1234', { apiKey: 'secret-only-in-test', fetchImpl: vi.fn().mockResolvedValue(response(status, {})) })).rejects.toMatchObject({ code, status })
  })

  it('rejeita resposta 200 sem vehicle_info como contrato inválido', () => {
    expect(() => normalizeVehicleResponse({ plate: 'ABC1234' }, 'ABC1234')).toThrow('SIMPLES_API_INVALID_RESPONSE')
  })

  it('reutiliza cache válido sem chamar o provedor', async () => {
    const pool = { execute: vi.fn().mockResolvedValue([[{ id: 'cache-1', status: 'FOUND', normalized_data: JSON.stringify({ vehicle: { category: 'AUTOMOBILE' } }), provenance: '{}', expires_at: new Date(Date.now() + 10000) }], []]) }
    const externalClient = vi.fn()
    const result = await lookupVehicleByPlate('abc-1234', { pool, settings, externalClient })
    expect(result.cached).toBe(true); expect(externalClient).not.toHaveBeenCalled()
  })

  it('não chama a API com cache expirado quando a integração está desabilitada', async () => {
    const pool = { execute: vi.fn().mockResolvedValue([[], []]) }
    await expect(lookupVehicleByPlate('ABC1234', { pool, settings: { ...settings, enabled: false }, externalClient: vi.fn() })).rejects.toMatchObject({ code: 'SIMPLES_API_DISABLED' })
  })

  it('não duplica consulta concorrente quando existe uma linha IN_FLIGHT persistida', async () => {
    const pool = { execute: vi.fn().mockResolvedValue([[], []]) }
    const transactionRunner = async (callback) => callback({ execute: vi.fn().mockResolvedValue([[{ id: 'cache-1', status: 'IN_FLIGHT', updated_at: new Date() }], []]) })
    await expect(lookupVehicleByPlate('ABC1234', { pool, settings, transactionRunner, externalClient: vi.fn() })).rejects.toMatchObject({ code: 'VEHICLE_LOOKUP_IN_PROGRESS' })
  })

  it('conserva ausência de dados técnicos sem inventar cilindrada ou potência', async () => {
    const pool = { execute: vi.fn().mockImplementation(async (sql) => sql.startsWith('SELECT id, status') ? [[], []] : [{ affectedRows: 1 }, []]) }
    const transactionRunner = async (callback) => callback({ execute: vi.fn().mockResolvedValueOnce([[], []]).mockResolvedValueOnce([[{ id: 'cache-1', status: 'IN_FLIGHT', updated_at: new Date(Date.now() - 180000) }], []]).mockResolvedValueOnce([{ affectedRows: 1 }, []]) })
    const result = await lookupVehicleByPlate('ABC1234', { pool, settings, transactionRunner, externalClient: vi.fn().mockResolvedValue({ body: simplesApiMissingFipeFixture, requestId: 'req-2' }) })
    expect(result.data.vehicle.engine_cc).toBeNull(); expect(result.data.technical_reference.power_cv_candidates).toEqual([])
  })

  it('registra 404 como cache negativo, sem converter timeout em veículo inexistente', async () => {
    const pool = { execute: vi.fn().mockImplementation(async (sql) => sql.startsWith('SELECT id, status') ? [[], []] : [{ affectedRows: 1 }, []]) }
    const transactionRunner = async (callback) => callback({ execute: vi.fn().mockResolvedValueOnce([[], []]).mockResolvedValueOnce([[{ id: 'cache-2', status: 'IN_FLIGHT', updated_at: new Date(Date.now() - 180000) }], []]).mockResolvedValueOnce([{ affectedRows: 1 }, []]) })
    const notFound = Object.assign(new Error('VEHICLE_NOT_FOUND'), { code: 'VEHICLE_NOT_FOUND', charged: true })
    await expect(lookupVehicleByPlate('ABC1234', { pool, settings, transactionRunner, externalClient: vi.fn().mockRejectedValue(notFound) })).rejects.toMatchObject({ code: 'VEHICLE_NOT_FOUND' })
    expect(pool.execute.mock.calls[1][0]).toContain("status = ?")
    expect(pool.execute.mock.calls[1][1][0]).toBe('NOT_FOUND')
  })
})
