/* global structuredClone, setTimeout */
import { describe, expect, it, vi } from 'vitest'

vi.mock('./auth.js', () => ({
  requireCsrf: (_request, _response, next) => next?.(),
  requireRole: () => (_request, _response, next) => next?.(),
  writeAuditWithExecutor: vi.fn(async () => undefined),
}))

vi.mock('./database.js', () => ({ getDatabasePool: () => null, withTransaction: vi.fn() }))

const { runCommercialMaintenance } = await import('./commercial-maintenance.js')
const billingCodes = ['TRANSFER_FEE', 'SERVICE_FEE', 'MODIFICATION_REQUEST', 'MERCOSUR_PLATE_AUTHORIZATION']
const validationBillingCodes = [...billingCodes, 'ENGINE_REGISTRATION', 'SUSPENSION_REGULARIZATION']

class FakeConnection {
  constructor(pool) { this.pool = pool; this.operations = []; this.snapshot = null }
  async beginTransaction() { this.snapshot = structuredClone(this.pool.state); this.operations.push('BEGIN') }
  async commit() { this.operations.push('COMMIT') }
  async rollback() { this.operations.push('ROLLBACK'); if (this.snapshot) this.pool.state = this.snapshot }
  release() { this.operations.push('RELEASE_CONNECTION') }

  async execute(sql, params = []) {
    this.operations.push(sql)
    if (sql.includes('GET_LOCK')) {
      if (this.pool.pauseFirstLock && !this.pool.firstLockPaused) { this.pool.firstLockPaused = true; this.pool.locked = true; await this.pool.firstLockGate; return [[{ acquired: 1 }], []] }
      if (this.pool.locked) return [[{ acquired: 0 }], []]
      this.pool.locked = true
      return [[{ acquired: 1 }], []]
    }
    if (sql.includes('RELEASE_LOCK')) { this.pool.locked = false; return [[{ released: 1 }], []] }
    if (this.pool.failOnce && sql.includes(this.pool.failOnce)) { this.pool.failOnce = null; const error = new Error('simulated maintenance failure'); error.code = 'ER_SIMULATED_FAILURE'; throw error }
    if (sql.includes('FROM billing_items WHERE code IN') && sql.includes('FOR UPDATE')) return [[], []]
    if (sql.includes("WHERE code = 'OTHER_MODIFICATIONS'") && sql.includes('FOR UPDATE')) return [this.pool.state.otherService ? [{ ...this.pool.state.otherService }] : [], []]
    if (sql.startsWith('INSERT INTO services')) { this.pool.state.otherService = { id: params[0], is_active: 1, available_to_client: 1, available_to_partner: 1 }; return [{ affectedRows: 1 }, []] }
    if (sql.includes('FROM service_versions WHERE service_id = ? ORDER BY version_number DESC')) return [this.pool.state.versions.other ? [{ ...this.pool.state.versions.other }] : [], []]
    if (sql.startsWith('INSERT INTO service_versions')) { this.pool.state.versions.other = { id: params[0], service_id: params[1], version_number: 1, status: 'DRAFT', change_summary: 'Configuração comercial híbrida' }; return [{ affectedRows: 1 }, []] }
    if (sql.includes("FROM billing_items WHERE code IN ('TRANSFER_FEE'")) return [billingCodes.map((code) => ({ id: `billing-${code}`, code, name: code, default_amount_cents: 30000, status: 'PUBLISHED', amount_status: 'FIXED' })), []]
    if (sql.includes('SELECT bi.code, bi.default_amount_cents') && sql.includes('FROM service_billing_items sbi JOIN billing_items bi')) return [validationBillingCodes.map((code) => ({ code, default_amount_cents: 30000, amount_status: 'FIXED', charge_nature: 'OWN_SERVICE', payment_mode: 'DOC_MOTOR', item_status: 'PUBLISHED', amount_override_cents: null, include_in_total: 1, visible_to_client: 1, visible_to_partner: 1 })), []]
    if (sql.includes('FROM service_billing_items sbi JOIN billing_items bi') && sql.includes('WHERE sbi.service_version_id = ?')) return [this.pool.state.links[params[0]] || [], []]
    if (sql.startsWith('INSERT INTO service_billing_items')) { const versionId = params[1]; this.pool.state.links[versionId] = [...(this.pool.state.links[versionId] || []), { code: params[2] }]; return [{ affectedRows: 1 }, []] }
    if (sql.includes('SELECT s.id AS service_id') && !sql.includes('v.id AS version_id')) { const service = this.pool.state.initial[params[0]]; return [service ? [{ ...service }] : [], []] }
    if (sql.includes('SELECT s.id AS service_id') && sql.includes('v.id AS version_id')) { const code = params[0]; const service = this.pool.state.initial[code]; const version = this.pool.state.versions[code]; return [service ? [{ service_id: service.id, is_active: service.is_active, available_to_client: service.available_to_client, available_to_partner: service.available_to_partner, version_id: version?.id, version_number: version?.version_number, status: version?.status, change_summary: version?.change_summary }] : [], []] }
    if (sql.includes('SELECT id, code, is_active, available_to_client, available_to_partner FROM services WHERE code = ?')) { const code = params[0]; const service = code === 'OTHER_MODIFICATIONS' ? this.pool.state.otherService : this.pool.state.initial[code]; return [service ? [{ id: service.id || `${code}-service`, code, ...service }] : [], []] }
    if (sql.includes('SELECT id, service_id, version_number, status, change_summary FROM service_versions')) {
      const version = Object.values(this.pool.state.versions).find((item) => item?.id === params[0]); return [version ? [{ ...version }] : [], []]
    }
    if (sql.includes('SELECT id FROM service_versions WHERE id = ? AND service_id = ?')) return [[{ id: params[0] }], []]
    if (sql.includes('SELECT s.id, s.code, s.is_active, s.available_to_partner, s.available_to_client')) {
      const version = Object.values(this.pool.state.versions).find((item) => item?.id === params[0]); const code = version?.service_id === this.pool.state.otherService?.id ? 'OTHER_MODIFICATIONS' : version?.service_id; const service = this.pool.state.initial[code] || this.pool.state.otherService
      return [service ? [{ id: service.id || `${code}-service`, code, is_active: 1, available_to_client: 1, available_to_partner: 1 }] : [], []]
    }
    if (sql.includes('FROM service_versions v JOIN services s ON s.id = v.service_id WHERE v.id = ?')) {
      const version = Object.values(this.pool.state.versions).find((item) => item?.id === params[0]); const code = version?.service_id === this.pool.state.otherService?.id ? 'OTHER_MODIFICATIONS' : version?.service_id; const service = this.pool.state.initial[code] || this.pool.state.otherService
      return [service ? [{ id: service.id || `${code}-service`, code, is_active: 1, available_to_client: 1, available_to_partner: 1 }] : [], []]
    }
    if (sql.includes('FROM service_billing_items sbi JOIN billing_items bi') && sql.includes('sbi.service_version_id')) return [billingCodes.map((code) => ({ code, default_amount_cents: 30000, amount_status: 'FIXED', charge_nature: 'OWN_SERVICE', payment_mode: 'DOC_MOTOR', item_status: 'PUBLISHED', amount_override_cents: null, include_in_total: 1, visible_to_client: 1, visible_to_partner: 1 })), []]
    if (sql.startsWith('UPDATE service_versions')) { const version = Object.values(this.pool.state.versions).find((item) => item?.id === params[params.length - 1]); if (version) version.status = sql.includes("status = 'PUBLISHED'") ? 'PUBLISHED' : sql.includes("status = 'ARCHIVED'") ? 'ARCHIVED' : 'DRAFT'; return [{ affectedRows: 1 }, []] }
    throw new Error(`Unhandled fake SQL: ${sql}`)
  }
}

function createPool(options = {}) {
  const pool = {
    locked: false, pauseFirstLock: false, firstLockPaused: false, firstLockGate: Promise.resolve(), failOnce: null,
    state: { otherService: null, versions: { ENGINE_REGISTRATION: { id: 'ENGINE_REGISTRATION-version', service_id: 'ENGINE_REGISTRATION', version_number: 1, status: 'DRAFT', change_summary: 'Configuração inicial no-code para validação administrativa.' }, LOWERED_SUSPENSION: { id: 'LOWERED_SUSPENSION-version', service_id: 'LOWERED_SUSPENSION', version_number: 1, status: 'DRAFT', change_summary: 'Configuração inicial declarativa da regularização de suspensão.' }, other: null }, initial: { ENGINE_REGISTRATION: { id: 'ENGINE_REGISTRATION-service', is_active: 1, available_to_client: 1, available_to_partner: 1 }, LOWERED_SUSPENSION: { id: 'LOWERED_SUSPENSION-service', is_active: 1, available_to_client: 1, available_to_partner: 1 } }, links: {} },
    connections: [],
    async getConnection() { const connection = new FakeConnection(pool); pool.connections.push(connection); return connection },
    ...options,
  }
  return pool
}

describe('manutenção comercial do hotfix 0.8.4', () => {
  it('mantém GET_LOCK, RELEASE_LOCK e toda a manutenção na mesma conexão', async () => {
    const pool = createPool(); const result = await runCommercialMaintenance({ pool }); const connection = pool.connections[0]
    expect(result.status).toBe('COMPLETED'); expect(result.initialServices.ENGINE_REGISTRATION.status).toBe('PUBLISHED'); expect(result.initialServices.LOWERED_SUSPENSION.status).toBe('PUBLISHED'); expect(result.initialServices.OTHER_MODIFICATIONS.status).toBe('PUBLISHED')
    expect(connection.operations.findIndex((sql) => sql.includes('GET_LOCK'))).toBeLessThan(connection.operations.findIndex((sql) => sql.includes('RELEASE_LOCK'))); expect(connection.operations.at(-1)).toBe('RELEASE_CONNECTION')
  })

  it('faz rollback da preparação parcial e recupera na execução seguinte', async () => {
    const pool = createPool({ failOnce: 'INSERT INTO service_billing_items' }); await expect(runCommercialMaintenance({ pool })).rejects.toMatchObject({ code: 'ER_SIMULATED_FAILURE' }); expect(pool.connections[0].operations).toContain('ROLLBACK'); const result = await runCommercialMaintenance({ pool }); expect(result.status).toBe('COMPLETED'); expect(result.initialServices.OTHER_MODIFICATIONS.status).toBe('PUBLISHED')
  })

  it('não executa duas inicializações concorrentes sob o mesmo lock', async () => {
    const pool = createPool({ pauseFirstLock: true }); let releaseFirstLock; pool.firstLockGate = new Promise((resolve) => { releaseFirstLock = resolve }); const first = runCommercialMaintenance({ pool }); await new Promise((resolve) => setTimeout(resolve, 0)); const second = await runCommercialMaintenance({ pool }); expect(second.status).toBe('SKIPPED_LOCK_NOT_ACQUIRED'); releaseFirstLock(); expect((await first).status).toBe('COMPLETED')
  })

  it('preserva uma versão personalizada e torna a segunda inicialização sem efeito comercial', async () => {
    const pool = createPool()
    pool.state.versions.ENGINE_REGISTRATION.change_summary = 'Configuração personalizada do administrador.'
    const first = await runCommercialMaintenance({ pool })
    expect(first.initialServices.ENGINE_REGISTRATION.status).toBe('NON_INITIAL_VERSION_PRESERVED')
    const second = await runCommercialMaintenance({ pool })
    expect(second.status).toBe('COMPLETED')
    expect(second.initialServices.OTHER_MODIFICATIONS.status).toBe('ALREADY_PUBLISHED')
  })
})
