USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT table_name, table_type FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('schema_migrations', 'partner_wallets', 'wallet_ledger', 'withdrawal_requests');
SELECT name AS migration_name FROM `u891593158_doc`.`schema_migrations` WHERE name = '020_partner_wallet.sql';
