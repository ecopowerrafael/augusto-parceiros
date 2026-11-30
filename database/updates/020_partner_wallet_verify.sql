USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT table_name, table_type FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('partner_wallets', 'wallet_ledger', 'withdrawal_requests');
SELECT COUNT(*) AS migration_020_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '020_partner_wallet.sql';
SELECT COUNT(*) AS wallet_ledger_unique_keys FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'wallet_ledger' AND index_name = 'uq_wallet_ledger_idempotency';
