-- Atualização da Migration 017
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Doc Motor Fase 7: pedidos, pagamentos e eventos financeiros.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

ALTER TABLE `u891593158_doc`.`application_settings`
  ADD COLUMN IF NOT EXISTS mercado_pago_enabled TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS mercado_pago_environment VARCHAR(16) NOT NULL DEFAULT 'TEST',
  ADD COLUMN IF NOT EXISTS mercado_pago_public_key_test VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS mercado_pago_public_key_production VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS mercado_pago_methods_json JSON NULL;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`order_sequences` (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  next_number BIGINT UNSIGNED NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`order_sequences` (id, next_number) VALUES (1, 1)
ON DUPLICATE KEY UPDATE id = id;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_orders` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  commercial_number VARCHAR(32) NOT NULL,
  budget_id CHAR(36) NOT NULL,
  client_user_id CHAR(36) NULL,
  partner_company_id CHAR(36) NULL,
  partner_user_id CHAR(36) NULL,
  service_code VARCHAR(60) NOT NULL,
  service_name VARCHAR(180) NOT NULL,
  vehicle_plate VARCHAR(16) NULL,
  technical_snapshot JSON NOT NULL,
  pricing_snapshot JSON NOT NULL,
  commission_snapshot JSON NULL,
  total_cents BIGINT NOT NULL,
  operational_status VARCHAR(32) NOT NULL DEFAULT 'AWAITING_PAYMENT',
  financial_status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  terms_version VARCHAR(40) NOT NULL DEFAULT '2026-11-30',
  accepted_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_service_orders_number (commercial_number),
  UNIQUE KEY uq_service_orders_budget (budget_id),
  KEY idx_service_orders_client_created (client_user_id, created_at),
  KEY idx_service_orders_partner_created (partner_company_id, created_at),
  KEY idx_service_orders_status (financial_status, operational_status),
  CONSTRAINT fk_service_orders_budget FOREIGN KEY (budget_id) REFERENCES `u891593158_doc`.`budgets`(id),
  CONSTRAINT fk_service_orders_client FOREIGN KEY (client_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_service_orders_partner_company FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE SET NULL,
  CONSTRAINT fk_service_orders_partner_user FOREIGN KEY (partner_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`order_events` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  actor_user_id CHAR(36) NULL,
  metadata JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_order_events_order_created (order_id, created_at),
  CONSTRAINT fk_order_events_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_events_actor FOREIGN KEY (actor_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`order_payments` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  provider VARCHAR(32) NOT NULL DEFAULT 'MERCADO_PAGO',
  environment VARCHAR(16) NOT NULL DEFAULT 'TEST',
  method VARCHAR(20) NOT NULL,
  idempotency_key VARCHAR(180) NOT NULL,
  external_order_id VARCHAR(120) NULL,
  external_payment_id VARCHAR(120) NULL,
  amount_cents BIGINT NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'BRL',
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  status_detail VARCHAR(80) NULL,
  pix_qr_code TEXT NULL,
  pix_qr_code_base64 MEDIUMTEXT NULL,
  expires_at DATETIME NULL,
  provider_snapshot JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_order_payments_idempotency (provider, environment, idempotency_key),
  KEY idx_order_payments_order_created (order_id, created_at),
  KEY idx_order_payments_external (provider, external_order_id, external_payment_id),
  CONSTRAINT fk_order_payments_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`payment_events` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  provider VARCHAR(32) NOT NULL DEFAULT 'MERCADO_PAGO',
  environment VARCHAR(16) NOT NULL DEFAULT 'TEST',
  external_event_id VARCHAR(180) NOT NULL,
  external_order_id VARCHAR(120) NULL,
  order_id CHAR(36) NULL,
  event_type VARCHAR(64) NOT NULL,
  status VARCHAR(32) NULL,
  status_detail VARCHAR(80) NULL,
  payload_snapshot JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_payment_events_external (provider, environment, external_event_id),
  KEY idx_payment_events_order_created (order_id, created_at),
  CONSTRAINT fk_payment_events_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '017_orders_payments.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '017_orders_payments.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('order_sequences', 'service_orders', 'order_events', 'order_payments', 'payment_events')) = 5
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings' AND column_name IN ('mercado_pago_enabled', 'mercado_pago_environment', 'mercado_pago_public_key_test', 'mercado_pago_public_key_production', 'mercado_pago_methods_json')) = 5;
