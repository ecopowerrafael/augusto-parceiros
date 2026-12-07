-- Precheck da Migration 034. Somente leitura; executar antes do SQL principal.
-- Funciona antes das novas tabelas existirem e identifica instalações parciais.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT VERSION() AS mysql_version;
SELECT @@sql_mode AS sql_mode;

SELECT expected.table_name,
       IF(actual.table_name IS NULL, 'MISSING', 'PRESENT') AS table_state
FROM (
  SELECT 'service_orders' AS table_name
  UNION ALL SELECT 'order_payments'
  UNION ALL SELECT 'users'
  UNION ALL SELECT 'partner_companies'
  UNION ALL SELECT 'wallet_ledger'
  UNION ALL SELECT 'partner_wallet_balances'
  UNION ALL SELECT 'withdrawal_requests'
  UNION ALL SELECT 'commission_settings'
  UNION ALL SELECT 'schema_migrations'
  UNION ALL SELECT 'representative_profiles'
  UNION ALL SELECT 'representative_partner_links'
  UNION ALL SELECT 'representative_service_commissions'
) expected
LEFT JOIN information_schema.tables actual
  ON actual.table_schema = 'u891593158_doc'
 AND actual.table_name = expected.table_name
ORDER BY expected.table_name;

SELECT '033_representatives.sql' AS migration_name,
       IF(COUNT(*) = 1, 'INSTALLED', 'MISSING_OR_PARTIAL') AS migration_state,
       COUNT(*) AS migration_count
FROM `u891593158_doc`.`schema_migrations`
WHERE name IN ('033_commercial_representatives.sql', '033_representatives.sql');
SELECT '034_partner_order_checkout.sql' AS migration_name,
       IF(COUNT(*) = 0, 'NOT_REGISTERED', 'REGISTERED_OR_PARTIAL') AS migration_state,
       COUNT(*) AS migration_count
FROM `u891593158_doc`.`schema_migrations`
WHERE name = '034_partner_order_checkout.sql';

SELECT expected.table_name,
       expected.column_name,
       expected.expected_type,
       COALESCE(actual.column_type, 'MISSING') AS actual_type,
       IF(actual.column_name IS NULL, 'MISSING', 'PRESENT') AS column_state
FROM (
  SELECT 'service_orders' AS table_name, 'contracting_mode' AS column_name, 'varchar(40)' AS expected_type
  UNION ALL SELECT 'service_orders', 'customer_snapshot', 'json/longtext'
  UNION ALL SELECT 'service_orders', 'financial_snapshot', 'json/longtext'
  UNION ALL SELECT 'service_orders', 'partner_remuneration_status', 'varchar(32)'
  UNION ALL SELECT 'service_orders', 'representative_commission_status', 'varchar(32)'
) expected
LEFT JOIN information_schema.columns actual
  ON actual.table_schema = 'u891593158_doc'
 AND actual.table_name = expected.table_name
 AND actual.column_name = expected.column_name
ORDER BY expected.table_name, expected.column_name;

SELECT expected.table_name,
       expected.column_name,
       expected.expected_type,
       COALESCE(actual.column_type, 'MISSING') AS actual_type,
       COALESCE(actual.character_set_name, 'MISSING') AS actual_charset,
       COALESCE(actual.collation_name, 'MISSING') AS actual_collation,
       IF(actual.column_name IS NULL, 'MISSING', 'PRESENT') AS compatibility_state
FROM (
  SELECT 'service_orders' AS table_name, 'id' AS column_name, 'char(36)' AS expected_type
  UNION ALL SELECT 'order_payments', 'order_id', 'char(36)'
  UNION ALL SELECT 'users', 'id', 'char(36)'
  UNION ALL SELECT 'partner_companies', 'id', 'char(36)'
) expected
LEFT JOIN information_schema.columns actual
  ON actual.table_schema = 'u891593158_doc'
 AND actual.table_name = expected.table_name
 AND actual.column_name = expected.column_name
ORDER BY expected.table_name, expected.column_name;

SELECT COUNT(*) AS existing_orders FROM `u891593158_doc`.`service_orders`;
SELECT COUNT(*) AS existing_payments FROM `u891593158_doc`.`order_payments`;
SELECT COUNT(*) AS existing_ledger_entries FROM `u891593158_doc`.`wallet_ledger`;
SELECT COUNT(*) AS existing_wallets FROM `u891593158_doc`.`partner_wallet_balances`;
SELECT COUNT(*) AS existing_withdrawals FROM `u891593158_doc`.`withdrawal_requests`;
SELECT IF(COUNT(*) = 1, 'PRESENT', 'MISSING') AS external_settlements_table_state
FROM information_schema.tables
WHERE table_schema = 'u891593158_doc'
  AND table_name = 'order_external_settlements';
SELECT 'No new tables or financial rows are modified by this precheck.' AS safety_note;
