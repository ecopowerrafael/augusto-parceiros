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
  (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_document_requests' AND index_name = 'uq_document_request_idempotency') AS idempotency_index_present;

SELECT expected.structure_name, CASE WHEN actual.structure_name IS NULL THEN 'MISSING' ELSE 'PRESENT' END AS status
FROM (
  SELECT 'service_order_document_requests' AS structure_name, 'TABLE' AS structure_type UNION ALL
  SELECT 'service_order_operational_data', 'TABLE' UNION ALL
  SELECT 'users', 'TABLE' UNION ALL
  SELECT 'direction', 'COLUMN' UNION ALL SELECT 'purpose', 'COLUMN' UNION ALL SELECT 'description', 'COLUMN'
  UNION ALL SELECT 'request_id', 'COLUMN' UNION ALL SELECT 'parent_document_id', 'COLUMN' UNION ALL SELECT 'recipient_user_id', 'COLUMN'
  UNION ALL SELECT 'requires_signature', 'COLUMN' UNION ALL SELECT 'notification_sent_at', 'COLUMN'
  UNION ALL SELECT 'uq_document_request_idempotency', 'INDEX' UNION ALL SELECT 'idx_document_requests_recipient_status', 'INDEX'
) expected
LEFT JOIN (
  SELECT table_name AS structure_name, 'TABLE' AS structure_type
  FROM information_schema.tables WHERE table_schema = 'u891593158_doc'
  UNION ALL
  SELECT column_name, 'COLUMN' FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name IN ('service_order_documents','service_order_document_requests')
  UNION ALL
  SELECT index_name, 'INDEX' FROM information_schema.statistics WHERE table_schema = 'u891593158_doc'
) actual ON actual.structure_name = expected.structure_name AND actual.structure_type = expected.structure_type
ORDER BY expected.structure_type, expected.structure_name;

SELECT status, COUNT(*) AS request_count
FROM `u891593158_doc`.`service_order_document_requests`
GROUP BY status
ORDER BY status;

SELECT direction, purpose, COUNT(*) AS document_count
FROM `u891593158_doc`.`service_order_documents`
GROUP BY direction, purpose
ORDER BY direction, purpose;
