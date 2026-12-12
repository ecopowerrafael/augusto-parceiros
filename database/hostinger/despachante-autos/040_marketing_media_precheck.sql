-- Pré-verificação da Migration 040
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

SELECT VERSION() AS database_version;
SELECT e.table_name, IF(t.table_name IS NULL, 'WILL_CREATE', 'PRESENT_REVIEW_VERIFY') AS result FROM (SELECT 'users' AS table_name UNION ALL SELECT 'schema_migrations' UNION ALL SELECT 'marketing_media') e LEFT JOIN information_schema.tables t ON t.table_schema = 'u891593158_despachante' AND t.table_name=e.table_name;
SELECT IF(COUNT(*) = 2, 'BASE_TABLES_OK', 'BASE_TABLES_MISSING') AS result FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name IN ('users','schema_migrations');
SELECT IF(COUNT(*) = 0, 'MARKETING_MEDIA_ABSENT_OR_READY', 'MARKETING_MEDIA_PRESENT_REVIEW_VERIFY') AS result FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media';
