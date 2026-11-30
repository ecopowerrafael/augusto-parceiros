-- Fase 0.10.0: documentos privados, checklist do pedido e estados operacionais.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

ALTER TABLE service_orders ADD COLUMN IF NOT EXISTS documents_snapshot JSON NULL;

CREATE TABLE IF NOT EXISTS service_order_documents (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  document_code VARCHAR(80) NOT NULL,
  document_name VARCHAR(180) NOT NULL,
  content_type VARCHAR(80) NOT NULL,
  storage_key VARCHAR(255) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  sha256 CHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'RECEIVED',
  rejection_reason VARCHAR(500) NULL,
  uploaded_by CHAR(36) NOT NULL,
  reviewed_by CHAR(36) NULL,
  requested_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  due_at DATETIME NULL,
  uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_order_documents_order_status (order_id, status),
  KEY idx_order_documents_due (due_at, status),
  CONSTRAINT fk_order_documents_order FOREIGN KEY (order_id) REFERENCES service_orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_documents_uploader FOREIGN KEY (uploaded_by) REFERENCES users(id),
  CONSTRAINT fk_order_documents_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS service_order_document_events (
  id CHAR(36) NOT NULL PRIMARY KEY,
  document_id CHAR(36) NOT NULL,
  order_id CHAR(36) NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  actor_user_id CHAR(36) NULL,
  metadata JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_order_document_events_document_created (document_id, created_at),
  CONSTRAINT fk_order_document_events_document FOREIGN KEY (document_id) REFERENCES service_order_documents(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_document_events_order FOREIGN KEY (order_id) REFERENCES service_orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_document_events_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO schema_migrations (name)
SELECT '019_operational_documents.sql'
WHERE NOT EXISTS (SELECT 1 FROM schema_migrations WHERE name = '019_operational_documents.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('service_order_documents', 'service_order_document_events')) = 2
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'service_orders' AND column_name = 'documents_snapshot') = 1;
