-- Pré-verificação da Migration 027 — Grupo B: GNV, combustível e blindagem.
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc. Importação manual; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS schema_migrations_table_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations';
SELECT COUNT(*) AS required_tables_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('vehicle_modifications', 'vehicle_modification_categories', 'vehicle_categories');
SELECT COUNT(*) AS required_columns_present FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'vehicle_modifications' AND column_name IN ('code', 'status', 'requires_prior_authorization', 'requires_csv', 'requires_ecv', 'requires_manual_review', 'requires_description', 'official_reference_url', 'guidance', 'legal_status');
SELECT COUNT(*) AS migration_027_already_registered FROM `u891593158_doc`.`schema_migrations` WHERE name = '027_group_b_gnv_fuel_armor.sql';
SELECT code, status, requires_prior_authorization, requires_csv, requires_ecv, requires_manual_review, requires_description, legal_status, official_reference_url FROM `u891593158_doc`.`vehicle_modifications` WHERE code IN ('GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL') ORDER BY code;
SELECT vm.code, COUNT(DISTINCT vcc.vehicle_category_id) AS category_links FROM `u891593158_doc`.`vehicle_modifications` vm LEFT JOIN `u891593158_doc`.`vehicle_modification_categories` vcc ON vcc.modification_id = vm.id WHERE vm.code IN ('GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL') GROUP BY vm.code ORDER BY vm.code;

