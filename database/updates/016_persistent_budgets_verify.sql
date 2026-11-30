-- Verificação da Migration 016
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Verificação posterior somente leitura da Migration 016.
SELECT VERSION() AS mysql_version;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS schema_migrations_table_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations';
SELECT COUNT(*) AS migration_016_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '016_persistent_budgets.sql';
SELECT COUNT(*) AS budget_sequences_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'budget_sequences';
SELECT COUNT(*) AS budgets_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'budgets';
SELECT COUNT(*) AS budget_public_tokens_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'budget_public_tokens';
SELECT COUNT(*) AS required_budget_columns_present FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'budgets' AND column_name IN ('public_token_hash', 'service_version_id', 'input_snapshot', 'result_snapshot', 'pricing_snapshot', 'status', 'valid_until');
SELECT COUNT(*) AS budget_settings_present FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings' AND column_name IN ('budget_validity_days', 'public_budget_enabled');
SELECT COUNT(*) AS duplicate_commercial_numbers FROM (SELECT commercial_number FROM `u891593158_doc`.`budgets` GROUP BY commercial_number HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS duplicate_active_tokens FROM (SELECT token_hash FROM `u891593158_doc`.`budget_public_tokens` WHERE revoked_at IS NULL GROUP BY token_hash HAVING COUNT(*) > 1) duplicates;
SELECT id, next_number FROM `u891593158_doc`.`budget_sequences` WHERE id = 1;
SELECT status, COUNT(*) AS budget_count FROM `u891593158_doc`.`budgets` GROUP BY status ORDER BY status;
