-- Verificação da Migration 040
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

SELECT COUNT(*) AS migration_040_count FROM `u891593158_despachante`.`schema_migrations` WHERE name = '040_marketing_media.sql';
SELECT IF(COUNT(*) = 1, 'TABLE_OK', 'TABLE_MISSING') AS result FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media' AND engine = 'InnoDB' AND table_collation = 'utf8mb4_unicode_ci';
SELECT COUNT(*) AS marketing_media_columns FROM information_schema.columns WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media';
SELECT index_name, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS columns_in_index, non_unique FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media' GROUP BY index_name, non_unique;
SELECT COUNT(*) AS foreign_keys FROM information_schema.key_column_usage WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media' AND referenced_table_name IS NOT NULL;
SELECT IF((SELECT COUNT(*) FROM `u891593158_despachante`.`schema_migrations` WHERE name = '040_marketing_media.sql') = 1 AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media' AND engine = 'InnoDB' AND table_collation = 'utf8mb4_unicode_ci') = 1 AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media') = 21 AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media' AND index_name = 'idx_marketing_media_listing' AND non_unique = 1) = 'status,audience,sort_order,created_at' AND (SELECT COUNT(*) FROM information_schema.key_column_usage WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media' AND referenced_table_name IS NOT NULL) = 2, 'MIGRATION_040_OK', 'MIGRATION_040_REVIEW') AS result;
