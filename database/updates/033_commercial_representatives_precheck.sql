USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT 'users' AS required_table, COUNT(*) AS present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'users'
UNION ALL SELECT 'partner_companies', COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'partner_companies'
UNION ALL SELECT 'wallet_ledger', COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'wallet_ledger'
UNION ALL SELECT 'partner_wallet_balances', COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'partner_wallet_balances'
UNION ALL SELECT 'withdrawal_requests', COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'withdrawal_requests';
SELECT COUNT(*) AS migration_033_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '033_commercial_representatives.sql';
SELECT COUNT(*) AS representative_users FROM `u891593158_doc`.`users` WHERE role = 'REPRESENTATIVE';
