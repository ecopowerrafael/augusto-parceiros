-- Verificação da Migration 027 — Grupo B.
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc. Verificação somente leitura.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS required_tables_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('schema_migrations', 'vehicle_modifications', 'vehicle_modification_categories', 'vehicle_categories');
SELECT COUNT(*) AS migration_027_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '027_group_b_gnv_fuel_armor.sql';
SELECT COUNT(*) AS group_b_rows_confirmed FROM `u891593158_doc`.`vehicle_modifications` WHERE code IN ('GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL') AND status = 'ACTIVE' AND legal_status = 'CONFIRMED' AND requires_manual_review = 0 AND requires_description = 0 AND requires_csv = 1;
SELECT code, status, requires_prior_authorization, requires_csv, requires_ecv, requires_manual_review, requires_description, legal_status, official_reference_url FROM `u891593158_doc`.`vehicle_modifications` WHERE code IN ('GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL') ORDER BY code;
SELECT vm.code, COUNT(DISTINCT vcc.vehicle_category_id) AS category_links FROM `u891593158_doc`.`vehicle_modifications` vm LEFT JOIN `u891593158_doc`.`vehicle_modification_categories` vcc ON vcc.modification_id = vm.id WHERE vm.code IN ('GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL') GROUP BY vm.code ORDER BY vm.code;
SELECT COUNT(*) AS duplicate_group_b_codes FROM (SELECT code FROM `u891593158_doc`.`vehicle_modifications` WHERE code IN ('GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL') GROUP BY code HAVING COUNT(*) > 1) duplicates;

