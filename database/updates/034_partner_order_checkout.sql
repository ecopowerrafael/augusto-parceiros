-- Doc Motor 0.13.0: contratação pelo parceiro e pagamentos por link.
-- Importação manual pelo proprietário; não executar no startup.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

ALTER TABLE `u891593158_doc`.`service_orders`
  ADD COLUMN IF NOT EXISTS contracting_mode VARCHAR(40) NOT NULL DEFAULT 'CLIENT_CHECKOUT',
  ADD COLUMN IF NOT EXISTS customer_snapshot JSON NULL,
  ADD COLUMN IF NOT EXISTS financial_snapshot JSON NULL,
  ADD COLUMN IF NOT EXISTS partner_remuneration_status VARCHAR(32) NOT NULL DEFAULT 'NOT_APPLICABLE',
  ADD COLUMN IF NOT EXISTS representative_commission_status VARCHAR(32) NOT NULL DEFAULT 'NOT_APPLICABLE';

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`order_payment_links` (
  id CHAR(36) NOT NULL PRIMARY KEY, order_id CHAR(36) NOT NULL, token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL, revoked_at DATETIME NULL, created_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_order_payment_link_token (token_hash), KEY idx_order_payment_link_order (order_id, revoked_at, expires_at),
  CONSTRAINT fk_order_payment_link_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_payment_link_creator FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`order_external_settlements` (
  id CHAR(36) NOT NULL PRIMARY KEY, order_id CHAR(36) NOT NULL, partner_company_id CHAR(36) NULL,
  amount_cents BIGINT UNSIGNED NOT NULL, status VARCHAR(32) NOT NULL DEFAULT 'EXTERNAL_SETTLED',
  source VARCHAR(40) NOT NULL DEFAULT 'PARTNER_DECLARATION', declared_by CHAR(36) NULL,
  idempotency_key VARCHAR(180) NOT NULL, declared_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_order_external_settlement_order (order_id), UNIQUE KEY uq_order_external_settlement_idempotency (idempotency_key),
  KEY idx_order_external_settlement_partner (partner_company_id, declared_at),
  CONSTRAINT fk_order_external_settlement_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_external_settlement_partner FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE SET NULL,
  CONSTRAINT fk_order_external_settlement_declarer FOREIGN KEY (declared_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '034_partner_order_checkout.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '034_partner_order_checkout.sql')
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_orders' AND column_name IN ('contracting_mode', 'customer_snapshot', 'financial_snapshot', 'partner_remuneration_status', 'representative_commission_status')) = 5
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('order_payment_links', 'order_external_settlements')) = 2;
