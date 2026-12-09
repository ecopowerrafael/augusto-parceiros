-- Doc Motor 0.14.14 — pré-verificação da reconciliação histórica.
-- SOMENTE LEITURA. Não é migration e não deve ser executado como atualização.
-- Executar antes de qualquer recovery e conferir especialmente RECOVERY_ELIGIBLE.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT @@version AS mariadb_version, @@sql_mode AS sql_mode;

SELECT table_name, column_name, column_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'u891593158_doc'
  AND table_name IN ('service_orders', 'order_payments', 'order_external_settlements', 'order_events', 'wallet_ledger', 'partner_wallet_balances', 'audit_logs')
ORDER BY table_name, ordinal_position;

-- Idempotência estrutural: deve existir UNIQUE(order_id), não apenas uma
-- coluna order_id ou um índice parcial.
SELECT
  s.table_name,
  s.index_name,
  MAX(s.non_unique) AS non_unique,
  GROUP_CONCAT(s.column_name ORDER BY s.seq_in_index SEPARATOR ',') AS index_columns,
  CASE WHEN MAX(s.non_unique) = 0
            AND GROUP_CONCAT(s.column_name ORDER BY s.seq_in_index SEPARATOR ',') = 'order_id'
       THEN 'UNIQUE_ORDER_ID_OK' ELSE 'CHECK_UNIQUE_ORDER_ID' END AS unique_order_id_check
FROM information_schema.statistics s
WHERE s.table_schema = 'u891593158_doc'
  AND s.table_name = 'order_external_settlements'
  AND s.index_name = 'uq_order_external_settlement_order'
GROUP BY s.table_name, s.index_name;

-- Candidatos e motivos. A data efetiva proposta vem do evento
-- PAYMENT_CONFIRMED; sem esse evento o pedido não é elegível.
SELECT
  q.*,
  CASE
    WHEN q.order_partner_company_id IS NULL THEN 'PARTNER_COMPANY_MISSING'
    WHEN q.expected_honoraria_cents <= 0 THEN 'HONORARIA_NOT_POSITIVE'
    WHEN q.retained_honoraria_cents <> q.expected_honoraria_cents THEN 'HONORARIA_SNAPSHOT_MISMATCH'
    WHEN q.payment_id IS NULL THEN 'CONFIRMED_PAYMENT_NOT_FOUND'
    WHEN q.payment_amount_cents <> q.order_total_cents OR q.payment_currency <> 'BRL' THEN 'PAYMENT_SNAPSHOT_MISMATCH'
    WHEN q.payment_environment NOT IN ('TEST', 'PRODUCTION') THEN 'FINANCIAL_ENVIRONMENT_INVALID'
    WHEN q.snapshot_environment IS NOT NULL AND q.snapshot_environment <> q.payment_environment THEN 'FINANCIAL_ENVIRONMENT_MISMATCH'
    WHEN q.payment_confirmation_event_at IS NULL THEN 'PAYMENT_CONFIRMATION_EVENT_MISSING'
    WHEN q.operational_status = 'CANCELLED' THEN 'ORDER_CANCELLED'
    WHEN q.settlement_id IS NOT NULL AND (q.settlement_partner_company_id IS NULL OR q.settlement_partner_company_id <> q.order_partner_company_id) THEN 'SETTLEMENT_COMPANY_MISMATCH'
    WHEN q.settlement_id IS NOT NULL AND q.settlement_amount_cents <> q.expected_honoraria_cents THEN 'SETTLEMENT_AMOUNT_MISMATCH'
    WHEN q.settlement_id IS NOT NULL AND q.settlement_status = 'EXTERNAL_SETTLED' THEN 'ALREADY_SETTLED'
    WHEN q.settlement_id IS NOT NULL THEN 'EXISTING_SETTLEMENT_REQUIRES_REVIEW'
    ELSE 'RECOVERY_ELIGIBLE'
  END AS recovery_state
FROM (
  SELECT
    o.id AS order_id,
    o.commercial_number,
    o.contracting_mode,
    o.partner_company_id AS order_partner_company_id,
    o.total_cents AS order_total_cents,
    o.financial_status,
    o.operational_status,
    o.partner_remuneration_status,
    o.created_at,
    CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.partnerHonorariaCents')), '0') AS UNSIGNED) AS expected_honoraria_cents,
    CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.externallyRetainedCents')), '0') AS UNSIGNED) AS retained_honoraria_cents,
    NULLIF(UPPER(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.environment'))), '') AS snapshot_environment,
    p.id AS payment_id,
    p.amount_cents AS payment_amount_cents,
    UPPER(COALESCE(p.currency, '')) AS payment_currency,
    UPPER(COALESCE(p.environment, '')) AS payment_environment,
    p.updated_at AS payment_confirmed_at,
    p.created_at AS payment_created_at,
    pc.created_at AS payment_confirmation_event_at,
    e.id AS settlement_id,
    e.partner_company_id AS settlement_partner_company_id,
    e.amount_cents AS settlement_amount_cents,
    e.status AS settlement_status,
    e.source AS settlement_source,
    e.declared_at AS settlement_declared_at
  FROM `u891593158_doc`.`service_orders` o
  LEFT JOIN `u891593158_doc`.`order_payments` p
    ON p.order_id = o.id
   AND p.status IN ('APPROVED', 'PROCESSED')
   AND NOT EXISTS (
     SELECT 1
     FROM `u891593158_doc`.`order_payments` p2
     WHERE p2.order_id = p.order_id
       AND p2.status IN ('APPROVED', 'PROCESSED')
       AND (p2.updated_at > p.updated_at
         OR (p2.updated_at = p.updated_at AND p2.created_at > p.created_at)
         OR (p2.updated_at = p.updated_at AND p2.created_at = p.created_at AND p2.id > p.id))
   )
  LEFT JOIN `u891593158_doc`.`order_events` pc
    ON pc.order_id = o.id
   AND pc.event_type = 'PAYMENT_CONFIRMED'
   AND NOT EXISTS (
     SELECT 1
     FROM `u891593158_doc`.`order_events` pc2
     WHERE pc2.order_id = pc.order_id
       AND pc2.event_type = 'PAYMENT_CONFIRMED'
       AND (pc2.created_at < pc.created_at
         OR (pc2.created_at = pc.created_at AND pc2.id < pc.id))
   )
  LEFT JOIN `u891593158_doc`.`order_external_settlements` e ON e.order_id = o.id
  WHERE o.contracting_mode = 'PARTNER_NET_PAYMENT'
    AND o.financial_status = 'PAID'
) q
ORDER BY recovery_state, q.created_at, q.order_id;

-- Baseline do ledger e da carteira. Compare com o Verify após o recovery.
SELECT
  l.partner_company_id,
  l.financial_environment,
  COUNT(*) AS ledger_rows,
  COALESCE(SUM(l.amount_cents), 0) AS ledger_amount_cents
FROM `u891593158_doc`.`wallet_ledger` l
WHERE l.partner_company_id IN (
  SELECT DISTINCT partner_company_id
  FROM `u891593158_doc`.`service_orders`
  WHERE contracting_mode = 'PARTNER_NET_PAYMENT' AND financial_status = 'PAID' AND partner_company_id IS NOT NULL
)
GROUP BY l.partner_company_id, l.financial_environment
ORDER BY l.partner_company_id, l.financial_environment;

SELECT
  b.partner_company_id,
  b.beneficiary_user_id,
  b.financial_environment,
  b.available_cents,
  b.reserved_cents
FROM `u891593158_doc`.`partner_wallet_balances` b
WHERE b.partner_company_id IN (
  SELECT DISTINCT partner_company_id
  FROM `u891593158_doc`.`service_orders`
  WHERE contracting_mode = 'PARTNER_NET_PAYMENT' AND financial_status = 'PAID' AND partner_company_id IS NOT NULL
)
ORDER BY b.partner_company_id, b.beneficiary_user_id, b.financial_environment;

-- Confirma que os créditos de representantes existentes ficam fora da recuperação.
SELECT
  l.order_id,
  l.beneficiary_user_id,
  l.financial_environment,
  l.entry_type,
  l.amount_cents,
  l.idempotency_key,
  l.created_at
FROM `u891593158_doc`.`wallet_ledger` l
WHERE l.order_id IN (
  SELECT id FROM `u891593158_doc`.`service_orders`
  WHERE contracting_mode = 'PARTNER_NET_PAYMENT' AND financial_status = 'PAID'
)
  AND l.beneficiary_user_id IS NOT NULL
ORDER BY l.order_id, l.created_at, l.id;
