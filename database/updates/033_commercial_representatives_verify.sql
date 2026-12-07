USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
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
SELECT COUNT(*) AS duplicate_referral_codes FROM (
  SELECT referral_code FROM `u891593158_doc`.`representative_profiles`
  GROUP BY referral_code HAVING COUNT(*) > 1
) duplicates;
