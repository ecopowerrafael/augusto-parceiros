-- Atualização da Migration 024
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Doc Motor: separa saldos e extratos por ambiente financeiro.
-- Importação manual pelo phpMyAdmin. Não executar no startup.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`partner_wallet_balances` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  partner_company_id CHAR(36) NOT NULL,
  financial_environment VARCHAR(16) NOT NULL DEFAULT 'TEST',
  available_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  reserved_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_partner_wallet_balance_environment (partner_company_id, financial_environment),
  CONSTRAINT fk_partner_wallet_balance_company FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`partner_wallet_balances` (id, partner_company_id, financial_environment, available_cents, reserved_cents)
SELECT id, partner_company_id, 'TEST', available_cents, reserved_cents FROM `u891593158_doc`.`partner_wallets`
ON DUPLICATE KEY UPDATE partner_company_id = VALUES(partner_company_id);

ALTER TABLE `u891593158_doc`.`wallet_ledger` ADD COLUMN IF NOT EXISTS financial_environment VARCHAR(16) NOT NULL DEFAULT 'TEST';
ALTER TABLE `u891593158_doc`.`withdrawal_requests` ADD COLUMN IF NOT EXISTS financial_environment VARCHAR(16) NOT NULL DEFAULT 'TEST';

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '024_partner_wallet_environments.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '024_partner_wallet_environments.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'partner_wallet_balances') = 1
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name IN ('wallet_ledger', 'withdrawal_requests') AND column_name = 'financial_environment') = 2;
