-- Migration 037 — precheck somente leitura.
SELECT required.table_name, IF(t.table_name IS NULL, 'MISSING', 'PRESENT') AS table_state
FROM (
  SELECT 'schema_migrations' AS table_name
  UNION ALL SELECT 'representative_profiles'
  UNION ALL SELECT 'representative_referral_sequences'
) required
LEFT JOIN information_schema.tables t
  ON t.table_schema = '__DOCMOTOR_DATABASE__' AND t.table_name = required.table_name
ORDER BY required.table_name;
SELECT COUNT(*) AS migration_037_count
FROM schema_migrations
WHERE name = '037_representative_short_referrals.sql';
SELECT table_name, column_name, column_type, is_nullable
FROM information_schema.columns
WHERE table_schema = '__DOCMOTOR_DATABASE__'
  AND ((table_name = 'representative_profiles' AND column_name = 'public_referral_number')
    OR table_name = 'representative_referral_sequences')
ORDER BY table_name, ordinal_position;
SELECT index_name, non_unique, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS columns_in_index
FROM information_schema.statistics
WHERE table_schema = '__DOCMOTOR_DATABASE__'
  AND table_name = 'representative_profiles'
  AND index_name = 'uq_representative_public_referral_number'
GROUP BY index_name, non_unique;
SELECT 'Data-level checks are deferred to the post-import verify so this precheck is safe before Migration 037 creates the column and sequence table.' AS safety_note;
