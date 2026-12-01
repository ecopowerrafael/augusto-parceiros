-- Verificação somente leitura da Migration 023.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_023_count FROM schema_migrations WHERE name = '023_partner_referrals.sql';
SELECT COUNT(*) AS partner_referrals_present FROM information_schema.tables WHERE table_schema = '__DOCMOTOR_DATABASE__' AND table_name = 'partner_referrals';
SELECT COUNT(*) AS referral_attributions_present FROM information_schema.tables WHERE table_schema = '__DOCMOTOR_DATABASE__' AND table_name = 'referral_attributions';
SELECT COUNT(*) AS referral_events_present FROM information_schema.tables WHERE table_schema = '__DOCMOTOR_DATABASE__' AND table_name = 'referral_events';
SELECT COUNT(*) AS duplicate_referral_codes FROM (SELECT referral_code FROM partner_referrals GROUP BY referral_code HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS invalid_referrals FROM partner_referrals r LEFT JOIN partner_companies c ON c.id = r.partner_company_id WHERE c.id IS NULL;
SELECT COUNT(*) AS orphan_referral_events FROM referral_events e LEFT JOIN partner_companies c ON c.id = e.partner_company_id WHERE e.partner_company_id IS NOT NULL AND c.id IS NULL;
