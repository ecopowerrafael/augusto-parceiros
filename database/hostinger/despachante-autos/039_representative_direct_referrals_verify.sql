-- Verificação da Migration 039
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Verificação somente leitura da Migration 039.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_039_count
FROM `u891593158_despachante`.`schema_migrations`
WHERE name = '039_representative_direct_referrals.sql';
SELECT c.column_name, c.column_type, c.is_nullable, c.column_default
FROM information_schema.columns c
WHERE c.table_schema = 'u891593158_despachante'
  AND c.table_name = 'representative_client_referrals'
ORDER BY c.ordinal_position;
SELECT s.index_name, s.non_unique, GROUP_CONCAT(s.column_name ORDER BY s.seq_in_index) AS columns_in_order
FROM information_schema.statistics s
WHERE s.table_schema = 'u891593158_despachante' AND s.table_name = 'representative_client_referrals'
GROUP BY s.index_name, s.non_unique
ORDER BY s.index_name;
SELECT k.constraint_name, k.column_name, k.referenced_table_name, k.referenced_column_name
FROM information_schema.key_column_usage k
WHERE k.table_schema = 'u891593158_despachante'
  AND k.table_name = 'representative_client_referrals'
  AND k.referenced_table_name IS NOT NULL
ORDER BY k.constraint_name;
SELECT IF(
  (SELECT COUNT(*) FROM `u891593158_despachante`.`schema_migrations` WHERE name = '039_representative_direct_referrals.sql') = 1
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name = 'representative_client_referrals' AND engine = 'InnoDB' AND table_collation = 'utf8mb4_unicode_ci') = 1
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_despachante' AND table_name = 'representative_client_referrals') = 11
  AND NOT EXISTS (SELECT 1 FROM (SELECT 'id' AS column_name,'char(36)' AS column_type,'NO' AS is_nullable,NULL AS column_default,'0' AS auto_update UNION ALL SELECT 'representative_user_id','char(36)','NO',NULL,'0' UNION ALL SELECT 'client_user_id','char(36)','YES',NULL,'0' UNION ALL SELECT 'visitor_hash','char(64)','YES',NULL,'0' UNION ALL SELECT 'referral_code','varchar(32)','NO',NULL,'0' UNION ALL SELECT 'source','varchar(32)','NO','DIRECT_LINK','0' UNION ALL SELECT 'first_indication_at','datetime','NO',NULL,'0' UNION ALL SELECT 'last_indication_at','datetime','NO',NULL,'0' UNION ALL SELECT 'protected_until','datetime','NO',NULL,'0' UNION ALL SELECT 'created_at','datetime','NO','current_timestamp()','0' UNION ALL SELECT 'updated_at','datetime','NO','current_timestamp()','1') expected LEFT JOIN information_schema.columns actual ON actual.table_schema = 'u891593158_despachante' AND actual.table_name = 'representative_client_referrals' AND actual.column_name = expected.column_name WHERE actual.column_name IS NULL OR LOWER(actual.column_type) <> expected.column_type OR actual.is_nullable <> expected.is_nullable OR (expected.column_default IS NULL AND actual.column_default IS NOT NULL AND UPPER(TRIM(BOTH CHAR(39) FROM actual.column_default)) <> 'NULL') OR (expected.column_default IS NOT NULL AND LOWER(REPLACE(TRIM(BOTH CHAR(39) FROM COALESCE(actual.column_default,'')),'()','')) <> LOWER(REPLACE(expected.column_default,'()',''))) OR (expected.auto_update = '1' AND LOWER(actual.extra) NOT LIKE '%on update current_timestamp%'))
  AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name = 'representative_client_referrals' AND index_name = 'PRIMARY' AND non_unique = 0) = 'id'
  AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name = 'representative_client_referrals' AND index_name = 'uq_rep_direct_client' AND non_unique = 0) = 'client_user_id'
  AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name = 'representative_client_referrals' AND index_name = 'uq_rep_direct_visitor' AND non_unique = 0) = 'visitor_hash'
  AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name = 'representative_client_referrals' AND index_name = 'idx_rep_direct_representative' AND non_unique = 1) = 'representative_user_id,last_indication_at'
  AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name = 'representative_client_referrals' AND index_name = 'idx_rep_direct_code' AND non_unique = 1) = 'referral_code'
  AND (SELECT COUNT(*) FROM information_schema.key_column_usage k JOIN information_schema.referential_constraints r ON r.constraint_schema = k.constraint_schema AND r.constraint_name = k.constraint_name AND r.table_name = k.table_name WHERE k.table_schema = 'u891593158_despachante' AND k.table_name = 'representative_client_referrals' AND k.referenced_table_name IS NOT NULL AND ((k.constraint_name = 'fk_rep_direct_representative' AND k.column_name = 'representative_user_id' AND k.referenced_table_name = 'users' AND k.referenced_column_name = 'id' AND r.delete_rule = 'RESTRICT') OR (k.constraint_name = 'fk_rep_direct_client' AND k.column_name = 'client_user_id' AND k.referenced_table_name = 'users' AND k.referenced_column_name = 'id' AND r.delete_rule = 'SET NULL'))) = 2,
  'MIGRATION_039_OK', 'MIGRATION_039_REVIEW_REQUIRED'
) AS result;
