-- Migration 029: versionamento administrativo de modelos documentais.
-- Não executar no startup; importação manual pelo phpMyAdmin.
USE `u891593158_doc`;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`document_templates` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  code VARCHAR(80) NOT NULL,
  name VARCHAR(180) NOT NULL,
  document_type VARCHAR(40) NOT NULL,
  service_codes_json JSON NOT NULL,
  uf_code CHAR(2) NULL,
  content_text MEDIUMTEXT NOT NULL,
  base_file_storage_key VARCHAR(255) NULL,
  variables_json JSON NOT NULL,
  required_fields_json JSON NOT NULL,
  version_no INT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
  created_by CHAR(36) NULL,
  published_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_document_template_version (code, version_no),
  KEY idx_document_templates_status (code, status),
  CONSTRAINT fk_document_template_creator FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`document_representatives` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  full_name VARCHAR(180) NOT NULL,
  cpf VARCHAR(14) NULL,
  rg VARCHAR(30) NULL,
  address VARCHAR(255) NULL,
  profession VARCHAR(120) NULL,
  marital_status VARCHAR(80) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_document_representative_creator FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`document_generation_records` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  template_id CHAR(36) NOT NULL,
  template_code VARCHAR(80) NOT NULL,
  template_version INT NOT NULL,
  values_json JSON NOT NULL,
  document_id CHAR(36) NOT NULL,
  file_sha256 CHAR(64) NOT NULL,
  created_by CHAR(36) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_document_generation_order (order_id, created_at),
  CONSTRAINT fk_document_generation_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_document_generation_template FOREIGN KEY (template_id) REFERENCES `u891593158_doc`.`document_templates`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_document_generation_document FOREIGN KEY (document_id) REFERENCES `u891593158_doc`.`service_order_documents`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_document_generation_creator FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '029_document_templates.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '029_document_templates.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('document_templates', 'document_representatives', 'document_generation_records')) = 3
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'document_generation_records' AND column_name IN ('order_id','template_id','template_version','values_json','document_id','file_sha256','created_by')) = 7;
