-- Pré-verificação da Migration 017
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Migration 017: pré-verificação somente leitura.
SELECT VERSION() AS mysql_version;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS schema_migrations_table_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations';
SELECT CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations') THEN 'Consultar schema_migrations para confirmar o histórico.' ELSE 'DEPENDENCY_MISSING: schema_migrations' END AS migration_history_status;
SELECT COUNT(*) AS required_budget_tables_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('budgets', 'budget_public_tokens', 'budget_sequences');
SELECT table_name FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('budgets', 'budget_public_tokens', 'budget_sequences') ORDER BY table_name;
SELECT table_name FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('order_sequences', 'service_orders', 'order_events', 'order_payments', 'payment_events') ORDER BY table_name;
SELECT column_name FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings' AND column_name IN ('mercado_pago_enabled', 'mercado_pago_environment', 'mercado_pago_public_key_test', 'mercado_pago_public_key_production', 'mercado_pago_methods_json') ORDER BY column_name;
