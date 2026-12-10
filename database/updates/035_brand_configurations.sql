-- Migration 035: identidade visual versionada e isolada por instalação.
-- Importação manual pelo proprietário; não executar pelo agente nem no startup.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`brand_configurations` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  version_no INT UNSIGNED NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
  config_json JSON NOT NULL,
  created_by CHAR(36) NULL,
  published_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  published_at DATETIME NULL,
  UNIQUE KEY uq_brand_config_version (version_no),
  KEY idx_brand_config_status (status, version_no),
  CONSTRAINT fk_brand_config_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_brand_config_published_by FOREIGN KEY (published_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '035_brand_configurations.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '035_brand_configurations.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations') = 1
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations') = 9
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND ((column_name = 'id' AND LOWER(column_type) = 'char(36)' AND is_nullable = 'NO' AND column_default IS NULL) OR (column_name = 'version_no' AND LOWER(column_type) LIKE 'int%unsigned' AND is_nullable = 'NO' AND column_default IS NULL) OR (column_name = 'status' AND LOWER(column_type) = 'varchar(16)' AND is_nullable = 'NO' AND REPLACE(REPLACE(REPLACE(UPPER(TRIM(COALESCE(column_default, ''))), CHAR(39), ''), CHAR(34), ''), CHAR(96), '') = 'DRAFT') OR (column_name = 'config_json' AND LOWER(column_type) IN ('json', 'longtext') AND is_nullable = 'NO' AND column_default IS NULL) OR (column_name IN ('created_by', 'published_by') AND LOWER(column_type) = 'char(36)' AND is_nullable = 'YES' AND (column_default IS NULL OR UPPER(TRIM(column_default)) = 'NULL')) OR (column_name = 'created_at' AND LOWER(column_type) = 'datetime' AND is_nullable = 'NO' AND REPLACE(REPLACE(REPLACE(REPLACE(UPPER(TRIM(COALESCE(column_default, ''))), CHAR(39), ''), CHAR(34), ''), CHAR(96), ''), '()', '') = 'CURRENT_TIMESTAMP') OR (column_name = 'updated_at' AND LOWER(column_type) = 'datetime' AND is_nullable = 'NO' AND REPLACE(REPLACE(REPLACE(REPLACE(UPPER(TRIM(COALESCE(column_default, ''))), CHAR(39), ''), CHAR(34), ''), CHAR(96), ''), '()', '') = 'CURRENT_TIMESTAMP' AND REPLACE(LOWER(COALESCE(extra, '')), '()', '') = 'on update current_timestamp') OR (column_name = 'published_at' AND LOWER(column_type) = 'datetime' AND is_nullable = 'YES' AND (column_default IS NULL OR UPPER(TRIM(column_default)) = 'NULL')))) = 9
  AND (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND index_name = 'PRIMARY') = 1
  AND (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND index_name = 'PRIMARY' AND non_unique = 0 AND seq_in_index = 1 AND column_name = 'id') = 1
  AND (SELECT COUNT(DISTINCT index_name) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND index_name IN ('uq_brand_config_version','idx_brand_config_status')) = 2
  AND (SELECT COUNT(*) FROM (SELECT index_name, MAX(non_unique) AS non_unique, GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') AS columns_list FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND index_name IN ('uq_brand_config_version','idx_brand_config_status') GROUP BY index_name) indexes WHERE (index_name = 'uq_brand_config_version' AND non_unique = 0 AND columns_list = 'version_no') OR (index_name = 'idx_brand_config_status' AND non_unique = 1 AND columns_list = 'status,version_no')) = 2
  AND (SELECT engine FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations') = 'InnoDB'
  AND (SELECT table_collation FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations') = 'utf8mb4_unicode_ci'
  AND (SELECT COUNT(*) FROM information_schema.key_column_usage k JOIN information_schema.referential_constraints r ON r.constraint_schema = k.constraint_schema AND r.constraint_name = k.constraint_name AND r.table_name = k.table_name WHERE k.constraint_schema = 'u891593158_doc' AND k.table_name = 'brand_configurations' AND ((k.constraint_name = 'fk_brand_config_created_by' AND k.column_name = 'created_by' AND k.referenced_table_name = 'users' AND k.referenced_column_name = 'id' AND r.delete_rule = 'SET NULL') OR (k.constraint_name = 'fk_brand_config_published_by' AND k.column_name = 'published_by' AND k.referenced_table_name = 'users' AND k.referenced_column_name = 'id' AND r.delete_rule = 'SET NULL'))) = 2;
