USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT VERSION() AS mariadb_version;
SELECT COUNT(*) AS migration_033_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '033_commercial_representatives.sql';
SELECT table_name, COUNT(*) AS present FROM information_schema.tables
WHERE table_schema = 'u891593158_doc' AND table_name IN ('representative_profiles','representative_partner_links','representative_service_commissions')
GROUP BY table_name ORDER BY table_name;
SELECT COUNT(*) AS representative_profile_columns FROM information_schema.columns
WHERE table_schema = 'u891593158_doc' AND table_name = 'representative_profiles'
  AND column_name IN ('user_id','referral_code','commission_amount_cents','commission_enabled');
SELECT COUNT(*) AS beneficiary_columns FROM information_schema.columns
WHERE table_schema = 'u891593158_doc' AND column_name = 'beneficiary_user_id'
  AND table_name IN ('wallet_ledger','partner_wallet_balances','withdrawal_requests');
SELECT constraint_name, table_name, unique_constraint_name AS referenced_table_constraint
FROM information_schema.referential_constraints
WHERE constraint_schema = 'u891593158_doc' AND constraint_name IN ('fk_wallet_ledger_beneficiary','fk_wallet_balance_beneficiary','fk_withdrawal_beneficiary')
ORDER BY constraint_name;
SELECT COUNT(*) AS beneficiary_foreign_keys FROM information_schema.referential_constraints
WHERE constraint_schema = 'u891593158_doc' AND constraint_name IN ('fk_wallet_ledger_beneficiary','fk_wallet_balance_beneficiary','fk_withdrawal_beneficiary');
SELECT COUNT(*) AS duplicate_referral_codes FROM (
  SELECT referral_code FROM `u891593158_doc`.`representative_profiles`
  GROUP BY referral_code HAVING COUNT(*) > 1
) duplicates;
SELECT COUNT(*) AS representative_default_column FROM information_schema.columns
WHERE table_schema = 'u891593158_doc' AND table_name = 'commission_settings' AND column_name = 'representative_default_amount_cents';
SELECT table_name, column_name, is_nullable, column_type
FROM information_schema.columns
WHERE table_schema = 'u891593158_doc' AND ((table_name = 'partner_wallet_balances' AND column_name IN ('partner_company_id','beneficiary_user_id')) OR (table_name IN ('wallet_ledger','withdrawal_requests') AND column_name IN ('partner_company_id','beneficiary_user_id')))
ORDER BY table_name, column_name;
SELECT COUNT(*) AS unique_beneficiary_environment_index FROM information_schema.statistics
WHERE table_schema = 'u891593158_doc' AND table_name = 'partner_wallet_balances' AND index_name = 'uq_wallet_balance_beneficiary_environment' AND non_unique = 0;
SELECT COUNT(*) AS duplicate_active_partner_links FROM (
  SELECT partner_company_id FROM `u891593158_doc`.`representative_partner_links` WHERE status = 'ACTIVE' GROUP BY partner_company_id HAVING COUNT(*) > 1
) duplicates;
SELECT COUNT(*) AS active_link_uniqueness_index FROM information_schema.statistics
WHERE table_schema = 'u891593158_doc' AND table_name = 'representative_partner_links' AND index_name = 'uq_representative_active_partner' AND non_unique = 0;
SELECT COUNT(*) AS duplicate_beneficiary_wallets FROM (
  SELECT beneficiary_user_id, financial_environment FROM `u891593158_doc`.`partner_wallet_balances` WHERE beneficiary_user_id IS NOT NULL GROUP BY beneficiary_user_id, financial_environment HAVING COUNT(*) > 1
) duplicates;
SELECT COUNT(*) AS historical_wallet_rows FROM `u891593158_doc`.`partner_wallet_balances`;
SELECT COUNT(*) AS historical_ledger_rows FROM `u891593158_doc`.`wallet_ledger`;
SELECT COUNT(*) AS historical_withdrawal_rows FROM `u891593158_doc`.`withdrawal_requests`;
