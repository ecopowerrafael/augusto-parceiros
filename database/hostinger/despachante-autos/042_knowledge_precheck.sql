-- Guia veicular 042_precheck
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

SELECT required.name, IF(t.table_name IS NULL,'AUSENTE','PRESENTE') AS situacao
FROM (SELECT 'schema_migrations' AS name UNION ALL SELECT 'users' UNION ALL SELECT 'knowledge_versions') required
LEFT JOIN information_schema.tables t ON t.table_schema = 'u891593158_despachante' AND t.table_name=required.name;
-- Antes da primeira importação somente knowledge_versions pode estar ausente.
