-- Verificação da Migration 023
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Verificação somente leitura da Migration 023.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_023_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '023_partner_referrals.sql';
SELECT COUNT(*) AS partner_referrals_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'partner_referrals';
SELECT COUNT(*) AS referral_attributions_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'referral_attributions';
SELECT COUNT(*) AS referral_events_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'referral_events';
SELECT COUNT(*) AS duplicate_referral_codes FROM (SELECT referral_code FROM `u891593158_doc`.`partner_referrals` GROUP BY referral_code HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS invalid_referrals FROM `u891593158_doc`.`partner_referrals` r LEFT JOIN `u891593158_doc`.`partner_companies` c ON c.id = r.partner_company_id WHERE c.id IS NULL;
SELECT COUNT(*) AS orphan_referral_events FROM `u891593158_doc`.`referral_events` e LEFT JOIN `u891593158_doc`.`partner_companies` c ON c.id = e.partner_company_id WHERE e.partner_company_id IS NOT NULL AND c.id IS NULL;
