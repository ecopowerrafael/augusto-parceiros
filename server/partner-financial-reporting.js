import { requireAuth, requireRole } from './auth.js'
import { withTransaction } from './database.js'

const invalidPeriod = () => Object.assign(new Error('FINANCIAL_PERIOD_INVALID'), { code: 'FINANCIAL_PERIOD_INVALID' })
const dayString = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
const shiftDay = (day, amount) => new Date(Date.parse(`${day}T12:00:00Z`) + amount * 86400000).toISOString().slice(0, 10)
function validDay(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= '2020-01-01' && value <= '2099-12-31' && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
}

// Application records postdate Brazil's 2019 DST abolition. Boundaries are São Paulo midnight, in UTC.
export function financialPeriod(query = {}, now = new Date()) {
  const key = String(query.period || 'month'); const today = dayString(now)
  const month = today.slice(0, 7); let from = null; let through = today
  if (key === 'month') from = `${month}-01`
  else if (key === 'previousMonth') { through = shiftDay(`${month}-01`, -1); from = `${through.slice(0, 7)}-01` }
  else if (key === '30days' || key === '90days') from = shiftDay(today, key === '30days' ? -29 : -89)
  else if (key === 'year') from = `${today.slice(0, 4)}-01-01`
  else if (key === 'custom') { from = query.from; through = query.to; if (!validDay(from) || !validDay(through) || from > through) throw invalidPeriod() }
  else if (key !== 'all') throw invalidPeriod()
  return { key, timeZone: 'America/Sao_Paulo', from, to: key === 'all' ? null : through, start: from ? `${from} 03:00:00` : null, end: key === 'all' ? null : `${shiftDay(through, 1)} 03:00:00` }
}

const paidEnvironment = (alias) => `COALESCE((SELECT p.environment FROM order_payments p WHERE p.order_id = ${alias}.id AND p.status IN ('APPROVED', 'PROCESSED') ORDER BY p.created_at DESC, p.id DESC LIMIT 1), JSON_UNQUOTE(JSON_EXTRACT(${alias}.financial_snapshot, '$.environment')), 'TEST')`
const orderColumns = `o.id AS order_id, o.commercial_number, o.service_name, COALESCE(o.contracting_mode, 'CLIENT_CHECKOUT') AS contracting_mode`

// Read-only projection: each ledger row / external settlement appears once, never once per payment attempt.
export function financialSources(companyId, environment) {
  const ledger = `SELECT CONCAT('ledger:', l.id) AS id, l.entry_type AS type, l.created_at AS occurred_at,
    l.amount_cents, 1 AS wallet_impact, ${orderColumns}
    FROM wallet_ledger l LEFT JOIN service_orders o ON o.id = l.order_id AND o.partner_company_id = l.partner_company_id
    WHERE l.partner_company_id = ? AND l.beneficiary_user_id IS NULL AND l.financial_environment = ?`
  const external = `SELECT CONCAT('external:', e.id) AS id, e.status AS type, e.declared_at AS occurred_at,
    e.amount_cents, 0 AS wallet_impact, ${orderColumns}
    FROM order_external_settlements e JOIN service_orders o ON o.id = e.order_id AND o.partner_company_id = e.partner_company_id
    WHERE e.partner_company_id = ? AND (e.status = 'EXTERNAL_REVIEW_REQUIRED' OR (e.status = 'EXTERNAL_SETTLED' AND o.financial_status = 'PAID'
      AND o.operational_status <> 'CANCELLED')) AND o.contracting_mode = 'PARTNER_NET_PAYMENT' AND ${paidEnvironment('o')} = ?`
  const withdrawals = `SELECT CONCAT('reserve:', w.id) AS id, 'WITHDRAWAL_RESERVED' AS type, w.created_at AS occurred_at,
    w.amount_cents, 0 AS wallet_impact, NULL AS order_id, NULL AS commercial_number, NULL AS service_name, NULL AS contracting_mode
    FROM withdrawal_requests w WHERE w.partner_company_id = ? AND w.beneficiary_user_id IS NULL AND w.financial_environment = ?
    UNION ALL SELECT CONCAT('withdrawal:', w.id), CONCAT('WITHDRAWAL_', w.status), COALESCE(w.paid_at, w.reviewed_at, w.updated_at),
    IF(w.status = 'PAID', -CAST(w.amount_cents AS SIGNED), w.amount_cents), IF(w.status = 'PAID', 1, 0), NULL, NULL, NULL, NULL FROM withdrawal_requests w
    WHERE w.partner_company_id = ? AND w.beneficiary_user_id IS NULL AND w.financial_environment = ? AND w.status IN ('PAID', 'REJECTED', 'CANCELLED')`
  return { ledger, external, withdrawals, pair: [companyId, environment] }
}

function dateFilter(period, column = 'f.occurred_at') {
  return { sql: `${period.start ? ` AND ${column} >= ?` : ''}${period.end ? ` AND ${column} < ?` : ''}`, params: [period.start, period.end].filter(Boolean) }
}
const cents = (value) => { const number = Number(value || 0); if (!Number.isSafeInteger(number)) throw new Error('FINANCIAL_REPORT_RANGE'); return number }
const labels = {
  COMMISSION_CREDIT: 'Honorários creditados na carteira', COMMISSION_REVERSAL: 'Estorno de honorários',
  COMMISSION_REVERSAL_PENDING: 'Estorno aguardando ajuste administrativo', EXTERNAL_SETTLED: 'Honorários recebidos externamente',
  EXTERNAL_REVIEW_REQUIRED: 'Honorários externos em revisão',
  WITHDRAWAL_RESERVED: 'Reserva para saque', WITHDRAWAL_PAID: 'Saque pago', WITHDRAWAL_REJECTED: 'Saque recusado', WITHDRAWAL_CANCELLED: 'Saque cancelado',
}
const safeItem = (row) => ({ id: row.id, type: row.type, title: labels[row.type] || 'Movimentação da carteira',
  description: row.type === 'EXTERNAL_SETTLED' ? 'Valor retido pelo parceiro ao pagar o pedido sem os honorários.' : row.type === 'EXTERNAL_REVIEW_REQUIRED' ? 'Recebimento excluído dos ganhos enquanto aguarda revisão administrativa.' : null,
  amountCents: cents(row.amount_cents), walletImpact: Boolean(Number(row.wallet_impact)), occurredAt: row.occurred_at,
  orderId: row.order_id, commercialNumber: row.commercial_number, serviceName: row.service_name, contractingMode: row.contracting_mode })

export async function readPartnerFinancialReport(connection, { userId, environment, query = {}, now }) {
  const period = financialPeriod(query, now)
  // Existing wallet permission: active OWNER or COLLABORATOR membership, never a company supplied by the caller.
  const [[company]] = await connection.execute(`SELECT c.id, COALESCE(c.trade_name, c.legal_name) AS name, cm.company_role
    FROM partner_companies c JOIN company_members cm ON cm.company_id = c.id
    WHERE cm.user_id = ? AND c.status = 'ACTIVE' AND cm.company_role IN ('OWNER', 'COLLABORATOR') LIMIT 1`, [userId])
  if (!company) throw Object.assign(new Error('PARTNER_COMPANY_REQUIRED'), { code: 'PARTNER_COMPANY_REQUIRED' })
  const { ledger, external, withdrawals, pair } = financialSources(company.id, environment)
  const dates = dateFilter(period); const orderDates = dateFilter(period, 'o.created_at')
  const gains = `${ledger} AND l.entry_type IN ('COMMISSION_CREDIT', 'COMMISSION_REVERSAL') UNION ALL ${external} AND e.status = 'EXTERNAL_SETTLED'`
  const all = `${ledger} AND l.entry_type <> 'WITHDRAWAL_PAID' UNION ALL ${external} UNION ALL ${withdrawals}`
  const kind = String(query.kind || 'all')
  if (!['all', 'earnings', 'ledger', 'withdrawals'].includes(kind)) throw invalidPeriod()
  const source = kind === 'earnings' ? gains : kind === 'ledger' ? ledger : kind === 'withdrawals' ? withdrawals : all
  const sourceParams = kind === 'ledger' ? pair : kind === 'withdrawals' || kind === 'earnings' ? [...pair, ...pair] : [...pair, ...pair, ...pair, ...pair]
  const requestedPage = Number(query.page || 1)
  if (!Number.isSafeInteger(requestedPage) || requestedPage < 1 || requestedPage > 100000) throw invalidPeriod()
  const pageSize = 10
  const [[wallet]] = await connection.execute(`SELECT available_cents, reserved_cents FROM partner_wallet_balances
    WHERE partner_company_id = ? AND beneficiary_user_id IS NULL AND financial_environment = ? LIMIT 1`, pair)
  const [[earnings]] = await connection.execute(`SELECT COALESCE(SUM(IF(f.type = 'EXTERNAL_SETTLED', 0, f.amount_cents)), 0) AS wallet_cents,
    COALESCE(SUM(IF(f.type = 'EXTERNAL_SETTLED', f.amount_cents, 0)), 0) AS external_cents,
    COUNT(DISTINCT IF(f.amount_cents > 0, f.order_id, NULL)) AS earning_orders FROM (${gains}) f WHERE 1=1${dates.sql}`, [...pair, ...pair, ...dates.params])
  const [monthly] = await connection.execute(`SELECT DATE_FORMAT(DATE_SUB(f.occurred_at, INTERVAL 3 HOUR), '%Y-%m') AS month,
    SUM(IF(f.type = 'EXTERNAL_SETTLED', 0, f.amount_cents)) AS wallet_cents, SUM(IF(f.type = 'EXTERNAL_SETTLED', f.amount_cents, 0)) AS external_cents
    FROM (${gains}) f WHERE 1=1${dates.sql} GROUP BY month ORDER BY month DESC LIMIT 240`, [...pair, ...pair, ...dates.params])
  const [[orders]] = await connection.execute(`SELECT COUNT(*) AS contracted, COALESCE(SUM(o.operational_status = 'COMPLETED'), 0) AS completed,
    COALESCE(SUM(IF(o.financial_status = 'PAID' AND o.operational_status NOT IN ('COMPLETED', 'CANCELLED')
      AND NOT EXISTS (SELECT 1 FROM wallet_ledger l WHERE l.order_id = o.id AND l.partner_company_id = o.partner_company_id AND l.financial_environment = ? AND l.entry_type = 'COMMISSION_CREDIT')
      AND NOT EXISTS (SELECT 1 FROM order_external_settlements e WHERE e.order_id = o.id AND e.partner_company_id = o.partner_company_id AND e.status = 'EXTERNAL_SETTLED'),
      CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.partnerHonorariaCents')), JSON_UNQUOTE(JSON_EXTRACT(o.commission_snapshot, '$.commissionCents')), '0') AS UNSIGNED), 0)), 0) AS expected_cents
    FROM service_orders o WHERE o.partner_company_id = ? AND ${paidEnvironment('o')} = ?${orderDates.sql}`, [environment, ...pair, ...orderDates.params])
  const [[withdrawn]] = await connection.execute(`SELECT COALESCE(SUM(f.amount_cents), 0) AS cents FROM withdrawal_requests f
    WHERE f.partner_company_id = ? AND f.beneficiary_user_id IS NULL AND f.financial_environment = ? AND f.status = 'PAID'${dateFilter(period, 'f.paid_at').sql}`, [...pair, ...dates.params])
  const [[count]] = await connection.execute(`SELECT COUNT(*) AS total FROM (${source}) f WHERE 1=1${dates.sql}`, [...sourceParams, ...dates.params])
  const total = cents(count.total); const totalPages = Math.max(1, Math.ceil(total / pageSize)); const page = Math.min(requestedPage, totalPages)
  const [items] = await connection.execute(`SELECT f.* FROM (${source}) f WHERE 1=1${dates.sql} ORDER BY f.occurred_at DESC, f.id DESC LIMIT ? OFFSET ?`, [...sourceParams, ...dates.params, pageSize, (page - 1) * pageSize])
  const [recent] = await connection.execute(`SELECT o.id, o.commercial_number, o.service_name, o.vehicle_plate, o.operational_status, o.financial_status
    FROM service_orders o WHERE o.partner_company_id = ? AND ${paidEnvironment('o')} = ?${orderDates.sql} ORDER BY o.created_at DESC, o.id DESC LIMIT 5`, [...pair, ...orderDates.params])
  const walletCents = cents(earnings.wallet_cents); const externalCents = cents(earnings.external_cents); const earnedCents = cents(walletCents + externalCents)
  const reservedCents = cents(wallet?.reserved_cents); const balanceCents = cents(wallet?.available_cents)
  return { environment, period, company: { name: company.name, role: company.company_role },
    wallet: { balanceCents, reservedCents, spendableCents: Math.max(0, balanceCents - reservedCents) },
    metrics: { earnedCents, walletCents, externalCents, withdrawnCents: cents(withdrawn.cents), expectedCents: cents(orders.expected_cents),
      contracted: cents(orders.contracted), completed: cents(orders.completed), averageCents: Number(earnings.earning_orders) ? Math.round(earnedCents / Number(earnings.earning_orders)) : 0 },
    monthly: monthly.reverse().map((row) => ({ month: row.month, walletCents: cents(row.wallet_cents), externalCents: cents(row.external_cents) })),
    history: { items: items.map(safeItem), page, pageSize, total, totalPages, kind },
    orders: recent.map((row) => ({ id: row.id, number: row.commercial_number, service: row.service_name, plate: row.vehicle_plate, operationalStatus: row.operational_status, financialStatus: row.financial_status })) }
}

export function registerPartnerFinancialReporting(router, { activeAccount, environment }) {
  router.get('/report', requireAuth, requireRole('PARTNER'), activeAccount, async (request, response, next) => {
    try { response.json(await withTransaction((connection) => readPartnerFinancialReport(connection, { userId: request.auth.user.id, environment, query: request.query }))) }
    catch (error) {
      if (error.code === 'FINANCIAL_PERIOD_INVALID') return response.status(400).json({ error: error.code })
      if (error.code === 'PARTNER_COMPANY_REQUIRED') return response.status(403).json({ error: error.code })
      next(error)
    }
  })
}
