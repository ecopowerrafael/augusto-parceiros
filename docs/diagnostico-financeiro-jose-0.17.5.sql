-- Somente leitura — diagnóstico individualizado de saldos históricos.
-- Banco-alvo: u891593158_despachante. Não contém INSERT/UPDATE/DELETE/DDL.
SELECT u.id AS user_id, u.name, u.email, pc.id AS company_id,
       pc.legal_name, pc.trade_name, b.financial_environment,
       b.available_cents, b.reserved_cents,
       b.available_cents - b.reserved_cents AS spendable_cents
FROM `u891593158_despachante`.users u
LEFT JOIN `u891593158_despachante`.company_members cm ON cm.user_id = u.id
LEFT JOIN `u891593158_despachante`.partner_companies pc ON pc.id = cm.company_id
LEFT JOIN `u891593158_despachante`.partner_wallet_balances b ON b.partner_company_id = pc.id
WHERE LOWER(u.name) LIKE '%jose%'
ORDER BY u.id, b.financial_environment;

SELECT u.id AS user_id, u.name, pc.id AS company_id, l.financial_environment,
       l.id AS ledger_id, l.order_id, l.entry_type, l.amount_cents,
       l.idempotency_key, l.description, l.created_at,
       o.commercial_number, o.financial_status, o.operational_status
FROM `u891593158_despachante`.users u
JOIN `u891593158_despachante`.company_members cm ON cm.user_id = u.id
JOIN `u891593158_despachante`.partner_companies pc ON pc.id = cm.company_id
JOIN `u891593158_despachante`.wallet_ledger l ON l.partner_company_id = pc.id
LEFT JOIN `u891593158_despachante`.service_orders o ON o.id = l.order_id
WHERE LOWER(u.name) LIKE '%jose%'
ORDER BY l.financial_environment, l.created_at, l.id;

SELECT u.id AS user_id, u.name, pc.id AS company_id,
       w.financial_environment, w.id AS withdrawal_id, w.amount_cents,
       w.status, w.created_at, w.reviewed_at, w.paid_at
FROM `u891593158_despachante`.users u
JOIN `u891593158_despachante`.company_members cm ON cm.user_id = u.id
JOIN `u891593158_despachante`.partner_companies pc ON pc.id = cm.company_id
JOIN `u891593158_despachante`.withdrawal_requests w ON w.partner_company_id = pc.id
WHERE LOWER(u.name) LIKE '%jose%'
ORDER BY w.financial_environment, w.created_at, w.id;
