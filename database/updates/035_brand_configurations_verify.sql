-- Verify da Migration 035. Somente leitura.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS migration_035_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '035_brand_configurations.sql';
SELECT IF(COUNT(*) = 1, 'PRESENT', 'MISSING') AS brand_config_table_state FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations';
SELECT COUNT(*) AS expected_columns FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND column_name IN ('id','version_no','status','config_json','created_by','published_by','created_at','updated_at','published_at');
SELECT index_name, non_unique, GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') AS index_columns FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND index_name IN ('uq_brand_config_version','idx_brand_config_status') GROUP BY index_name, non_unique;
SELECT COUNT(*) AS foreign_keys FROM information_schema.key_column_usage WHERE constraint_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND constraint_name IN ('fk_brand_config_created_by','fk_brand_config_published_by');
SELECT status, COUNT(*) AS versions FROM `u891593158_doc`.`brand_configurations` GROUP BY status;
SELECT IF(COUNT(*) <= 1, 'NO_DUPLICATE_PUBLISHED', 'DUPLICATE_PUBLISHED') AS published_state FROM `u891593158_doc`.`brand_configurations` WHERE status = 'PUBLISHED';
