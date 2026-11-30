-- Fase 0.10.0: carteira, ledger imutável e solicitações de saque manuais.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

CREATE TABLE IF NOT EXISTS partner_wallets (
  id CHAR(36) NOT NULL PRIMARY KEY,
  partner_company_id CHAR(36) NOT NULL,
  available_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  reserved_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_partner_wallet_company (partner_company_id),
  CONSTRAINT fk_partner_wallet_company FOREIGN KEY (partner_company_id) REFERENCES partner_companies(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS wallet_ledger (
  id CHAR(36) NOT NULL PRIMARY KEY,
  partner_company_id CHAR(36) NOT NULL,
  order_id CHAR(36) NULL,
  entry_type VARCHAR(40) NOT NULL,
  amount_cents BIGINT NOT NULL,
  idempotency_key VARCHAR(180) NOT NULL,
  description VARCHAR(255) NOT NULL,
  created_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_wallet_ledger_idempotency (idempotency_key),
  KEY idx_wallet_ledger_company_created (partner_company_id, created_at),
  CONSTRAINT fk_wallet_ledger_company FOREIGN KEY (partner_company_id) REFERENCES partner_companies(id) ON DELETE RESTRICT,
  CONSTRAINT fk_wallet_ledger_order FOREIGN KEY (order_id) REFERENCES service_orders(id) ON DELETE SET NULL,
  CONSTRAINT fk_wallet_ledger_actor FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS withdrawal_requests (
  id CHAR(36) NOT NULL PRIMARY KEY,
  partner_company_id CHAR(36) NOT NULL,
  amount_cents BIGINT UNSIGNED NOT NULL,
  pix_key VARCHAR(180) NOT NULL,
  beneficiary_name VARCHAR(180) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'REQUESTED',
  reviewed_by CHAR(36) NULL,
  reviewed_at DATETIME NULL,
  paid_at DATETIME NULL,
  proof_storage_key VARCHAR(255) NULL,
  rejection_reason VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_withdrawal_company_status (partner_company_id, status),
  CONSTRAINT fk_withdrawal_company FOREIGN KEY (partner_company_id) REFERENCES partner_companies(id) ON DELETE RESTRICT,
  CONSTRAINT fk_withdrawal_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO schema_migrations (name)
SELECT '020_partner_wallet.sql'
WHERE NOT EXISTS (SELECT 1 FROM schema_migrations WHERE name = '020_partner_wallet.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('partner_wallets', 'wallet_ledger', 'withdrawal_requests')) = 3;
