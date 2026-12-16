-- Guia veicular 042
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`knowledge_versions` (
  entry_id VARCHAR(96) NOT NULL,
  revision INT UNSIGNED NOT NULL,
  operation VARCHAR(16) NOT NULL,
  body LONGTEXT NOT NULL,
  editor_id CHAR(36) NOT NULL,
  recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  views BIGINT UNSIGNED NOT NULL DEFAULT 0,
  clicks BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (entry_id, revision),
  KEY idx_knowledge_public (operation, entry_id, revision)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_despachante`.`schema_migrations` (name)
SELECT '042_knowledge.sql' WHERE (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name='knowledge_versions' AND engine='InnoDB' AND table_collation='utf8mb4_unicode_ci')=1
AND (SELECT GROUP_CONCAT(CONCAT(column_name,':',data_type,':',is_nullable) ORDER BY ordinal_position) FROM information_schema.columns WHERE table_schema = 'u891593158_despachante' AND table_name='knowledge_versions')='entry_id:varchar:NO,revision:int:NO,operation:varchar:NO,body:longtext:NO,editor_id:char:NO,recorded_at:datetime:NO,views:bigint:NO,clicks:bigint:NO'
AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index) FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name='knowledge_versions' AND index_name='PRIMARY' AND non_unique=0)='entry_id,revision'
AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index) FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name='knowledge_versions' AND index_name='idx_knowledge_public')='operation,entry_id,revision'
AND NOT EXISTS (SELECT 1 FROM `u891593158_despachante`.`schema_migrations` WHERE name='042_knowledge.sql');
