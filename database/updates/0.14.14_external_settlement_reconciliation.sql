-- Doc Motor 0.14.14 — recovery histórico de honorários externos.
-- EXECUÇÃO MANUAL AUTORIZADA PELO PROPRIETÁRIO NO phpMyAdmin.
-- Não é migration. Não usar DROP, TRUNCATE ou DELETE.
-- Execute o precheck antes deste arquivo. Este script não faz COMMIT automático.
-- Confira READY_TO_COMMIT e os baselines; depois execute COMMIT manualmente.
-- Em qualquer divergência, execute ROLLBACK antes de encerrar a sessão.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT @@version AS mariadb_version, @@sql_mode AS sql_mode;

-- Congela exatamente os candidatos desta execução na sessão atual. A tabela é
-- temporária, não altera o schema e também restringe status/eventos/auditoria.
CREATE TEMPORARY TABLE tmp_0_14_14_external_recovery_candidates (
  settlement_id CHAR(36) NOT NULL,
  order_id CHAR(36) NOT NULL,
  partner_company_id CHAR(36) NOT NULL,
  amount_cents BIGINT UNSIGNED NOT NULL,
  idempotency_key VARCHAR(180) NOT NULL,
  confirmed_at DATETIME NOT NULL,
  payment_environment VARCHAR(32) NOT NULL,
  PRIMARY KEY (settlement_id),
  UNIQUE KEY uq_tmp_0_14_14_order (order_id),
  UNIQUE KEY uq_tmp_0_14_14_idempotency (idempotency_key)
);

INSERT INTO tmp_0_14_14_external_recovery_candidates
  (settlement_id, order_id, partner_company_id, amount_cents, idempotency_key, confirmed_at, payment_environment)
SELECT
  UUID(), q.order_id, q.partner_company_id, q.expected_honoraria_cents,
  CONCAT('partner-net-honoraria:', q.order_id), q.payment_confirmation_event_at,
  q.payment_environment
FROM (
  SELECT
    o.id AS order_id,
    o.partner_company_id,
    o.total_cents,
    CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.partnerHonorariaCents')), '0') AS UNSIGNED) AS expected_honoraria_cents,
    CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.externallyRetainedCents')), '0') AS UNSIGNED) AS retained_honoraria_cents,
    NULLIF(UPPER(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.environment'))), '') AS snapshot_environment,
    p.amount_cents AS payment_amount_cents,
    UPPER(COALESCE(p.currency, '')) AS payment_currency,
    UPPER(COALESCE(p.environment, '')) AS payment_environment,
    pc.created_at AS payment_confirmation_event_at
  FROM `u891593158_doc`.`service_orders` o
  JOIN `u891593158_doc`.`order_payments` p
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
  JOIN `u891593158_doc`.`order_events` pc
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
  WHERE o.contracting_mode = 'PARTNER_NET_PAYMENT'
    AND o.financial_status = 'PAID'
    AND o.operational_status <> 'CANCELLED'
    AND o.partner_company_id IS NOT NULL
    AND CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.partnerHonorariaCents')), '0') AS UNSIGNED) > 0
    AND CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.externallyRetainedCents')), '0') AS UNSIGNED) = CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.partnerHonorariaCents')), '0') AS UNSIGNED)
    AND p.amount_cents = o.total_cents
    AND UPPER(COALESCE(p.currency, '')) = 'BRL'
    AND UPPER(COALESCE(p.environment, '')) IN ('TEST', 'PRODUCTION')
    AND (JSON_EXTRACT(o.financial_snapshot, '$.environment') IS NULL
      OR UPPER(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.environment'))) = UPPER(p.environment))
    AND NOT EXISTS (
      SELECT 1
      FROM `u891593158_doc`.`order_external_settlements` existing
      WHERE existing.order_id = o.id
    )
) q
WHERE q.payment_confirmation_event_at IS NOT NULL
  AND q.expected_honoraria_cents = q.retained_honoraria_cents
  AND q.payment_amount_cents = q.total_cents
  AND q.payment_currency = 'BRL'
  AND q.payment_environment IN ('TEST', 'PRODUCTION')
  AND (q.snapshot_environment IS NULL OR q.snapshot_environment = q.payment_environment);

-- Revisão humana obrigatória antes de iniciar a transação.
SELECT * FROM tmp_0_14_14_external_recovery_candidates ORDER BY order_id;
SELECT COUNT(*) AS frozen_recovery_candidates FROM tmp_0_14_14_external_recovery_candidates;

START TRANSACTION;

INSERT INTO `u891593158_doc`.`order_external_settlements`
  (id, order_id, partner_company_id, amount_cents, status, source, declared_by, idempotency_key, declared_at)
SELECT settlement_id, order_id, partner_company_id, amount_cents, 'EXTERNAL_SETTLED', 'AUTOMATIC_RECOVERY', NULL, idempotency_key, confirmed_at
FROM tmp_0_14_14_external_recovery_candidates c
WHERE NOT EXISTS (
  SELECT 1 FROM `u891593158_doc`.`order_external_settlements` existing
  WHERE existing.order_id = c.order_id
);

SET @recovery_inserted_rows = ROW_COUNT();

-- Atualiza somente os pedidos congelados nesta execução e somente o registro
-- de liquidação que este lote inseriu.
UPDATE `u891593158_doc`.`service_orders` o
JOIN tmp_0_14_14_external_recovery_candidates c ON c.order_id = o.id
JOIN `u891593158_doc`.`order_external_settlements` e
  ON e.id = c.settlement_id AND e.order_id = c.order_id
SET o.partner_remuneration_status = 'EXTERNAL_SETTLED', o.updated_at = UTC_TIMESTAMP()
WHERE e.source = 'AUTOMATIC_RECOVERY'
  AND e.status = 'EXTERNAL_SETTLED';

INSERT INTO `u891593158_doc`.`order_events` (id, order_id, event_type, actor_user_id, metadata)
SELECT UUID(), c.order_id, 'PARTNER_HONORARIA_AUTO_SETTLED', NULL,
       JSON_OBJECT('settlementId', c.settlement_id, 'amountCents', c.amount_cents,
                   'source', 'AUTOMATIC_RECOVERY', 'idempotencyKey', c.idempotency_key,
                   'effectiveDeclaredAt', c.confirmed_at)
FROM tmp_0_14_14_external_recovery_candidates c
JOIN `u891593158_doc`.`order_external_settlements` e
  ON e.id = c.settlement_id AND e.order_id = c.order_id
WHERE e.source = 'AUTOMATIC_RECOVERY'
  AND NOT EXISTS (
    SELECT 1 FROM `u891593158_doc`.`order_events` oe
    WHERE oe.order_id = c.order_id AND oe.event_type = 'PARTNER_HONORARIA_AUTO_SETTLED'
  );

INSERT INTO `u891593158_doc`.`audit_logs` (actor_user_id, action, entity_type, entity_id, metadata)
SELECT NULL, 'PARTNER_HONORARIA_AUTO_SETTLED', 'service_order', c.order_id,
       JSON_OBJECT('settlementId', c.settlement_id, 'amountCents', c.amount_cents,
                   'source', 'AUTOMATIC_RECOVERY', 'idempotencyKey', c.idempotency_key,
                   'effectiveDeclaredAt', c.confirmed_at)
FROM tmp_0_14_14_external_recovery_candidates c
JOIN `u891593158_doc`.`order_external_settlements` e
  ON e.id = c.settlement_id AND e.order_id = c.order_id
WHERE e.source = 'AUTOMATIC_RECOVERY'
  AND NOT EXISTS (
    SELECT 1 FROM `u891593158_doc`.`audit_logs` al
    WHERE al.action = 'PARTNER_HONORARIA_AUTO_SETTLED'
      AND al.entity_type = 'service_order'
      AND al.entity_id = c.order_id
      AND JSON_UNQUOTE(JSON_EXTRACT(al.metadata, '$.source')) = 'AUTOMATIC_RECOVERY'
  );

-- Validação dentro da transação. O resultado deve ser READY_TO_COMMIT.
SELECT
  COUNT(*) AS frozen_candidates,
  SUM(e.id IS NOT NULL) AS settlements_present,
  SUM(e.status = 'EXTERNAL_SETTLED' AND e.source = 'AUTOMATIC_RECOVERY') AS settlements_valid,
  SUM(o.partner_remuneration_status = 'EXTERNAL_SETTLED') AS statuses_valid,
  SUM(e.declared_at = c.confirmed_at) AS effective_dates_valid,
  CASE WHEN COUNT(*) = SUM(e.id IS NOT NULL)
          AND COUNT(*) = SUM(e.status = 'EXTERNAL_SETTLED' AND e.source = 'AUTOMATIC_RECOVERY')
          AND COUNT(*) = SUM(o.partner_remuneration_status = 'EXTERNAL_SETTLED')
          AND COUNT(*) = SUM(e.declared_at = c.confirmed_at)
       THEN 'READY_TO_COMMIT' ELSE 'DO_NOT_COMMIT' END AS recovery_state
FROM tmp_0_14_14_external_recovery_candidates c
LEFT JOIN `u891593158_doc`.`order_external_settlements` e
  ON e.id = c.settlement_id AND e.order_id = c.order_id
JOIN `u891593158_doc`.`service_orders` o ON o.id = c.order_id;

-- Baseline de preservação: somente leitura; o recovery não insere/atualiza
-- ledger ou carteira. Compare estes resultados com o precheck.
SELECT
  l.partner_company_id, l.financial_environment, COUNT(*) AS ledger_rows,
  COALESCE(SUM(l.amount_cents), 0) AS ledger_amount_cents
FROM `u891593158_doc`.`wallet_ledger` l
JOIN tmp_0_14_14_external_recovery_candidates c ON c.order_id = l.order_id
GROUP BY l.partner_company_id, l.financial_environment;

SELECT
  b.partner_company_id, b.beneficiary_user_id, b.financial_environment,
  b.available_cents, b.reserved_cents
FROM `u891593158_doc`.`partner_wallet_balances` b
JOIN tmp_0_14_14_external_recovery_candidates c
  ON c.partner_company_id = b.partner_company_id;

-- CONFIRMAÇÃO MANUAL: somente se recovery_state = READY_TO_COMMIT e os
-- baselines não mudaram, execute agora: COMMIT;
-- Em qualquer divergência, execute agora: ROLLBACK;
