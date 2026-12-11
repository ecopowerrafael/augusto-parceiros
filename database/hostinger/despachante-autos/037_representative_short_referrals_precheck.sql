-- Pré-verificação da Migration 037
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Migration 037 — precheck somente leitura.
SELECT required.table_name, IF(t.table_name IS NULL, 'MISSING', 'PRESENT') AS table_state
FROM (
  SELECT 'schema_migrations' AS table_name
  UNION ALL SELECT 'representative_profiles'
  UNION ALL SELECT 'representative_referral_sequences'
) required
LEFT JOIN information_schema.tables t
  ON t.table_schema = 'u891593158_despachante' AND t.table_name = required.table_name
ORDER BY required.table_name;
SELECT COUNT(*) AS migration_037_count
FROM `u891593158_despachante`.`schema_migrations`
WHERE name = '037_representative_short_referrals.sql';
SELECT column_name, column_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'u891593158_despachante'
  AND table_name = 'representative_profiles'
  AND column_name = 'public_referral_number';
SELECT index_name, non_unique, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS columns_in_index
FROM information_schema.statistics
WHERE table_schema = 'u891593158_despachante'
  AND table_name = 'representative_profiles'
  AND index_name = 'uq_representative_public_referral_number'
GROUP BY index_name, non_unique;
SELECT COUNT(*) AS representatives_without_short_number
FROM `u891593158_despachante`.`representative_profiles`
WHERE public_referral_number IS NULL;
SELECT 'No data is changed by this precheck.' AS safety_note;
