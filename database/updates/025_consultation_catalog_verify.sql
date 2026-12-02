-- Verificação da Migration 025
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Verificação somente leitura da Migration 025.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_025_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '025_consultation_catalog.sql';
SELECT COUNT(*) AS consultation_catalog_count FROM `u891593158_doc`.`consultation_catalog`;
SELECT COUNT(*) AS crlv_uf_price_count FROM `u891593158_doc`.`consultation_uf_prices` WHERE service_code = 'CRLV_E';
SELECT COUNT(*) AS duplicate_consultation_codes FROM (SELECT code FROM `u891593158_doc`.`consultation_catalog` GROUP BY code HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS duplicate_crlv_ufs FROM (SELECT service_code, uf FROM `u891593158_doc`.`consultation_uf_prices` WHERE service_code = 'CRLV_E' GROUP BY service_code, uf HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS protected_active_rows FROM `u891593158_doc`.`consultation_catalog` WHERE requires_privacy_review = 1 AND status = 'PUBLISHED' AND privacy_reviewed = 0;
SELECT COUNT(*) AS quote_rows_without_consultation_mode FROM `u891593158_doc`.`consultation_catalog` WHERE price_mode = 'QUOTE' AND client_price_cents IS NOT NULL;
SELECT status, COUNT(*) AS rows_by_status FROM `u891593158_doc`.`consultation_catalog` GROUP BY status ORDER BY status;
