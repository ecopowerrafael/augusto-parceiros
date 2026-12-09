import express from 'express'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ execute: vi.fn() }))
vi.mock('./database.js', () => ({ withTransaction: (callback) => callback({ execute: state.execute }) }))
import { financialPeriod, financialSources, readPartnerFinancialReport, registerPartnerFinancialReporting } from './partner-financial-reporting.js'

const now = new Date('2026-12-09T15:00:00Z')
const ledgerRow = { id: 'ledger:l1', type: 'COMMISSION_CREDIT', amount_cents: 16000, wallet_impact: 1, order_id: 'order-link', commercial_number: 'OS-TEST-1', service_name: 'Cadastro de motor', contracting_mode: 'PARTNER_CUSTOMER_PAYMENT_LINK', occurred_at: '2026-12-08 15:00:00' }
const externalRow = { ...ledgerRow, id: 'external:e1', order_id: 'order-net', type: 'EXTERNAL_SETTLED', wallet_impact: 0, contracting_mode: 'PARTNER_NET_PAYMENT' }
let fixture
beforeEach(() => {
  fixture = { company: { id: 'company-a', name: 'Oficina de teste', company_role: 'OWNER' }, wallet: { available_cents: 16000, reserved_cents: 0 }, walletCents: 16000, externalCents: 16000, earningOrders: 2, withdrawn: 0, expected: 0, contracted: 2, completed: 2, items: [ledgerRow, externalRow], total: 2 }
  state.execute.mockReset().mockImplementation(async (sql, params) => {
    expect(sql.trim().startsWith('SELECT')).toBe(true)
    expect((sql.match(/\?/g) || []).length).toBe(params.length)
    if (sql.includes('FROM partner_companies c')) return [[fixture.company].filter(Boolean)]
    // All subsequent reads are scoped to the authenticated company and environment.
    expect(params).toContain('company-a'); expect(params).toContain('TEST')
    expect(sql).not.toContain('representative_service_commissions')
    if (sql.includes('FROM partner_wallet_balances')) return [[fixture.wallet]]
    if (sql.includes('AS earning_orders')) return [[{ wallet_cents: fixture.walletCents, external_cents: fixture.externalCents, earning_orders: fixture.earningOrders }]]
    if (sql.includes('GROUP BY month')) return [[{ month: '2026-12', wallet_cents: fixture.walletCents, external_cents: fixture.externalCents }]]
    if (sql.includes('AS contracted')) return [[{ contracted: fixture.contracted, completed: fixture.completed, expected_cents: fixture.expected }]]
    if (sql.includes('AS cents FROM withdrawal_requests')) return [[{ cents: fixture.withdrawn }]]
    if (sql.startsWith('SELECT COUNT(*) AS total')) return [[{ total: fixture.total }]]
    if (sql.startsWith('SELECT f.*')) return [fixture.items]
    if (sql.startsWith('SELECT o.id')) return [[{ id: 'order-net', commercial_number: 'OS-TEST-2', service_name: 'Cadastro de motor', operational_status: 'COMPLETED', financial_status: 'PAID' }]]
    throw new Error(`Unrecognized report query: ${sql}`)
  })
})
const read = (query = {}) => readPartnerFinancialReport({ execute: state.execute }, { userId: 'member-a', environment: 'TEST', query, now })

describe('período financeiro em São Paulo', () => {
  it.each([
    ['month', '2026-12-01 03:00:00', '2026-12-10 03:00:00'], ['previousMonth', '2026-11-01 03:00:00', '2026-12-01 03:00:00'],
    ['30days', '2026-11-10 03:00:00', '2026-12-10 03:00:00'], ['90days', '2026-09-11 03:00:00', '2026-12-10 03:00:00'],
    ['year', '2026-01-01 03:00:00', '2026-12-10 03:00:00'], ['all', null, null],
  ])('%s usa limites locais inclusivo/exclusivo', (period, start, end) => {
    expect(financialPeriod({ period }, now)).toMatchObject({ start, end, timeZone: 'America/Sao_Paulo' })
  })
  it('não muda de mês três horas antes da meia-noite local', () => {
    expect(financialPeriod({}, new Date('2026-12-01T01:00:00Z')).from).toBe('2026-11-01')
  })
  it('customizado inclui todo o último dia, inclusive frações de segundo', () => {
    expect(financialPeriod({ period: 'custom', from: '2026-11-01', to: '2026-11-30' }, now)).toMatchObject({ start: '2026-11-01 03:00:00', end: '2026-12-01 03:00:00' })
  })
  it.each([{ period: 'bad' }, { period: 'custom', from: '2026-02-30', to: '2026-12-01' }, { period: 'custom', from: '2026-12-02', to: '2026-12-01' }, { period: 'custom', from: "2026-01-01' OR 1=1", to: '2026-12-01' }])('rejeita datas inválidas: %j', (query) => expect(() => financialPeriod(query, now)).toThrow('FINANCIAL_PERIOD_INVALID'))
})

describe('demonstrativo somente leitura com agregações simuladas do banco', () => {
  it('R$160 em carteira + R$160 externos = R$320, mas somente R$160 sacáveis', async () => {
    const result = await read()
    expect(result.metrics).toMatchObject({ earnedCents: 32000, walletCents: 16000, externalCents: 16000, averageCents: 16000 })
    expect(result.wallet.spendableCents).toBe(16000)
    expect(result.history.items.find((item) => item.type === 'EXTERNAL_SETTLED')).toMatchObject({ title: 'Honorários recebidos externamente', walletImpact: false, description: 'Valor retido pelo parceiro ao pagar o pedido sem os honorários.' })
    expect(state.execute).toHaveBeenCalledTimes(9)
  })
  it.each(['CLIENT_CHECKOUT', 'PARTNER_CUSTOMER_PAYMENT_LINK', 'PARTNER_NET_PAYMENT'])('preserva a modalidade %s sem recriar recebimentos', async (mode) => {
    fixture.items = [{ ...(mode === 'PARTNER_NET_PAYMENT' ? externalRow : ledgerRow), contracting_mode: mode }]
    const result = await read(); expect(result.history.items[0].contractingMode).toBe(mode)
    expect(state.execute.mock.calls.every(([sql]) => !/\b(INSERT|UPDATE|DELETE)\b/.test(sql))).toBe(true)
  })
  it('ganhos não dependem de saques; reservas reduzem apenas o disponível', async () => {
    fixture.wallet = { available_cents: 10000, reserved_cents: 4000 }; fixture.withdrawn = 6000
    const result = await read()
    expect(result.metrics.earnedCents).toBe(32000); expect(result.metrics.withdrawnCents).toBe(6000)
    expect(result.wallet).toMatchObject({ balanceCents: 10000, reservedCents: 4000, spendableCents: 6000 })
  })
  it('estorno registrado reduz ganhos, sem tornar saque uma despesa de honorários', async () => {
    fixture.walletCents = 0; fixture.externalCents = 0; fixture.items = [{ ...ledgerRow, type: 'COMMISSION_REVERSAL', amount_cents: -16000 }]
    const result = await read(); expect(result.metrics.earnedCents).toBe(0); expect(result.history.items[0].title).toBe('Estorno de honorários')
  })
  it('liquidação externa em revisão aparece no histórico, mas não é selecionada como ganho', async () => {
    fixture.externalCents = 0; fixture.items = [{ ...externalRow, type: 'EXTERNAL_REVIEW_REQUIRED' }]
    const result = await read()
    expect(result.metrics.earnedCents).toBe(16000)
    expect(result.history.items[0]).toMatchObject({ title: 'Honorários externos em revisão', walletImpact: false })
    const sql = state.execute.mock.calls.find(([sql]) => sql.includes('AS earning_orders'))[0]
    expect(sql).toContain("AND e.status = 'EXTERNAL_SETTLED') f")
  })
  it('não transforma valores de pedidos ainda não pagos em ganho', async () => {
    fixture.walletCents = 0; fixture.externalCents = 0; fixture.earningOrders = 0; fixture.contracted = 1; fixture.completed = 0; fixture.items = []
    expect((await read()).metrics).toMatchObject({ earnedCents: 0, expectedCents: 0, contracted: 1, averageCents: 0 })
    const sql = state.execute.mock.calls.find(([sql]) => sql.includes('AS contracted'))[0]
    expect(sql).toContain("o.financial_status = 'PAID'"); expect(sql).toContain('o.commission_snapshot'); expect(sql).not.toContain('commission_settings')
  })
  it('não expõe dados internos dos snapshots, representante ou descrição livre', async () => {
    fixture.items = [{ ...ledgerRow, representativeCommissionCents: 7500, description: 'INTERNAL', admin_margin: 999 }]
    const text = JSON.stringify(await read()); expect(text).not.toMatch(/representativeCommission|INTERNAL|admin_margin/)
  })
  it('filtra o período dos resultados, mas nunca o saldo atual', async () => {
    await read({ period: 'previousMonth' })
    const walletCall = state.execute.mock.calls.find(([sql]) => sql.includes('FROM partner_wallet_balances'))
    expect(walletCall[1]).toEqual(['company-a', 'TEST'])
    const metricCall = state.execute.mock.calls.find(([sql]) => sql.includes('AS earning_orders'))
    expect(metricCall[1].slice(-2)).toEqual(['2026-11-01 03:00:00', '2026-12-01 03:00:00'])
  })
  it.each(['all', 'earnings', 'ledger', 'withdrawals'])('histórico %s paginado e ordenado deterministicamente', async (kind) => {
    fixture.total = 27
    const result = await read({ kind, page: 2 }); expect(result.history).toMatchObject({ kind, page: 2, totalPages: 3, total: 27 })
    const [sql, params] = state.execute.mock.calls.find(([sql]) => sql.startsWith('SELECT f.*'))
    expect(params.slice(-2)).toEqual([10, 10]); expect(sql).toContain('ORDER BY f.occurred_at DESC, f.id DESC LIMIT ? OFFSET ?')
    if (kind === 'all') { expect(sql).toContain("l.entry_type <> 'WITHDRAWAL_PAID'"); expect(sql).toContain("CONCAT('reserve:', w.id)") }
  })
  it('ajusta uma página que deixou de existir', async () => { expect((await read({ page: 999 })).history.page).toBe(1) })
  it.each([{ page: -1 }, { kind: 'SQL' }])('rejeita filtros inválidos: %j', async (query) => { await expect(read(query)).rejects.toThrow('FINANCIAL_PERIOD_INVALID') })
  it('não consulta financeiro sem empresa ativa e vínculo autorizado', async () => {
    fixture.company = null; await expect(read()).rejects.toThrow('PARTNER_COMPANY_REQUIRED'); expect(state.execute).toHaveBeenCalledTimes(1)
  })
  it.each(['OWNER', 'COLLABORATOR'])('preserva acesso existente de %s, sempre na empresa da sessão', async (role) => {
    fixture.company.company_role = role; const result = await read({ companyId: 'company-b', environment: 'PRODUCTION' })
    expect(result.company.role).toBe(role)
    expect(state.execute.mock.calls[0][1]).toEqual(['member-a'])
    expect(state.execute.mock.calls.flatMap(([, params]) => params)).not.toContain('company-b')
    expect(state.execute.mock.calls.flatMap(([, params]) => params)).not.toContain('PRODUCTION')
  })
  it('fontes históricas isolam beneficiário, empresa, ambiente e liquidação elegível sem multiplicar pagamentos', () => {
    const sources = financialSources('company-a', 'TEST')
    expect(sources.ledger).toContain('l.beneficiary_user_id IS NULL'); expect(sources.ledger).toContain('o.partner_company_id = l.partner_company_id')
    expect(sources.external).toContain("e.status = 'EXTERNAL_SETTLED'"); expect(sources.external).toContain("o.financial_status = 'PAID'")
    expect(sources.external).toContain("o.operational_status <> 'CANCELLED'")
    expect(sources.external).toContain("o.contracting_mode = 'PARTNER_NET_PAYMENT'"); expect(sources.external).not.toContain('JOIN order_payments')
    expect(sources.external).toContain("p.status IN ('APPROVED', 'PROCESSED')")
    expect(sources.withdrawals).toContain("w.status IN ('PAID', 'REJECTED', 'CANCELLED')")
  })
})

describe('endpoint financeiro e autorização real de perfil', () => {
  const router = express.Router()
  registerPartnerFinancialReporting(router, { environment: 'TEST', activeAccount: (req, res, next) => req.auth.user.status === 'ACTIVE' ? next() : res.status(403).json({ error: 'ACCOUNT_INACTIVE' }) })
  const invoke = (user, query = { period: 'all' }) => new Promise((resolve, reject) => router.handle({ method: 'GET', url: '/report', query, ...(user ? { auth: { user } } : {}) }, { statusCode: 200, status(code) { this.statusCode = code; return this }, json(body) { resolve({ status: this.statusCode, body }) } }, (err) => err ? reject(err) : resolve(null)))
  it.each([null, { id: 'client', role: 'CLIENT', status: 'ACTIVE' }, { id: 'partner', role: 'PARTNER', status: 'SUSPENDED' }])('nega acesso não autorizado: %j', async (user) => { expect((await invoke(user)).status).toBe(user ? 403 : 401); expect(state.execute).not.toHaveBeenCalled() })
  it('retorna relatório da empresa da sessão sem aceitar empresa externa', async () => { const result = await invoke({ id: 'member-a', role: 'PARTNER', status: 'ACTIVE' }, { period: 'all', companyId: 'company-b' }); expect(result.status).toBe(200); expect(result.body.metrics.earnedCents).toBe(32000) })
})
