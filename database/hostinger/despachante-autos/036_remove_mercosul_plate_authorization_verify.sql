-- Verificação da Migration 036
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Migration 036 — verify somente leitura.
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS migration_036_count
FROM `u891593158_despachante`.`schema_migrations`
WHERE name = '036_remove_mercosul_plate_authorization.sql';
SELECT code, status, default_amount_cents, amount_status
FROM `u891593158_despachante`.`billing_items`
WHERE code = 'MERCOSUR_PLATE_AUTHORIZATION';
SELECT COUNT(*) AS draft_runtime_links
FROM `u891593158_despachante`.`service_billing_items` sbi
JOIN `u891593158_despachante`.`billing_items` bi ON bi.id = sbi.billing_item_id
JOIN `u891593158_despachante`.`service_versions` v ON v.id = sbi.service_version_id
WHERE bi.code = 'MERCOSUR_PLATE_AUTHORIZATION' AND v.status = 'DRAFT';
SELECT COUNT(*) AS draft_rule_references
FROM `u891593158_despachante`.`technical_rule_actions` a
JOIN `u891593158_despachante`.`technical_rules` tr ON tr.id = a.technical_rule_id
JOIN `u891593158_despachante`.`service_versions` v ON v.id = tr.service_version_id
WHERE v.status = 'DRAFT'
  AND (a.target_key = 'MERCOSUR_PLATE_AUTHORIZATION' OR a.payload LIKE '%MERCOSUR_PLATE_AUTHORIZATION%');
SELECT COUNT(*) AS published_historical_links
FROM `u891593158_despachante`.`service_billing_items` sbi
JOIN `u891593158_despachante`.`billing_items` bi ON bi.id = sbi.billing_item_id
JOIN `u891593158_despachante`.`service_versions` v ON v.id = sbi.service_version_id
WHERE bi.code = 'MERCOSUR_PLATE_AUTHORIZATION' AND v.status = 'PUBLISHED';
SELECT IF(
  (SELECT COUNT(*) FROM `u891593158_despachante`.`schema_migrations` WHERE name = '036_remove_mercosul_plate_authorization.sql') = 1
  AND ((SELECT COUNT(*) FROM `u891593158_despachante`.`billing_items` WHERE code = 'MERCOSUR_PLATE_AUTHORIZATION') = 0
       OR (SELECT COUNT(*) FROM `u891593158_despachante`.`billing_items` WHERE code = 'MERCOSUR_PLATE_AUTHORIZATION' AND status IN ('INACTIVE', 'ARCHIVED')) = 1)
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_billing_items` sbi JOIN `u891593158_despachante`.`billing_items` bi ON bi.id = sbi.billing_item_id JOIN `u891593158_despachante`.`service_versions` v ON v.id = sbi.service_version_id WHERE bi.code = 'MERCOSUR_PLATE_AUTHORIZATION' AND v.status = 'DRAFT') = 0
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`technical_rule_actions` a JOIN `u891593158_despachante`.`technical_rules` tr ON tr.id = a.technical_rule_id JOIN `u891593158_despachante`.`service_versions` v ON v.id = tr.service_version_id WHERE v.status = 'DRAFT' AND (a.target_key = 'MERCOSUR_PLATE_AUTHORIZATION' OR a.payload LIKE '%MERCOSUR_PLATE_AUTHORIZATION%')) = 0,
  'MIGRATION_036_OK', 'MIGRATION_036_REVIEW_REQUIRED'
) AS migration_036_state;
SELECT 'Published historical links, budgets, orders, payments and snapshots were not deleted.' AS history_note;
