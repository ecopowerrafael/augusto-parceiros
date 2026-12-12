-- Verificação somente leitura da Migration 039.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_039_count
FROM schema_migrations
WHERE name = '039_representative_direct_referrals.sql';
SELECT c.column_name, c.column_type, c.is_nullable, c.column_default
FROM information_schema.columns c
WHERE c.table_schema = DATABASE()
  AND c.table_name = 'representative_client_referrals'
ORDER BY c.ordinal_position;
SELECT s.index_name, s.non_unique, GROUP_CONCAT(s.column_name ORDER BY s.seq_in_index) AS columns_in_order
FROM information_schema.statistics s
WHERE s.table_schema = DATABASE() AND s.table_name = 'representative_client_referrals'
GROUP BY s.index_name, s.non_unique
ORDER BY s.index_name;
SELECT k.constraint_name, k.column_name, k.referenced_table_name, k.referenced_column_name
FROM information_schema.key_column_usage k
WHERE k.table_schema = DATABASE()
  AND k.table_name = 'representative_client_referrals'
  AND k.referenced_table_name IS NOT NULL
ORDER BY k.constraint_name;
SELECT IF(
  (SELECT COUNT(*) FROM schema_migrations WHERE name = '039_representative_direct_referrals.sql') = 1
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'representative_client_referrals' AND engine = 'InnoDB' AND table_collation = 'utf8mb4_unicode_ci') = 1
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'representative_client_referrals' AND column_name IN ('representative_user_id','client_user_id','visitor_hash','referral_code','protected_until')) = 5,
  'MIGRATION_039_OK', 'MIGRATION_039_REVIEW_REQUIRED'
) AS result;
