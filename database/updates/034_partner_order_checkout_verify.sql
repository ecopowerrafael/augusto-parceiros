-- Verify da Migration 034. Somente leitura; executar após o SQL principal.
-- Todos os resultados são qualificados pelo banco alvo para evitar dependência de contexto.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS migration_034_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '034_partner_order_checkout.sql';

SELECT expected.table_name,
       IF(actual.table_name IS NULL, 'MISSING', 'PRESENT') AS table_state
FROM (
  SELECT 'order_payment_links' AS table_name
  UNION ALL SELECT 'order_external_settlements'
) expected
LEFT JOIN information_schema.tables actual
  ON actual.table_schema = 'u891593158_doc'
 AND actual.table_name = expected.table_name
ORDER BY expected.table_name;

SELECT expected.table_name,
       expected.column_name,
       expected.expected_type,
       expected.expected_nullable,
       expected.expected_default,
       COALESCE(actual.column_type, 'MISSING') AS actual_type,
       COALESCE(actual.is_nullable, 'MISSING') AS actual_nullable,
       COALESCE(actual.column_default, 'MISSING') AS actual_default,
       COALESCE(actual.normalized_default, 'SQL_NULL') AS normalized_default,
       CASE
         WHEN actual.column_name IS NULL THEN 'MISSING'
         WHEN expected.type_family = 'JSON' AND LOWER(actual.column_type) NOT IN ('longtext', 'json') THEN 'TYPE_MISMATCH'
         WHEN expected.type_family <> 'JSON' AND expected.type_family = 'BIGINT_UNSIGNED' AND LOWER(actual.column_type) NOT LIKE 'bigint%unsigned' THEN 'TYPE_MISMATCH'
         WHEN expected.type_family NOT IN ('JSON', 'BIGINT_UNSIGNED') AND LOWER(actual.column_type) <> expected.expected_type THEN 'TYPE_MISMATCH'
         WHEN actual.is_nullable <> expected.expected_nullable THEN 'NULLABILITY_MISMATCH'
         WHEN expected.expected_default IS NULL AND actual.normalized_default IS NOT NULL THEN 'DEFAULT_MISMATCH'
         WHEN expected.expected_default = 'CURRENT_TIMESTAMP' AND COALESCE(actual.normalized_default, '') <> 'CURRENT_TIMESTAMP' THEN 'DEFAULT_MISMATCH'
         WHEN expected.expected_default IS NOT NULL AND expected.expected_default <> 'CURRENT_TIMESTAMP' AND COALESCE(actual.normalized_default, '') <> UPPER(expected.expected_default) THEN 'DEFAULT_MISMATCH'
         ELSE 'PRESENT'
       END AS column_state
FROM (
  SELECT 'service_orders' AS table_name, 'contracting_mode' AS column_name, 'varchar(40)' AS expected_type, 'VARCHAR' AS type_family, 'NO' AS expected_nullable, 'CLIENT_CHECKOUT' AS expected_default
  UNION ALL SELECT 'service_orders', 'customer_snapshot', 'longtext', 'JSON', 'YES', NULL
  UNION ALL SELECT 'service_orders', 'financial_snapshot', 'longtext', 'JSON', 'YES', NULL
  UNION ALL SELECT 'service_orders', 'partner_remuneration_status', 'varchar(32)', 'VARCHAR', 'NO', 'NOT_APPLICABLE'
  UNION ALL SELECT 'service_orders', 'representative_commission_status', 'varchar(32)', 'VARCHAR', 'NO', 'NOT_APPLICABLE'
  UNION ALL SELECT 'order_payment_links', 'id', 'char(36)', 'CHAR', 'NO', NULL
  UNION ALL SELECT 'order_payment_links', 'order_id', 'char(36)', 'CHAR', 'NO', NULL
  UNION ALL SELECT 'order_payment_links', 'token_hash', 'char(64)', 'CHAR', 'NO', NULL
  UNION ALL SELECT 'order_payment_links', 'expires_at', 'datetime', 'DATETIME', 'NO', NULL
  UNION ALL SELECT 'order_payment_links', 'revoked_at', 'datetime', 'DATETIME', 'YES', NULL
  UNION ALL SELECT 'order_payment_links', 'created_by', 'char(36)', 'CHAR', 'YES', NULL
  UNION ALL SELECT 'order_payment_links', 'created_at', 'datetime', 'DATETIME', 'NO', 'CURRENT_TIMESTAMP'
  UNION ALL SELECT 'order_external_settlements', 'id', 'char(36)', 'CHAR', 'NO', NULL
  UNION ALL SELECT 'order_external_settlements', 'order_id', 'char(36)', 'CHAR', 'NO', NULL
  UNION ALL SELECT 'order_external_settlements', 'partner_company_id', 'char(36)', 'CHAR', 'YES', NULL
  UNION ALL SELECT 'order_external_settlements', 'amount_cents', 'bigint unsigned', 'BIGINT_UNSIGNED', 'NO', NULL
  UNION ALL SELECT 'order_external_settlements', 'status', 'varchar(32)', 'VARCHAR', 'NO', 'EXTERNAL_SETTLED'
  UNION ALL SELECT 'order_external_settlements', 'source', 'varchar(40)', 'VARCHAR', 'NO', 'PARTNER_DECLARATION'
  UNION ALL SELECT 'order_external_settlements', 'declared_by', 'char(36)', 'CHAR', 'YES', NULL
  UNION ALL SELECT 'order_external_settlements', 'idempotency_key', 'varchar(180)', 'VARCHAR', 'NO', NULL
  UNION ALL SELECT 'order_external_settlements', 'declared_at', 'datetime', 'DATETIME', 'NO', 'CURRENT_TIMESTAMP'
  UNION ALL SELECT 'order_external_settlements', 'created_at', 'datetime', 'DATETIME', 'NO', 'CURRENT_TIMESTAMP'
) expected
LEFT JOIN (
  SELECT table_schema, table_name, column_name, column_type, is_nullable, column_default,
         CASE
           WHEN column_default IS NULL OR UPPER(TRIM(column_default)) = 'NULL' THEN NULL
           ELSE REPLACE(REPLACE(REPLACE(REPLACE(UPPER(TRIM(column_default)), CHAR(39), ''), CHAR(34), ''), CHAR(96), ''), '()', '')
         END AS normalized_default
  FROM information_schema.columns
  WHERE table_schema = 'u891593158_doc'
) actual
  ON actual.table_schema = 'u891593158_doc'
 AND actual.table_name = expected.table_name
 AND actual.column_name = expected.column_name
ORDER BY expected.table_name, expected.column_name;

SELECT expected.table_name,
       expected.constraint_name,
       expected.column_name AS expected_column,
       expected.referenced_table_name AS expected_table,
       expected.referenced_column_name AS expected_referenced_column,
       expected.delete_rule AS expected_delete_rule,
       COALESCE(kcu.column_name, 'MISSING') AS actual_column,
       COALESCE(kcu.referenced_table_name, 'MISSING') AS actual_table,
       COALESCE(kcu.referenced_column_name, 'MISSING') AS actual_referenced_column,
       COALESCE(rc.delete_rule, 'MISSING') AS actual_delete_rule,
       CASE
         WHEN kcu.constraint_name IS NULL THEN 'MISSING'
         WHEN kcu.column_name <> expected.column_name OR kcu.referenced_table_name <> expected.referenced_table_name OR kcu.referenced_column_name <> expected.referenced_column_name OR rc.delete_rule <> expected.delete_rule THEN 'INCOMPATIBLE'
         ELSE 'PRESENT'
       END AS fk_state
FROM (
  SELECT 'order_payment_links' AS table_name, 'fk_order_payment_link_order' AS constraint_name, 'order_id' AS column_name, 'service_orders' AS referenced_table_name, 'id' AS referenced_column_name, 'RESTRICT' AS delete_rule
  UNION ALL SELECT 'order_payment_links', 'fk_order_payment_link_creator', 'created_by', 'users', 'id', 'SET NULL'
  UNION ALL SELECT 'order_external_settlements', 'fk_order_external_settlement_order', 'order_id', 'service_orders', 'id', 'RESTRICT'
  UNION ALL SELECT 'order_external_settlements', 'fk_order_external_settlement_partner', 'partner_company_id', 'partner_companies', 'id', 'SET NULL'
  UNION ALL SELECT 'order_external_settlements', 'fk_order_external_settlement_declarer', 'declared_by', 'users', 'id', 'SET NULL'
) expected
LEFT JOIN information_schema.key_column_usage kcu
  ON kcu.constraint_schema = 'u891593158_doc'
 AND kcu.table_name = expected.table_name
 AND kcu.constraint_name = expected.constraint_name
LEFT JOIN information_schema.referential_constraints rc
  ON rc.constraint_schema = kcu.constraint_schema
 AND rc.table_name = kcu.table_name
 AND rc.constraint_name = kcu.constraint_name
ORDER BY expected.table_name, expected.constraint_name;

SELECT expected.table_name,
       expected.index_name,
       expected.expected_columns,
       COALESCE(GROUP_CONCAT(actual.column_name ORDER BY actual.seq_in_index SEPARATOR ','), 'MISSING') AS actual_columns,
       COALESCE(MAX(actual.non_unique), 1) AS actual_non_unique,
       CASE
         WHEN COUNT(actual.index_name) = 0 THEN 'MISSING'
         WHEN MAX(actual.non_unique) <> 0 THEN 'NOT_UNIQUE'
         WHEN GROUP_CONCAT(actual.column_name ORDER BY actual.seq_in_index SEPARATOR ',') <> expected.expected_columns THEN 'WRONG_COLUMNS'
         ELSE 'PRESENT'
       END AS index_state
FROM (
  SELECT 'order_payment_links' AS table_name, 'uq_order_payment_link_token' AS index_name, 'token_hash' AS expected_columns
  UNION ALL SELECT 'order_external_settlements', 'uq_order_external_settlement_order', 'order_id'
  UNION ALL SELECT 'order_external_settlements', 'uq_order_external_settlement_idempotency', 'idempotency_key'
) expected
LEFT JOIN information_schema.statistics actual
  ON actual.table_schema = 'u891593158_doc'
 AND actual.table_name = expected.table_name
 AND actual.index_name = expected.index_name
GROUP BY expected.table_name, expected.index_name, expected.expected_columns
ORDER BY expected.table_name, expected.index_name;

SELECT COUNT(*) AS duplicate_payment_link_tokens
FROM (SELECT token_hash FROM `u891593158_doc`.`order_payment_links` GROUP BY token_hash HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS duplicate_external_settlements_by_order
FROM (SELECT order_id FROM `u891593158_doc`.`order_external_settlements` GROUP BY order_id HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS duplicate_external_settlements_by_idempotency
FROM (SELECT idempotency_key FROM `u891593158_doc`.`order_external_settlements` GROUP BY idempotency_key HAVING COUNT(*) > 1) duplicates;

SELECT 'service_orders' AS table_name, COUNT(*) AS historical_row_count FROM `u891593158_doc`.`service_orders`
UNION ALL SELECT 'order_payments', COUNT(*) FROM `u891593158_doc`.`order_payments`
UNION ALL SELECT 'wallet_ledger', COUNT(*) FROM `u891593158_doc`.`wallet_ledger`
UNION ALL SELECT 'partner_wallet_balances', COUNT(*) FROM `u891593158_doc`.`partner_wallet_balances`
UNION ALL SELECT 'withdrawal_requests', COUNT(*) FROM `u891593158_doc`.`withdrawal_requests`;
SELECT COUNT(*) AS legacy_orders_with_not_applicable_defaults
FROM `u891593158_doc`.`service_orders`
WHERE contracting_mode = 'CLIENT_CHECKOUT'
  AND partner_remuneration_status = 'NOT_APPLICABLE'
  AND representative_commission_status = 'NOT_APPLICABLE';
SELECT 'Compare these post-migration counts with the precheck; no historical row is recalculated by Migration 034.' AS preservation_note;
