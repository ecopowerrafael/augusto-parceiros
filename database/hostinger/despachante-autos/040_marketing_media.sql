-- Atualização da Migration 040
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Migration 040 — catálogo privado de mídias de divulgação.
CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`marketing_media` (
  id CHAR(36) NOT NULL PRIMARY KEY, title VARCHAR(180) NOT NULL, description VARCHAR(1000) NOT NULL DEFAULT '', category VARCHAR(80) NOT NULL DEFAULT 'GERAL', format VARCHAR(40) NOT NULL DEFAULT 'ARTE',
  audience ENUM('PARTNERS','REPRESENTATIVES','BOTH') NOT NULL DEFAULT 'BOTH', include_qr TINYINT(1) NOT NULL DEFAULT 0, qr_destination ENUM('GENERAL','CLIENT','PARTNER') NOT NULL DEFAULT 'GENERAL',
  original_path VARCHAR(500) NOT NULL, thumbnail_path VARCHAR(500) NOT NULL, mime_type VARCHAR(40) NOT NULL, width INT UNSIGNED NOT NULL, height INT UNSIGNED NOT NULL, qr_code JSON NULL,
  status ENUM('DRAFT','PUBLISHED','INACTIVE') NOT NULL DEFAULT 'DRAFT', sort_order INT UNSIGNED NOT NULL DEFAULT 0, created_by CHAR(36) NULL, published_by CHAR(36) NULL, published_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_marketing_media_listing (status, audience, sort_order, created_at),
  CONSTRAINT fk_marketing_media_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_marketing_media_published_by FOREIGN KEY (published_by) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `u891593158_despachante`.`schema_migrations` (name)
SELECT '040_marketing_media.sql' WHERE NOT EXISTS (SELECT 1 FROM `u891593158_despachante`.`schema_migrations` WHERE name = '040_marketing_media.sql')
  AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media' AND engine = 'InnoDB' AND table_collation = 'utf8mb4_unicode_ci');
