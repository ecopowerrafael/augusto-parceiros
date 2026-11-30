-- Verificação da Migration 017
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Migration 017: verificação posterior somente leitura.
SELECT VERSION() AS mysql_version;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS migration_017_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '017_orders_payments.sql';
SELECT table_name FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('order_sequences', 'service_orders', 'order_events', 'order_payments', 'payment_events') ORDER BY table_name;
SELECT 'order_sequences' AS table_name, COUNT(*) AS exact_row_count FROM `u891593158_doc`.`order_sequences`
UNION ALL SELECT 'service_orders', COUNT(*) FROM `u891593158_doc`.`service_orders`
UNION ALL SELECT 'order_events', COUNT(*) FROM `u891593158_doc`.`order_events`
UNION ALL SELECT 'order_payments', COUNT(*) FROM `u891593158_doc`.`order_payments`
UNION ALL SELECT 'payment_events', COUNT(*) FROM `u891593158_doc`.`payment_events`;
SELECT COUNT(*) AS required_settings_present FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings' AND column_name IN ('mercado_pago_enabled', 'mercado_pago_environment', 'mercado_pago_public_key_test', 'mercado_pago_public_key_production', 'mercado_pago_methods_json');
SELECT id, next_number FROM `u891593158_doc`.`order_sequences` WHERE id = 1;
SELECT COUNT(*) AS duplicate_order_numbers FROM (SELECT commercial_number FROM `u891593158_doc`.`service_orders` GROUP BY commercial_number HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS duplicate_budget_orders FROM (SELECT budget_id FROM `u891593158_doc`.`service_orders` GROUP BY budget_id HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS duplicate_payment_idempotency FROM (SELECT provider, environment, idempotency_key FROM `u891593158_doc`.`order_payments` GROUP BY provider, environment, idempotency_key HAVING COUNT(*) > 1) duplicates;
