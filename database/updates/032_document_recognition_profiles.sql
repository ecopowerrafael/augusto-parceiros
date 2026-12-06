USE `u891593158_doc`;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`document_recognition_profiles` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  profile_key VARCHAR(80) NOT NULL,
  name VARCHAR(180) NOT NULL,
  description VARCHAR(500) NULL,
  document_type VARCHAR(40) NOT NULL,
  version_no INT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
  compatibility_json JSON NOT NULL,
  regions_json JSON NOT NULL,
  strategy_json JSON NOT NULL,
  technical_params_json JSON NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  published_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_document_recognition_profile_version (profile_key, version_no),
  KEY idx_document_recognition_profile_status (document_type, status),
  CONSTRAINT fk_document_recognition_profile_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_document_recognition_profile_updated_by FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '032_document_recognition_profiles.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '032_document_recognition_profiles.sql');
