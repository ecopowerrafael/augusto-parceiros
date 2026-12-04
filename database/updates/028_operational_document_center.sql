-- Migration 028 — Central operacional de documentos
-- Importação manual pelo phpMyAdmin; não executar no startup.
USE `u891593158_doc`;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_order_document_requests` (
  id CHAR(36) NOT NULL,
  order_id CHAR(36) NOT NULL,
  document_code VARCHAR(80) NOT NULL,
  document_name VARCHAR(180) NOT NULL,
  description VARCHAR(1000) NULL,
  requirement_type VARCHAR(24) NOT NULL DEFAULT 'REQUIRED',
  purpose VARCHAR(32) NOT NULL DEFAULT 'FOR_REVIEW',
  requested_by CHAR(36) NULL,
  recipient_user_id CHAR(36) NULL,
  due_at DATETIME NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  requires_signature TINYINT(1) NOT NULL DEFAULT 0,
  return_document_id CHAR(36) NULL,
  idempotency_key VARCHAR(180) NULL,
  notification_sent_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_document_request_idempotency (order_id, idempotency_key),
  KEY idx_document_requests_order_status (order_id, status),
  KEY idx_document_requests_recipient_status (recipient_user_id, status),
  CONSTRAINT fk_document_request_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE,
  CONSTRAINT fk_document_request_requester FOREIGN KEY (requested_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_document_request_recipient FOREIGN KEY (recipient_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `u891593158_doc`.`service_order_documents`
  ADD COLUMN IF NOT EXISTS direction VARCHAR(24) NOT NULL DEFAULT 'CLIENT_TO_TEAM',
  ADD COLUMN IF NOT EXISTS purpose VARCHAR(32) NOT NULL DEFAULT 'FOR_REVIEW',
  ADD COLUMN IF NOT EXISTS description VARCHAR(1000) NULL,
  ADD COLUMN IF NOT EXISTS request_id CHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS parent_document_id CHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS recipient_user_id CHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS requires_signature TINYINT(1) NOT NULL DEFAULT 0,
  ADD INDEX IF NOT EXISTS idx_order_documents_request (request_id),
  ADD INDEX IF NOT EXISTS idx_order_documents_recipient (recipient_user_id, status);

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_order_operational_data` (
  id CHAR(36) NOT NULL,
  order_id CHAR(36) NOT NULL,
  data_json JSON NOT NULL,
  source_metadata_json JSON NULL,
  human_review_status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_operational_data_order (order_id),
  CONSTRAINT fk_operational_data_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE,
  CONSTRAINT fk_operational_data_editor FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '028_operational_document_center.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '028_operational_document_center.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('service_order_document_requests','service_order_documents','service_order_operational_data')) = 3
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_documents' AND column_name IN ('direction','purpose','description','request_id','parent_document_id','recipient_user_id','requires_signature')) = 7
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_document_requests' AND column_name = 'notification_sent_at') = 1
  AND (SELECT COUNT(DISTINCT index_name) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_document_requests' AND index_name = 'uq_document_request_idempotency') > 0
  AND (SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema = 'u891593158_doc' AND table_name = 'service_order_document_requests' AND constraint_name IN ('fk_document_request_order', 'fk_document_request_requester', 'fk_document_request_recipient')) = 3;
