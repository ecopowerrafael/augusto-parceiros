-- Pré-verificação da Migration 028 — somente leitura.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT VERSION() AS mysql_version;

SELECT expected.table_name, COUNT(actual.table_name) AS table_present
FROM (
  SELECT 'schema_migrations' AS table_name UNION ALL
  SELECT 'service_orders' UNION ALL
  SELECT 'service_order_documents' UNION ALL
  SELECT 'service_order_document_requests' UNION ALL
  SELECT 'service_order_document_events' UNION ALL
  SELECT 'service_order_operational_data'
) expected
LEFT JOIN information_schema.tables actual
  ON actual.table_schema = 'u891593158_doc' AND actual.table_name = expected.table_name
GROUP BY expected.table_name
ORDER BY expected.table_name;

SELECT expected.column_name, COUNT(actual.column_name) AS column_present
FROM (
  SELECT 'direction' AS column_name UNION ALL SELECT 'purpose' UNION ALL SELECT 'description'
  UNION ALL SELECT 'request_id' UNION ALL SELECT 'parent_document_id' UNION ALL SELECT 'recipient_user_id'
  UNION ALL SELECT 'requires_signature'
) expected
LEFT JOIN information_schema.columns actual
  ON actual.table_schema = 'u891593158_doc'
 AND actual.table_name = 'service_order_documents'
 AND actual.column_name = expected.column_name
GROUP BY expected.column_name
ORDER BY expected.column_name;

SELECT COUNT(*) AS notification_column_present
FROM information_schema.columns
WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_document_requests' AND column_name = 'notification_sent_at';

SELECT COUNT(*) AS migration_028_already_registered
FROM `u891593158_doc`.`schema_migrations`
WHERE name = '028_operational_document_center.sql';
