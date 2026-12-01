-- Recuperação incremental da Migration 021.
-- Necessária apenas quando a Migration 021 já foi registrada com avisos de truncamento.
-- Importação manual; não executar no startup.

START TRANSACTION;

UPDATE service_orders o
JOIN budgets b ON b.id = o.budget_id
SET o.commercial_number = CONCAT('T', LEFT(REPLACE(o.id, '-', ''), 31))
WHERE b.commercial_number REGEXP '^DM-[0-9]{4}-[0-9]{6}$'
  AND o.commercial_number <> REPLACE(b.commercial_number, 'DM-', 'OS-');

UPDATE service_orders o
JOIN budgets b ON b.id = o.budget_id
SET o.commercial_number = REPLACE(b.commercial_number, 'DM-', 'OS-')
WHERE b.commercial_number REGEXP '^DM-[0-9]{4}-[0-9]{6}$';

COMMIT;

INSERT INTO schema_migrations (name)
SELECT '022_repair_budget_order_numbers.sql'
WHERE NOT EXISTS (SELECT 1 FROM schema_migrations WHERE name = '022_repair_budget_order_numbers.sql');
