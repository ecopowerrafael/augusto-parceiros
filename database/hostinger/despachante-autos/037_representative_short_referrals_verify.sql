-- Verificação da Migration 037
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Migration 037 — verify somente leitura.
SELECT COUNT(*) AS migration_037_count
FROM `u891593158_despachante`.`schema_migrations`
WHERE name = '037_representative_short_referrals.sql';
SELECT table_name, column_name, column_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'u891593158_despachante'
  AND ((table_name = 'representative_profiles' AND column_name = 'public_referral_number')
    OR table_name = 'representative_referral_sequences')
ORDER BY table_name, ordinal_position;
SELECT index_name, non_unique, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS columns_in_index
FROM information_schema.statistics
WHERE table_schema = 'u891593158_despachante'
  AND table_name = 'representative_profiles'
  AND index_name = 'uq_representative_public_referral_number'
GROUP BY index_name, non_unique;
SELECT id, next_number
FROM `u891593158_despachante`.`representative_referral_sequences`
WHERE id = 1;
SELECT COALESCE(MAX(public_referral_number), 1000) AS highest_assigned_short_number,
       (SELECT next_number FROM `u891593158_despachante`.`representative_referral_sequences` WHERE id = 1) AS next_sequence_number
FROM `u891593158_despachante`.`representative_profiles`;
SELECT COUNT(*) AS representatives_without_short_number
FROM `u891593158_despachante`.`representative_profiles`
WHERE public_referral_number IS NULL;
SELECT COUNT(*) AS duplicate_short_numbers
FROM (SELECT public_referral_number FROM `u891593158_despachante`.`representative_profiles` WHERE public_referral_number IS NOT NULL GROUP BY public_referral_number HAVING COUNT(*) > 1) duplicates;
SELECT IF(
  (SELECT COUNT(*) FROM `u891593158_despachante`.`schema_migrations` WHERE name = '037_representative_short_referrals.sql') = 1
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name = 'representative_referral_sequences' AND engine = 'InnoDB') = 1
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_despachante' AND table_name = 'representative_profiles' AND column_name = 'public_referral_number' AND data_type = 'int' AND LOWER(column_type) LIKE 'int%unsigned' AND is_nullable = 'YES') = 1
  AND (SELECT COUNT(DISTINCT index_name) FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name = 'representative_profiles' AND index_name = 'uq_representative_public_referral_number') = 1
  AND (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name = 'representative_profiles' AND index_name = 'uq_representative_public_referral_number') = 1
  AND (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name = 'representative_profiles' AND index_name = 'uq_representative_public_referral_number' AND non_unique = 0 AND seq_in_index = 1 AND column_name = 'public_referral_number') = 1
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`representative_referral_sequences` WHERE id = 1) = 1
  AND (SELECT next_number FROM `u891593158_despachante`.`representative_referral_sequences` WHERE id = 1) >= 1001
  AND (SELECT next_number FROM `u891593158_despachante`.`representative_referral_sequences` WHERE id = 1) > COALESCE((SELECT MAX(public_referral_number) FROM `u891593158_despachante`.`representative_profiles`), 1000)
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`representative_profiles` WHERE public_referral_number IS NULL) = 0
  AND (SELECT COUNT(*) FROM (SELECT public_referral_number FROM `u891593158_despachante`.`representative_profiles` WHERE public_referral_number IS NOT NULL GROUP BY public_referral_number HAVING COUNT(*) > 1) duplicates) = 0,
  'MIGRATION_037_OK', 'MIGRATION_037_REVIEW_REQUIRED'
) AS migration_037_state;
