-- Migration 017: verificação posterior somente leitura.
SELECT VERSION() AS mysql_version;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS migration_017_count FROM schema_migrations WHERE name = '017_orders_payments.sql';
SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('order_sequences', 'service_orders', 'order_events', 'order_payments', 'payment_events') ORDER BY table_name;
SELECT 'order_sequences' AS table_name, COUNT(*) AS exact_row_count FROM order_sequences
UNION ALL SELECT 'service_orders', COUNT(*) FROM service_orders
UNION ALL SELECT 'order_events', COUNT(*) FROM order_events
UNION ALL SELECT 'order_payments', COUNT(*) FROM order_payments
UNION ALL SELECT 'payment_events', COUNT(*) FROM payment_events;
SELECT COUNT(*) AS required_settings_present FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'application_settings' AND column_name IN ('mercado_pago_enabled', 'mercado_pago_environment', 'mercado_pago_public_key_test', 'mercado_pago_public_key_production', 'mercado_pago_methods_json');
SELECT id, next_number FROM order_sequences WHERE id = 1;
SELECT COUNT(*) AS duplicate_order_numbers FROM (SELECT commercial_number FROM service_orders GROUP BY commercial_number HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS duplicate_budget_orders FROM (SELECT budget_id FROM service_orders GROUP BY budget_id HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS duplicate_payment_idempotency FROM (SELECT provider, environment, idempotency_key FROM order_payments GROUP BY provider, environment, idempotency_key HAVING COUNT(*) > 1) duplicates;
