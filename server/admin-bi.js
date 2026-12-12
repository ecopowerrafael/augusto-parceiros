/* global console */
import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import { requireRole } from './auth.js'
import { withTransaction } from './database.js'
import { financialPeriod } from './partner-financial-reporting.js'

const filters = z.object({
  period: z.enum(['today','yesterday','7days','30days','month','previousMonth','year','custom']).default('month'),
  from: z.string().date().optional(), to: z.string().date().optional(),
  mode: z.enum(['CLIENT_CHECKOUT','PARTNER_CUSTOMER_PAYMENT_LINK','PARTNER_NET_PAYMENT']).optional(),
  service: z.string().trim().min(1).max(60).optional(),
  partner: z.string().uuid().optional(), representative: z.string().uuid().optional(),
  detail: z.string().max(32).optional(), page: z.coerce.number().int().min(1).max(100000).default(1),
  lookup: z.enum(['partner','representative','service']).optional(), search: z.string().trim().max(80).default(''),
  sort: z.enum(['contracts','revenue','conversion','earnings']).default('revenue'),
}).strict()

export function biPeriod(query, now = new Date()) {
  const today = financialPeriod({ period: 'month' }, now).to
  const offset = { today: 0, yesterday: 1, '7days': 6 }[query.period]
  if (offset === undefined) return financialPeriod(query, now)
  const from = new Date(Date.parse(today) - offset * 86400000).toISOString().slice(0, 10)
  return { ...financialPeriod({ period: 'custom', from, to: offset === 1 ? from : today }, now), key: query.period }
}

const integer = value => {
  const n = Number(value)
  if (value==null || !Number.isSafeInteger(n)) throw new Error('BI_RANGE')
  return n
}
const json = (field, path) => `NULLIF(JSON_UNQUOTE(JSON_EXTRACT(${field}, '$.${path}')), 'null')`
const rep = alias => `CONVERT(${json(alias+'.commission_snapshot','representative.userId')} USING utf8mb4) COLLATE utf8mb4_unicode_ci`
const company = "COALESCE(NULLIF(c.trade_name,''), c.legal_name)"
const pageSize = 15
const range = col => `(${col} >= f.lo AND ${col} < f.hi)`
const bucket = (col, monthly) => `DATE_FORMAT(DATE_SUB(${col}, INTERVAL 3 HOUR), '${monthly ? '%Y-%m' : '%Y-%m-%d'}')`

// Rank before filtering the environment. A failed retry can never replace a settled attempt.
const orderSource = `attempts AS (
  SELECT p.order_id, p.environment, p.status, p.method, p.amount_cents, p.currency, p.updated_at, p.external_order_id,
    ROW_NUMBER() OVER (PARTITION BY p.order_id ORDER BY
      (p.status IN ('APPROVED','PROCESSED','REFUNDED','CHARGEBACK')) DESC, p.updated_at DESC,p.created_at DESC,p.id DESC) AS rn
  FROM order_payments p
), confirmations AS (
  SELECT order_id,environment,external_order_id,MIN(created_at) AS approved_at
  FROM payment_events WHERE status='APPROVED' AND order_id IS NOT NULL
  GROUP BY order_id,environment,external_order_id
), timeline AS (
  SELECT order_id,
    MIN(CASE WHEN event_type='PAYMENT_CONFIRMED' THEN created_at END) AS confirmation,
    MIN(CASE WHEN event_type IN ('PAYMENT_REFUNDED','PAYMENT_CHARGEBACK') THEN created_at END) AS reversal,
    MAX(CASE WHEN event_type='STATUS_CHANGED' AND JSON_UNQUOTE(JSON_EXTRACT(metadata,'$.to'))='COMPLETED' THEN created_at END) AS completion
  FROM order_events WHERE event_type IN ('PAYMENT_CONFIRMED','PAYMENT_REFUNDED','PAYMENT_CHARGEBACK','STATUS_CHANGED')
  GROUP BY order_id
), scoped AS (
  SELECT o.id, o.budget_id, o.commercial_number, o.service_name, o.service_code, o.partner_company_id,
    o.operational_status, o.financial_status, o.created_at, o.total_cents,
    COALESCE(o.contracting_mode,'CLIENT_CHECKOUT') AS modality, ${rep('o')} AS rep_id,
    CASE WHEN ${rep('o')} IS NOT NULL AND o.partner_company_id IS NULL THEN 'REPRESENTATIVE'
      ELSE COALESCE(${json('o.commission_snapshot','origin')},'UNKNOWN') END AS origin,
    p.method, p.amount_cents AS received,
    CASE WHEN p.currency='BRL' AND p.amount_cents=o.total_cents AND
      ((o.financial_status='PAID' AND p.status IN ('APPROVED','PROCESSED')) OR
       (o.financial_status IN ('REFUNDED','CHARGEBACK') AND p.status IN ('APPROVED','PROCESSED','REFUNDED','CHARGEBACK')
        AND COALESCE(t.confirmation,h.approved_at) IS NOT NULL))
      THEN COALESCE(LEAST(t.confirmation,h.approved_at),t.confirmation,h.approved_at,p.updated_at) END AS paid_on,
    CASE WHEN o.operational_status='COMPLETED' THEN COALESCE(t.completion,o.updated_at) END AS done_on,
    CASE WHEN o.financial_status IN ('REFUNDED','CHARGEBACK') AND p.amount_cents=o.total_cents AND p.currency='BRL'
      AND p.status IN ('APPROVED','PROCESSED','REFUNDED','CHARGEBACK') THEN COALESCE(t.reversal,p.updated_at) END AS reversed_on
  FROM service_orders o LEFT JOIN attempts p ON p.order_id=o.id AND p.rn=1 LEFT JOIN timeline t ON t.order_id=o.id
  LEFT JOIN confirmations h ON h.order_id=p.order_id AND h.environment=p.environment AND h.external_order_id=p.external_order_id
  CROSS JOIN criteria f
  WHERE COALESCE(p.environment,${json('o.financial_snapshot','environment')},'TEST')=f.env
    AND (f.service IS NULL OR o.service_code=f.service)
    AND (f.partner IS NULL OR o.partner_company_id=f.partner)
    AND (f.agent IS NULL OR ${rep('o')}=f.agent)
    AND (f.modality IS NULL OR COALESCE(o.contracting_mode,'CLIENT_CHECKOUT')=f.modality)
)`

// Only expand line items for confirmed receipts in the requested period. Use the ungrouped snapshot.
const fee = json('o.financial_snapshot','providerFeeCents')
const sales = `${orderSource}, sale_lines AS (
  SELECT s.id,
    SUM(CASE WHEN j.nature='PUBLIC_FEE' OR j.public_flag IN ('1','true') THEN j.cents ELSE 0 END) AS taxes,
    SUM(CASE WHEN j.nature IN ('THIRD_PARTY','THIRD_PARTY_COST') AND COALESCE(j.public_flag,'0') NOT IN ('1','true') THEN j.cents ELSE 0 END) AS third_party,
    SUM(j.cents) AS listed, COUNT(*)=COUNT(j.nature) AND COUNT(*)=COUNT(j.cents) AS classified
  FROM scoped s JOIN service_orders o ON o.id=s.id CROSS JOIN criteria f
  CROSS JOIN JSON_TABLE(CASE WHEN JSON_LENGTH(o.technical_snapshot,'$.items')>0 THEN o.technical_snapshot ELSE o.pricing_snapshot END,
    '$.items[*]' COLUMNS(nature VARCHAR(40) PATH '$.charge_nature', public_flag VARCHAR(8) PATH '$.is_public_fee',
      cents BIGINT PATH '$.total_cents', included INT PATH '$.include_in_total', pay_mode VARCHAR(32) PATH '$.payment_mode',
      amount_status VARCHAR(32) PATH '$.amount_status')) j
  WHERE ${range('s.paid_on')} AND COALESCE(j.included,1)=1 AND COALESCE(j.pay_mode,'')<>'CLIENT_DIRECT'
    AND COALESCE(j.amount_status,'')<>'CLIENT_DIRECT' AND COALESCE(j.nature,'')<>'CLIENT_DIRECT'
  GROUP BY s.id
), receipts AS (
  SELECT s.*, COALESCE(l.taxes,0) AS taxes, COALESCE(l.third_party,0) AS third_party,
    COALESCE(l.classified AND l.listed=s.received+CAST(COALESCE(${json('o.financial_snapshot','externallyRetainedCents')},0) AS SIGNED),0) AS classified,
    CASE WHEN ${fee} REGEXP '^[0-9]+$' THEN CAST(${fee} AS SIGNED) END AS fee,
    CASE WHEN s.modality='PARTNER_NET_PAYMENT' THEN 0 ELSE CAST(COALESCE(${json('o.financial_snapshot','partnerHonorariaCents')},
      ${json('o.commission_snapshot','commissionCents')},${json('o.commission_snapshot','commission_cents')},0) AS SIGNED) END AS honoraria,
    CAST(COALESCE(${json('o.financial_snapshot','representativeCommissionCents')},${json('o.commission_snapshot','representative.amountCents')},0) AS SIGNED) AS commission
  FROM scoped s JOIN service_orders o ON o.id=s.id LEFT JOIN sale_lines l ON l.id=s.id CROSS JOIN criteria f
  WHERE ${range('s.paid_on')}
), sales AS (
  SELECT r.*, received-taxes-third_party AS own_amount,
    received-taxes-third_party-honoraria-commission-COALESCE(fee,0) AS operating
  FROM receipts r
)`

const credits = `SELECT order_id,
    SUM(IF(beneficiary_user_id IS NULL, amount_cents,0)) AS partner_net,
    SUM(IF(beneficiary_user_id IS NOT NULL, amount_cents,0)) AS rep_net
  FROM wallet_ledger CROSS JOIN criteria f WHERE financial_environment=f.env
    AND entry_type IN ('COMMISSION_CREDIT','COMMISSION_REVERSAL') GROUP BY order_id`
const externalPaid = "e.status='EXTERNAL_SETTLED' AND s.modality='PARTNER_NET_PAYMENT' AND s.financial_status='PAID' AND s.operational_status<>'CANCELLED'"
const cohort = `${orderSource}, credits AS (${credits}), cohort AS (
  SELECT b.id,b.commercial_number,b.service_name,b.partner_company_id,${rep('b')} AS rep_id,
    s.id AS order_id, s.paid_on, s.done_on, IF(s.paid_on IS NOT NULL AND s.financial_status='PAID',s.received,0) AS revenue,
    COALESCE(l.partner_net,0)+COALESCE(e.amount_cents,0) AS partner_net,COALESCE(l.rep_net,0) AS rep_net
  FROM budgets b CROSS JOIN criteria f LEFT JOIN service_orders a ON a.budget_id=b.id
    LEFT JOIN scoped s ON s.id=a.id LEFT JOIN credits l ON l.order_id=s.id
    LEFT JOIN order_external_settlements e ON e.order_id=s.id AND e.partner_company_id=b.partner_company_id
      AND ${externalPaid}
  WHERE ${range('b.issued_at')} AND (a.id IS NULL OR s.id IS NOT NULL OR
    (f.modality IS NOT NULL AND COALESCE(a.contracting_mode,'CLIENT_CHECKOUT')<>f.modality AND
      COALESCE((SELECT environment FROM attempts WHERE order_id=a.id AND rn=1),${json('a.financial_snapshot','environment')},'TEST')=f.env))
    AND (f.service IS NULL OR b.service_code=f.service) AND (f.partner IS NULL OR b.partner_company_id=f.partner)
    AND (f.agent IS NULL OR ${rep('b')}=f.agent)
)`

const owner = '(f.partner IS NULL AND f.agent IS NULL OR w.partner_company_id=f.partner OR w.beneficiary_user_id=f.agent)'
const openOrder = "s.financial_status='PAID' AND s.operational_status NOT IN ('CANCELLED','COMPLETED')"
const pending = "s.financial_status='PENDING' AND s.operational_status<>'CANCELLED'"
const users = `SELECT u.id,u.name,u.created_at,u.role,u.status,
  EXISTS(SELECT 1 FROM referral_attributions a WHERE a.client_user_id=u.id)
  OR EXISTS(SELECT 1 FROM representative_client_referrals a WHERE a.client_user_id=u.id) AS referred
  FROM users u WHERE u.role IN ('CLIENT','REPRESENTATIVE')`
const registrations = `profiles AS (${users} UNION ALL SELECT c.id,${company},c.created_at,'PARTNER',c.status,0 FROM partner_companies c)`
const count = when => ({ when })
const sum = (amount, when = amount+'<>0') => ({ amount, when })
const orderLabel = "CONCAT(s.commercial_number,' · ',s.service_name)"
const orderGroup = { cte:orderSource, source:'scoped s', id:'s.id', label:orderLabel, area:'orders' }
const balance = `LEFT JOIN partner_companies c ON c.id=w.partner_company_id LEFT JOIN users u ON u.id=w.beneficiary_user_id`
const walletGroup = { id:'w.id', label:`COALESCE(${company},u.name,'Titular')`, area:'withdrawals',
  where:`w.financial_environment=f.env AND ${owner}` }

// Summary and drilldown deliberately share predicates and amounts.
const groups = [
  { ...orderGroup, cte:sales, source:'sales s', stats:{
    gross:sum('received','1=1'), own:sum('own_amount','classified=1'), taxes:sum('taxes'), thirdParty:sum('third_party'),
    honoraria:sum('honoraria'), commissions:sum('commission'), fees:sum('fee','fee IS NOT NULL'),
    result:sum('operating','classified=1'), missingFees:count('fee IS NULL'), unclassified:count('classified=0'),
    payments:count('1=1'),
  } },
  { ...orderGroup, stats:{
    contracted:count(range('s.created_at')), completed:count(range('done_on')),
    pending:sum('s.total_cents',pending), unpaid:count(pending), inProgress:count(openOrder),
    refunds:sum('received',`financial_status='REFUNDED' AND ${range('reversed_on')}`),
    disputes:sum('received',`financial_status='CHARGEBACK' AND ${range('reversed_on')}`),
  } },
  { ...orderGroup, source:'scoped s JOIN order_external_settlements e ON e.order_id=s.id AND e.partner_company_id=s.partner_company_id',
    stats:{ external:sum('e.amount_cents',`${externalPaid} AND ${range('e.declared_at')}`) } },
  { ...orderGroup, source:'scoped s JOIN wallet_ledger l ON l.order_id=s.id',
    where:`l.financial_environment=f.env AND ${range('l.created_at')} AND l.entry_type IN ('COMMISSION_CREDIT','COMMISSION_REVERSAL')`,
    stats:{ partnerCredits:sum('l.amount_cents','l.beneficiary_user_id IS NULL'), repCredits:sum('l.amount_cents','l.beneficiary_user_id IS NOT NULL') } },
  { ...walletGroup, source:`partner_wallet_balances w ${balance}`, stats:{
    obligations:sum('available_cents'), free:sum('(CAST(available_cents AS SIGNED)-CAST(reserved_cents AS SIGNED))'), reserved:sum('reserved_cents'),
  } },
  { ...walletGroup, source:`withdrawal_requests w ${balance}`, stats:{
    withdrawn:sum('amount_cents',`w.status='PAID' AND ${range('COALESCE(w.paid_at,w.reviewed_at,w.updated_at)')}`), requests:count("w.status IN ('REQUESTED','APPROVED')"),
  } },
  { ...orderGroup, source:'scoped s JOIN service_order_documents d ON d.order_id=s.id', label:`CONCAT(s.commercial_number,' · ',d.document_name)`,
    stats:{ review:count(`${openOrder} AND d.direction='CLIENT_TO_TEAM' AND d.status='RECEIVED'`) } },
  { ...orderGroup, source:'scoped s JOIN service_order_document_requests d ON d.order_id=s.id',
    label:`CONCAT(s.commercial_number,' · ',d.document_name,' · ',DATE_FORMAT(DATE_SUB(d.due_at,INTERVAL 3 HOUR),'%d/%m'))`,
    stats:{ due:count(`${openOrder} AND d.status IN ('PENDING','PARTIALLY_RECEIVED','REPLACEMENT_REQUIRED')
      AND d.due_at>=UTC_TIMESTAMP() AND d.due_at<DATE_ADD(UTC_TIMESTAMP(),INTERVAL 7 DAY)`) } },
  { cte:cohort, source:'cohort b', id:'b.id', label:"CONCAT(b.commercial_number,' · ',b.service_name)", area:'budgets', stats:{
    quotes:count('1=1'), converted:count('order_id IS NOT NULL'), paidQuotes:count('paid_on IS NOT NULL'), doneQuotes:count('done_on IS NOT NULL'),
  } },
  { cte:registrations,source:'profiles p',id:'p.id',label:'p.name',area:'profiles',stats:{
    partners:count("role='PARTNER' AND status='ACTIVE'"),newPartners:count(`role='PARTNER' AND ${range('p.created_at')}`),
    agents:count("role='REPRESENTATIVE' AND status='ACTIVE'"),newAgents:count(`role='REPRESENTATIVE' AND ${range('p.created_at')}`),
    direct:count(`role='CLIENT' AND referred=0 AND ${range('p.created_at')}`), referred:count(`role='CLIENT' AND referred=1 AND ${range('p.created_at')}`),
    approvals:count("role='PARTNER' AND status='PENDING'"),
  } },
  { source:'notification_deliveries d JOIN notifications n ON n.id=d.notification_id', id:'d.id',
    label:"CONCAT(n.title,' · ',d.channel)", area:'notifications',stats:{
      failures:count(`d.status='FAILED' AND n.test_only=0 AND (n.financial_environment IS NULL OR n.financial_environment=f.env) AND ${range('d.finished_at')}`),
    } },
]

const options = {
  partner: [`c.id,${company} AS label FROM partner_companies c`,company],
  representative: ["id,name AS label FROM users WHERE role='REPRESENTATIVE'",'name'],
  service: ['code AS id,name AS label FROM services','name'],
}
const dimensions = { partner:['b.partner_company_id','partner_companies c','c.id',company,'partner_net'],
  representative:['b.rep_id','users u','u.id','u.name','rep_net'] }

// Only statement-local errors can be isolated without losing the transaction snapshot.
function recoverable(error) {
  return !error.fatal && (error.message==='BI_RANGE' || /^(22|42)/.test(error.sqlState)
    || [1267,1270,1271,3140,3141,4038,4039,4042].includes(error.errno))
}

function reportFailure(group, error, requestId) {
  console.error(JSON.stringify({
    event:'admin_bi_query_failed', group, requestId,
    code:/^ER_[A-Z0-9_]+$/.test(error.code) ? error.code : error.message==='BI_RANGE' ? 'BI_RANGE' : 'BI_QUERY_FAILED',
    errno:Number.isInteger(error.errno) ? error.errno : null,
    sqlState:/^[A-Z0-9]{5}$/.test(error.sqlState) ? error.sqlState : null,
  }))
}

export async function readBI(db, q, period, environment, requestId = randomUUID()) {
  const unavailable = []
  const run = async (group, operation, affected = [group]) => {
    try {
      return await operation()
    } catch (error) {
      if (q.lookup || q.detail || !recoverable(error)) {
        error.biGroup=group
        throw error
      }
      reportFailure(group,error,requestId)
      unavailable.push(...affected)
      return null
    }
  }
  if (q.lookup) {
    const [source,name] = options[q.lookup]
    const [items] = await run('lookup.'+q.lookup,()=>db.execute(`SELECT ${source} ${q.lookup==='representative'?'AND':'WHERE'} LOCATE(?,${name})>0 ORDER BY label,id LIMIT 30`,[q.search]))
    return { items }
  }
  const args = [period.start,period.end,environment,q.service??null,q.partner??null,q.representative??null,q.mode??null]
  const select = async (cte,sql) => {
    const [rows] = await db.execute(`WITH criteria AS (SELECT CAST(? AS DATETIME) lo,CAST(? AS DATETIME) hi,
      CAST(? AS CHAR) env,CAST(? AS CHAR) service,CAST(? AS CHAR) partner,CAST(? AS CHAR) agent,CAST(? AS CHAR) modality)
      ${cte ? ', '+cte : ''} ${sql}`, args)
    return rows
  }
  const stats = {}
  for (const group of groups) {
    const { cte, source, where, id, label, area } = group
    const from = `FROM ${source} CROSS JOIN criteria f WHERE ${where || '1=1'}`
    if (q.detail) {
      if (!Object.hasOwn(group.stats,q.detail)) continue
      const { amount,when } = group.stats[q.detail]
      return run('detail.'+q.detail,async()=>{
        const rows = await select(cte,`SELECT ${id} AS id,${label} AS label,${amount||'NULL'} AS cents
          ${from} AND (${when}) ORDER BY label,id,cents LIMIT ${pageSize+1} OFFSET ${(q.page-1)*pageSize}`)
        return { area,more:rows.length>pageSize,items:rows.slice(0,pageSize).map(r=>({...r,cents:r.cents===null?null:integer(r.cents)})) }
      })
    }
    const columns = Object.entries(group.stats).map(([key,{when,amount}]) =>
      `COALESCE(SUM(CASE WHEN ${when} THEN ${amount||1} ELSE 0 END),0) AS \`${key}\``)
    const keys = Object.keys(group.stats)
    const values = await run('stats.'+keys[0],async()=>{
      const [row] = await select(cte,`SELECT ${columns.join(',')} ${from}`)
      return keys.map(key=>integer(row[key]))
    },keys)
    keys.forEach((key,i)=>{ stats[key]=values?.[i]??null })
  }
  if (unavailable.includes('gross')) unavailable.push('ticket')
  if (unavailable.includes('quotes')) unavailable.push('conversion')
  stats.ticket = stats.payments ? Math.round(stats.gross/stats.payments) : null
  stats.conversion = stats.quotes ? Math.round(1000*stats.converted/stats.quotes)/10 : null
  if (!stats.payments || stats.missingFees===stats.payments) stats.fees=null
  if (stats.unclassified || !stats.payments) stats.result=stats.own=null
  const monthly = Date.parse(period.to)-Date.parse(period.from)>90*86400000
  const series = (group,cte,sql) => run(group,async()=> (await select(cte,sql)).map(({label,...numbers})=>({
    label,...Object.fromEntries(Object.entries(numbers).map(([k,v])=>[k,v===null?null:integer(v)])),
  })))
  const cash = await series('cash',sales,`SELECT ${bucket('paid_on',monthly)} AS label,SUM(received) gross,
    IF(MIN(classified)=1,SUM(operating),NULL) AS operating FROM sales GROUP BY 1 ORDER BY 1`)
  const byService = await series('byService',sales,'SELECT service_name AS label,SUM(received) AS revenue FROM sales GROUP BY service_name ORDER BY revenue DESC,label LIMIT 10')
  const methods = await series('methods',sales,"SELECT COALESCE(method,'UNKNOWN') AS label,SUM(received) AS revenue FROM sales GROUP BY 1 ORDER BY revenue DESC")
  const origins = await series('origins',orderSource,`SELECT origin AS label,COUNT(*) contracts FROM scoped CROSS JOIN criteria f WHERE ${range('created_at')} GROUP BY origin ORDER BY contracts DESC`)
  const registrationsByTime = await series('registrationsByTime',registrations,`SELECT ${bucket('created_at',monthly)} AS label,SUM(role='CLIENT') clients,
    SUM(role='PARTNER') partners,SUM(role='REPRESENTATIVE') agents FROM profiles CROSS JOIN criteria f WHERE ${range('created_at')} GROUP BY 1 ORDER BY 1`)
  const activity = await series('activity',orderSource,`SELECT ${bucket('dt',monthly)} AS label,SUM(kind=1) contracts,SUM(kind=2) completed
    FROM (SELECT created_at dt,1 kind FROM scoped UNION ALL SELECT done_on,2 FROM scoped) d CROSS JOIN criteria f WHERE ${range('dt')} GROUP BY 1 ORDER BY 1`)
  const rankings = {}
  for (const [kind,[id,table,key,name,earnings]] of Object.entries(dimensions)) {
    // MariaDB 12.3 rejects the bare alias CONVERSION, even when sorted by revenue.
    rankings[kind] = await series('rankings.'+kind,cohort,`SELECT ${name} AS label,COUNT(b.order_id) AS contracts,
      SUM(b.revenue) AS revenue,ROUND(100*COUNT(b.order_id)/COUNT(*)) AS \`conversion\`,SUM(b.${earnings}) AS earnings
      FROM cohort b JOIN ${table} ON ${key}=${id} GROUP BY ${key},${name}
      ORDER BY \`${q.sort}\` DESC,label,${key} LIMIT 10`)
  }
  return { environment,period,stats,monthly,cash,byService,methods,origins,registrationsByTime,activity,rankings,
    ...(unavailable.length ? {unavailable,requestId} : {}) }
}

export function registerBI(app,{databaseRequired,activeAccount,asyncRoute,environment,transaction=withTransaction}) {
  app.get('/api/admin/bi',databaseRequired,requireRole('ADMINISTRATOR'),activeAccount,asyncRoute(async(req,res)=>{
    res.set('Cache-Control','private, no-store')
    const parsed = filters.safeParse(req.query)
    if (!parsed.success || (parsed.data.detail && !groups.some(g=>Object.hasOwn(g.stats,parsed.data.detail)))) {
      return res.status(400).json({error:'BI_FILTER_INVALID'})
    }
    let period
    try { period=biPeriod(parsed.data) } catch { return res.status(400).json({error:'FINANCIAL_PERIOD_INVALID'}) }
    const requestId = z.string().uuid().safeParse(req.requestId).success ? req.requestId : randomUUID()
    res.set('X-Request-ID',requestId)
    try {
      const data = await transaction(db=>readBI(db,parsed.data,period,environment,requestId))
      res.json(data)
    } catch (error) {
      // Do not forward SQL text, driver messages or bound values to debug middleware.
      reportFailure(error.biGroup||'transaction',error,requestId)
      const offline = error.fatal || ['ECONNREFUSED','ETIMEDOUT','PROTOCOL_CONNECTION_LOST','ENOTFOUND','EAI_AGAIN'].includes(error.code)
      res.status(offline?503:500).json({error:offline?'DATABASE_NOT_READY':'DATABASE_QUERY_FAILED',requestId})
    }
  }))
}
