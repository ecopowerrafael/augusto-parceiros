-- Verificação da Migration 026
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Verificação somente leitura da Migration 026.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS required_tables_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('schema_migrations', 'vehicle_modifications', 'vehicle_modification_documents', 'billing_items', 'service_billing_items');
SELECT COUNT(*) AS migration_026_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '026_group_a_modifications_homologation.sql';
SELECT COUNT(*) AS group_a_rows_confirmed FROM `u891593158_doc`.`vehicle_modifications` WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES') AND status = 'ACTIVE' AND legal_status = 'CONFIRMED' AND requires_manual_review = 0 AND requires_prior_authorization = 1 AND requires_csv = 0 AND requires_ecv = 1;
SELECT code, status, legal_status, requires_prior_authorization, requires_csv, requires_ecv, requires_manual_review, official_reference_url FROM `u891593158_doc`.`vehicle_modifications` WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES') ORDER BY code;
SELECT vm.code, COUNT(DISTINCT vmd.id) AS document_count, COUNT(DISTINCT sbi.id) AS service_billing_links FROM `u891593158_doc`.`vehicle_modifications` vm LEFT JOIN `u891593158_doc`.`vehicle_modification_documents` vmd ON vmd.modification_id = vm.id LEFT JOIN `u891593158_doc`.`billing_items` bi ON bi.id = vm.billing_item_id LEFT JOIN `u891593158_doc`.`service_billing_items` sbi ON sbi.billing_item_id = bi.id WHERE vm.code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES') GROUP BY vm.code ORDER BY vm.code;
SELECT COUNT(*) AS duplicate_group_a_codes FROM (SELECT code FROM `u891593158_doc`.`vehicle_modifications` WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES') GROUP BY code HAVING COUNT(*) > 1) duplicates;
