USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT table_name, table_type FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('schema_migrations', 'service_orders', 'service_order_documents', 'service_order_document_events');
SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_orders' AND column_name = 'documents_snapshot';
SELECT name AS migration_name FROM `u891593158_doc`.`schema_migrations` WHERE name = '019_operational_documents.sql';
