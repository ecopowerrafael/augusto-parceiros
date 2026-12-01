-- Verificação somente leitura da Migration 024.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_024_count FROM schema_migrations WHERE name = '024_partner_wallet_environments.sql';
SELECT COUNT(*) AS balance_table_present FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'partner_wallet_balances';
SELECT COUNT(*) AS environment_columns_present FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name IN ('wallet_ledger', 'withdrawal_requests') AND column_name = 'financial_environment';
SELECT COUNT(*) AS duplicate_environment_balances FROM (SELECT partner_company_id, financial_environment FROM partner_wallet_balances GROUP BY partner_company_id, financial_environment HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS test_balances_migrated FROM partner_wallet_balances WHERE financial_environment = 'TEST';
