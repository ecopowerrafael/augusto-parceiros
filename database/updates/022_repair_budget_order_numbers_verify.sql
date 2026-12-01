-- Verificação da recuperação 022
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Verificação somente leitura da recuperação 022.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_022_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '022_repair_budget_order_numbers.sql';
SELECT COUNT(*) AS orders_not_aligned
FROM `u891593158_doc`.`service_orders` o JOIN `u891593158_doc`.`budgets` b ON b.id = o.budget_id
WHERE b.commercial_number REGEXP '^DM-[0-9]{4}-[0-9]{6}$'
  AND o.commercial_number <> REPLACE(b.commercial_number, 'DM-', 'OS-');
SELECT COUNT(*) AS duplicate_active_numbers FROM (SELECT commercial_number FROM `u891593158_doc`.`service_orders` GROUP BY commercial_number HAVING COUNT(*) > 1) duplicates;
SELECT o.id, o.commercial_number, b.commercial_number AS budget_number
FROM `u891593158_doc`.`service_orders` o JOIN `u891593158_doc`.`budgets` b ON b.id = o.budget_id
WHERE b.commercial_number REGEXP '^DM-[0-9]{4}-[0-9]{6}$'
ORDER BY o.created_at, o.id;
