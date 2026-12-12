-- Atualização da Migration 039
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Migration 039 — atribuição direta de clientes a representantes.
CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`representative_client_referrals` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  representative_user_id CHAR(36) NOT NULL,
  client_user_id CHAR(36) NULL,
  visitor_hash CHAR(64) NULL,
  referral_code VARCHAR(32) NOT NULL,
  source VARCHAR(32) NOT NULL DEFAULT 'DIRECT_LINK',
  first_indication_at DATETIME NOT NULL,
  last_indication_at DATETIME NOT NULL,
  protected_until DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_rep_direct_client (client_user_id),
  UNIQUE KEY uq_rep_direct_visitor (visitor_hash),
  KEY idx_rep_direct_representative (representative_user_id, last_indication_at),
  KEY idx_rep_direct_code (referral_code),
  CONSTRAINT fk_rep_direct_representative FOREIGN KEY (representative_user_id) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_rep_direct_client FOREIGN KEY (client_user_id) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `u891593158_despachante`.`schema_migrations` (name)
SELECT '039_representative_direct_referrals.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_despachante`.`schema_migrations` WHERE name = '039_representative_direct_referrals.sql');
