-- Doc Motor 0.14.14 — recovery específico OS-2026-000030.
-- IMPORTAÇÃO ÚNICA no phpMyAdmin; não é migration.
-- Escopo fixo: TEST, pedido 9db35ae4-58b7-4437-9161-884ee49bf35b,
-- honorários externos esperados de 16000 centavos.
-- Não usa tabela temporária, procedure persistente ou conexão posterior.
-- Não usar DROP, TRUNCATE, DELETE nem alterar valores financeiros históricos.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT @@version AS mariadb_version, @@sql_mode AS sql_mode;

-- MariaDB 12.3 suporta BEGIN NOT ATOMIC fora de stored procedures. O cliente
-- precisa aceitar o delimitador do bloco; o phpMyAdmin normalmente o faz ao
-- importar este arquivo completo. O handler desfaz a transação e propaga o erro.
DELIMITER //
BEGIN NOT ATOMIC
  DECLARE v_order_id CHAR(36) DEFAULT '9db35ae4-58b7-4437-9161-884ee49bf35b';
  DECLARE v_partner_company_id CHAR(36);
  DECLARE v_total_cents BIGINT UNSIGNED;
  DECLARE v_contracting_mode VARCHAR(40);
  DECLARE v_financial_status VARCHAR(32);
  DECLARE v_operational_status VARCHAR(32);
  DECLARE v_partner_remuneration_status VARCHAR(32);
  DECLARE v_snapshot_environment VARCHAR(32);
  DECLARE v_snapshot_honoraria BIGINT UNSIGNED;
  DECLARE v_snapshot_retained BIGINT UNSIGNED;
  DECLARE v_payment_id CHAR(36);
  DECLARE v_payment_amount BIGINT UNSIGNED;
  DECLARE v_payment_currency VARCHAR(8);
  DECLARE v_payment_environment VARCHAR(32);
  DECLARE v_confirmation_at DATETIME;
  DECLARE v_settlement_id CHAR(36);
  DECLARE v_settlement_company_id CHAR(36);
  DECLARE v_settlement_amount BIGINT UNSIGNED;
  DECLARE v_settlement_status VARCHAR(32);
  DECLARE v_settlement_source VARCHAR(40);
  DECLARE v_settlement_key VARCHAR(180);
  DECLARE v_settlement_declared_at DATETIME;
  DECLARE v_order_count INT DEFAULT 0;
  DECLARE v_payment_count INT DEFAULT 0;
  DECLARE v_event_count INT DEFAULT 0;
  DECLARE v_audit_count INT DEFAULT 0;
  DECLARE v_settlement_count INT DEFAULT 0;
  DECLARE v_unique_order_index_count INT DEFAULT 0;
  DECLARE v_required_table_count INT DEFAULT 0;
  DECLARE v_non_innodb_table_count INT DEFAULT 0;
  DECLARE v_ledger_rows_before BIGINT DEFAULT 0;
  DECLARE v_ledger_amount_before DECIMAL(20,0) DEFAULT 0;
  DECLARE v_balance_rows_before BIGINT DEFAULT 0;
  DECLARE v_available_before DECIMAL(20,0) DEFAULT 0;
  DECLARE v_reserved_before DECIMAL(20,0) DEFAULT 0;
  DECLARE v_ledger_rows_after BIGINT DEFAULT 0;
  DECLARE v_ledger_amount_after DECIMAL(20,0) DEFAULT 0;
  DECLARE v_balance_rows_after BIGINT DEFAULT 0;
  DECLARE v_available_after DECIMAL(20,0) DEFAULT 0;
  DECLARE v_reserved_after DECIMAL(20,0) DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT COUNT(*) INTO v_required_table_count
  FROM information_schema.tables
  WHERE table_schema = 'u891593158_doc'
    AND table_name IN ('service_orders', 'order_external_settlements', 'order_events', 'audit_logs');
  IF v_required_table_count <> 4 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Recovery interrompido: tabela modificada ausente';
  END IF;

  SELECT COUNT(*) INTO v_non_innodb_table_count
  FROM information_schema.tables
  WHERE table_schema = 'u891593158_doc'
    AND table_name IN ('service_orders', 'order_external_settlements', 'order_events', 'audit_logs')
    AND COALESCE(engine, '') <> 'InnoDB';
  IF v_non_innodb_table_count <> 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Recovery interrompido: tabela modificada não usa InnoDB';
  END IF;

  -- Validações obrigatórias antes de qualquer alteração.
  SELECT COUNT(*) INTO v_unique_order_index_count
  FROM (
    SELECT s.index_name
    FROM information_schema.statistics s
    WHERE s.table_schema = 'u891593158_doc'
      AND s.table_name = 'order_external_settlements'
      AND s.index_name = 'uq_order_external_settlement_order'
    GROUP BY s.index_name
    HAVING MAX(s.non_unique) = 0
       AND GROUP_CONCAT(s.column_name ORDER BY s.seq_in_index SEPARATOR ',') = 'order_id'
  ) AS valid_order_indexes;
  IF v_unique_order_index_count <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'order_external_settlements: UNIQUE(order_id) ausente ou composto incorretamente';
  END IF;

  SELECT COUNT(*) INTO v_order_count
  FROM `u891593158_doc`.`service_orders`
  WHERE id = v_order_id;
  IF v_order_count <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'OS-2026-000030: pedido inexistente ou duplicado';
  END IF;

  SELECT partner_company_id, total_cents, contracting_mode, financial_status,
         operational_status, partner_remuneration_status,
         UPPER(NULLIF(JSON_UNQUOTE(JSON_EXTRACT(financial_snapshot, '$.environment')), '')),
         CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(financial_snapshot, '$.partnerHonorariaCents')), '0') AS UNSIGNED),
         CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(financial_snapshot, '$.externallyRetainedCents')), '0') AS UNSIGNED)
    INTO v_partner_company_id, v_total_cents, v_contracting_mode, v_financial_status,
         v_operational_status, v_partner_remuneration_status, v_snapshot_environment,
         v_snapshot_honoraria, v_snapshot_retained
  FROM `u891593158_doc`.`service_orders`
  WHERE id = v_order_id
  FOR UPDATE;

  IF v_partner_company_id IS NULL
     OR v_contracting_mode <> 'PARTNER_NET_PAYMENT'
     OR v_financial_status <> 'PAID'
     OR v_operational_status = 'CANCELLED'
     OR v_total_cents <> 118580
     OR v_snapshot_honoraria <> 16000
     OR v_snapshot_retained <> 16000
     OR (v_snapshot_environment IS NOT NULL AND v_snapshot_environment <> 'TEST') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'OS-2026-000030: snapshot ou estado financeiro incompatível';
  END IF;

  SELECT COUNT(*) INTO v_payment_count
  FROM `u891593158_doc`.`order_payments`
  WHERE order_id = v_order_id AND status IN ('APPROVED', 'PROCESSED');
  IF v_payment_count = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'OS-2026-000030: pagamento aprovado não encontrado';
  END IF;

  SELECT id, amount_cents, UPPER(COALESCE(currency, '')),
         UPPER(COALESCE(environment, ''))
    INTO v_payment_id, v_payment_amount, v_payment_currency, v_payment_environment
  FROM `u891593158_doc`.`order_payments`
  WHERE order_id = v_order_id AND status IN ('APPROVED', 'PROCESSED')
  ORDER BY updated_at DESC, created_at DESC, id DESC
  LIMIT 1;

  IF v_payment_amount <> 118580
     OR v_payment_amount <> v_total_cents
     OR v_payment_currency <> 'BRL'
     OR v_payment_environment <> 'TEST'
     OR (v_snapshot_environment IS NOT NULL AND v_snapshot_environment <> v_payment_environment) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'OS-2026-000030: pagamento não corresponde ao snapshot TEST';
  END IF;

  SELECT COUNT(*), MIN(created_at) INTO v_event_count, v_confirmation_at
  FROM `u891593158_doc`.`order_events`
  WHERE order_id = v_order_id AND event_type = 'PAYMENT_CONFIRMED';
  IF v_event_count = 0 OR v_confirmation_at IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'OS-2026-000030: evento PAYMENT_CONFIRMED ausente';
  END IF;
  IF v_confirmation_at <> '2026-12-07 20:48:55' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'OS-2026-000030: data PAYMENT_CONFIRMED divergente';
  END IF;

  -- Captura dos baselines: qualquer alteração em ledger/carteira aborta o lote.
  SELECT COUNT(*), COALESCE(SUM(amount_cents), 0)
    INTO v_ledger_rows_before, v_ledger_amount_before
  FROM `u891593158_doc`.`wallet_ledger`
  WHERE order_id = v_order_id;

  SELECT COUNT(*), COALESCE(SUM(available_cents), 0), COALESCE(SUM(reserved_cents), 0)
    INTO v_balance_rows_before, v_available_before, v_reserved_before
  FROM `u891593158_doc`.`partner_wallet_balances`
  WHERE partner_company_id = v_partner_company_id
    AND financial_environment = 'TEST';

  SELECT COUNT(*) INTO v_settlement_count
  FROM `u891593158_doc`.`order_external_settlements`
  WHERE order_id = v_order_id;
  IF v_settlement_count > 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'OS-2026-000030: múltiplas liquidações existentes';
  END IF;

  IF v_settlement_count = 1 THEN
    SELECT id, partner_company_id, amount_cents, status, source,
           idempotency_key, declared_at
      INTO v_settlement_id, v_settlement_company_id, v_settlement_amount,
           v_settlement_status, v_settlement_source, v_settlement_key,
           v_settlement_declared_at
    FROM `u891593158_doc`.`order_external_settlements`
    WHERE order_id = v_order_id
    FOR UPDATE;
    IF v_settlement_company_id <> v_partner_company_id
       OR v_settlement_amount <> 16000
       OR v_settlement_status <> 'EXTERNAL_SETTLED'
       OR v_settlement_source <> 'AUTOMATIC_RECOVERY'
       OR v_settlement_key <> CONCAT('partner-net-honoraria:', v_order_id)
       OR v_settlement_declared_at <> v_confirmation_at THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'OS-2026-000030: liquidação existente divergente';
    END IF;
  ELSE
    SET v_settlement_id = UUID();
    INSERT INTO `u891593158_doc`.`order_external_settlements`
      (id, order_id, partner_company_id, amount_cents, status, source,
       declared_by, idempotency_key, declared_at)
    VALUES
      (v_settlement_id, v_order_id, v_partner_company_id, 16000,
       'EXTERNAL_SETTLED', 'AUTOMATIC_RECOVERY', NULL,
       CONCAT('partner-net-honoraria:', v_order_id), v_confirmation_at);
  END IF;

  UPDATE `u891593158_doc`.`service_orders`
  SET partner_remuneration_status = 'EXTERNAL_SETTLED', updated_at = UTC_TIMESTAMP()
  WHERE id = v_order_id AND partner_remuneration_status <> 'EXTERNAL_SETTLED';

  SELECT COUNT(*) INTO v_event_count
  FROM `u891593158_doc`.`order_events`
  WHERE order_id = v_order_id AND event_type = 'PARTNER_HONORARIA_AUTO_SETTLED';
  IF v_event_count > 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'OS-2026-000030: evento de liquidação duplicado';
  END IF;
  IF v_event_count = 0 THEN
    INSERT INTO `u891593158_doc`.`order_events`
      (id, order_id, event_type, actor_user_id, metadata)
    VALUES
      (UUID(), v_order_id, 'PARTNER_HONORARIA_AUTO_SETTLED', NULL,
       JSON_OBJECT('settlementId', v_settlement_id, 'amountCents', 16000,
                   'source', 'AUTOMATIC_RECOVERY',
                   'idempotencyKey', CONCAT('partner-net-honoraria:', v_order_id),
                   'effectiveDeclaredAt', v_confirmation_at));
  END IF;

  SELECT COUNT(*) INTO v_audit_count
  FROM `u891593158_doc`.`audit_logs`
  WHERE action = 'PARTNER_HONORARIA_AUTO_SETTLED'
    AND entity_type = 'service_order'
    AND entity_id = v_order_id
    AND JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.source')) = 'AUTOMATIC_RECOVERY';
  IF v_audit_count > 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'OS-2026-000030: auditoria de recovery duplicada';
  END IF;
  IF v_audit_count = 0 THEN
    INSERT INTO `u891593158_doc`.`audit_logs`
      (actor_user_id, action, entity_type, entity_id, metadata)
    VALUES
      (NULL, 'PARTNER_HONORARIA_AUTO_SETTLED', 'service_order', v_order_id,
       JSON_OBJECT('settlementId', v_settlement_id, 'amountCents', 16000,
                   'source', 'AUTOMATIC_RECOVERY',
                   'idempotencyKey', CONCAT('partner-net-honoraria:', v_order_id),
                   'effectiveDeclaredAt', v_confirmation_at));
  END IF;

  -- Confirma que o lote não criou créditos nem modificou saldos/comissões.
  SELECT COUNT(*), COALESCE(SUM(amount_cents), 0)
    INTO v_ledger_rows_after, v_ledger_amount_after
  FROM `u891593158_doc`.`wallet_ledger`
  WHERE order_id = v_order_id;
  SELECT COUNT(*), COALESCE(SUM(available_cents), 0), COALESCE(SUM(reserved_cents), 0)
    INTO v_balance_rows_after, v_available_after, v_reserved_after
  FROM `u891593158_doc`.`partner_wallet_balances`
  WHERE partner_company_id = v_partner_company_id
    AND financial_environment = 'TEST';

  IF v_ledger_rows_after <> v_ledger_rows_before
     OR v_ledger_amount_after <> v_ledger_amount_before
     OR v_balance_rows_after <> v_balance_rows_before
     OR v_available_after <> v_available_before
     OR v_reserved_after <> v_reserved_before THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'OS-2026-000030: ledger ou carteira alterados; recovery desfeito';
  END IF;

  -- Só este ponto confirma a transação. Qualquer erro acima aciona ROLLBACK.
  COMMIT;
  SELECT
    'OS-2026-000030' AS recovered_order,
    'RECOVERY_COMMITTED' AS recovery_state,
    16000 AS external_honoraria_cents,
    'TEST' AS financial_environment,
    'Ledger, carteira e comissão preservados pelos baselines transacionais' AS preservation_check;
END //
DELIMITER ;
