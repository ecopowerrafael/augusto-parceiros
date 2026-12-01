-- Fase 0.10.1-A: alinha o número comercial do pedido ao orçamento de origem.
-- Importação manual pelo phpMyAdmin. Não executar no startup.

CREATE TABLE IF NOT EXISTS service_order_number_migrations (
  migration_name VARCHAR(120) NOT NULL,
  service_order_id CHAR(36) NOT NULL,
  old_commercial_number VARCHAR(32) NOT NULL,
  new_commercial_number VARCHAR(32) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (migration_name, service_order_id),
  UNIQUE KEY uq_service_order_number_migration_new (migration_name, new_commercial_number),
  CONSTRAINT fk_service_order_number_migration_order FOREIGN KEY (service_order_id) REFERENCES service_orders(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

START TRANSACTION;

INSERT INTO service_order_number_migrations (migration_name, service_order_id, old_commercial_number, new_commercial_number)
SELECT '021_budget_order_number_alignment.sql', o.id, o.commercial_number, REPLACE(b.commercial_number, 'DM-', 'OS-')
FROM service_orders o JOIN budgets b ON b.id = o.budget_id
WHERE o.commercial_number <> REPLACE(b.commercial_number, 'DM-', 'OS-')
  AND NOT EXISTS (SELECT 1 FROM service_order_number_migrations m WHERE m.migration_name = '021_budget_order_number_alignment.sql' AND m.service_order_id = o.id);

-- A etapa temporária evita colisões na chave única durante a troca dos números.
UPDATE service_orders o JOIN service_order_number_migrations m ON m.service_order_id = o.id
SET o.commercial_number = CONCAT('T', LEFT(REPLACE(o.id, '-', ''), 31))
WHERE m.migration_name = '021_budget_order_alignment.sql'
   OR m.migration_name = '021_budget_order_number_alignment.sql';

UPDATE service_orders o JOIN service_order_number_migrations m ON m.service_order_id = o.id
SET o.commercial_number = m.new_commercial_number
WHERE m.migration_name = '021_budget_order_number_alignment.sql';

COMMIT;

INSERT INTO schema_migrations (name)
SELECT '021_budget_order_number_alignment.sql'
WHERE NOT EXISTS (SELECT 1 FROM schema_migrations WHERE name = '021_budget_order_number_alignment.sql');
