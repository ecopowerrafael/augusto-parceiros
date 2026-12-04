-- Verificação da Migration 028 — somente leitura.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT VERSION() AS mysql_version;

SELECT COUNT(*) AS migration_028_count
FROM `u891593158_doc`.`schema_migrations`
WHERE name = '028_operational_document_center.sql';

SELECT
  (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('service_order_document_requests', 'service_order_operational_data')) AS new_tables_present,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_documents' AND column_name IN ('direction', 'purpose', 'description', 'request_id', 'parent_document_id', 'recipient_user_id', 'requires_signature')) AS document_columns_present,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_document_requests' AND column_name = 'notification_sent_at') AS notification_column_present,
  (SELECT COUNT(DISTINCT index_name) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_document_requests' AND index_name = 'uq_document_request_idempotency') AS idempotency_index_present;

SELECT expected.table_name, CASE WHEN actual.table_name IS NULL THEN 'MISSING' ELSE 'PRESENT' END AS status
FROM (SELECT 'service_order_document_requests' AS table_name UNION ALL SELECT 'service_order_operational_data' UNION ALL SELECT 'users') expected
LEFT JOIN information_schema.tables actual ON actual.table_schema = 'u891593158_doc' AND actual.table_name = expected.table_name;

SELECT expected.table_name, expected.column_name, CASE WHEN actual.column_name IS NULL THEN 'MISSING' ELSE 'PRESENT' END AS status
FROM (
  SELECT 'service_order_documents' AS table_name, 'direction' AS column_name UNION ALL SELECT 'service_order_documents', 'purpose' UNION ALL SELECT 'service_order_documents', 'description'
  UNION ALL SELECT 'service_order_documents', 'request_id' UNION ALL SELECT 'service_order_documents', 'parent_document_id' UNION ALL SELECT 'service_order_documents', 'recipient_user_id' UNION ALL SELECT 'service_order_documents', 'requires_signature'
  UNION ALL SELECT 'service_order_document_requests', 'notification_sent_at'
) expected
LEFT JOIN information_schema.columns actual ON actual.table_schema = 'u891593158_doc' AND actual.table_name = expected.table_name AND actual.column_name = expected.column_name;

SELECT expected.table_name, expected.index_name, CASE WHEN actual.index_name IS NULL THEN 'MISSING' ELSE 'PRESENT' END AS status
FROM (
  SELECT 'service_order_document_requests' AS table_name, 'uq_document_request_idempotency' AS index_name UNION ALL
  SELECT 'service_order_document_requests', 'idx_document_requests_recipient_status' UNION ALL
  SELECT 'service_order_documents', 'idx_order_documents_request' UNION ALL
  SELECT 'service_order_documents', 'idx_order_documents_recipient'
) expected
LEFT JOIN (SELECT DISTINCT table_name, index_name FROM information_schema.statistics WHERE table_schema = 'u891593158_doc') actual
  ON actual.table_name = expected.table_name AND actual.index_name = expected.index_name;

SELECT expected.table_name, expected.constraint_name, CASE WHEN actual.constraint_name IS NULL THEN 'MISSING' ELSE 'PRESENT' END AS status
FROM (
  SELECT 'service_order_document_requests' AS table_name, 'fk_document_request_order' AS constraint_name UNION ALL
  SELECT 'service_order_document_requests', 'fk_document_request_requester' UNION ALL
  SELECT 'service_order_document_requests', 'fk_document_request_recipient' UNION ALL
  SELECT 'service_order_operational_data', 'fk_operational_data_order' UNION ALL
  SELECT 'service_order_operational_data', 'fk_operational_data_editor'
) expected
LEFT JOIN information_schema.table_constraints actual ON actual.constraint_schema = 'u891593158_doc' AND actual.table_name = expected.table_name AND actual.constraint_name = expected.constraint_name;

SELECT status, COUNT(*) AS request_count
FROM `u891593158_doc`.`service_order_document_requests`
GROUP BY status
ORDER BY status;

SELECT direction, purpose, COUNT(*) AS document_count
FROM `u891593158_doc`.`service_order_documents`
GROUP BY direction, purpose
ORDER BY direction, purpose;
