-- Pré-verificação da Migration 016
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Pré-verificação somente leitura da Migration 016.
SELECT VERSION() AS mysql_version;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS schema_migrations_table_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations';
SELECT COUNT(*) AS migration_016_already_registered FROM `u891593158_doc`.`schema_migrations` WHERE name = '016_persistent_budgets.sql';
SELECT COUNT(*) AS required_base_tables_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('users', 'partner_companies', 'services', 'service_versions', 'application_settings');
SELECT table_name, COUNT(*) AS present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('budget_sequences', 'budgets', 'budget_public_tokens') GROUP BY table_name ORDER BY table_name;
SELECT column_name, column_type, is_nullable FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings' AND column_name IN ('budget_validity_days', 'public_budget_enabled') ORDER BY ordinal_position;
