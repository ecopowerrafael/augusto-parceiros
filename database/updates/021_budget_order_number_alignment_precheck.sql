-- Pré-verificação da Migration 021
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Pré-verificação somente leitura. Execute antes do SQL de atualização.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_021_already_registered FROM `u891593158_doc`.`schema_migrations` WHERE name = '021_budget_order_number_alignment.sql';
SELECT COUNT(*) AS required_tables_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('schema_migrations', 'budgets', 'service_orders');
SELECT COUNT(*) AS orders_with_budget_number FROM `u891593158_doc`.`service_orders` o JOIN `u891593158_doc`.`budgets` b ON b.id = o.budget_id WHERE b.commercial_number LIKE 'DM-%';
SELECT COUNT(*) AS orders_without_compatible_budget_number FROM `u891593158_doc`.`service_orders` o LEFT JOIN `u891593158_doc`.`budgets` b ON b.id = o.budget_id WHERE b.id IS NULL OR b.commercial_number NOT REGEXP '^DM-[0-9]{4}-[0-9]{6}$';
SELECT COUNT(*) AS proposed_numbers_already_used_by_other_orders
FROM `u891593158_doc`.`service_orders` o JOIN `u891593158_doc`.`budgets` b ON b.id = o.budget_id
JOIN `u891593158_doc`.`service_orders` conflict ON conflict.commercial_number = REPLACE(b.commercial_number, 'DM-', 'OS-') AND conflict.id <> o.id
WHERE o.commercial_number <> REPLACE(b.commercial_number, 'DM-', 'OS-');
SELECT o.id, o.commercial_number AS current_number, b.commercial_number AS budget_number, REPLACE(b.commercial_number, 'DM-', 'OS-') AS proposed_number
FROM `u891593158_doc`.`service_orders` o JOIN `u891593158_doc`.`budgets` b ON b.id = o.budget_id
WHERE o.commercial_number <> REPLACE(b.commercial_number, 'DM-', 'OS-')
ORDER BY o.created_at, o.id;
