-- Diagnóstico somente leitura — parceiro José — Despachante.Autos
-- Banco-alvo: u891593158_despachante
-- Não contém UPDATE, INSERT, DELETE, DDL, transação ou conversão de ambiente.
-- Execute cada SELECT e preserve os resultados para identificar o usuário sem ambiguidade.

-- 1) Candidatos nominais e vínculos atuais. matching_users > 1 exige confirmação por e-mail.
SELECT u.id AS user_id, u.name, u.email, u.role, u.status AS user_status,
       cm.company_id, cm.company_role, pc.legal_name, pc.trade_name, pc.status AS company_status,
       COUNT(*) OVER () AS matching_users
FROM `u891593158_despachante`.users u
LEFT JOIN `u891593158_despachante`.company_members cm ON cm.user_id = u.id
LEFT JOIN `u891593158_despachante`.partner_companies pc ON pc.id = cm.company_id
WHERE LOWER(u.name) LIKE '%jose%'
  AND u.role IN ('PARTNER', 'ADMINISTRATOR', 'REPRESENTATIVE');

-- 2) Saldos separados por empresa e ambiente; não confundir available com disponível para saque.
SELECT u.id AS user_id, u.name, u.email, pc.id AS company_id,
       pc.legal_name, pc.trade_name, b.financial_environment,
       b.available_cents, b.reserved_cents,
       (b.available_cents - b.reserved_cents) AS spendable_cents
FROM `u891593158_despachante`.users u
JOIN `u891593158_despachante`.company_members cm ON cm.user_id = u.id
JOIN `u891593158_despachante`.partner_companies pc ON pc.id = cm.company_id
JOIN `u891593158_despachante`.partner_wallet_balances b ON b.partner_company_id = pc.id
WHERE LOWER(u.name) LIKE '%jose%'
ORDER BY b.financial_environment;

-- 3) Ledger completo por ambiente e tipo, incluindo créditos, reversões e saques.
SELECT u.id AS user_id, u.name, pc.id AS company_id, l.financial_environment,
       l.entry_type, COUNT(*) AS entries, SUM(l.amount_cents) AS amount_cents,
       MIN(l.created_at) AS first_at, MAX(l.created_at) AS last_at
FROM `u891593158_despachante`.users u
JOIN `u891593158_despachante`.company_members cm ON cm.user_id = u.id
JOIN `u891593158_despachante`.partner_companies pc ON pc.id = cm.company_id
JOIN `u891593158_despachante`.wallet_ledger l ON l.partner_company_id = pc.id
WHERE LOWER(u.name) LIKE '%jose%'
GROUP BY u.id, u.name, pc.id, l.financial_environment, l.entry_type
ORDER BY l.financial_environment, l.entry_type;

-- 4) Itens do ledger para auditoria do pedido, idempotency_key e snapshot financeiro.
SELECT u.id AS user_id, u.name, pc.id AS company_id, l.financial_environment,
       l.id AS ledger_id, l.order_id, l.entry_type, l.amount_cents,
       l.idempotency_key, l.description, l.created_at,
       o.commercial_number, o.contracting_mode, o.financial_status,
       o.operational_status, o.financial_snapshot
FROM `u891593158_despachante`.users u
JOIN `u891593158_despachante`.company_members cm ON cm.user_id = u.id
JOIN `u891593158_despachante`.partner_companies pc ON pc.id = cm.company_id
JOIN `u891593158_despachante`.wallet_ledger l ON l.partner_company_id = pc.id
LEFT JOIN `u891593158_despachante`.service_orders o ON o.id = l.order_id
WHERE LOWER(u.name) LIKE '%jose%'
ORDER BY l.financial_environment, l.created_at, l.id;

-- 5) Honorários externos, separados do ledger e vinculados ao pedido/pagamento.
SELECT u.id AS user_id, u.name, pc.id AS company_id,
       o.commercial_number, o.id AS order_id, o.contracting_mode,
       o.financial_status, o.operational_status, o.financial_snapshot,
       e.id AS settlement_id, e.amount_cents, e.status, e.source,
       e.declared_at, e.created_at,
       COALESCE((SELECT p.environment FROM `u891593158_despachante`.order_payments p
                 WHERE p.order_id = o.id AND p.status IN ('APPROVED', 'PROCESSED')
                 ORDER BY p.created_at DESC, p.id DESC LIMIT 1),
                JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.environment')), 'TEST') AS financial_environment
FROM `u891593158_despachante`.users u
JOIN `u891593158_despachante`.company_members cm ON cm.user_id = u.id
JOIN `u891593158_despachante`.partner_companies pc ON pc.id = cm.company_id
JOIN `u891593158_despachante`.order_external_settlements e ON e.partner_company_id = pc.id
JOIN `u891593158_despachante`.service_orders o ON o.id = e.order_id
WHERE LOWER(u.name) LIKE '%jose%'
ORDER BY financial_environment, e.declared_at, e.id;

-- 6) Pagamentos e snapshots dos pedidos vinculados à empresa.
SELECT u.id AS user_id, u.name, pc.id AS company_id, o.id AS order_id,
       o.commercial_number, o.contracting_mode, o.financial_status,
       o.operational_status, o.created_at AS order_created_at,
       p.id AS payment_id, p.status AS payment_status, p.status_detail,
       p.environment, p.amount_cents, p.created_at AS payment_created_at,
       o.financial_snapshot, o.commission_snapshot
FROM `u891593158_despachante`.users u
JOIN `u891593158_despachante`.company_members cm ON cm.user_id = u.id
JOIN `u891593158_despachante`.partner_companies pc ON pc.id = cm.company_id
JOIN `u891593158_despachante`.service_orders o ON o.partner_company_id = pc.id
LEFT JOIN `u891593158_despachante`.order_payments p ON p.order_id = o.id
WHERE LOWER(u.name) LIKE '%jose%'
ORDER BY o.created_at, p.created_at, p.id;

-- 7) Saques e reservas por ambiente. TEST permanece explicitamente separado.
SELECT u.id AS user_id, u.name, pc.id AS company_id,
       w.financial_environment, w.id AS withdrawal_id, w.amount_cents,
       w.status, w.created_at, w.reviewed_at, w.paid_at,
       w.rejection_reason
FROM `u891593158_despachante`.users u
JOIN `u891593158_despachante`.company_members cm ON cm.user_id = u.id
JOIN `u891593158_despachante`.partner_companies pc ON pc.id = cm.company_id
JOIN `u891593158_despachante`.withdrawal_requests w ON w.partner_company_id = pc.id
WHERE LOWER(u.name) LIKE '%jose%'
ORDER BY w.financial_environment, w.created_at, w.id;

-- 8) Resumo independente para conferência do dashboard, sem alterar nenhuma linha.
SELECT u.id AS user_id, u.name, pc.id AS company_id, env.financial_environment,
       COALESCE((SELECT SUM(l.amount_cents) FROM `u891593158_despachante`.wallet_ledger l
                 WHERE l.partner_company_id = pc.id AND l.financial_environment = env.financial_environment
                   AND l.entry_type IN ('COMMISSION_CREDIT', 'COMMISSION_REVERSAL')), 0) AS ledger_net_cents,
       COALESCE((SELECT SUM(e.amount_cents) FROM `u891593158_despachante`.order_external_settlements e
                 JOIN `u891593158_despachante`.service_orders o ON o.id = e.order_id
                 WHERE e.partner_company_id = pc.id AND e.status = 'EXTERNAL_SETTLED'
                   AND o.contracting_mode = 'PARTNER_NET_PAYMENT'), 0) AS external_settled_cents,
       COALESCE((SELECT SUM(w.amount_cents) FROM `u891593158_despachante`.withdrawal_requests w
                 WHERE w.partner_company_id = pc.id AND w.financial_environment = env.financial_environment
                   AND w.status = 'PAID'), 0) AS withdrawn_cents
FROM `u891593158_despachante`.users u
JOIN `u891593158_despachante`.company_members cm ON cm.user_id = u.id
JOIN `u891593158_despachante`.partner_companies pc ON pc.id = cm.company_id
JOIN (SELECT 'TEST' AS financial_environment UNION ALL SELECT 'PRODUCTION') env
WHERE LOWER(u.name) LIKE '%jose%'
ORDER BY u.id, env.financial_environment;
