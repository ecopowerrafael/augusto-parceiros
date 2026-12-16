SELECT required.name, IF(t.table_name IS NULL,'AUSENTE','PRESENTE') AS situacao
FROM (SELECT 'schema_migrations' AS name UNION ALL SELECT 'users' UNION ALL SELECT 'knowledge_versions') required
LEFT JOIN information_schema.tables t ON t.table_schema=DATABASE() AND t.table_name=required.name;
-- Antes da primeira importação somente knowledge_versions pode estar ausente.
