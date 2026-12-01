-- Pré-verificação da recuperação 022
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Pré-verificação somente leitura da recuperação 022.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_021_registered FROM `u891593158_doc`.`schema_migrations` WHERE name = '021_budget_order_number_alignment.sql';
SELECT COUNT(*) AS migration_022_registered FROM `u891593158_doc`.`schema_migrations` WHERE name = '022_repair_budget_order_numbers.sql';
SELECT COUNT(*) AS required_tables_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('schema_migrations', 'budgets', 'service_orders');
SELECT COUNT(*) AS invalid_budget_numbers FROM `u891593158_doc`.`budgets` WHERE commercial_number NOT REGEXP '^DM-[0-9]{4}-[0-9]{6}$';
SELECT COUNT(*) AS conflicting_target_numbers
FROM `u891593158_doc`.`service_orders` o JOIN `u891593158_doc`.`budgets` b ON b.id = o.budget_id
JOIN `u891593158_doc`.`service_orders` other ON other.commercial_number = REPLACE(b.commercial_number, 'DM-', 'OS-') AND other.id <> o.id
WHERE b.commercial_number REGEXP '^DM-[0-9]{4}-[0-9]{6}$';
SELECT o.id, o.commercial_number AS current_number, b.commercial_number AS budget_number, REPLACE(b.commercial_number, 'DM-', 'OS-') AS target_number
FROM `u891593158_doc`.`service_orders` o JOIN `u891593158_doc`.`budgets` b ON b.id = o.budget_id
WHERE b.commercial_number REGEXP '^DM-[0-9]{4}-[0-9]{6}$'
ORDER BY o.created_at, o.id;
