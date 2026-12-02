-- Pré-verificação da Migration 026
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Pré-verificação somente leitura da Migration 026.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_tracking_table_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations';
SELECT COUNT(*) AS required_tables_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('vehicle_modifications', 'vehicle_modification_documents', 'billing_items', 'service_billing_items');
SELECT COUNT(*) AS required_columns_present FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'vehicle_modifications' AND column_name IN ('code', 'status', 'requires_prior_authorization', 'requires_csv', 'requires_ecv', 'requires_manual_review', 'official_reference_url', 'legal_status');
SELECT COUNT(*) AS migration_026_already_registered FROM `u891593158_doc`.`schema_migrations` WHERE name = '026_group_a_modifications_homologation.sql';
SELECT code, status, requires_prior_authorization, requires_csv, requires_ecv, requires_manual_review, legal_status, official_reference_url FROM `u891593158_doc`.`vehicle_modifications` WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES') ORDER BY code;
SELECT vm.code, COUNT(DISTINCT vmd.id) AS document_count, COUNT(DISTINCT vm.billing_item_id) AS modification_billing_link FROM `u891593158_doc`.`vehicle_modifications` vm LEFT JOIN `u891593158_doc`.`vehicle_modification_documents` vmd ON vmd.modification_id = vm.id WHERE vm.code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES') GROUP BY vm.code ORDER BY vm.code;
