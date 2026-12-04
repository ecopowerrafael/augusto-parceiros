-- Verify somente leitura da Migration 029.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_029_count
FROM `u891593158_doc`.`schema_migrations`
WHERE name = '029_document_templates.sql';
SELECT expected_table, CASE WHEN COUNT(t.table_name) = 1 THEN 'PRESENT' ELSE 'MISSING' END AS status
FROM (SELECT 'document_templates' AS expected_table UNION ALL SELECT 'document_representatives' UNION ALL SELECT 'document_generation_records') expected
LEFT JOIN information_schema.tables t ON t.table_schema = 'u891593158_doc' AND t.table_name = expected.expected_table
GROUP BY expected.expected_table;
SELECT expected_table, expected_columns, present_columns,
       CASE WHEN present_columns = expected_columns THEN 'PRESENT' ELSE 'MISSING_COLUMNS' END AS status
FROM (
  SELECT 'document_templates' AS expected_table, 12 AS expected_columns,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'document_templates' AND column_name IN ('code','name','document_type','service_codes_json','uf_code','content_text','base_file_storage_key','variables_json','required_fields_json','version_no','status','created_by')) AS present_columns
  UNION ALL
  SELECT 'document_representatives', 8,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'document_representatives' AND column_name IN ('full_name','cpf','rg','address','profession','marital_status','is_active','created_by'))
  UNION ALL
  SELECT 'document_generation_records', 9,
    (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'document_generation_records' AND column_name IN ('order_id','template_id','template_code','template_version','values_json','document_id','file_sha256','created_by','created_at'))
) columns_check;
SELECT expected_index, table_name,
       CASE WHEN COUNT(s.index_name) > 0 THEN 'PRESENT' ELSE 'MISSING' END AS status
FROM (
  SELECT 'document_templates:PRIMARY' AS expected_index, 'document_templates' AS table_name, 'PRIMARY' AS index_name
  UNION ALL SELECT 'document_templates:uq_document_template_version', 'document_templates', 'uq_document_template_version'
  UNION ALL SELECT 'document_templates:idx_document_templates_status', 'document_templates', 'idx_document_templates_status'
  UNION ALL SELECT 'document_representatives:PRIMARY', 'document_representatives', 'PRIMARY'
  UNION ALL SELECT 'document_generation_records:PRIMARY', 'document_generation_records', 'PRIMARY'
  UNION ALL SELECT 'document_generation_records:idx_document_generation_order', 'document_generation_records', 'idx_document_generation_order'
) expected
LEFT JOIN information_schema.statistics s ON s.table_schema = 'u891593158_doc' AND s.table_name = expected.table_name AND s.index_name = expected.index_name
GROUP BY expected_index, table_name;
SELECT expected_constraint, table_name,
       CASE WHEN COUNT(k.constraint_name) > 0 THEN 'PRESENT' ELSE 'MISSING' END AS status
FROM (
  SELECT 'fk_document_template_creator' AS expected_constraint, 'document_templates' AS table_name
  UNION ALL SELECT 'fk_document_representative_creator', 'document_representatives'
  UNION ALL SELECT 'fk_document_generation_order', 'document_generation_records'
  UNION ALL SELECT 'fk_document_generation_template', 'document_generation_records'
  UNION ALL SELECT 'fk_document_generation_document', 'document_generation_records'
  UNION ALL SELECT 'fk_document_generation_creator', 'document_generation_records'
) expected
LEFT JOIN information_schema.key_column_usage k ON k.constraint_schema = 'u891593158_doc' AND k.table_name = expected.table_name AND k.constraint_name = expected.expected_constraint
GROUP BY expected_constraint, table_name;
SELECT COUNT(*) AS duplicate_template_versions
FROM (SELECT code, version_no FROM `u891593158_doc`.`document_templates` GROUP BY code, version_no HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS duplicate_generation_hashes
FROM (SELECT file_sha256 FROM `u891593158_doc`.`document_generation_records` GROUP BY file_sha256 HAVING COUNT(*) > 1) duplicates;
