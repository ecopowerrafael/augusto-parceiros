-- Rollback manual da Migration 021. Execute somente após revisar o mapeamento.
START TRANSACTION;
UPDATE service_orders o JOIN service_order_number_migrations m ON m.service_order_id = o.id
SET o.commercial_number = CONCAT('TMP021RB-', REPLACE(o.id, '-', ''))
WHERE m.migration_name = '021_budget_order_number_alignment.sql';
UPDATE service_orders o JOIN service_order_number_migrations m ON m.service_order_id = o.id
SET o.commercial_number = m.old_commercial_number
WHERE m.migration_name = '021_budget_order_number_alignment.sql';
COMMIT;
