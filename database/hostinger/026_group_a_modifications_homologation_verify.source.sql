-- Verificação somente leitura da Migration 026.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_026_count FROM schema_migrations WHERE name = '026_group_a_modifications_homologation.sql';
SELECT COUNT(*) AS group_a_rows_confirmed FROM vehicle_modifications WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES') AND status = 'ACTIVE' AND legal_status = 'CONFIRMED' AND requires_manual_review = 0 AND requires_prior_authorization = 1 AND requires_csv = 0 AND requires_ecv = 1;
SELECT code, status, legal_status, requires_prior_authorization, requires_csv, requires_ecv, requires_manual_review, official_reference_url FROM vehicle_modifications WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES') ORDER BY code;
SELECT vm.code, COUNT(DISTINCT vmd.id) AS document_count, COUNT(DISTINCT sbi.id) AS service_billing_links FROM vehicle_modifications vm LEFT JOIN vehicle_modification_documents vmd ON vmd.modification_id = vm.id LEFT JOIN billing_items bi ON bi.id = vm.billing_item_id LEFT JOIN service_billing_items sbi ON sbi.billing_item_id = bi.id WHERE vm.code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES') GROUP BY vm.code ORDER BY vm.code;
SELECT COUNT(*) AS duplicate_group_a_codes FROM (SELECT code FROM vehicle_modifications WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES') GROUP BY code HAVING COUNT(*) > 1) duplicates;
