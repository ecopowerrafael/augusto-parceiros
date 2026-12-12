-- Pré-verificação da Migration 040 — somente leitura.
SELECT DATABASE() AS selected_database, VERSION() AS database_version;
SELECT e.table_name, IF(t.table_name IS NULL, 'WILL_CREATE', 'PRESENT_REVIEW_VERIFY') AS result
FROM (SELECT 'users' AS table_name UNION ALL SELECT 'schema_migrations' UNION ALL SELECT 'marketing_media') e
LEFT JOIN information_schema.tables t ON t.table_schema = DATABASE() AND t.table_name = e.table_name;
SELECT IF(COUNT(*) = 0, 'BASE_TABLES_OK', 'BASE_TABLES_MISSING') AS result
FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('users','schema_migrations');
SELECT IF(COUNT(*) = 0, 'MARKETING_MEDIA_ABSENT_OR_READY', 'MARKETING_MEDIA_PRESENT_REVIEW_VERIFY') AS result
FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'marketing_media';
