-- Verify somente leitura da Migration 029.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.
USE `u891593158_doc`;
SELECT 'u891593158_doc' AS selected_database;
SELECT VERSION() AS mysql_version;

SELECT COUNT(*) AS migration_029_count
FROM `u891593158_doc`.`schema_migrations` sm
WHERE sm.name = '029_document_templates.sql';

SELECT expected.expected_table,
       CASE WHEN COUNT(actual.table_name) = 1 THEN 'PRESENT' ELSE 'MISSING' END AS status
FROM (
  SELECT 'document_templates' AS expected_table
  UNION ALL SELECT 'document_representatives'
  UNION ALL SELECT 'document_generation_records'
) expected
LEFT JOIN information_schema.tables actual
  ON actual.table_schema = 'u891593158_doc'
 AND actual.table_name = expected.expected_table
GROUP BY expected.expected_table;

SELECT expected.expected_table,
       expected.expected_columns,
       COUNT(actual.column_name) AS present_columns,
       CASE WHEN COUNT(actual.column_name) = expected.expected_columns THEN 'PRESENT' ELSE 'MISSING_COLUMNS' END AS status
FROM (
  SELECT 'document_templates' AS expected_table, 16 AS expected_columns
  UNION ALL SELECT 'document_representatives', 11
  UNION ALL SELECT 'document_generation_records', 10
) expected
LEFT JOIN information_schema.columns actual
  ON actual.table_schema = 'u891593158_doc'
 AND actual.table_name = expected.expected_table
GROUP BY expected.expected_table, expected.expected_columns;

SELECT expected.expected_index,
       expected.table_name AS expected_table,
       CASE WHEN COUNT(actual.index_name) > 0 THEN 'PRESENT' ELSE 'MISSING' END AS status
FROM (
  SELECT 'document_templates:PRIMARY' AS expected_index, 'document_templates' AS table_name, 'PRIMARY' AS index_name
  UNION ALL SELECT 'document_templates:uq_document_template_version', 'document_templates', 'uq_document_template_version'
  UNION ALL SELECT 'document_templates:idx_document_templates_status', 'document_templates', 'idx_document_templates_status'
  UNION ALL SELECT 'document_representatives:PRIMARY', 'document_representatives', 'PRIMARY'
  UNION ALL SELECT 'document_generation_records:PRIMARY', 'document_generation_records', 'PRIMARY'
  UNION ALL SELECT 'document_generation_records:idx_document_generation_order', 'document_generation_records', 'idx_document_generation_order'
) expected
LEFT JOIN information_schema.statistics actual
  ON actual.table_schema = 'u891593158_doc'
 AND actual.table_name = expected.table_name
 AND actual.index_name = expected.index_name
GROUP BY expected.expected_index, expected.table_name;

SELECT COUNT(DISTINCT CONCAT(stats.table_name, ':', stats.index_name)) AS total_indexes_present
FROM information_schema.statistics stats
WHERE stats.table_schema = 'u891593158_doc'
  AND stats.table_name IN ('document_templates', 'document_representatives', 'document_generation_records');

SELECT expected.expected_constraint,
       expected.table_name AS expected_table,
       CASE WHEN COUNT(actual.constraint_name) > 0 THEN 'PRESENT' ELSE 'MISSING' END AS status
FROM (
  SELECT 'fk_document_template_creator' AS expected_constraint, 'document_templates' AS table_name
  UNION ALL SELECT 'fk_document_representative_creator', 'document_representatives'
  UNION ALL SELECT 'fk_document_generation_order', 'document_generation_records'
  UNION ALL SELECT 'fk_document_generation_template', 'document_generation_records'
  UNION ALL SELECT 'fk_document_generation_document', 'document_generation_records'
  UNION ALL SELECT 'fk_document_generation_creator', 'document_generation_records'
) expected
LEFT JOIN information_schema.key_column_usage actual
  ON actual.constraint_schema = 'u891593158_doc'
 AND actual.table_name = expected.table_name
 AND actual.constraint_name = expected.expected_constraint
 AND actual.referenced_table_schema = 'u891593158_doc'
GROUP BY expected.expected_constraint, expected.table_name;

SELECT COUNT(*) AS duplicate_template_versions
FROM (
  SELECT dt.code, dt.version_no
  FROM `u891593158_doc`.`document_templates` dt
  GROUP BY dt.code, dt.version_no
  HAVING COUNT(*) > 1
) duplicates;

-- Informativo: hashes iguais podem ser legítimos quando o conteúdo é idêntico.
SELECT COUNT(*) AS duplicate_generation_hash_groups_informational
FROM (
  SELECT dgr.file_sha256
  FROM `u891593158_doc`.`document_generation_records` dgr
  GROUP BY dgr.file_sha256
  HAVING COUNT(*) > 1
) duplicate_hashes;
