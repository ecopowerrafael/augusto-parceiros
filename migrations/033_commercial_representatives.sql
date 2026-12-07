-- Representantes comerciais, vínculos e comissões recorrentes.
-- Importação manual pelo phpMyAdmin. Não executar no startup.
USE `u891593158_doc`;

ALTER TABLE commission_settings ADD COLUMN IF NOT EXISTS representative_default_amount_cents BIGINT UNSIGNED NOT NULL DEFAULT 7500;
CREATE TABLE IF NOT EXISTS representative_profiles (
  user_id CHAR(36) NOT NULL PRIMARY KEY,
  cpf_cnpj VARCHAR(18) NULL,
  city VARCHAR(120) NULL,
  state CHAR(2) NULL,
  referral_code VARCHAR(32) NOT NULL,
  commission_amount_cents BIGINT NOT NULL DEFAULT 7500,
  commission_enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_representative_referral_code (referral_code),
  CONSTRAINT fk_representative_profile_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS representative_partner_links (
  id CHAR(36) NOT NULL PRIMARY KEY,
  representative_user_id CHAR(36) NOT NULL,
  partner_company_id CHAR(36) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
  source VARCHAR(32) NOT NULL DEFAULT 'ADMIN',
  assigned_by CHAR(36) NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at DATETIME NULL,
  active_partner_company_id VARCHAR(36) AS (CASE WHEN status = 'ACTIVE' THEN RTRIM(partner_company_id) ELSE NULL END) PERSISTENT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_representative_link_rep_status (representative_user_id, status),
  KEY idx_representative_link_partner_status (partner_company_id, status),
  UNIQUE KEY uq_representative_active_partner (active_partner_company_id),
  CONSTRAINT fk_representative_link_user FOREIGN KEY (representative_user_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_representative_link_partner FOREIGN KEY (partner_company_id) REFERENCES partner_companies(id) ON DELETE RESTRICT,
  CONSTRAINT fk_representative_link_actor FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE representative_partner_links ADD COLUMN IF NOT EXISTS active_partner_company_id VARCHAR(36) AS (CASE WHEN status = 'ACTIVE' THEN RTRIM(partner_company_id) ELSE NULL END) PERSISTENT;
ALTER TABLE representative_partner_links ADD UNIQUE INDEX IF NOT EXISTS uq_representative_active_partner (active_partner_company_id);

CREATE TABLE IF NOT EXISTS representative_service_commissions (
  representative_user_id CHAR(36) NOT NULL,
  service_code VARCHAR(80) NOT NULL,
  amount_cents BIGINT NOT NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  updated_by CHAR(36) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (representative_user_id, service_code),
  CONSTRAINT fk_representative_service_user FOREIGN KEY (representative_user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_representative_service_actor FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE wallet_ledger ADD COLUMN IF NOT EXISTS beneficiary_user_id CHAR(36) NULL;
ALTER TABLE wallet_ledger MODIFY partner_company_id CHAR(36) NULL;
ALTER TABLE wallet_ledger ADD INDEX IF NOT EXISTS idx_wallet_ledger_beneficiary_created (beneficiary_user_id, created_at);
SET @fk_033_ledger = (SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema = 'u891593158_doc' AND table_name = 'wallet_ledger' AND constraint_name = 'fk_wallet_ledger_beneficiary');
SET @ddl_033_ledger = IF(@fk_033_ledger = 0, 'ALTER TABLE `u891593158_doc`.`wallet_ledger` ADD CONSTRAINT `fk_wallet_ledger_beneficiary` FOREIGN KEY (`beneficiary_user_id`) REFERENCES `u891593158_doc`.`users`(`id`) ON DELETE SET NULL', 'SELECT 1');
PREPARE stmt_033_ledger FROM @ddl_033_ledger; EXECUTE stmt_033_ledger; DEALLOCATE PREPARE stmt_033_ledger;

ALTER TABLE partner_wallet_balances ADD COLUMN IF NOT EXISTS beneficiary_user_id CHAR(36) NULL;
ALTER TABLE partner_wallet_balances MODIFY partner_company_id CHAR(36) NULL;
ALTER TABLE partner_wallet_balances ADD INDEX IF NOT EXISTS idx_wallet_balance_beneficiary_environment (beneficiary_user_id, financial_environment);
ALTER TABLE partner_wallet_balances ADD UNIQUE INDEX IF NOT EXISTS uq_wallet_balance_beneficiary_environment (beneficiary_user_id, financial_environment);
SET @fk_033_balance = (SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema = 'u891593158_doc' AND table_name = 'partner_wallet_balances' AND constraint_name = 'fk_wallet_balance_beneficiary');
SET @ddl_033_balance = IF(@fk_033_balance = 0, 'ALTER TABLE `u891593158_doc`.`partner_wallet_balances` ADD CONSTRAINT `fk_wallet_balance_beneficiary` FOREIGN KEY (`beneficiary_user_id`) REFERENCES `u891593158_doc`.`users`(`id`) ON DELETE SET NULL', 'SELECT 1');
PREPARE stmt_033_balance FROM @ddl_033_balance; EXECUTE stmt_033_balance; DEALLOCATE PREPARE stmt_033_balance;

ALTER TABLE withdrawal_requests ADD COLUMN IF NOT EXISTS beneficiary_user_id CHAR(36) NULL;
ALTER TABLE withdrawal_requests MODIFY partner_company_id CHAR(36) NULL;
ALTER TABLE withdrawal_requests ADD INDEX IF NOT EXISTS idx_withdrawal_beneficiary_status (beneficiary_user_id, status);
SET @fk_033_withdrawal = (SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema = 'u891593158_doc' AND table_name = 'withdrawal_requests' AND constraint_name = 'fk_withdrawal_beneficiary');
SET @ddl_033_withdrawal = IF(@fk_033_withdrawal = 0, 'ALTER TABLE `u891593158_doc`.`withdrawal_requests` ADD CONSTRAINT `fk_withdrawal_beneficiary` FOREIGN KEY (`beneficiary_user_id`) REFERENCES `u891593158_doc`.`users`(`id`) ON DELETE SET NULL', 'SELECT 1');
PREPARE stmt_033_withdrawal FROM @ddl_033_withdrawal; EXECUTE stmt_033_withdrawal; DEALLOCATE PREPARE stmt_033_withdrawal;

INSERT INTO schema_migrations (name)
SELECT '033_commercial_representatives.sql'
WHERE NOT EXISTS (SELECT 1 FROM schema_migrations WHERE name = '033_commercial_representatives.sql');
