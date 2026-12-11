-- Migration 036 — retirada comercial da cobrança Mercosul.
-- Importação manual pelo proprietário; não executar pelo agente nem no startup.
-- Gere uma cópia qualificada para cada instalação com:
-- npm run generate:hostinger-sql -- <nome_do_banco> database/updates
SELECT DATABASE() AS selected_database;
START TRANSACTION;

-- O item é desativado, não apagado: pedidos, orçamentos e snapshots históricos permanecem intactos.
UPDATE `__DOCMOTOR_DATABASE__`.`billing_items`
SET status = 'INACTIVE', updated_at = UTC_TIMESTAMP()
WHERE code = 'MERCOSUR_PLATE_AUTHORIZATION'
  AND status NOT IN ('INACTIVE', 'ARCHIVED');

-- Somente vínculos de rascunhos são retirados. Links publicados continuam como histórico,
-- mas o item INACTIVE é ignorado pelos carregadores operacionais e não entra em novos orçamentos.
DELETE sbi
FROM `__DOCMOTOR_DATABASE__`.`service_billing_items` sbi
JOIN `__DOCMOTOR_DATABASE__`.`billing_items` bi ON bi.id = sbi.billing_item_id
JOIN `__DOCMOTOR_DATABASE__`.`service_versions` v ON v.id = sbi.service_version_id
WHERE bi.code = 'MERCOSUR_PLATE_AUTHORIZATION'
  AND v.status = 'DRAFT';

-- Remove referências somente de regras de rascunho. Regras publicadas/históricas não são reescritas.
DELETE a
FROM `__DOCMOTOR_DATABASE__`.`technical_rule_actions` a
JOIN `__DOCMOTOR_DATABASE__`.`technical_rules` tr ON tr.id = a.technical_rule_id
JOIN `__DOCMOTOR_DATABASE__`.`service_versions` v ON v.id = tr.service_version_id
WHERE v.status = 'DRAFT'
  AND (a.target_key = 'MERCOSUR_PLATE_AUTHORIZATION' OR a.payload LIKE '%MERCOSUR_PLATE_AUTHORIZATION%');

-- O registro só é criado quando a validação estrutural da alteração foi satisfeita.
INSERT INTO `__DOCMOTOR_DATABASE__`.`schema_migrations` (name)
SELECT '036_remove_mercosul_plate_authorization.sql'
WHERE NOT EXISTS (
  SELECT 1 FROM `__DOCMOTOR_DATABASE__`.`schema_migrations`
  WHERE name = '036_remove_mercosul_plate_authorization.sql'
)
AND (
  (SELECT COUNT(*) FROM `__DOCMOTOR_DATABASE__`.`billing_items`
   WHERE code = 'MERCOSUR_PLATE_AUTHORIZATION') = 0
  OR (SELECT COUNT(*) FROM `__DOCMOTOR_DATABASE__`.`billing_items`
      WHERE code = 'MERCOSUR_PLATE_AUTHORIZATION'
        AND status IN ('INACTIVE', 'ARCHIVED')) = 1
)
AND (SELECT COUNT(*)
     FROM `__DOCMOTOR_DATABASE__`.`service_billing_items` sbi
     JOIN `__DOCMOTOR_DATABASE__`.`billing_items` bi ON bi.id = sbi.billing_item_id
     JOIN `__DOCMOTOR_DATABASE__`.`service_versions` v ON v.id = sbi.service_version_id
     WHERE bi.code = 'MERCOSUR_PLATE_AUTHORIZATION' AND v.status = 'DRAFT') = 0
AND (SELECT COUNT(*)
     FROM `__DOCMOTOR_DATABASE__`.`technical_rule_actions` a
     JOIN `__DOCMOTOR_DATABASE__`.`technical_rules` tr ON tr.id = a.technical_rule_id
     JOIN `__DOCMOTOR_DATABASE__`.`service_versions` v ON v.id = tr.service_version_id
     WHERE v.status = 'DRAFT'
       AND (a.target_key = 'MERCOSUR_PLATE_AUTHORIZATION' OR a.payload LIKE '%MERCOSUR_PLATE_AUTHORIZATION%')) = 0;

COMMIT;
SELECT name, executed_at
FROM `__DOCMOTOR_DATABASE__`.`schema_migrations`
WHERE name = '036_remove_mercosul_plate_authorization.sql';


