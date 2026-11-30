import { describe, expect, it, vi } from 'vitest'
import { fetchSimplesVehicle, normalizeBalanceResponse, SimplesApiError } from './integrations/simples-api.js'
import { extractNominalEngineCc, lookupVehicleByPlate, normalizeVehicleResponse, normalizeVehiclePlate, readLookupSettings } from './integrations/vehicle-lookup.js'
import { simplesApiDirectTechnicalFixture, simplesApiExactFipePowerFixture, simplesApiFlexAmbiguousPowerFixture, simplesApiMissingFipeFixture, simplesApiProbablePowerFixture, simplesApiVisualIdentityFixture } from './fixtures/simples-api-contract.js'

const response = (status, body, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: { get: (name) => headers[name] || null }, json: async () => body })
const settings = { enabled: true, foundTtlSeconds: 2592000, negativeTtlSeconds: 86400 }

describe('integração veicular Simples API', () => {
  it('expõe o contrato persistido do limite global como appDailyLimit', async () => {
    const pool = { execute: vi.fn().mockResolvedValue([[{ simples_api_enabled: 1, simples_cache_found_ttl_seconds: 2592000, simples_cache_negative_ttl_seconds: 86400, simples_rate_limit_user_daily: 20, simples_rate_limit_partner_daily: 50, simples_rate_limit_app_daily: 100 }]]) }
    await expect(readLookupSettings(pool)).resolves.toMatchObject({ userDailyLimit: 20, partnerDailyLimit: 50, appDailyLimit: 100 })
  })

  it('normaliza placas antigas, Mercosul e entradas com hífen/minúsculas', () => {
    expect(normalizeVehiclePlate('abc-1234')).toMatchObject({ value: 'ABC1234', pattern: 'OLD', valid: true })
    expect(normalizeVehiclePlate('abc1d23')).toMatchObject({ value: 'ABC1D23', pattern: 'MERCOSUR', valid: true })
  })

  it('normaliza somente os três dados técnicos diretos e ignora FIPE/bateria', () => {
    const data = normalizeVehicleResponse(simplesApiDirectTechnicalFixture, 'DEF1G23')
    expect(data.technical).toMatchObject({ power_cv: 150, engine_cc: 2000, fuel: 'GASOLINE', power_options: [] })
    expect(data.source_technical.fipe.power_cv).toEqual([{ fuel: 'ALCOHOL', value: 999 }])
    expect(JSON.stringify(data)).not.toContain('battery')
  })

  it('mantém dados ausentes disponíveis para preenchimento manual', () => {
    const data = normalizeVehicleResponse(simplesApiMissingFipeFixture, 'ABC1234')
    expect(data.technical).toMatchObject({ power_cv: null, engine_cc: null, fuel: 'DIESEL', power_options: [] })
  })

  it('usa potência FIPE exact inequívoca compatível com o combustível, sem armazenar o objeto FIPE', () => {
    const data = normalizeVehicleResponse(simplesApiExactFipePowerFixture, 'EVL5171')
    expect(data.technical).toMatchObject({ power_cv: 265, engine_cc: 3342, fuel: 'GASOLINE', power_options: [] })
    expect(data.provenance.power_cv).toBe('SIMPLES_API.fipe.specs.power_cv')
    expect(data.provenance.power_is_reference).toBe(true)
    expect(data.source_technical.fipe.level).toBe('exact')
    expect(JSON.stringify(data)).not.toContain('price')
  })

  it('não preenche potência flex quando existem valores diferentes por combustível', () => {
    const data = normalizeVehicleResponse(simplesApiFlexAmbiguousPowerFixture, 'ABC1D23')
    expect(data.technical.power_cv).toBeNull()
    expect(data.technical.power_options).toEqual(expect.arrayContaining([{ fuel: 'GASOLINE', value: 100, reference: true }, { fuel: 'ALCOHOL', value: 105, reference: true }]))
    expect(data.provenance.power_quality).toBe('AMBIGUOUS')
  })

  it('não preenche potência de correspondência FIPE probable', () => {
    const data = normalizeVehicleResponse(simplesApiProbablePowerFixture, 'ABC1D23')
    expect(data.technical.power_cv).toBeNull()
    expect(data.technical.power_options).toEqual([{ fuel: 'GASOLINE', value: 100, reference: true }])
    expect(data.provenance.power_quality).toBe('PROBABLE')
  })

  it('usa cilindrada FIPE exact somente como referência quando o cadastro não informa o valor', () => {
    const data = normalizeVehicleResponse({ plate: 'ABC1234', vehicle_info: { fuel: 'Gasolina', vehicle_type: 'AUTOMOVEL' }, fipe: { level: 'exact', specs: { displacement_cc: 1600 } } }, 'ABC1234')
    expect(data.technical.engine_cc).toBe(1600)
    expect(data.provenance.engine_cc).toBe('SIMPLES_API.fipe.specs.displacement_cc')
    expect(data.provenance.engine_cc_is_reference).toBe(true)
  })

  it('normaliza identificação visual permitida e transmissão exact', () => {
    const data = normalizeVehicleResponse(simplesApiVisualIdentityFixture, 'ABC1D23')
    expect(data.identity).toMatchObject({ brand: 'FIAT', model: 'ARGO', version: '1,4 FIRE', year: 2022, model_year: 2023, color: 'PRATA', transmission: 'Automática' })
    expect(data.technical.engine_cc).toBe(1400)
    expect(data.provenance.engine_cc).toBe('SIMPLES_API.vehicle_info.version')
    expect(data.provenance.engine_cc_is_estimated).toBe(true)
  })

  it('prioriza cilindrada cadastral sobre a versão nominal', () => {
    const data = normalizeVehicleResponse({ plate: 'ABC1234', vehicle_info: { engine_cc: 1339, version: '1.4 FIRE', fuel: 'Gasolina' }, fipe: { level: 'exact', specs: { transmission: 'manual' } } }, 'ABC1234')
    expect(data.technical.engine_cc).toBe(1339)
    expect(data.provenance.engine_cc).toBe('SIMPLES_API.vehicle_info.engine_cc')
    expect(data.provenance.engine_cc_is_estimated).toBe(false)
  })

  it('extrai somente cilindrada nominal inequívoca em versões com ponto ou vírgula', () => {
    expect(extractNominalEngineCc('1.0 MPI TOTALFLEX')).toBe(1000)
    expect(extractNominalEngineCc('1,6 MSI')).toBe(1600)
    expect(extractNominalEngineCc('V6 3.3')).toBe(3300)
    expect(extractNominalEngineCc('16V 1.4 FIRE')).toBe(1400)
    expect(extractNominalEngineCc('2019 1.4 16V')).toBe(1400)
    expect(extractNominalEngineCc('motor 2.0 com 6 marchas')).toBe(2000)
    expect(extractNominalEngineCc('versão 2022 código 1600')).toBeNull()
  })

  it('aceita potência FIPE numérica simples sem acessar combustível inexistente', () => {
    const data = normalizeVehicleResponse({ plate: 'ABC1234', vehicle_info: { fuel: 'Gasolina' }, fipe: { level: 'exact', specs: { power_cv: 120 } } }, 'ABC1234')
    expect(data.technical.power_cv).toBe(120)
    expect(data.source_technical.fipe.power_cv).toEqual([{ fuel: null, value: 120 }])
  })

  it('preserva equivalência entre placa antiga e Mercosul no cache', async () => {
    const pool = { execute: vi.fn().mockResolvedValue([[{ id: 'cache-1', status: 'FOUND', normalized_data: JSON.stringify({ technical: { engine_cc: 3342 } }), provenance: '{}', expires_at: new Date(Date.now() + 10000) }], []]) }
    const result = await lookupVehicleByPlate('EVL5B71', { category: 'AUTOMOBILE', pool, settings, externalClient: vi.fn() })
    expect(result.cached).toBe(true)
    expect(pool.execute.mock.calls[0][1][0]).toBe('EVL5171')
  })

  it('rejeita placa retornada sem equivalência válida', () => {
    expect(() => normalizeVehicleResponse({ plate: 'EVL5C71', vehicle_info: { fuel: 'Gasolina', engine_cc: 3342 } }, 'EVL5171')).toThrow('SIMPLES_API_PLATE_MISMATCH')
  })

  it('mapeia 404 como veículo não encontrado e preserva request id sem expor a chave', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(response(404, { error: 'not found' }, { 'x-request-id': 'req-1' }))
    await expect(fetchSimplesVehicle('ABC1234', { apiKey: 'secret-only-in-test', fetchImpl })).rejects.toMatchObject({ code: 'VEHICLE_NOT_FOUND', charged: true, requestId: 'req-1' })
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe('Bearer secret-only-in-test')
    expect(new SimplesApiError('x', 500)).toBeInstanceOf(Error)
  })

  it.each([[401, 'INVALID_API_KEY'], [402, 'INSUFFICIENT_BALANCE'], [403, 'TERMS_NOT_ACCEPTED'], [422, 'VALIDATION_ERROR'], [429, 'RATE_LIMIT_EXCEEDED'], [503, 'VEHICLE_API_UNAVAILABLE']])('mapeia o status HTTP %s para erro controlado', async (status, code) => {
    await expect(fetchSimplesVehicle('ABC1234', { apiKey: 'secret-only-in-test', fetchImpl: vi.fn().mockResolvedValue(response(status, {})) })).rejects.toMatchObject({ code, status })
  })

  it('preserva códigos específicos do provedor e normaliza o saldo sem resposta bruta', async () => {
    await expect(fetchSimplesVehicle('ABC1234', { apiKey: 'secret-only-in-test', fetchImpl: vi.fn().mockResolvedValue(response(402, { code: 'PLAN_QUOTA_EXCEEDED' })) })).rejects.toMatchObject({ code: 'PLAN_QUOTA_EXCEEDED', providerCode: 'PLAN_QUOTA_EXCEEDED' })
    expect(normalizeBalanceResponse({ balance_cents: 1000, balance_formatted: 'R$ 10,00', low_balance_threshold_cents: 200, low_balance_alert_enabled: true })).toEqual({ balance_cents: 1000, balance_formatted: 'R$ 10,00', low_balance_threshold_cents: 200, low_balance_alert_enabled: true })
    expect(() => normalizeBalanceResponse({ balance_cents: -1, low_balance_threshold_cents: 200, low_balance_alert_enabled: true })).toThrow('SIMPLES_API_INVALID_BALANCE')
  })

  it('rejeita resposta 200 sem vehicle_info como contrato inválido', () => {
    expect(() => normalizeVehicleResponse({ plate: 'ABC1234' }, 'ABC1234')).toThrow('SIMPLES_API_INVALID_RESPONSE')
  })

  it('reutiliza cache válido sem chamar o provedor', async () => {
    const pool = { execute: vi.fn().mockResolvedValue([[{ id: 'cache-1', status: 'FOUND', normalized_data: JSON.stringify({ vehicle: { category: 'AUTOMOBILE' } }), provenance: '{}', expires_at: new Date(Date.now() + 10000) }], []]) }
    const externalClient = vi.fn()
    const result = await lookupVehicleByPlate('abc-1234', { category: 'AUTOMOBILE', pool, settings, externalClient })
    expect(result.cached).toBe(true); expect(externalClient).not.toHaveBeenCalled()
  })

  it('assume a primeira aquisição pelo UUID lido, mesmo quando affectedRows é zero', async () => {
    let acquisitionId = ''
    const pool = { execute: vi.fn().mockImplementation(async (sql) => sql.startsWith('SELECT id, status') ? [[], []] : [{ affectedRows: 1 }, []]) }
    const transactionRunner = async (callback) => callback({ execute: vi.fn().mockImplementation(async (sql, params) => {
      if (sql.startsWith('INSERT')) { acquisitionId = params[0]; return [{ affectedRows: 0 }, []] }
      return [[{ id: acquisitionId, status: 'IN_FLIGHT', updated_at: new Date() }], []]
    }) })
    const externalClient = vi.fn().mockResolvedValue({ body: simplesApiMissingFipeFixture, requestId: 'req-initial' })
    const result = await lookupVehicleByPlate('ABC1234', { category: 'TRUCK', pool, settings, transactionRunner, externalClient })
    expect(result.status).toBe('FOUND')
    expect(externalClient).toHaveBeenCalledTimes(1)
  })

  it('não chama a API com cache expirado quando a integração está desabilitada', async () => {
    const pool = { execute: vi.fn().mockResolvedValue([[], []]) }
    await expect(lookupVehicleByPlate('ABC1234', { category: 'AUTOMOBILE', pool, settings: { ...settings, enabled: false }, externalClient: vi.fn() })).rejects.toMatchObject({ code: 'SIMPLES_API_DISABLED' })
  })

  it('não duplica consulta concorrente quando existe uma linha IN_FLIGHT persistida', async () => {
    const pool = { execute: vi.fn().mockResolvedValue([[], []]) }
    const transactionRunner = async (callback) => callback({ execute: vi.fn().mockResolvedValue([[{ id: 'cache-1', status: 'IN_FLIGHT', updated_at: new Date() }], []]) })
    await expect(lookupVehicleByPlate('ABC1234', { category: 'AUTOMOBILE', pool, settings, transactionRunner, externalClient: vi.fn() })).rejects.toMatchObject({ code: 'VEHICLE_LOOKUP_IN_PROGRESS' })
  })

  it('conserva ausência de dados técnicos sem inventar cilindrada ou potência', async () => {
    const pool = { execute: vi.fn().mockImplementation(async (sql) => sql.startsWith('SELECT id, status') ? [[], []] : [{ affectedRows: 1 }, []]) }
    const transactionRunner = async (callback) => callback({ execute: vi.fn().mockResolvedValueOnce([[], []]).mockResolvedValueOnce([[{ id: 'cache-1', status: 'IN_FLIGHT', updated_at: new Date(Date.now() - 180000) }], []]).mockResolvedValueOnce([{ affectedRows: 1 }, []]) })
    const result = await lookupVehicleByPlate('ABC1234', { category: 'TRUCK', pool, settings, transactionRunner, externalClient: vi.fn().mockResolvedValue({ body: simplesApiMissingFipeFixture, requestId: 'req-2' }) })
    expect(result.data.technical).toMatchObject({ power_cv: null, engine_cc: null, fuel: 'DIESEL', power_options: [] })
  })

  it('registra 404 como cache negativo, sem converter timeout em veículo inexistente', async () => {
    const pool = { execute: vi.fn().mockImplementation(async (sql) => sql.startsWith('SELECT id, status') ? [[], []] : [{ affectedRows: 1 }, []]) }
    const transactionRunner = async (callback) => callback({ execute: vi.fn().mockResolvedValueOnce([[], []]).mockResolvedValueOnce([[{ id: 'cache-2', status: 'IN_FLIGHT', updated_at: new Date(Date.now() - 180000) }], []]).mockResolvedValueOnce([{ affectedRows: 1 }, []]) })
    const notFound = Object.assign(new Error('VEHICLE_NOT_FOUND'), { code: 'VEHICLE_NOT_FOUND', charged: true })
    await expect(lookupVehicleByPlate('ABC1234', { category: 'AUTOMOBILE', pool, settings, transactionRunner, externalClient: vi.fn().mockRejectedValue(notFound) })).rejects.toMatchObject({ code: 'VEHICLE_NOT_FOUND' })
    expect(pool.execute.mock.calls[1][0]).toContain("status = ?")
    expect(pool.execute.mock.calls[1][1][0]).toBe('NOT_FOUND')
  })

  it('bloqueia motocicletas antes do cache ou do provedor', async () => {
    const pool = { execute: vi.fn() }
    await expect(lookupVehicleByPlate('ABC1234', { category: 'MOTORCYCLE', pool, settings, externalClient: vi.fn() })).rejects.toMatchObject({ code: 'VEHICLE_LOOKUP_CATEGORY_NOT_SUPPORTED' })
    expect(pool.execute).not.toHaveBeenCalled()
  })
})
