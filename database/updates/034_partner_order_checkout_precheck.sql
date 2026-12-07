-- Precheck da Migration 034. Somente leitura; importar antes do SQL principal.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT table_name, table_state FROM (
  SELECT 'service_orders' AS table_name, IF(COUNT(*) = 1, 'PRESENT', 'MISSING') AS table_state FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'service_orders'
  UNION ALL SELECT 'order_payments', IF(COUNT(*) = 1, 'PRESENT', 'MISSING') FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'order_payments'
  UNION ALL SELECT 'schema_migrations', IF(COUNT(*) = 1, 'PRESENT', 'MISSING') FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations'
) required_tables ORDER BY table_name;
SELECT c.table_name, c.column_name, IF(c.column_name IS NULL, 'MISSING', 'PRESENT') AS column_state
FROM (SELECT 'service_orders' AS table_name, 'contracting_mode' AS column_name UNION ALL SELECT 'service_orders', 'customer_snapshot' UNION ALL SELECT 'service_orders', 'financial_snapshot' UNION ALL SELECT 'service_orders', 'partner_remuneration_status' UNION ALL SELECT 'service_orders', 'representative_commission_status') expected
LEFT JOIN information_schema.columns c ON c.table_schema = 'u891593158_doc' AND c.table_name = expected.table_name AND c.column_name = expected.column_name
ORDER BY c.table_name, c.column_name;
SELECT 'order_payment_links' AS table_name, IF(COUNT(*) = 1, 'PRESENT', 'MISSING') AS table_state FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'order_payment_links'
UNION ALL SELECT 'order_external_settlements', IF(COUNT(*) = 1, 'PRESENT', 'MISSING') FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'order_external_settlements';
SELECT COUNT(*) AS existing_orders, 'CLIENT_CHECKOUT_AFTER_MIGRATION' AS legacy_mode_default FROM `u891593158_doc`.`service_orders`;
