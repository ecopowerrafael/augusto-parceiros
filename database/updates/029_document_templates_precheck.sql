-- Precheck somente leitura da Migration 029.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT table_name, table_type FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'document_templates';
SELECT table_name, table_type FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('document_representatives', 'document_generation_records');
SELECT column_name, column_type FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'document_templates' ORDER BY ordinal_position;
SELECT table_name, column_name, column_type FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name IN ('document_representatives', 'document_generation_records') ORDER BY table_name, ordinal_position;
SELECT COUNT(*) AS migration_029_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '029_document_templates.sql';
