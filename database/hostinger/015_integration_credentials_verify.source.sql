-- Verificação posterior somente leitura da Migration 015.
SELECT VERSION() AS mysql_version;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS schema_migrations_table_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations';
SELECT COUNT(*) AS migration_015_count FROM schema_migrations WHERE name = '015_integration_credentials.sql';
SELECT COUNT(*) AS duplicate_integration_codes FROM (SELECT integration_code FROM integration_credentials GROUP BY integration_code HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS integration_credentials_table_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'integration_credentials';
SELECT integration_code, encryption_version, created_by IS NOT NULL AS created_by_present, updated_by IS NOT NULL AS updated_by_present, created_at, updated_at FROM integration_credentials ORDER BY integration_code;
