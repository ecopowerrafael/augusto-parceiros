/* global structuredClone */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ execute: vi.fn(), audit: vi.fn(), queue: Promise.resolve(), order: null, requests: [], tasks: [], ledger: [], balance: 0, fail: false, events: [] }))
vi.mock('./database.js', () => ({ getDatabasePool: () => ({ execute: state.execute }), withTransaction: (callback) => {
  const run = state.queue.then(async () => {
    const backup = structuredClone({ order: state.order, ledger: state.ledger, balance: state.balance, events: state.events })
    try { return await callback({ execute: state.execute }) } catch (error) { Object.assign(state, backup); throw error }
  })
  state.queue = run.catch(() => {})
  return run
} }))
vi.mock('./auth.js', () => ({ requireAuth: (_req, _res, next) => next(), requireCsrf: (_req, _res, next) => next(), requireRole: (...roles) => (req, res, next) => roles.includes(req.auth.user.role) ? next() : res.status(403).json({ error: 'FORBIDDEN' }), writeAuditWithExecutor: (...args) => state.audit(...args) }))
const { createOrderRouter } = await import('./orders.js')
const router = createOrderRouter({ databaseRequired: (_req, _res, next) => next() })
function invoke(status = 'COMPLETED', role = 'ADMINISTRATOR', options = {}) {
  return new Promise((resolve, reject) => router.handle({ method: 'PATCH', url: '/order-1/status', headers: {}, body: { status, internalNotes: 'Somente auditoria' }, ...options, auth: { user: { id: 'admin-1', role, status: 'ACTIVE' } } }, { statusCode: 200, status(code) { this.statusCode = code; return this }, json(body) { resolve({ status: this.statusCode, body }); return this } }, (error) => error ? reject(error) : resolve(null)))
}
beforeEach(() => {
  Object.assign(state, { queue: Promise.resolve(), requests: [], tasks: [], ledger: [], balance: 0, fail: false, events: [], order: { id: 'order-1', commercial_number: 'OS-TEST', service_code: 'CUSTOM_SERVICE', operational_status: 'IN_PROCESSING', financial_status: 'PAID', total_cents: 59000, commission_snapshot: JSON.stringify({ commissionCents: 10000, representative: { userId: 'rep-1', enabled: true, amountCents: 7500 } }) } })
  state.audit.mockReset(); state.execute.mockReset()
  state.execute.mockImplementation(async (sql, args = []) => {
    if (sql.includes('SELECT * FROM service_orders')) return [[{ ...state.order }]]
    if (sql.includes('FROM service_order_document_requests')) return [state.requests]
    if (sql.includes('SELECT metadata FROM order_events')) return [state.events.filter((args) => args[2] === 'DOCUMENT_EXTERNAL_APPROVED').map((args) => ({ metadata: args[4] }))]
    if (sql.includes('SELECT id FROM order_events')) return [[]]
    if (sql.includes('UPDATE service_order_document_requests')) { state.requests[0].status = args[0]; return [{ affectedRows: 1 }] }
    if (sql.includes('FROM service_order_tasks')) return [state.tasks]
    if (sql.includes('SELECT environment')) return [[{ environment: 'TEST' }]]
    if (sql.includes('UPDATE service_orders SET operational_status')) { state.order.operational_status = args[0]; return [{ affectedRows: 1 }] }
    if (sql.includes('INSERT INTO order_events')) { state.events.push(args); return [{ affectedRows: 1 }] }
    if (sql.includes('INSERT IGNORE INTO wallet_ledger')) {
      if (state.fail) throw new Error('SIMULATED_FAILURE')
      const key = args[6]; if (state.ledger.some((entry) => entry.key === key)) return [{ affectedRows: 0 }]
      state.ledger.push({ key, amount: args[5] }); return [{ affectedRows: 1 }]
    }
    if (sql.includes('UPDATE partner_wallet_balances SET available_cents')) state.balance += args[0]
    return [{ affectedRows: 1 }]
  })
})
describe('conclusão pelo endpoint administrativo com ledger existente', () => {
  it('credita exatamente o snapshot do representante após conclusão', async () => {
    const result = await invoke(); expect(result.status).toBe(200); expect(state.order.operational_status).toBe('COMPLETED'); expect(state.balance).toBe(7500); expect(state.ledger).toHaveLength(1); expect(state.events).toHaveLength(1)
    expect(state.audit).toHaveBeenCalledWith(expect.anything(), 'admin-1', 'ORDER_COMPLETED', 'service_order', 'order-1', expect.objectContaining({ internalNotes: 'Somente auditoria' }))
    expect(JSON.stringify(state.events)).not.toContain('Somente auditoria')
  })
  it('não atribui representante ausente retroativamente', async () => {
    state.order.commission_snapshot = '{}'; await invoke(); expect(state.balance).toBe(0); expect(state.ledger).toEqual([])
  })
  it('repetição e concorrência não repetem evento ou crédito', async () => {
    const results = await Promise.all([invoke(), invoke(), invoke()]); expect(results.every((result) => result.status === 200)).toBe(true); expect(state.balance).toBe(7500); expect(state.events).toHaveLength(1); expect(state.ledger).toHaveLength(1)
    expect(state.execute.mock.calls.some(([sql]) => sql.includes('FOR UPDATE'))).toBe(true)
  })
  it('reverte status e eventos quando o crédito falha', async () => {
    state.fail = true; await expect(invoke()).rejects.toThrow('SIMULATED_FAILURE'); expect(state.order.operational_status).toBe('IN_PROCESSING'); expect(state.balance).toBe(0); expect(state.events).toEqual([])
  })
  it.each(['PENDING', 'REFUNDED', 'CHARGEBACK'])('bloqueia conclusão com financeiro %s', async (financial) => {
    state.order.financial_status = financial; expect((await invoke()).status).toBe(409); expect(state.ledger).toEqual([])
  })
  it('bloqueia documento obrigatório em análise ou ausente', async () => {
    state.order.service_code = 'ENGINE_REGISTRATION'; expect((await invoke()).body.error).toBe('ORDER_DOCUMENTS_NOT_APPROVED')
  })
  it('bloqueia tarefas abertas', async () => {
    state.tasks = [{ id: 'task-open' }]; expect((await invoke()).body.error).toBe('ORDER_TASKS_PENDING'); expect(state.ledger).toEqual([])
  })
  it('conclui regularização real com CRLV, identificação e procuração assinada aprovados', async () => {
    state.order.service_code = 'ENGINE_REGISTRATION'
    state.requests = ['VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION', 'POWER_OF_ATTORNEY_SIGNED'].map((document_code) => ({ id: document_code, document_code, status: 'APPROVED', requirement_type: 'REQUIRED' }))
    expect((await invoke()).status).toBe(200); expect(state.balance).toBe(7500)
  })
  it('não aceita somente o PDF gerado no lugar da procuração assinada', async () => {
    state.order.service_code = 'ENGINE_REGISTRATION'
    state.requests = ['VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION', 'POWER_OF_ATTORNEY'].map((document_code) => ({ id: document_code, document_code, status: 'APPROVED', requirement_type: 'REQUIRED' }))
    expect((await invoke()).body.error).toBe('ORDER_DOCUMENTS_NOT_APPROVED'); expect(state.balance).toBe(0)
  })
  it('preserva honorários externos fora do ledger em pagamento líquido', async () => {
    state.order.partner_company_id = 'company-1'; state.order.contracting_mode = 'PARTNER_NET_PAYMENT'; await invoke(); expect(state.ledger).toHaveLength(1); expect(state.balance).toBe(7500)
  })
  it('pagamento integral credita parceiro e representante separadamente', async () => {
    state.order.partner_company_id = 'company-1'; state.order.contracting_mode = 'PARTNER_CUSTOMER_PAYMENT_LINK'; await invoke(); expect(state.balance).toBe(17500); expect(state.ledger).toHaveLength(2)
  })
  it.each(['CLIENT', 'PARTNER', 'REPRESENTATIVE'])('nega mudança por %s', async (role) => { expect((await invoke('COMPLETED', role)).status).toBe(403); expect(state.execute).not.toHaveBeenCalled() })
  it('não reabre terminal nem modifica financeiro', async () => {
    state.order.operational_status = 'CANCELLED'; expect((await invoke()).body.error).toBe('ORDER_TRANSITION_INVALID'); expect(state.order.financial_status).toBe('PAID')
  })
  it('registra recebimento externo com auditoria e sem upload fictício', async () => {
    state.requests = [{ id: 'request-1', document_code: 'ENGINE_INVOICE', status: 'PENDING' }]
    const result = await invoke('', 'ADMINISTRATOR', { method: 'POST', url: '/order-1/document-requests/request-1/external-receipt', body: { action: 'RECEIVE', observation: 'Recebido presencialmente' } })
    expect(result.status).toBe(200); expect(state.requests[0].status).toBe('RECEIVED'); expect(state.events[0][2]).toBe('DOCUMENT_EXTERNAL_RECEIVED'); expect(state.audit).toHaveBeenCalled(); expect(state.execute.mock.calls.some(([sql]) => sql.includes('INSERT INTO service_order_documents'))).toBe(false)
  })
  it('aprova externamente a versão assinada e permite concluir sem upload', async () => {
    state.requests = [{ id: 'request-1', document_code: 'POWER_OF_ATTORNEY', status: 'RECEIVED', requirement_type: 'REQUIRED' }]
    const result = await invoke('', 'ADMINISTRATOR', { method: 'POST', url: '/order-1/document-requests/request-1/external-receipt', body: { action: 'APPROVE', observation: 'Assinatura conferida no original', signedConfirmed: true } })
    expect(result.status).toBe(200); expect((await invoke()).status).toBe(200); expect(state.balance).toBe(7500)
  })
  it.each([{}, { action: 'RECEIVE' }])('exige observação para registro externo %j', async (body) => {
    expect((await invoke('', 'ADMINISTRATOR', { method: 'POST', url: '/order-1/document-requests/request-1/external-receipt', body })).status).toBe(400)
  })
  it('exige confirmação explícita da assinatura externa', async () => {
    state.requests = [{ id: 'request-1', document_code: 'POWER_OF_ATTORNEY', status: 'PENDING' }]
    expect((await invoke('', 'ADMINISTRATOR', { method: 'POST', url: '/order-1/document-requests/request-1/external-receipt', body: { action: 'RECEIVE', observation: 'Recebido' } })).body.error).toBe('EXTERNAL_SIGNATURE_CONFIRMATION_REQUIRED')
  })
  it('parceiro não pode registrar recebimento externo', async () => {
    expect((await invoke('', 'PARTNER', { method: 'POST', url: '/order-1/document-requests/request-1/external-receipt', body: { action: 'RECEIVE', observation: 'Recebido' } })).status).toBe(403)
  })
})
