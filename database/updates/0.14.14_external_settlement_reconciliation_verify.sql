-- Doc Motor 0.14.15 — Verify independente da reconciliação 0.14.14
-- SOMENTE LEITURA. Não reexecuta o recovery e não depende de sessão,
-- tabela temporária, variável, procedure ou transação aberta.
-- Todas as tabelas da aplicação estão qualificadas para o banco homologado.

SELECT 'u891593158_doc' AS expected_database, DATABASE() AS selected_database, @@version AS mariadb_version, @@sql_mode AS sql_mode;

-- Liquidação, snapshot e status do pedido recuperado.
SELECT
  o.id AS order_id,
  o.commercial_number,
  o.contracting_mode,
  o.financial_status,
  o.operational_status,
  o.partner_remuneration_status,
  o.partner_company_id,
  o.total_cents,
  CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.partnerHonorariaCents')), '0') AS UNSIGNED) AS snapshot_honoraria_cents,
  CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.externallyRetainedCents')), '0') AS UNSIGNED) AS snapshot_external_cents,
  NULLIF(UPPER(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.environment'))), '') AS snapshot_environment,
  e.id AS settlement_id,
  e.amount_cents AS settlement_amount_cents,
  e.status AS settlement_status,
  e.source AS settlement_source,
  e.idempotency_key,
  e.declared_at,
  e.created_at AS settlement_created_at,
  CASE
    WHEN e.id IS NULL THEN 'SETTLEMENT_MISSING'
    WHEN e.status = 'EXTERNAL_SETTLED'
      AND e.source = 'AUTOMATIC_RECOVERY'
      AND e.amount_cents = CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.externallyRetainedCents')), '0') AS UNSIGNED)
      AND e.partner_company_id = o.partner_company_id
      AND o.partner_remuneration_status = 'EXTERNAL_SETTLED'
    THEN 'RECOVERY_SETTLEMENT_OK'
    ELSE 'RECOVERY_SETTLEMENT_REVIEW'
  END AS recovery_state
FROM `u891593158_doc`.`service_orders` o
LEFT JOIN `u891593158_doc`.`order_external_settlements` e ON e.order_id = o.id
WHERE o.id = '9db35ae4-58b7-4437-9161-884ee49bf35b';

-- Pagamento e data autoritativa PAYMENT_CONFIRMED.
SELECT
  p.id AS payment_id,
  p.order_id,
  p.status AS payment_status,
  p.amount_cents,
  p.currency,
  p.environment,
  p.created_at AS payment_created_at,
  p.updated_at AS payment_updated_at,
  ev.id AS payment_confirmed_event_id,
  ev.created_at AS payment_confirmed_at,
  ev.event_type
FROM `u891593158_doc`.`order_payments` p
LEFT JOIN `u891593158_doc`.`order_events` ev
  ON ev.order_id = p.order_id AND ev.event_type = 'PAYMENT_CONFIRMED'
WHERE p.order_id = '9db35ae4-58b7-4437-9161-884ee49bf35b'
  AND p.status IN ('APPROVED', 'PROCESSED')
ORDER BY p.updated_at DESC, p.created_at DESC, p.id;

-- A liquidação deve ser única e a idempotency_key não pode se repetir.
SELECT
  COUNT(*) AS settlement_rows,
  COUNT(DISTINCT id) AS distinct_settlement_ids,
  COUNT(DISTINCT idempotency_key) AS distinct_idempotency_keys,
  SUM(status = 'EXTERNAL_SETTLED') AS external_settled_rows,
  SUM(source = 'AUTOMATIC_RECOVERY') AS automatic_recovery_rows,
  CASE
    WHEN COUNT(*) = 1
      AND COUNT(DISTINCT id) = 1
      AND COUNT(DISTINCT idempotency_key) = 1
      AND SUM(status = 'EXTERNAL_SETTLED') = 1
      AND SUM(source = 'AUTOMATIC_RECOVERY') = 1
    THEN 'ONE_EXTERNAL_SETTLEMENT_OK'
    ELSE 'CHECK_EXTERNAL_SETTLEMENT_DUPLICATES'
  END AS settlement_uniqueness_check
FROM `u891593158_doc`.`order_external_settlements`
WHERE order_id = '9db35ae4-58b7-4437-9161-884ee49bf35b';

-- Evento e auditoria do recovery, sem incluir outros AUTOMATIC_RECOVERY.
SELECT
  'ORDER_EVENT' AS record_type,
  COUNT(*) AS matching_rows,
  MIN(created_at) AS first_created_at,
  MAX(created_at) AS last_created_at
FROM `u891593158_doc`.`order_events`
WHERE order_id = '9db35ae4-58b7-4437-9161-884ee49bf35b'
  AND event_type = 'PARTNER_HONORARIA_AUTO_SETTLED'
UNION ALL
SELECT
  'AUDIT_LOG' AS record_type,
  COUNT(*) AS matching_rows,
  MIN(created_at) AS first_created_at,
  MAX(created_at) AS last_created_at
FROM `u891593158_doc`.`audit_logs`
WHERE entity_type = 'service_order'
  AND entity_id = '9db35ae4-58b7-4437-9161-884ee49bf35b'
  AND action = 'PARTNER_HONORARIA_AUTO_SETTLED'
  AND JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.source')) = 'AUTOMATIC_RECOVERY';

-- Ledger do pedido: a reconciliação não cria crédito de parceiro nem comissão.
SELECT
  l.id,
  l.order_id,
  l.partner_company_id,
  l.beneficiary_user_id,
  l.financial_environment,
  l.entry_type,
  l.amount_cents,
  l.idempotency_key,
  l.created_at
FROM `u891593158_doc`.`wallet_ledger` l
WHERE l.order_id = '9db35ae4-58b7-4437-9161-884ee49bf35b'
ORDER BY l.created_at, l.id;

SELECT
  SUM(l.partner_company_id IS NOT NULL AND l.beneficiary_user_id IS NULL AND l.entry_type = 'COMMISSION_CREDIT') AS partner_credit_rows,
  COALESCE(SUM(CASE WHEN l.partner_company_id IS NOT NULL AND l.beneficiary_user_id IS NULL AND l.entry_type = 'COMMISSION_CREDIT' THEN l.amount_cents ELSE 0 END), 0) AS partner_credit_cents,
  SUM(l.beneficiary_user_id IS NOT NULL AND l.entry_type = 'COMMISSION_CREDIT') AS representative_credit_rows,
  COALESCE(SUM(CASE WHEN l.beneficiary_user_id IS NOT NULL AND l.entry_type = 'COMMISSION_CREDIT' THEN l.amount_cents ELSE 0 END), 0) AS representative_credit_cents
FROM `u891593158_doc`.`wallet_ledger` l
WHERE l.order_id = '9db35ae4-58b7-4437-9161-884ee49bf35b';

-- Carteira do parceiro vinculada ao pedido; compare com o baseline de R$ 160,00 disponível.
SELECT
  b.partner_company_id,
  b.beneficiary_user_id,
  b.financial_environment,
  b.available_cents,
  b.reserved_cents
FROM `u891593158_doc`.`partner_wallet_balances` b
WHERE b.partner_company_id = (
  SELECT partner_company_id
  FROM `u891593158_doc`.`service_orders`
  WHERE id = '9db35ae4-58b7-4437-9161-884ee49bf35b'
)
ORDER BY b.beneficiary_user_id, b.financial_environment;

-- Comissões dos representantes vinculados à empresa, sem criar ou alterar lançamentos.
SELECT
  l.beneficiary_user_id,
  l.financial_environment,
  COUNT(*) AS representative_commission_rows,
  COALESCE(SUM(l.amount_cents), 0) AS representative_commission_cents
FROM `u891593158_doc`.`wallet_ledger` l
WHERE EXISTS (
  SELECT 1
  FROM `u891593158_doc`.`representative_partner_links` rpl
  WHERE rpl.representative_user_id = l.beneficiary_user_id
    AND rpl.partner_company_id = (
      SELECT partner_company_id
      FROM `u891593158_doc`.`service_orders`
      WHERE id = '9db35ae4-58b7-4437-9161-884ee49bf35b'
    )
)
  AND l.financial_environment = 'TEST'
  AND l.entry_type = 'COMMISSION_CREDIT'
  AND l.beneficiary_user_id IS NOT NULL
GROUP BY l.beneficiary_user_id, l.financial_environment;

SELECT
  COUNT(*) AS representative_commission_rows,
  COALESCE(SUM(l.amount_cents), 0) AS representative_commission_cents,
  CASE WHEN COUNT(*) = 2 AND COALESCE(SUM(l.amount_cents), 0) = 15000
       THEN 'TWO_REPRESENTATIVE_COMMISSIONS_OK'
       ELSE 'CHECK_REPRESENTATIVE_COMMISSIONS'
  END AS representative_commission_check
FROM `u891593158_doc`.`wallet_ledger` l
WHERE EXISTS (
  SELECT 1
  FROM `u891593158_doc`.`representative_partner_links` rpl
  WHERE rpl.representative_user_id = l.beneficiary_user_id
    AND rpl.partner_company_id = (
      SELECT partner_company_id
      FROM `u891593158_doc`.`service_orders`
      WHERE id = '9db35ae4-58b7-4437-9161-884ee49bf35b'
    )
)
  AND l.financial_environment = 'TEST'
  AND l.entry_type = 'COMMISSION_CREDIT'
  AND l.beneficiary_user_id IS NOT NULL;

-- Indicador de ausência de duplicidade de liquidações e créditos do pedido.
SELECT
  (SELECT COUNT(*) FROM `u891593158_doc`.`order_external_settlements` WHERE order_id = '9db35ae4-58b7-4437-9161-884ee49bf35b') AS settlement_count,
  (SELECT COUNT(*) FROM `u891593158_doc`.`wallet_ledger` WHERE order_id = '9db35ae4-58b7-4437-9161-884ee49bf35b' AND idempotency_key LIKE 'WITHDRAWAL_PAID:%') AS withdrawal_ledger_count,
  (SELECT COUNT(*) FROM `u891593158_doc`.`wallet_ledger` WHERE order_id = '9db35ae4-58b7-4437-9161-884ee49bf35b' AND beneficiary_user_id IS NOT NULL AND entry_type = 'COMMISSION_CREDIT') AS representative_credit_count,
  CASE
    WHEN (SELECT COUNT(*) FROM `u891593158_doc`.`order_external_settlements` WHERE order_id = '9db35ae4-58b7-4437-9161-884ee49bf35b') = 1
     AND (SELECT COUNT(*) FROM `u891593158_doc`.`wallet_ledger` WHERE order_id = '9db35ae4-58b7-4437-9161-884ee49bf35b' AND idempotency_key LIKE 'WITHDRAWAL_PAID:%') = 0
    THEN 'READ_ONLY_RECOVERY_VERIFY_OK'
    ELSE 'REVIEW_DUPLICATES'
  END AS final_check;

SELECT 'Recovery já confirmado pelo administrador; este arquivo somente confere os registros e não deve ser usado para reexecutar qualquer alteração.' AS execution_note;
