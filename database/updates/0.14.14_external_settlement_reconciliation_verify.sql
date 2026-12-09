-- Doc Motor 0.14.14 — verificação pós-recovery.
-- SOMENTE LEITURA. Não executar como migration e não altera dados.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

SELECT
  e.order_id,
  o.commercial_number,
  o.partner_company_id,
  o.contracting_mode,
  o.financial_status,
  o.operational_status,
  o.partner_remuneration_status,
  e.amount_cents,
  e.status,
  e.source,
  e.idempotency_key,
  e.declared_at,
  e.created_at,
  CASE WHEN e.declared_at <= e.created_at THEN 'EFFECTIVE_DATE_PRESERVED' ELSE 'CHECK_TIMESTAMP' END AS effective_date_check
FROM `u891593158_doc`.`order_external_settlements` e
JOIN `u891593158_doc`.`service_orders` o ON o.id = e.order_id
WHERE e.source = 'AUTOMATIC_RECOVERY'
ORDER BY e.created_at, e.order_id;

SELECT
  COUNT(*) AS recovered_settlements,
  COUNT(DISTINCT e.order_id) AS recovered_orders,
  COUNT(DISTINCT e.idempotency_key) AS distinct_idempotency_keys,
  COALESCE(SUM(e.amount_cents), 0) AS recovered_amount_cents,
  SUM(e.status <> 'EXTERNAL_SETTLED') AS non_settled_recovered_rows,
  SUM(o.partner_remuneration_status <> 'EXTERNAL_SETTLED') AS status_not_synchronized
FROM `u891593158_doc`.`order_external_settlements` e
JOIN `u891593158_doc`.`service_orders` o ON o.id = e.order_id
WHERE e.source = 'AUTOMATIC_RECOVERY';

SELECT
  e.order_id,
  COUNT(*) AS settlement_rows,
  COUNT(DISTINCT e.idempotency_key) AS idempotency_keys,
  COUNT(DISTINCT oe.id) AS matching_events,
  COUNT(DISTINCT al.id) AS matching_audits
FROM `u891593158_doc`.`order_external_settlements` e
LEFT JOIN `u891593158_doc`.`order_events` oe
  ON oe.order_id = e.order_id AND oe.event_type = 'PARTNER_HONORARIA_AUTO_SETTLED'
LEFT JOIN `u891593158_doc`.`audit_logs` al
  ON al.entity_type = 'service_order'
 AND al.entity_id = e.order_id
 AND al.action = 'PARTNER_HONORARIA_AUTO_SETTLED'
 AND JSON_UNQUOTE(JSON_EXTRACT(al.metadata, '$.source')) = 'AUTOMATIC_RECOVERY'
WHERE e.source = 'AUTOMATIC_RECOVERY'
GROUP BY e.order_id
ORDER BY e.order_id;

-- Deve retornar zero: recovery externo não cria crédito na carteira.
SELECT
  COUNT(*) AS partner_wallet_ledger_rows_for_recovered_orders,
  COALESCE(SUM(l.amount_cents), 0) AS partner_wallet_ledger_amount_cents
FROM `u891593158_doc`.`wallet_ledger` l
JOIN `u891593158_doc`.`order_external_settlements` e ON e.order_id = l.order_id
WHERE e.source = 'AUTOMATIC_RECOVERY'
  AND l.partner_company_id IS NOT NULL
  AND l.beneficiary_user_id IS NULL
  AND l.entry_type = 'COMMISSION_CREDIT';

-- Comissão de representante existente permanece separada e não é duplicada.
SELECT
  l.order_id,
  l.beneficiary_user_id,
  l.financial_environment,
  l.amount_cents,
  l.idempotency_key,
  l.entry_type
FROM `u891593158_doc`.`wallet_ledger` l
JOIN `u891593158_doc`.`order_external_settlements` e ON e.order_id = l.order_id
WHERE e.source = 'AUTOMATIC_RECOVERY'
  AND l.beneficiary_user_id IS NOT NULL
ORDER BY l.order_id, l.created_at, l.id;

-- Estados derivados normalizados de créditos de plataforma existentes.
SELECT
  o.id,
  o.commercial_number,
  o.contracting_mode,
  o.partner_remuneration_status,
  COUNT(l.id) AS wallet_credit_rows,
  COALESCE(SUM(l.amount_cents), 0) AS wallet_credit_cents
FROM `u891593158_doc`.`service_orders` o
JOIN `u891593158_doc`.`wallet_ledger` l
  ON l.order_id = o.id
 AND l.partner_company_id = o.partner_company_id
 AND l.beneficiary_user_id IS NULL
 AND l.entry_type = 'COMMISSION_CREDIT'
WHERE o.partner_remuneration_status = 'PLATFORM_PAID'
GROUP BY o.id, o.commercial_number, o.contracting_mode, o.partner_remuneration_status
ORDER BY o.commercial_number, o.id;

SELECT 'Compare wallet_ledger and partner_wallet_balances with the precheck output; this recovery must not change either structure.' AS preservation_note;
