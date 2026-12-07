USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT VERSION() AS mariadb_version;
SELECT 'users' AS required_table, COUNT(*) AS present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'users'
UNION ALL SELECT 'partner_companies', COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'partner_companies'
UNION ALL SELECT 'wallet_ledger', COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'wallet_ledger'
UNION ALL SELECT 'partner_wallet_balances', COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'partner_wallet_balances'
UNION ALL SELECT 'withdrawal_requests', COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'withdrawal_requests'
UNION ALL SELECT 'commission_settings', COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'commission_settings'
UNION ALL SELECT 'schema_migrations', COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations';
SELECT COUNT(*) AS migration_033_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '033_commercial_representatives.sql';
SELECT COUNT(*) AS representative_users FROM `u891593158_doc`.`users` WHERE role = 'REPRESENTATIVE';
SELECT 'commission_settings.representative_default_amount_cents' AS required_column, COUNT(*) AS present
FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'commission_settings' AND column_name = 'representative_default_amount_cents';
SELECT table_name, column_name, column_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'u891593158_doc' AND ((table_name = 'partner_wallet_balances' AND column_name IN ('partner_company_id','beneficiary_user_id')) OR (table_name IN ('wallet_ledger','withdrawal_requests') AND column_name IN ('partner_company_id','beneficiary_user_id')))
ORDER BY table_name, column_name;
SELECT table_name, index_name, non_unique, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS columns_in_index
FROM information_schema.statistics
WHERE table_schema = 'u891593158_doc' AND table_name IN ('representative_profiles','representative_partner_links','partner_wallet_balances')
GROUP BY table_name, index_name, non_unique ORDER BY table_name, index_name;
SELECT table_name, constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_schema = 'u891593158_doc' AND table_name IN ('representative_profiles','representative_partner_links','representative_service_commissions','partner_wallet_balances','wallet_ledger','withdrawal_requests')
ORDER BY table_name, constraint_name;
SELECT 'wallet_balances' AS existing_structure, COUNT(*) AS total FROM `u891593158_doc`.`partner_wallet_balances`
UNION ALL SELECT 'wallet_ledger', COUNT(*) FROM `u891593158_doc`.`wallet_ledger`
UNION ALL SELECT 'withdrawals', COUNT(*) FROM `u891593158_doc`.`withdrawal_requests`;
SELECT '033_partial_objects' AS diagnostic, COUNT(*) AS present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('representative_profiles','representative_partner_links','representative_service_commissions');
SELECT COUNT(*) AS duplicate_partner_company_documents FROM (
  SELECT cpf_cnpj FROM `u891593158_doc`.`partner_companies` GROUP BY cpf_cnpj HAVING COUNT(*) > 1
) duplicates;
SELECT CASE WHEN COUNT(*) = 1 THEN 'PRESENTE — consultas de vínculos podem ser executadas no verify.' ELSE 'AUSENTE — esperado antes da Migration 033; nenhuma consulta de conteúdo foi executada.' END AS representative_partner_links_status
FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'representative_partner_links';
