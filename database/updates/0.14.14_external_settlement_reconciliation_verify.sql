-- Doc Motor 0.14.14 — verificação pós-recovery.
-- SOMENTE LEITURA. Executar na mesma sessão phpMyAdmin do recovery,
-- enquanto tmp_0_14_14_external_recovery_candidates existir.
-- Se a sessão foi encerrada, não inferir o lote por source: reexecute o
-- recovery após novo precheck e valide antes do COMMIT manual.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT @@version AS mariadb_version, @@sql_mode AS sql_mode;

-- Confirma a proteção estrutural exigida pela idempotência.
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

-- Deve haver correspondência exata entre o lote congelado e os registros
-- recuperados; não consulta todos os AUTOMATIC_RECOVERY históricos.
SELECT
  COUNT(*) AS frozen_candidates,
  SUM(e.id IS NOT NULL) AS settlements_present,
  SUM(e.status = 'EXTERNAL_SETTLED' AND e.source = 'AUTOMATIC_RECOVERY') AS settlements_valid,
  SUM(o.partner_remuneration_status = 'EXTERNAL_SETTLED') AS statuses_valid,
  SUM(e.declared_at = c.confirmed_at) AS declared_dates_valid,
  SUM(ev.event_count = 1) AS event_rows_valid,
  SUM(au.audit_count = 1) AS audit_rows_valid,
  CASE WHEN COUNT(*) = SUM(e.id IS NOT NULL)
          AND COUNT(*) = SUM(e.status = 'EXTERNAL_SETTLED' AND e.source = 'AUTOMATIC_RECOVERY')
          AND COUNT(*) = SUM(o.partner_remuneration_status = 'EXTERNAL_SETTLED')
          AND COUNT(*) = SUM(e.declared_at = c.confirmed_at)
          AND COUNT(*) = SUM(ev.event_count = 1)
          AND COUNT(*) = SUM(au.audit_count = 1)
       THEN 'RECOVERY_BATCH_OK' ELSE 'RECOVERY_BATCH_REVIEW' END AS recovery_batch_state
FROM tmp_0_14_14_external_recovery_candidates c
LEFT JOIN `u891593158_doc`.`order_external_settlements` e
  ON e.id = c.settlement_id AND e.order_id = c.order_id
JOIN `u891593158_doc`.`service_orders` o ON o.id = c.order_id
LEFT JOIN (
  SELECT order_id, COUNT(*) AS event_count
  FROM `u891593158_doc`.`order_events`
  WHERE event_type = 'PARTNER_HONORARIA_AUTO_SETTLED'
  GROUP BY order_id
) ev ON ev.order_id = c.order_id
LEFT JOIN (
  SELECT entity_id, COUNT(*) AS audit_count
  FROM `u891593158_doc`.`audit_logs`
  WHERE action = 'PARTNER_HONORARIA_AUTO_SETTLED'
    AND entity_type = 'service_order'
    AND JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.source')) = 'AUTOMATIC_RECOVERY'
  GROUP BY entity_id
) au ON au.entity_id = c.order_id;

SELECT
  c.order_id,
  c.partner_company_id,
  c.amount_cents,
  c.confirmed_at,
  e.id AS settlement_id,
  e.declared_at,
  e.created_at,
  e.status,
  e.source,
  o.partner_remuneration_status,
  ev.event_count,
  au.audit_count,
  CASE WHEN e.declared_at = c.confirmed_at THEN 'PAYMENT_CONFIRMED_DATE_OK' ELSE 'CHECK_DECLARED_AT' END AS declared_at_check
FROM tmp_0_14_14_external_recovery_candidates c
LEFT JOIN `u891593158_doc`.`order_external_settlements` e
  ON e.id = c.settlement_id AND e.order_id = c.order_id
JOIN `u891593158_doc`.`service_orders` o ON o.id = c.order_id
LEFT JOIN (
  SELECT order_id, COUNT(*) AS event_count
  FROM `u891593158_doc`.`order_events`
  WHERE event_type = 'PARTNER_HONORARIA_AUTO_SETTLED'
  GROUP BY order_id
) ev ON ev.order_id = c.order_id
LEFT JOIN (
  SELECT entity_id, COUNT(*) AS audit_count
  FROM `u891593158_doc`.`audit_logs`
  WHERE action = 'PARTNER_HONORARIA_AUTO_SETTLED'
    AND entity_type = 'service_order'
    AND JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.source')) = 'AUTOMATIC_RECOVERY'
  GROUP BY entity_id
) au ON au.entity_id = c.order_id
ORDER BY c.order_id;

-- Deve retornar zero: o recovery não cria crédito na carteira nem altera saldo.
SELECT
  COUNT(*) AS partner_wallet_ledger_rows_for_recovered_orders,
  COALESCE(SUM(l.amount_cents), 0) AS partner_wallet_ledger_amount_cents
FROM `u891593158_doc`.`wallet_ledger` l
JOIN tmp_0_14_14_external_recovery_candidates c ON c.order_id = l.order_id
WHERE l.partner_company_id IS NOT NULL
  AND l.beneficiary_user_id IS NULL
  AND l.entry_type = 'COMMISSION_CREDIT';

-- A comissão de representante existente é apenas conferida, nunca criada.
SELECT
  l.order_id, l.beneficiary_user_id, l.financial_environment,
  l.amount_cents, l.idempotency_key, l.entry_type
FROM `u891593158_doc`.`wallet_ledger` l
JOIN tmp_0_14_14_external_recovery_candidates c ON c.order_id = l.order_id
WHERE l.beneficiary_user_id IS NOT NULL
ORDER BY l.order_id, l.created_at, l.id;

SELECT 'Compare ledger_rows, ledger_amount_cents, available_cents and reserved_cents with the precheck baseline; any change is a blocker.' AS preservation_note;
