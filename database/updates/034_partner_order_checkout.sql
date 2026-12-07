-- Doc Motor 0.13.0: contratação pelo parceiro e pagamentos por link.
-- Importação manual pelo proprietário; não executar no startup.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

ALTER TABLE `u891593158_doc`.`service_orders`
  ADD COLUMN IF NOT EXISTS contracting_mode VARCHAR(40) NOT NULL DEFAULT 'CLIENT_CHECKOUT',
  ADD COLUMN IF NOT EXISTS customer_snapshot JSON NULL,
  ADD COLUMN IF NOT EXISTS financial_snapshot JSON NULL,
  ADD COLUMN IF NOT EXISTS partner_remuneration_status VARCHAR(32) NOT NULL DEFAULT 'NOT_APPLICABLE',
  ADD COLUMN IF NOT EXISTS representative_commission_status VARCHAR(32) NOT NULL DEFAULT 'NOT_APPLICABLE';

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`order_payment_links` (
  id CHAR(36) NOT NULL PRIMARY KEY, order_id CHAR(36) NOT NULL, token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL, revoked_at DATETIME NULL, created_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_order_payment_link_token (token_hash), KEY idx_order_payment_link_order (order_id, revoked_at, expires_at),
  CONSTRAINT fk_order_payment_link_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_order_payment_link_creator FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`order_external_settlements` (
  id CHAR(36) NOT NULL PRIMARY KEY, order_id CHAR(36) NOT NULL, partner_company_id CHAR(36) NULL,
  amount_cents BIGINT UNSIGNED NOT NULL, status VARCHAR(32) NOT NULL DEFAULT 'EXTERNAL_SETTLED',
  source VARCHAR(40) NOT NULL DEFAULT 'PARTNER_DECLARATION', declared_by CHAR(36) NULL,
  idempotency_key VARCHAR(180) NOT NULL, declared_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_order_external_settlement_order (order_id), UNIQUE KEY uq_order_external_settlement_idempotency (idempotency_key),
  KEY idx_order_external_settlement_partner (partner_company_id, declared_at),
  CONSTRAINT fk_order_external_settlement_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_order_external_settlement_partner FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE SET NULL,
  CONSTRAINT fk_order_external_settlement_declarer FOREIGN KEY (declared_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Retomada segura: somente colunas/índices ausentes são acrescentados.
-- FKs ausentes/incompatíveis permanecem bloqueando o registro até revisão do Verify.
ALTER TABLE `u891593158_doc`.`order_payment_links`
  ADD COLUMN IF NOT EXISTS order_id CHAR(36) NOT NULL,
  ADD COLUMN IF NOT EXISTS token_hash CHAR(64) NOT NULL,
  ADD COLUMN IF NOT EXISTS expires_at DATETIME NOT NULL,
  ADD COLUMN IF NOT EXISTS revoked_at DATETIME NULL,
  ADD COLUMN IF NOT EXISTS created_by CHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_payment_link_token ON `u891593158_doc`.`order_payment_links` (token_hash);
CREATE INDEX IF NOT EXISTS idx_order_payment_link_order ON `u891593158_doc`.`order_payment_links` (order_id, revoked_at, expires_at);

ALTER TABLE `u891593158_doc`.`order_external_settlements`
  ADD COLUMN IF NOT EXISTS order_id CHAR(36) NOT NULL,
  ADD COLUMN IF NOT EXISTS partner_company_id CHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS amount_cents BIGINT UNSIGNED NOT NULL,
  ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'EXTERNAL_SETTLED',
  ADD COLUMN IF NOT EXISTS source VARCHAR(40) NOT NULL DEFAULT 'PARTNER_DECLARATION',
  ADD COLUMN IF NOT EXISTS declared_by CHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(180) NOT NULL,
  ADD COLUMN IF NOT EXISTS declared_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_external_settlement_order ON `u891593158_doc`.`order_external_settlements` (order_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_external_settlement_idempotency ON `u891593158_doc`.`order_external_settlements` (idempotency_key);
CREATE INDEX IF NOT EXISTS idx_order_external_settlement_partner ON `u891593158_doc`.`order_external_settlements` (partner_company_id, declared_at);

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '034_partner_order_checkout.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '034_partner_order_checkout.sql')
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_orders' AND column_name IN ('contracting_mode', 'customer_snapshot', 'financial_snapshot', 'partner_remuneration_status', 'representative_commission_status')) = 5
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('order_payment_links', 'order_external_settlements')) = 2
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND ((table_name = 'service_orders' AND column_name IN ('contracting_mode', 'customer_snapshot', 'financial_snapshot', 'partner_remuneration_status', 'representative_commission_status')) OR (table_name = 'order_payment_links' AND column_name IN ('id', 'order_id', 'token_hash', 'expires_at', 'revoked_at', 'created_by', 'created_at')) OR (table_name = 'order_external_settlements' AND column_name IN ('id', 'order_id', 'partner_company_id', 'amount_cents', 'status', 'source', 'declared_by', 'idempotency_key', 'declared_at', 'created_at')))) = 22
  AND (SELECT COUNT(*) FROM (SELECT expected.table_name, expected.column_name, expected.expected_type, expected.type_family, expected.expected_nullable, expected.expected_default FROM (SELECT 'service_orders' AS table_name, 'contracting_mode' AS column_name, 'varchar(40)' AS expected_type, 'VARCHAR' AS type_family, 'NO' AS expected_nullable, 'CLIENT_CHECKOUT' AS expected_default UNION ALL SELECT 'service_orders', 'customer_snapshot', 'longtext', 'JSON', 'YES', NULL UNION ALL SELECT 'service_orders', 'financial_snapshot', 'longtext', 'JSON', 'YES', NULL UNION ALL SELECT 'service_orders', 'partner_remuneration_status', 'varchar(32)', 'VARCHAR', 'NO', 'NOT_APPLICABLE' UNION ALL SELECT 'service_orders', 'representative_commission_status', 'varchar(32)', 'VARCHAR', 'NO', 'NOT_APPLICABLE' UNION ALL SELECT 'order_payment_links', 'id', 'char(36)', 'CHAR', 'NO', NULL UNION ALL SELECT 'order_payment_links', 'order_id', 'char(36)', 'CHAR', 'NO', NULL UNION ALL SELECT 'order_payment_links', 'token_hash', 'char(64)', 'CHAR', 'NO', NULL UNION ALL SELECT 'order_payment_links', 'expires_at', 'datetime', 'DATETIME', 'NO', NULL UNION ALL SELECT 'order_payment_links', 'revoked_at', 'datetime', 'DATETIME', 'YES', NULL UNION ALL SELECT 'order_payment_links', 'created_by', 'char(36)', 'CHAR', 'YES', NULL UNION ALL SELECT 'order_payment_links', 'created_at', 'datetime', 'DATETIME', 'NO', 'CURRENT_TIMESTAMP' UNION ALL SELECT 'order_external_settlements', 'id', 'char(36)', 'CHAR', 'NO', NULL UNION ALL SELECT 'order_external_settlements', 'order_id', 'char(36)', 'CHAR', 'NO', NULL UNION ALL SELECT 'order_external_settlements', 'partner_company_id', 'char(36)', 'CHAR', 'YES', NULL UNION ALL SELECT 'order_external_settlements', 'amount_cents', 'bigint unsigned', 'BIGINT_UNSIGNED', 'NO', NULL UNION ALL SELECT 'order_external_settlements', 'status', 'varchar(32)', 'VARCHAR', 'NO', 'EXTERNAL_SETTLED' UNION ALL SELECT 'order_external_settlements', 'source', 'varchar(40)', 'VARCHAR', 'NO', 'PARTNER_DECLARATION' UNION ALL SELECT 'order_external_settlements', 'declared_by', 'char(36)', 'CHAR', 'YES', NULL UNION ALL SELECT 'order_external_settlements', 'idempotency_key', 'varchar(180)', 'VARCHAR', 'NO', NULL UNION ALL SELECT 'order_external_settlements', 'declared_at', 'datetime', 'DATETIME', 'NO', 'CURRENT_TIMESTAMP' UNION ALL SELECT 'order_external_settlements', 'created_at', 'datetime', 'DATETIME', 'NO', 'CURRENT_TIMESTAMP') expected JOIN information_schema.columns actual ON actual.table_schema = 'u891593158_doc' AND actual.table_name = expected.table_name AND actual.column_name = expected.column_name WHERE ((expected.type_family = 'JSON' AND LOWER(actual.column_type) IN ('longtext', 'json')) OR (expected.type_family = 'BIGINT_UNSIGNED' AND LOWER(actual.column_type) LIKE 'bigint%unsigned') OR (expected.type_family NOT IN ('JSON', 'BIGINT_UNSIGNED') AND LOWER(actual.column_type) = expected.expected_type)) AND actual.is_nullable = expected.expected_nullable AND ((expected.expected_default IS NULL AND (actual.column_default IS NULL OR UPPER(TRIM(actual.column_default)) = 'NULL')) OR (expected.expected_default = 'CURRENT_TIMESTAMP' AND REPLACE(REPLACE(REPLACE(REPLACE(UPPER(TRIM(COALESCE(actual.column_default, ''))), CHAR(39), ''), CHAR(34), ''), CHAR(96), ''), '()', '') = 'CURRENT_TIMESTAMP') OR (expected.expected_default IS NOT NULL AND expected.expected_default <> 'CURRENT_TIMESTAMP' AND REPLACE(REPLACE(REPLACE(REPLACE(UPPER(TRIM(COALESCE(actual.column_default, ''))), CHAR(39), ''), CHAR(34), ''), CHAR(96), ''), '()', '') = UPPER(expected.expected_default)))) valid_columns) = 22
  AND (SELECT COUNT(*) FROM (SELECT s.table_name, s.index_name, MAX(s.non_unique) AS non_unique, GROUP_CONCAT(s.column_name ORDER BY s.seq_in_index SEPARATOR ',') AS index_columns FROM information_schema.statistics s WHERE s.table_schema = 'u891593158_doc' GROUP BY s.table_name, s.index_name) indexes WHERE indexes.non_unique = 0 AND ((indexes.table_name = 'order_payment_links' AND indexes.index_name = 'uq_order_payment_link_token' AND indexes.index_columns = 'token_hash') OR (indexes.table_name = 'order_external_settlements' AND indexes.index_name = 'uq_order_external_settlement_order' AND indexes.index_columns = 'order_id') OR (indexes.table_name = 'order_external_settlements' AND indexes.index_name = 'uq_order_external_settlement_idempotency' AND indexes.index_columns = 'idempotency_key'))) = 3
  AND (SELECT COUNT(*) FROM information_schema.key_column_usage kcu JOIN information_schema.referential_constraints rc ON rc.constraint_schema = kcu.constraint_schema AND rc.constraint_name = kcu.constraint_name AND rc.table_name = kcu.table_name WHERE kcu.constraint_schema = 'u891593158_doc' AND ((kcu.table_name = 'order_payment_links' AND kcu.constraint_name = 'fk_order_payment_link_order' AND kcu.column_name = 'order_id' AND kcu.referenced_table_name = 'service_orders' AND kcu.referenced_column_name = 'id' AND rc.delete_rule = 'RESTRICT') OR (kcu.table_name = 'order_payment_links' AND kcu.constraint_name = 'fk_order_payment_link_creator' AND kcu.column_name = 'created_by' AND kcu.referenced_table_name = 'users' AND kcu.referenced_column_name = 'id' AND rc.delete_rule = 'SET NULL') OR (kcu.table_name = 'order_external_settlements' AND kcu.constraint_name = 'fk_order_external_settlement_order' AND kcu.column_name = 'order_id' AND kcu.referenced_table_name = 'service_orders' AND kcu.referenced_column_name = 'id' AND rc.delete_rule = 'RESTRICT') OR (kcu.table_name = 'order_external_settlements' AND kcu.constraint_name = 'fk_order_external_settlement_partner' AND kcu.column_name = 'partner_company_id' AND kcu.referenced_table_name = 'partner_companies' AND kcu.referenced_column_name = 'id' AND rc.delete_rule = 'SET NULL') OR (kcu.table_name = 'order_external_settlements' AND kcu.constraint_name = 'fk_order_external_settlement_declarer' AND kcu.column_name = 'declared_by' AND kcu.referenced_table_name = 'users' AND kcu.referenced_column_name = 'id' AND rc.delete_rule = 'SET NULL'))) = 5
