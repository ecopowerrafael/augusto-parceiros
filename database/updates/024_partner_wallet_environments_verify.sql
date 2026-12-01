-- Verificação da Migration 024
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Verificação somente leitura da Migration 024.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_024_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '024_partner_wallet_environments.sql';
SELECT COUNT(*) AS balance_table_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'partner_wallet_balances';
SELECT COUNT(*) AS environment_columns_present FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name IN ('wallet_ledger', 'withdrawal_requests') AND column_name = 'financial_environment';
SELECT COUNT(*) AS duplicate_environment_balances FROM (SELECT partner_company_id, financial_environment FROM `u891593158_doc`.`partner_wallet_balances` GROUP BY partner_company_id, financial_environment HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS test_balances_migrated FROM `u891593158_doc`.`partner_wallet_balances` WHERE financial_environment = 'TEST';
