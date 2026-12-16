-- Atualização da Migration 044
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Migration 044: configuração persistente do tutorial de procuração eletrônica da transferência.
-- Não substitui o sistema de procurações dos demais serviços.
CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`vehicle_transfer_settings` (
  id CHAR(36) NOT NULL,
  service_code VARCHAR(80) NOT NULL,
  procurator_id CHAR(36) NULL,
  procurator_name VARCHAR(180) NULL,
  procurator_document VARCHAR(32) NULL,
  official_link VARCHAR(1000) NULL,
  validity VARCHAR(180) NULL,
  powers TEXT NULL,
  instructions TEXT NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vehicle_transfer_settings_service (service_code),
  KEY idx_vehicle_transfer_settings_procurator (procurator_id),
  CONSTRAINT fk_vehicle_transfer_settings_procurator FOREIGN KEY (procurator_id) REFERENCES `u891593158_despachante`.`document_representatives`(id) ON DELETE SET NULL,
  CONSTRAINT fk_vehicle_transfer_settings_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_vehicle_transfer_settings_updated_by FOREIGN KEY (updated_by) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`vehicle_transfer_tutorial_steps` (
  id CHAR(36) NOT NULL,
  settings_id CHAR(36) NOT NULL,
  storage_key VARCHAR(255) NOT NULL,
  mime_type VARCHAR(32) NOT NULL,
  width INT UNSIGNED NOT NULL,
  height INT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  description VARCHAR(1000) NULL,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  created_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vehicle_transfer_tutorial_storage (storage_key),
  KEY idx_vehicle_transfer_tutorial_order (settings_id, sort_order, created_at),
  CONSTRAINT fk_vehicle_transfer_tutorial_settings FOREIGN KEY (settings_id) REFERENCES `u891593158_despachante`.`vehicle_transfer_settings`(id) ON DELETE CASCADE,
  CONSTRAINT fk_vehicle_transfer_tutorial_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_despachante`.`schema_migrations` (name)
SELECT '044_vehicle_transfer_poa.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_despachante`.`schema_migrations` WHERE name = '044_vehicle_transfer_poa.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name IN ('vehicle_transfer_settings', 'vehicle_transfer_tutorial_steps') AND engine = 'InnoDB') = 2
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_despachante' AND table_name = 'vehicle_transfer_settings' AND column_name IN ('id','service_code','procurator_id','procurator_name','procurator_document','official_link','validity','powers','instructions','created_by','updated_by','created_at','updated_at')) = 13
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_despachante' AND table_name = 'vehicle_transfer_tutorial_steps' AND column_name IN ('id','settings_id','storage_key','mime_type','width','height','title','description','sort_order','created_by','created_at','updated_at')) = 12
  AND (SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'vehicle_transfer_settings' AND constraint_type = 'FOREIGN KEY') = 3
  AND (SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'vehicle_transfer_tutorial_steps' AND constraint_type = 'FOREIGN KEY') = 2;
