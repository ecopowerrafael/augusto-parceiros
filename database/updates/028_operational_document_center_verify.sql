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

SELECT status, COUNT(*) AS request_count
FROM `u891593158_doc`.`service_order_document_requests`
GROUP BY status
ORDER BY status;

SELECT direction, purpose, COUNT(*) AS document_count
FROM `u891593158_doc`.`service_order_documents`
GROUP BY direction, purpose
ORDER BY direction, purpose;
