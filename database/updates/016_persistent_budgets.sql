-- Atualização da Migration 016
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Doc Motor Fase 6.2: orçamentos persistentes.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

ALTER TABLE `u891593158_doc`.`application_settings`
  ADD COLUMN IF NOT EXISTS budget_validity_days INT UNSIGNED NOT NULL DEFAULT 7,
  ADD COLUMN IF NOT EXISTS public_budget_enabled TINYINT(1) NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`budget_sequences` (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  next_number BIGINT UNSIGNED NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`budget_sequences` (id, next_number)
VALUES (1, 1)
ON DUPLICATE KEY UPDATE id = id;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`budgets` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  commercial_number VARCHAR(32) NOT NULL,
  public_token_hash CHAR(64) NOT NULL,
  service_id CHAR(36) NOT NULL,
  service_version_id CHAR(36) NOT NULL,
  service_code VARCHAR(60) NOT NULL,
  service_name VARCHAR(180) NOT NULL,
  source VARCHAR(24) NOT NULL DEFAULT 'PUBLIC',
  client_user_id CHAR(36) NULL,
  partner_company_id CHAR(36) NULL,
  partner_user_id CHAR(36) NULL,
  issued_at DATETIME NOT NULL,
  valid_until DATETIME NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'AVAILABLE',
  technical_status VARCHAR(40) NOT NULL,
  vehicle_plate VARCHAR(16) NULL,
  input_snapshot JSON NOT NULL,
  result_snapshot JSON NOT NULL,
  pricing_snapshot JSON NOT NULL,
  commission_snapshot JSON NULL,
  documents_snapshot JSON NULL,
  observations TEXT NULL,
  total_cents BIGINT NULL,
  rules_version VARCHAR(80) NULL,
  revised_from_id CHAR(36) NULL,
  cancelled_at DATETIME NULL,
  accepted_at DATETIME NULL,
  converted_at DATETIME NULL,
  revoked_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_budgets_commercial_number (commercial_number),
  UNIQUE KEY uq_budgets_public_token_hash (public_token_hash),
  KEY idx_budgets_status_valid_until (status, valid_until),
  KEY idx_budgets_client_created (client_user_id, created_at),
  KEY idx_budgets_partner_company_created (partner_company_id, created_at),
  KEY idx_budgets_partner_user_created (partner_user_id, created_at),
  KEY idx_budgets_service_created (service_code, created_at),
  CONSTRAINT fk_budgets_service FOREIGN KEY (service_id) REFERENCES `u891593158_doc`.`services`(id),
  CONSTRAINT fk_budgets_service_version FOREIGN KEY (service_version_id) REFERENCES `u891593158_doc`.`service_versions`(id),
  CONSTRAINT fk_budgets_client_user FOREIGN KEY (client_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_budgets_partner_company FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE SET NULL,
  CONSTRAINT fk_budgets_partner_user FOREIGN KEY (partner_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_budgets_revised_from FOREIGN KEY (revised_from_id) REFERENCES `u891593158_doc`.`budgets`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`budget_public_tokens` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  budget_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at DATETIME NULL,
  UNIQUE KEY uq_budget_public_tokens_hash (token_hash),
  KEY idx_budget_public_tokens_budget (budget_id, revoked_at, created_at),
  CONSTRAINT fk_budget_public_tokens_budget FOREIGN KEY (budget_id) REFERENCES `u891593158_doc`.`budgets`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '016_persistent_budgets.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '016_persistent_budgets.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('budget_sequences', 'budgets', 'budget_public_tokens')) = 3
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings' AND column_name IN ('budget_validity_days', 'public_budget_enabled')) = 2;
