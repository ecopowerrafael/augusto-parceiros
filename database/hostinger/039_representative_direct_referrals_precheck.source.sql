-- Pré-verificação somente leitura da Migration 039.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS schema_migrations_table_present
FROM information_schema.tables
WHERE table_schema = DATABASE() AND table_name = 'schema_migrations';
SELECT COUNT(*) AS migration_039_already_registered
FROM schema_migrations
WHERE name = '039_representative_direct_referrals.sql';
SELECT table_name, engine, table_collation
FROM information_schema.tables
WHERE table_schema = DATABASE()
  AND table_name IN ('users', 'schema_migrations', 'representative_profiles', 'representative_client_referrals')
ORDER BY table_name;
SELECT COUNT(*) AS representative_direct_table_present
FROM information_schema.tables
WHERE table_schema = DATABASE() AND table_name = 'representative_client_referrals';
