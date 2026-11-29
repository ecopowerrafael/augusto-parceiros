-- Pré-verificação somente leitura da Migration 015.
SELECT VERSION() AS mysql_version;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS schema_migrations_table_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations';
SELECT COUNT(*) AS migration_015_already_registered FROM schema_migrations WHERE name = '015_integration_credentials.sql';
SELECT COUNT(*) AS users_table_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'users';
SELECT COUNT(*) AS integration_credentials_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'integration_credentials';
SELECT column_name, column_type, is_nullable FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'integration_credentials' ORDER BY ordinal_position;
