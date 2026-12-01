-- Verificação somente leitura após o SQL de atualização.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_021_count FROM schema_migrations WHERE name = '021_budget_order_number_alignment.sql';
SELECT COUNT(*) AS mapping_rows FROM service_order_number_migrations WHERE migration_name = '021_budget_order_number_alignment.sql';
SELECT COUNT(*) AS orders_not_aligned
FROM service_orders o JOIN budgets b ON b.id = o.budget_id
WHERE o.commercial_number <> REPLACE(b.commercial_number, 'DM-', 'OS-');
SELECT COUNT(*) AS duplicate_active_numbers FROM (SELECT commercial_number FROM service_orders GROUP BY commercial_number HAVING COUNT(*) > 1) duplicates;
SELECT o.id, m.old_commercial_number, m.new_commercial_number, o.commercial_number AS current_commercial_number
FROM service_order_number_migrations m JOIN service_orders o ON o.id = m.service_order_id
WHERE m.migration_name = '021_budget_order_number_alignment.sql'
ORDER BY m.created_at, m.service_order_id;
