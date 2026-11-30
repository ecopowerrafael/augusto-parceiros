USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT table_name, table_type FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('service_orders', 'service_order_documents', 'service_order_document_events');
SELECT COUNT(*) AS documents_snapshot_present FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_orders' AND column_name = 'documents_snapshot';
SELECT COUNT(*) AS migration_019_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '019_operational_documents.sql';
SELECT COUNT(*) AS order_documents_foreign_keys FROM information_schema.referential_constraints WHERE constraint_schema = 'u891593158_doc' AND table_name = 'service_order_documents';
