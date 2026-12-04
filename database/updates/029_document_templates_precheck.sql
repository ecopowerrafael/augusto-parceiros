-- Precheck somente leitura da Migration 029.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT table_name, table_type, CASE WHEN table_name IS NOT NULL THEN 'PRESENT' ELSE 'MISSING' END AS status
FROM information_schema.tables
WHERE table_schema = 'u891593158_doc'
  AND table_name IN ('document_templates', 'document_representatives', 'document_generation_records');
SELECT expected_table, CASE WHEN COUNT(t.table_name) = 1 THEN 'PRESENT' ELSE 'MISSING' END AS status
FROM (SELECT 'document_templates' AS expected_table UNION ALL SELECT 'document_representatives' UNION ALL SELECT 'document_generation_records') expected
LEFT JOIN information_schema.tables t ON t.table_schema = 'u891593158_doc' AND t.table_name = expected.expected_table
GROUP BY expected.expected_table;
SELECT table_name, column_name, column_type, is_nullable, column_key
FROM information_schema.columns
WHERE table_schema = 'u891593158_doc'
  AND table_name IN ('document_templates', 'document_representatives', 'document_generation_records')
ORDER BY table_name, ordinal_position;
SELECT table_name, index_name, non_unique, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS columns_in_index
FROM information_schema.statistics
WHERE table_schema = 'u891593158_doc'
  AND table_name IN ('document_templates', 'document_representatives', 'document_generation_records')
GROUP BY table_name, index_name, non_unique
ORDER BY table_name, index_name;
SELECT constraint_name, table_name, column_name, referenced_table_name, referenced_column_name
FROM information_schema.key_column_usage
WHERE constraint_schema = 'u891593158_doc'
  AND table_name IN ('document_templates', 'document_representatives', 'document_generation_records')
  AND referenced_table_name IS NOT NULL
ORDER BY table_name, constraint_name, ordinal_position;
SELECT COUNT(*) AS migration_029_count
FROM `u891593158_doc`.`schema_migrations`
WHERE name = '029_document_templates.sql';
