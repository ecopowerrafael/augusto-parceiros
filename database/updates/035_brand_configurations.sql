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
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND column_name IN ('id','version_no','status','config_json','created_by','published_by','created_at','updated_at','published_at')) = 9
  AND (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND index_name IN ('uq_brand_config_version','idx_brand_config_status')) = 2
  AND (SELECT COUNT(*) FROM information_schema.key_column_usage WHERE constraint_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND constraint_name IN ('fk_brand_config_created_by','fk_brand_config_published_by')) = 2;
