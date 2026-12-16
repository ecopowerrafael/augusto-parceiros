-- Guia veicular 042_verify
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

SELECT IF((SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name='knowledge_versions' AND engine='InnoDB' AND table_collation='utf8mb4_unicode_ci')=1
AND (SELECT GROUP_CONCAT(CONCAT(column_name,':',data_type,':',is_nullable) ORDER BY ordinal_position) FROM information_schema.columns WHERE table_schema = 'u891593158_despachante' AND table_name='knowledge_versions')='entry_id:varchar:NO,revision:int:NO,operation:varchar:NO,body:longtext:NO,editor_id:char:NO,recorded_at:datetime:NO,views:bigint:NO,clicks:bigint:NO'
AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index) FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name='knowledge_versions' AND index_name='PRIMARY' AND non_unique=0)='entry_id,revision'
AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index) FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name='knowledge_versions' AND index_name='idx_knowledge_public')='operation,entry_id,revision'
AND (SELECT COUNT(*) FROM `u891593158_despachante`.`schema_migrations` WHERE name='042_knowledge.sql')=1,'MIGRATION_042_OK','CHECK_FAILED') AS result;
