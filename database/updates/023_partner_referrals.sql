-- Atualização da Migration 023
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Doc Motor Fase 0.10.4-C: códigos e atribuições de indicação.
-- Importação manual pelo phpMyAdmin. Não executar no startup.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`partner_referrals` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  partner_company_id CHAR(36) NOT NULL,
  referral_code VARCHAR(16) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  disabled_at DATETIME NULL,
  UNIQUE KEY uq_partner_referral_company (partner_company_id),
  UNIQUE KEY uq_partner_referral_code (referral_code),
  CONSTRAINT fk_partner_referral_company FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`referral_attributions` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  visitor_hash CHAR(64) NOT NULL,
  client_user_id CHAR(36) NULL,
  partner_company_id CHAR(36) NOT NULL,
  referral_code VARCHAR(16) NOT NULL,
  first_indication_at DATETIME NOT NULL,
  last_indication_at DATETIME NOT NULL,
  protected_until DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_referral_attribution_visitor (visitor_hash),
  KEY idx_referral_attribution_client (client_user_id, protected_until),
  KEY idx_referral_attribution_partner (partner_company_id, last_indication_at),
  CONSTRAINT fk_referral_attribution_client FOREIGN KEY (client_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_referral_attribution_partner FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`referral_events` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  visitor_hash CHAR(64) NOT NULL,
  client_user_id CHAR(36) NULL,
  partner_company_id CHAR(36) NULL,
  referral_code VARCHAR(16) NULL,
  event_type VARCHAR(32) NOT NULL,
  accepted TINYINT(1) NOT NULL DEFAULT 0,
  protected_until DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_referral_events_partner_created (partner_company_id, created_at),
  KEY idx_referral_events_visitor_created (visitor_hash, created_at),
  CONSTRAINT fk_referral_event_client FOREIGN KEY (client_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_referral_event_partner FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '023_partner_referrals.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '023_partner_referrals.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('partner_referrals', 'referral_attributions', 'referral_events')) = 3;
