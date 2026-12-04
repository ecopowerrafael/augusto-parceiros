-- Verify somente leitura da Migration 029.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS migration_029_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '029_document_templates.sql';
SELECT COUNT(*) AS document_templates_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'document_templates';
SELECT COUNT(*) AS required_columns_present FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'document_templates' AND column_name IN ('code','name','document_type','service_codes_json','content_text','variables_json','required_fields_json','version_no','status','created_by');
SELECT COUNT(*) AS duplicate_template_versions FROM (SELECT code, version_no FROM `u891593158_doc`.`document_templates` GROUP BY code, version_no HAVING COUNT(*) > 1) duplicates;
