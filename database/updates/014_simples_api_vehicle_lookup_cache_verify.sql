-- Verificação da Migration 014
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Verificação posterior somente leitura da Migration 014.
SELECT VERSION() AS mysql_version;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS application_settings_columns_present
FROM information_schema.columns
WHERE table_schema = 'u891593158_doc'
  AND table_name = 'application_settings'
  AND column_name IN ('simples_api_enabled', 'simples_cache_found_ttl_seconds', 'simples_cache_negative_ttl_seconds', 'simples_rate_limit_user_daily', 'simples_rate_limit_partner_daily', 'simples_rate_limit_app_daily');
SELECT COUNT(*) AS vehicle_lookup_cache_table_present
FROM information_schema.tables
WHERE table_schema = 'u891593158_doc' AND table_name = 'vehicle_lookup_cache';
SELECT COUNT(*) AS vehicle_lookup_cache_rows FROM `u891593158_doc`.`vehicle_lookup_cache`;
SELECT status, COUNT(*) AS row_count
FROM `u891593158_doc`.`vehicle_lookup_cache`
GROUP BY status
ORDER BY status;
SELECT name, COUNT(*) AS migration_count
FROM `u891593158_doc`.`schema_migrations`
WHERE name = '014_simples_api_vehicle_lookup_cache.sql'
GROUP BY name;
SELECT id, simples_api_enabled, simples_cache_found_ttl_seconds, simples_cache_negative_ttl_seconds, simples_rate_limit_user_daily, simples_rate_limit_partner_daily, simples_rate_limit_app_daily
FROM `u891593158_doc`.`application_settings`
WHERE id = '55000000-0000-4000-8000-000000000001';
