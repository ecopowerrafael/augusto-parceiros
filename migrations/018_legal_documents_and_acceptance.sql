-- Fase 0.10.0: versionamento jurídico e evidência do aceite contratual.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

CREATE TABLE IF NOT EXISTS legal_documents (
  id CHAR(36) NOT NULL PRIMARY KEY,
  document_type VARCHAR(32) NOT NULL,
  version VARCHAR(40) NOT NULL,
  title VARCHAR(180) NOT NULL,
  content LONGTEXT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
  published_at DATETIME NULL,
  created_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_legal_documents_type_version (document_type, version),
  KEY idx_legal_documents_publication (document_type, status, published_at),
  CONSTRAINT fk_legal_documents_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE service_orders
  ADD COLUMN IF NOT EXISTS terms_snapshot LONGTEXT NULL,
  ADD COLUMN IF NOT EXISTS privacy_version VARCHAR(40) NULL,
  ADD COLUMN IF NOT EXISTS privacy_snapshot LONGTEXT NULL;

INSERT INTO schema_migrations (name)
SELECT '018_legal_documents_and_acceptance.sql'
WHERE NOT EXISTS (SELECT 1 FROM schema_migrations WHERE name = '018_legal_documents_and_acceptance.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legal_documents') = 1
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'service_orders' AND column_name IN ('terms_snapshot', 'privacy_version', 'privacy_snapshot')) = 3;
