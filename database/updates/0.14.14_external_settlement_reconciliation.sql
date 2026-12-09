-- Doc Motor 0.14.14 — recovery histórico de honorários externos.
-- EXECUÇÃO MANUAL AUTORIZADA PELO PROPRIETÁRIO NO phpMyAdmin.
-- Não é migration. Não usar DROP, TRUNCATE, DELETE nem alterar valores de pedidos.
-- Executar somente após revisar o precheck. Se houver erro, execute ROLLBACK;
-- e não prossiga para o Verify até investigar a causa.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
START TRANSACTION;

-- Insere somente pedidos PAID, PARTNER_NET_PAYMENT, com snapshot íntegro,
-- pagamento aprovado/processado compatível e nenhuma liquidação existente.
-- A UNIQUE(order_id) e a trava lógica da transação impedem duplicidade;
-- uma corrida simultânea com webhook pode gerar duplicate-key e deve provocar
-- rollback/reexecução após o webhook terminar.
INSERT INTO `u891593158_doc`.`order_external_settlements`
  (id, order_id, partner_company_id, amount_cents, status, source, declared_by, idempotency_key, declared_at)
SELECT
  UUID(),
  q.order_id,
  q.order_partner_company_id,
  q.expected_honoraria_cents,
  'EXTERNAL_SETTLED',
  'AUTOMATIC_RECOVERY',
  NULL,
  CONCAT('partner-net-honoraria:', q.order_id),
  q.payment_confirmed_at
FROM (
  SELECT
    o.id AS order_id,
    o.partner_company_id AS order_partner_company_id,
    o.total_cents AS order_total_cents,
    CAST(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.partnerHonorariaCents')) AS UNSIGNED) AS expected_honoraria_cents,
    CAST(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.externallyRetainedCents')) AS UNSIGNED) AS retained_honoraria_cents,
    UPPER(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.environment'))) AS snapshot_environment,
    p.amount_cents AS payment_amount_cents,
    UPPER(COALESCE(p.currency, '')) AS payment_currency,
    UPPER(COALESCE(p.environment, '')) AS payment_environment,
    COALESCE(p.updated_at, p.created_at) AS payment_confirmed_at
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
  WHERE o.contracting_mode = 'PARTNER_NET_PAYMENT'
    AND o.financial_status = 'PAID'
    AND o.operational_status <> 'CANCELLED'
    AND o.partner_company_id IS NOT NULL
    AND CAST(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.partnerHonorariaCents')) AS UNSIGNED) > 0
    AND CAST(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.externallyRetainedCents')) AS UNSIGNED) = CAST(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.partnerHonorariaCents')) AS UNSIGNED)
    AND p.amount_cents = o.total_cents
    AND UPPER(COALESCE(p.currency, '')) = 'BRL'
    AND UPPER(COALESCE(p.environment, '')) IN ('TEST', 'PRODUCTION')
    AND (JSON_EXTRACT(o.financial_snapshot, '$.environment') IS NULL
      OR UPPER(JSON_UNQUOTE(JSON_EXTRACT(o.financial_snapshot, '$.environment'))) = UPPER(p.environment))
    AND NOT EXISTS (
      SELECT 1 FROM `u891593158_doc`.`order_external_settlements` existing
      WHERE existing.order_id = o.id
    )
) q;

-- Sincroniza apenas o status derivado dos pedidos que este recovery inseriu.
UPDATE `u891593158_doc`.`service_orders` o
JOIN `u891593158_doc`.`order_external_settlements` e ON e.order_id = o.id
SET o.partner_remuneration_status = 'EXTERNAL_SETTLED', o.updated_at = UTC_TIMESTAMP()
WHERE e.source = 'AUTOMATIC_RECOVERY'
  AND e.status = 'EXTERNAL_SETTLED'
  AND o.partner_remuneration_status <> 'EXTERNAL_SETTLED';

-- Evento operacional/financeiro idempotente, sem usuário executor porque a
-- execução é manual no banco. O detalhe preserva a data efetiva da liquidação.
INSERT INTO `u891593158_doc`.`order_events` (id, order_id, event_type, actor_user_id, metadata)
SELECT UUID(), e.order_id, 'PARTNER_HONORARIA_AUTO_SETTLED', NULL,
       JSON_OBJECT('settlementId', e.id, 'amountCents', e.amount_cents, 'source', e.source,
                   'idempotencyKey', e.idempotency_key, 'effectiveDeclaredAt', e.declared_at)
FROM `u891593158_doc`.`order_external_settlements` e
WHERE e.source = 'AUTOMATIC_RECOVERY'
  AND NOT EXISTS (
    SELECT 1 FROM `u891593158_doc`.`order_events` oe
    WHERE oe.order_id = e.order_id AND oe.event_type = 'PARTNER_HONORARIA_AUTO_SETTLED'
  );

-- Auditoria idempotente da recuperação manual; não grava PII ou credenciais.
INSERT INTO `u891593158_doc`.`audit_logs` (actor_user_id, action, entity_type, entity_id, metadata)
SELECT NULL, 'PARTNER_HONORARIA_AUTO_SETTLED', 'service_order', e.order_id,
       JSON_OBJECT('settlementId', e.id, 'amountCents', e.amount_cents, 'source', e.source,
                   'idempotencyKey', e.idempotency_key, 'effectiveDeclaredAt', e.declared_at)
FROM `u891593158_doc`.`order_external_settlements` e
WHERE e.source = 'AUTOMATIC_RECOVERY'
  AND NOT EXISTS (
    SELECT 1 FROM `u891593158_doc`.`audit_logs` al
    WHERE al.action = 'PARTNER_HONORARIA_AUTO_SETTLED'
      AND al.entity_type = 'service_order'
      AND al.entity_id = e.order_id
      AND JSON_UNQUOTE(JSON_EXTRACT(al.metadata, '$.source')) = 'AUTOMATIC_RECOVERY'
  );

-- Correção somente de estado derivado: um crédito de carteira já existente
-- confirma PLATFORM_PAID. Nenhum lançamento ou saldo é criado/modificado aqui.
UPDATE `u891593158_doc`.`service_orders` o
JOIN `u891593158_doc`.`wallet_ledger` l ON l.order_id = o.id
SET o.partner_remuneration_status = 'PLATFORM_PAID', o.updated_at = UTC_TIMESTAMP()
WHERE o.contracting_mode <> 'PARTNER_NET_PAYMENT'
  AND o.partner_remuneration_status = 'PENDING_PLATFORM'
  AND l.entry_type = 'COMMISSION_CREDIT'
  AND l.partner_company_id = o.partner_company_id
  AND l.beneficiary_user_id IS NULL;

-- Se todos os resultados e contagens estiverem coerentes, confirme a transação.
-- Em qualquer inconsistência, substitua COMMIT por ROLLBACK antes de encerrar.
COMMIT;
