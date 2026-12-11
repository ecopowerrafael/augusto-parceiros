-- Atualização da Migration 036
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Migration 036 — retirada comercial da cobrança Mercosul.
-- Importação manual pelo proprietário; não executar pelo agente nem no startup.
-- Gere uma cópia qualificada para cada instalação com:
-- npm run generate:hostinger-sql -- <nome_do_banco> database/updates
SELECT DATABASE() AS selected_database;
START TRANSACTION;

-- O item é desativado, não apagado: pedidos, orçamentos e snapshots históricos permanecem intactos.
UPDATE `u891593158_despachante`.`billing_items`
SET status = 'INACTIVE', updated_at = UTC_TIMESTAMP()
WHERE code = 'MERCOSUR_PLATE_AUTHORIZATION'
  AND status NOT IN ('INACTIVE', 'ARCHIVED');

-- Somente vínculos de rascunhos são retirados. Links publicados continuam como histórico,
-- mas o item INACTIVE é ignorado pelos carregadores operacionais e não entra em novos orçamentos.
DELETE sbi
FROM `u891593158_despachante`.`service_billing_items` sbi
JOIN `u891593158_despachante`.`billing_items` bi ON bi.id = sbi.billing_item_id
JOIN `u891593158_despachante`.`service_versions` v ON v.id = sbi.service_version_id
WHERE bi.code = 'MERCOSUR_PLATE_AUTHORIZATION'
  AND v.status = 'DRAFT';

-- Remove referências somente de regras de rascunho. Regras publicadas/históricas não são reescritas.
DELETE a
FROM `u891593158_despachante`.`technical_rule_actions` a
JOIN `u891593158_despachante`.`technical_rules` tr ON tr.id = a.technical_rule_id
JOIN `u891593158_despachante`.`service_versions` v ON v.id = tr.service_version_id
WHERE v.status = 'DRAFT'
  AND (a.target_key = 'MERCOSUR_PLATE_AUTHORIZATION' OR a.payload LIKE '%MERCOSUR_PLATE_AUTHORIZATION%');

-- O registro só é criado quando a validação estrutural da alteração foi satisfeita.
INSERT INTO `u891593158_despachante`.`schema_migrations` (name)
SELECT '036_remove_mercosul_plate_authorization.sql'
WHERE NOT EXISTS (
  SELECT 1 FROM `u891593158_despachante`.`schema_migrations`
  WHERE name = '036_remove_mercosul_plate_authorization.sql'
)
AND (
  (SELECT COUNT(*) FROM `u891593158_despachante`.`billing_items`
   WHERE code = 'MERCOSUR_PLATE_AUTHORIZATION') = 0
  OR (SELECT COUNT(*) FROM `u891593158_despachante`.`billing_items`
      WHERE code = 'MERCOSUR_PLATE_AUTHORIZATION'
        AND status IN ('INACTIVE', 'ARCHIVED')) = 1
)
AND (SELECT COUNT(*)
     FROM `u891593158_despachante`.`service_billing_items` sbi
     JOIN `u891593158_despachante`.`billing_items` bi ON bi.id = sbi.billing_item_id
     JOIN `u891593158_despachante`.`service_versions` v ON v.id = sbi.service_version_id
     WHERE bi.code = 'MERCOSUR_PLATE_AUTHORIZATION' AND v.status = 'DRAFT') = 0
AND (SELECT COUNT(*)
     FROM `u891593158_despachante`.`technical_rule_actions` a
     JOIN `u891593158_despachante`.`technical_rules` tr ON tr.id = a.technical_rule_id
     JOIN `u891593158_despachante`.`service_versions` v ON v.id = tr.service_version_id
     WHERE v.status = 'DRAFT'
       AND (a.target_key = 'MERCOSUR_PLATE_AUTHORIZATION' OR a.payload LIKE '%MERCOSUR_PLATE_AUTHORIZATION%')) = 0;

COMMIT;
SELECT name, executed_at
FROM `u891593158_despachante`.`schema_migrations`
WHERE name = '036_remove_mercosul_plate_authorization.sql';
