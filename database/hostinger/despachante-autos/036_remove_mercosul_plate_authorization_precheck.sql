-- Pré-verificação da Migration 036
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Migration 036 — precheck somente leitura.
-- Gerar com scripts/generate-hostinger-sql.mjs para cada instalação antes da importação.
SELECT DATABASE() AS selected_database;
SELECT VERSION() AS mariadb_version;
SELECT required.table_name,
       IF(t.table_name IS NULL, 'MISSING', 'PRESENT') AS table_state
FROM (
  SELECT 'schema_migrations' AS table_name
  UNION ALL SELECT 'billing_items'
  UNION ALL SELECT 'service_billing_items'
  UNION ALL SELECT 'service_versions'
  UNION ALL SELECT 'services'
  UNION ALL SELECT 'technical_rules'
  UNION ALL SELECT 'technical_rule_actions'
) required
LEFT JOIN information_schema.tables t
  ON t.table_schema = 'u891593158_despachante' AND t.table_name = required.table_name
ORDER BY required.table_name;
SELECT COUNT(*) AS migration_036_count
FROM `u891593158_despachante`.`schema_migrations`
WHERE name = '036_remove_mercosul_plate_authorization.sql';
SELECT bi.id, bi.code, bi.name, bi.default_amount_cents, bi.status, bi.amount_status,
       COUNT(DISTINCT sbi.id) AS total_links,
       SUM(v.status = 'PUBLISHED') AS published_links,
       SUM(v.status = 'DRAFT') AS draft_links
FROM `u891593158_despachante`.`billing_items` bi
LEFT JOIN `u891593158_despachante`.`service_billing_items` sbi ON sbi.billing_item_id = bi.id
LEFT JOIN `u891593158_despachante`.`service_versions` v ON v.id = sbi.service_version_id
WHERE bi.code = 'MERCOSUR_PLATE_AUTHORIZATION'
GROUP BY bi.id, bi.code, bi.name, bi.default_amount_cents, bi.status, bi.amount_status;
SELECT s.code AS service_code, v.version_number, v.status AS version_status,
       sbi.id AS link_id, sbi.billing_mode, sbi.include_in_total,
       sbi.visible_to_client, sbi.visible_to_partner
FROM `u891593158_despachante`.`service_billing_items` sbi
JOIN `u891593158_despachante`.`billing_items` bi ON bi.id = sbi.billing_item_id
JOIN `u891593158_despachante`.`service_versions` v ON v.id = sbi.service_version_id
JOIN `u891593158_despachante`.`services` s ON s.id = v.service_id
WHERE bi.code = 'MERCOSUR_PLATE_AUTHORIZATION'
ORDER BY s.code, v.version_number;
SELECT tr.id AS rule_id, tr.name, tr.status AS rule_status,
       v.version_number, v.status AS version_status,
       a.id AS action_id, a.action_type, a.target_key
FROM `u891593158_despachante`.`technical_rule_actions` a
JOIN `u891593158_despachante`.`technical_rules` tr ON tr.id = a.technical_rule_id
JOIN `u891593158_despachante`.`service_versions` v ON v.id = tr.service_version_id
WHERE v.status = 'DRAFT'
  AND (a.target_key = 'MERCOSUR_PLATE_AUTHORIZATION' OR a.payload LIKE '%MERCOSUR_PLATE_AUTHORIZATION%');
SELECT 'No data is changed by this precheck. Published links are historical and remain immutable.' AS safety_note;
