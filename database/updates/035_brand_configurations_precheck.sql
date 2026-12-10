-- Migration 035: precheck somente leitura para identidade de marca por instalação.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT VERSION() AS mysql_version;
SELECT 'application_settings' AS table_name, IF(COUNT(*) = 1, 'PRESENT', 'MISSING') AS table_state FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings'
UNION ALL SELECT 'users', IF(COUNT(*) = 1, 'PRESENT', 'MISSING') FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'users'
UNION ALL SELECT 'schema_migrations', IF(COUNT(*) = 1, 'PRESENT', 'MISSING') FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations'
UNION ALL SELECT 'brand_configurations', IF(COUNT(*) = 1, 'PRESENT', 'MISSING') FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations';
SELECT COUNT(*) AS migration_035_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '035_brand_configurations.sql';
SELECT column_name, column_type, is_nullable, column_default, extra FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' ORDER BY ordinal_position;
SELECT table_name, index_name, non_unique, GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') AS index_columns FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' GROUP BY table_name, index_name;
SELECT engine, table_collation FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations';
SELECT k.constraint_name, k.column_name, k.referenced_table_name, k.referenced_column_name, r.delete_rule FROM information_schema.key_column_usage k JOIN information_schema.referential_constraints r ON r.constraint_schema = k.constraint_schema AND r.constraint_name = k.constraint_name AND r.table_name = k.table_name WHERE k.constraint_schema = 'u891593158_doc' AND k.table_name = 'brand_configurations';
SELECT 'No data is changed by this precheck.' AS safety_note;
