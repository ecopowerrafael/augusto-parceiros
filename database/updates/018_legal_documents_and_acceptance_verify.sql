USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT table_name, table_type FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('legal_documents', 'service_orders');
SELECT COUNT(*) AS required_acceptance_columns FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_orders' AND column_name IN ('terms_snapshot', 'privacy_version', 'privacy_snapshot');
SELECT COUNT(*) AS migration_018_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '018_legal_documents_and_acceptance.sql';
