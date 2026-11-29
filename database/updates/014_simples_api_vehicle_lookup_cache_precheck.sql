-- Pré-verificação da Migration 014
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Pré-verificação somente leitura da Migration 014.
SELECT VERSION() AS mysql_version;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS schema_migrations_table_present
FROM information_schema.tables
WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations';
SELECT COUNT(*) AS migration_014_registration_structure_available
FROM information_schema.tables
WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations';
SELECT COUNT(*) AS application_settings_present
FROM information_schema.tables
WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings';
SELECT COUNT(*) AS vehicle_lookup_cache_present
FROM information_schema.tables
WHERE table_schema = 'u891593158_doc' AND table_name = 'vehicle_lookup_cache';
SELECT column_name, column_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'u891593158_doc'
  AND table_name = 'application_settings'
  AND column_name IN ('simples_api_enabled', 'simples_cache_found_ttl_seconds', 'simples_cache_negative_ttl_seconds', 'simples_rate_limit_user_daily', 'simples_rate_limit_partner_daily', 'simples_rate_limit_app_daily')
ORDER BY ordinal_position;
SELECT column_name, column_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'u891593158_doc' AND table_name = 'vehicle_lookup_cache'
ORDER BY ordinal_position;
