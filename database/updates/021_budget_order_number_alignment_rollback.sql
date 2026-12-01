-- Rollback manual da Migration 021
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Rollback manual da Migration 021. Execute somente após revisar o mapeamento.
START TRANSACTION;
UPDATE `u891593158_doc`.`service_orders` o JOIN `u891593158_doc`.`service_order_number_migrations` m ON m.service_order_id = o.id
SET o.commercial_number = CONCAT('TMP021RB-', REPLACE(o.id, '-', ''))
WHERE m.migration_name = '021_budget_order_number_alignment.sql';
UPDATE `u891593158_doc`.`service_orders` o JOIN `u891593158_doc`.`service_order_number_migrations` m ON m.service_order_id = o.id
SET o.commercial_number = m.old_commercial_number
WHERE m.migration_name = '021_budget_order_number_alignment.sql';
COMMIT;
