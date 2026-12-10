-- Pré-verificação portátil da Migration 035; o gerador substitui __DOCMOTOR_DATABASE__.
SELECT DATABASE() AS selected_database;
SELECT VERSION() AS mysql_version;
SELECT table_name, IF(COUNT(*) = 1, 'PRESENT', 'MISSING') AS table_state
FROM information_schema.tables
WHERE table_schema = '__DOCMOTOR_DATABASE__'
  AND table_name IN ('users', 'schema_migrations', 'brand_configurations')
GROUP BY table_name;
SELECT COUNT(*) AS migration_035_count FROM `__DOCMOTOR_DATABASE__`.`schema_migrations` WHERE name = '035_brand_configurations.sql';
SELECT column_name, column_type, is_nullable, column_default, extra FROM information_schema.columns WHERE table_schema = '__DOCMOTOR_DATABASE__' AND table_name = 'brand_configurations' ORDER BY ordinal_position;
SELECT table_name, index_name, non_unique, GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') AS index_columns FROM information_schema.statistics WHERE table_schema = '__DOCMOTOR_DATABASE__' AND table_name = 'brand_configurations' GROUP BY table_name, index_name;
SELECT engine, table_collation FROM information_schema.tables WHERE table_schema = '__DOCMOTOR_DATABASE__' AND table_name = 'brand_configurations';
SELECT 'No data is changed by this precheck.' AS safety_note;
