-- Atualização da Migration 015
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Doc Motor Fase 4.2: credenciais de integrações criptografadas.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`integration_credentials` (
  integration_code VARCHAR(80) NOT NULL PRIMARY KEY,
  encrypted_secret TEXT NOT NULL,
  iv VARCHAR(32) NOT NULL,
  auth_tag VARCHAR(32) NOT NULL,
  encryption_version VARCHAR(32) NOT NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_integration_credentials_updated_by (updated_by),
  CONSTRAINT fk_integration_credentials_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_integration_credentials_updated_by FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '015_integration_credentials.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '015_integration_credentials.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'integration_credentials') = 1;
