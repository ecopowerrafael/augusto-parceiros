-- Verificação da Migration 040
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

SELECT COUNT(*) AS migration_040_count FROM `u891593158_despachante`.`schema_migrations` WHERE name = '040_marketing_media.sql';
SELECT IF(COUNT(*) = 1, 'TABLE_OK', 'TABLE_MISSING') AS result FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media' AND engine = 'InnoDB' AND table_collation = 'utf8mb4_unicode_ci';
SELECT COUNT(*) AS marketing_media_columns FROM information_schema.columns WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media';
SELECT index_name, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS columns_in_index, non_unique FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media' GROUP BY index_name, non_unique;
SELECT COUNT(*) AS foreign_keys FROM information_schema.key_column_usage WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media' AND referenced_table_name IS NOT NULL;
SELECT IF(
  (SELECT COUNT(*) FROM `u891593158_despachante`.`schema_migrations` WHERE name = '040_marketing_media.sql') = 1
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media' AND engine = 'InnoDB' AND table_collation = 'utf8mb4_unicode_ci') = 1
  AND NOT EXISTS (
    SELECT e.column_name FROM (
      SELECT 'id' AS column_name,'char(36)' AS expected_type,'NO' AS expected_nullable,NULL AS expected_default,'0' AS auto_update
      UNION ALL SELECT 'title','varchar(180)','NO',NULL,'0'
      UNION ALL SELECT 'description','varchar(1000)','NO','', '0'
      UNION ALL SELECT 'category','varchar(80)','NO','GERAL','0'
      UNION ALL SELECT 'format','varchar(40)','NO','ARTE','0'
      UNION ALL SELECT 'audience','enum(''partners'',''representatives'',''both'')','NO','BOTH','0'
      UNION ALL SELECT 'include_qr','tinyint(1)','NO','0','0'
      UNION ALL SELECT 'qr_destination','enum(''general'',''client'',''partner'')','NO','GENERAL','0'
      UNION ALL SELECT 'original_path','varchar(500)','NO',NULL,'0'
      UNION ALL SELECT 'thumbnail_path','varchar(500)','NO',NULL,'0'
      UNION ALL SELECT 'mime_type','varchar(40)','NO',NULL,'0'
      UNION ALL SELECT 'width','int unsigned','NO',NULL,'0'
      UNION ALL SELECT 'height','int unsigned','NO',NULL,'0'
      UNION ALL SELECT 'qr_code','json','YES',NULL,'0'
      UNION ALL SELECT 'status','enum(''draft'',''published'',''inactive'')','NO','DRAFT','0'
      UNION ALL SELECT 'sort_order','int unsigned','NO','0','0'
      UNION ALL SELECT 'created_by','char(36)','YES',NULL,'0'
      UNION ALL SELECT 'published_by','char(36)','YES',NULL,'0'
      UNION ALL SELECT 'published_at','datetime','YES',NULL,'0'
      UNION ALL SELECT 'created_at','datetime','NO','current_timestamp()','0'
      UNION ALL SELECT 'updated_at','datetime','NO','current_timestamp()','1'
    ) e LEFT JOIN information_schema.columns c ON c.table_schema = 'u891593158_despachante' AND c.table_name = 'marketing_media' AND c.column_name = e.column_name
    WHERE c.column_name IS NULL OR c.is_nullable <> e.expected_nullable
      OR NOT ((e.expected_type = 'json' AND c.data_type IN ('json','longtext')) OR REPLACE(LOWER(c.column_type),'int(10)','int') = e.expected_type)
      OR (e.expected_default IS NULL AND c.column_default IS NOT NULL AND UPPER(TRIM(BOTH CHAR(39) FROM c.column_default)) <> 'NULL')
      OR (e.expected_default IS NOT NULL AND LOWER(REPLACE(TRIM(BOTH CHAR(39) FROM COALESCE(c.column_default,'')),'()','')) <> LOWER(REPLACE(e.expected_default,'()','')))
      OR (e.auto_update = '1' AND LOWER(c.extra) NOT LIKE '%on update current_timestamp%')
  )
  AND NOT EXISTS (
    SELECT e.index_name FROM (
      SELECT 'PRIMARY' AS index_name,'id' AS columns_in_order,0 AS non_unique
      UNION ALL SELECT 'idx_marketing_media_listing','status,audience,sort_order,created_at',1
    ) e LEFT JOIN (SELECT index_name,non_unique,GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') AS columns_in_order FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name = 'marketing_media' GROUP BY index_name,non_unique) i ON i.index_name=e.index_name
    WHERE i.index_name IS NULL OR i.non_unique <> e.non_unique OR i.columns_in_order <> e.columns_in_order
  )
  AND NOT EXISTS (
    SELECT e.constraint_name FROM (
      SELECT 'fk_marketing_media_created_by' AS constraint_name,'created_by' AS column_name,'users' AS referenced_table_name,'id' AS referenced_column_name,'SET NULL' AS delete_rule
      UNION ALL SELECT 'fk_marketing_media_published_by','published_by','users','id','SET NULL'
    ) e LEFT JOIN information_schema.key_column_usage k ON k.table_schema = 'u891593158_despachante' AND k.table_name = 'marketing_media' AND k.constraint_name=e.constraint_name
    LEFT JOIN information_schema.referential_constraints r ON r.constraint_schema = DATABASE() AND r.table_name = k.table_name AND r.constraint_name = k.constraint_name
    WHERE k.constraint_name IS NULL OR k.column_name <> e.column_name OR k.referenced_table_name <> e.referenced_table_name OR k.referenced_column_name <> e.referenced_column_name OR r.delete_rule <> e.delete_rule
  ),
  'MIGRATION_040_OK', 'MIGRATION_040_REVIEW'
) AS result;
