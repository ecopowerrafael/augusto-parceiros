-- Pré-verificação da Migration 023
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Pré-verificação somente leitura da Migration 023.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_023_already_registered FROM `u891593158_doc`.`schema_migrations` WHERE name = '023_partner_referrals.sql';
SELECT COUNT(*) AS base_tables_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('schema_migrations', 'partner_companies', 'company_members', 'users');
SELECT COUNT(*) AS referral_tables_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('partner_referrals', 'referral_attributions', 'referral_events');
SELECT COUNT(*) AS referral_columns_present FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND ((table_name = 'partner_referrals' AND column_name IN ('partner_company_id', 'referral_code', 'status')) OR (table_name = 'referral_attributions' AND column_name IN ('visitor_hash', 'client_user_id', 'partner_company_id', 'protected_until')) OR (table_name = 'referral_events' AND column_name IN ('visitor_hash', 'partner_company_id', 'event_type', 'accepted', 'created_at')));
