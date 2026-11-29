-- Doc Motor Fase 4.1: integração Simples API e cache técnico veicular.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

ALTER TABLE application_settings
  ADD COLUMN IF NOT EXISTS simples_api_enabled TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS simples_cache_found_ttl_seconds INT UNSIGNED NOT NULL DEFAULT 2592000,
  ADD COLUMN IF NOT EXISTS simples_cache_negative_ttl_seconds INT UNSIGNED NOT NULL DEFAULT 86400,
  ADD COLUMN IF NOT EXISTS simples_rate_limit_user_daily INT UNSIGNED NOT NULL DEFAULT 20,
  ADD COLUMN IF NOT EXISTS simples_rate_limit_partner_daily INT UNSIGNED NOT NULL DEFAULT 50,
  ADD COLUMN IF NOT EXISTS simples_rate_limit_app_daily INT UNSIGNED NOT NULL DEFAULT 100;

CREATE TABLE IF NOT EXISTS vehicle_lookup_cache (
  id CHAR(36) NOT NULL PRIMARY KEY,
  normalized_plate CHAR(7) NOT NULL,
  provider VARCHAR(40) NOT NULL,
  lookup_type VARCHAR(40) NOT NULL,
  status VARCHAR(24) NOT NULL,
  normalized_data JSON NULL,
  provenance JSON NULL,
  external_request_id VARCHAR(120) NULL,
  normalizer_version VARCHAR(40) NOT NULL,
  queried_at DATETIME NULL,
  expires_at DATETIME NULL,
  last_error_code VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_vehicle_lookup_cache (normalized_plate, provider, lookup_type),
  KEY idx_vehicle_lookup_cache_expiry (status, expires_at),
  KEY idx_vehicle_lookup_cache_provider_date (provider, queried_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO schema_migrations (name)
SELECT '014_simples_api_vehicle_lookup_cache.sql'
WHERE NOT EXISTS (SELECT 1 FROM schema_migrations WHERE name = '014_simples_api_vehicle_lookup_cache.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'vehicle_lookup_cache') = 1
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'application_settings' AND column_name IN ('simples_api_enabled', 'simples_cache_found_ttl_seconds', 'simples_cache_negative_ttl_seconds', 'simples_rate_limit_user_daily', 'simples_rate_limit_partner_daily', 'simples_rate_limit_app_daily')) = 6;
