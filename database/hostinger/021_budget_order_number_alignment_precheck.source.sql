-- Pré-verificação somente leitura. Execute antes do SQL de atualização.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_021_already_registered FROM schema_migrations WHERE name = '021_budget_order_number_alignment.sql';
SELECT COUNT(*) AS required_tables_present FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('schema_migrations', 'budgets', 'service_orders');
SELECT COUNT(*) AS orders_with_budget_number FROM service_orders o JOIN budgets b ON b.id = o.budget_id WHERE b.commercial_number LIKE 'DM-%';
SELECT COUNT(*) AS orders_without_compatible_budget_number FROM service_orders o LEFT JOIN budgets b ON b.id = o.budget_id WHERE b.id IS NULL OR b.commercial_number NOT REGEXP '^DM-[0-9]{4}-[0-9]{6}$';
SELECT COUNT(*) AS proposed_numbers_already_used_by_other_orders
FROM service_orders o JOIN budgets b ON b.id = o.budget_id
JOIN service_orders conflict ON conflict.commercial_number = REPLACE(b.commercial_number, 'DM-', 'OS-') AND conflict.id <> o.id
WHERE o.commercial_number <> REPLACE(b.commercial_number, 'DM-', 'OS-');
SELECT o.id, o.commercial_number AS current_number, b.commercial_number AS budget_number, REPLACE(b.commercial_number, 'DM-', 'OS-') AS proposed_number
FROM service_orders o JOIN budgets b ON b.id = o.budget_id
WHERE o.commercial_number <> REPLACE(b.commercial_number, 'DM-', 'OS-')
ORDER BY o.created_at, o.id;
