/* global console */
import fs from 'node:fs/promises'

const filename = 'migrations/038_notifications.sql'
const sql = await fs.readFile(filename, 'utf8')
const definitions = [...sql.matchAll(/CREATE TABLE IF NOT EXISTS (\w+) \(([\s\S]*?)\) ENGINE=InnoDB[^;]*;/g)]
const tableNames = definitions.map((match) => match[1])
if (tableNames.length !== 9) throw new Error('Expected the nine notification tables')
const quote = (value) => "'" + value.replaceAll("'", "''") + "'"
const union = (rows) => rows.map((row, index) => 'SELECT ' + Object.entries(row).map(([name, value]) => quote(String(value)) + (index ? '' : ' AS ' + name)).join(', ')).join('\nUNION ALL\n')
const columns = []
const indexes = []
const foreignKeys = []
for (const [, table, body] of definitions) {
  for (const line of body.split('\n').map((line) => line.trim())) {
    const column = /^(\w+) ((?:ENUM\([^)]*\)|CHAR\(\d+\)|VARCHAR\(\d+\)|DATETIME(?:\(\d+\))?|TINYINT(?:\(1\))?(?: UNSIGNED)?|JSON))(?: CHARACTER SET ascii COLLATE ascii_bin)? (NOT NULL|NULL)/i.exec(line)
    if (column) {
      const [, name, type, nullable] = column
      const defaultMatch = / DEFAULT (CURRENT_TIMESTAMP(?:\(3\))?|'[^']*'|[01])/.exec(line)
      columns.push({ table_name: table, column_name: name, type: type.toLowerCase().replace('tinyint unsigned', 'tinyint unsigned'), nullable: nullable === 'NULL' ? 'YES' : 'NO',
        expected_default: defaultMatch?.[1].replaceAll("'", '').toLowerCase() ?? '', has_default: Number(Boolean(defaultMatch)), auto_update: Number(line.includes('ON UPDATE')), ascii_binary: Number(line.includes('ascii_bin')) })
      if (line.includes('PRIMARY KEY')) indexes.push({ table_name: table, index_name: 'PRIMARY', columns_in_index: name, non_unique: 0 })
    }
    const index = /^(?:(UNIQUE )?KEY (\w+)|PRIMARY KEY) \(([^)]+)\)/.exec(line)
    if (index) indexes.push({ table_name: table, index_name: index[2] || 'PRIMARY', columns_in_index: index[3].replaceAll(' ', ''), non_unique: index[1] || !index[2] ? 0 : 1 })
    const foreign = /^CONSTRAINT (\w+) FOREIGN KEY \((\w+)\) REFERENCES (\w+)\((\w+)\) ON DELETE (CASCADE|SET NULL)/.exec(line)
    if (foreign) foreignKeys.push({ table_name: table, constraint_name: foreign[1], column_name: foreign[2], referenced_table_name: foreign[3], referenced_column_name: foreign[4], delete_rule: foreign[5] })
  }
}
const schema = 'DATABASE()'
const tableList = tableNames.map(quote).join(',')
const expectedTables = union(tableNames.map((table_name) => ({ table_name })))
const missingTables = `SELECT e.table_name FROM (\n${expectedTables}\n) e LEFT JOIN information_schema.tables t
  ON t.table_schema=${schema} AND t.table_name=e.table_name
  WHERE t.table_name IS NULL OR t.engine<>'InnoDB' OR t.table_collation<>'utf8mb4_unicode_ci'`
const normalizedType = "REPLACE(REPLACE(REPLACE(LOWER(c.column_type),'tinyint(3)','tinyint'),'tinyint(4)','tinyint'),'tinyint(1)','tinyint')"
const expectedType = "REPLACE(e.type,'tinyint(1)','tinyint')"
const defaultValue = "LOWER(REPLACE(REPLACE(TRIM(BOTH CHAR(39) FROM COALESCE(c.column_default,'')),'()',''),'(3)',''))"
const expectedDefault = "REPLACE(REPLACE(e.expected_default,'()',''),'(3)','')"
const missingColumns = `SELECT e.table_name,e.column_name FROM (\n${union(columns)}\n) e LEFT JOIN information_schema.columns c
  ON c.table_schema=${schema} AND c.table_name=e.table_name AND c.column_name=e.column_name
  WHERE c.column_name IS NULL OR c.is_nullable<>e.nullable
    OR NOT (${normalizedType}=${expectedType} OR (e.type='json' AND c.data_type IN ('json','longtext')))
    OR (e.has_default='1' AND ${defaultValue}<>${expectedDefault})
    OR (e.has_default='0' AND c.column_default IS NOT NULL AND UPPER(c.column_default)<>'NULL')
    OR (e.auto_update='1' AND LOWER(c.extra) NOT LIKE '%on update current_timestamp%')
    OR (e.ascii_binary='1' AND c.collation_name<>'ascii_bin')`
const missingIndexes = `SELECT e.table_name,e.index_name FROM (\n${union(indexes)}\n) e LEFT JOIN
  (SELECT table_name,index_name,non_unique,GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') AS columns_in_index
   FROM information_schema.statistics WHERE table_schema=${schema} AND table_name IN (${tableList})
   GROUP BY table_name,index_name,non_unique) i
  ON i.table_name=e.table_name AND i.index_name=e.index_name
  WHERE i.index_name IS NULL OR i.non_unique<>e.non_unique OR i.columns_in_index<>e.columns_in_index`
const missingFks = `SELECT e.table_name,e.constraint_name FROM (\n${union(foreignKeys)}\n) e LEFT JOIN information_schema.key_column_usage k
  ON k.table_schema=${schema} AND k.table_name=e.table_name AND k.constraint_name=e.constraint_name AND k.ordinal_position=1
  LEFT JOIN information_schema.referential_constraints r
  ON r.constraint_schema=${schema} AND r.table_name=k.table_name AND r.constraint_name=k.constraint_name
  WHERE k.column_name IS NULL OR k.column_name<>e.column_name OR k.referenced_table_schema<>${schema}
    OR k.referenced_table_name<>e.referenced_table_name OR k.referenced_column_name<>e.referenced_column_name OR r.delete_rule<>e.delete_rule
    OR (SELECT COUNT(*) FROM information_schema.key_column_usage x WHERE x.table_schema=${schema} AND x.table_name=e.table_name AND x.constraint_name=e.constraint_name)<>1`
const checks = [missingTables, missingColumns, missingIndexes, missingFks]
const integrity = checks.map((check) => `NOT EXISTS (\n${check}\n)`).join('\nAND ')
const finalInsert = `INSERT INTO schema_migrations (name)
SELECT '038_notifications.sql'
WHERE NOT EXISTS (SELECT 1 FROM schema_migrations WHERE name = '038_notifications.sql')
AND ${integrity}
AND (SELECT COUNT(*) FROM notification_settings WHERE id=1 AND started_at IS NOT NULL AND JSON_VALID(automatic_channels))=1;
`
const main = sql.slice(0, sql.lastIndexOf('INSERT INTO schema_migrations')) + finalInsert
await fs.writeFile(filename, main)
const precheck = `-- Somente leitura. Estruturas ausentes são exibidas sem consultar seu conteúdo.
SELECT VERSION() AS database_version;
SELECT e.table_name,IF(t.table_name IS NULL,'MISSING_REQUIRED_TABLE','BASE_TABLE_OK') AS result
FROM (SELECT 'users' AS table_name UNION ALL SELECT 'sessions' UNION ALL SELECT 'schema_migrations'
  UNION ALL SELECT 'order_events' UNION ALL SELECT 'service_order_document_events' UNION ALL SELECT 'audit_logs'
  UNION ALL SELECT 'wallet_ledger' UNION ALL SELECT 'referral_attributions' UNION ALL SELECT 'representative_partner_links'
  UNION ALL SELECT 'budgets' UNION ALL SELECT 'service_orders' UNION ALL SELECT 'order_payments'
  UNION ALL SELECT 'partner_companies' UNION ALL SELECT 'company_members'
  UNION ALL SELECT 'service_order_documents' UNION ALL SELECT 'service_order_document_requests') e
LEFT JOIN information_schema.tables t ON t.table_schema=DATABASE() AND t.table_name=e.table_name;
SELECT e.table_name,IF(t.table_name IS NULL,'WILL_CREATE','PRESENT_REVIEW_VERIFY') AS result
FROM (${expectedTables}) e LEFT JOIN information_schema.tables t ON t.table_schema=DATABASE() AND t.table_name=e.table_name;
-- Se houver MISSING_REQUIRED_TABLE, interromper a instalação.
`
const verify = `-- Somente leitura. Campos e índices ausentes são reportados mesmo após importação parcial.
SELECT COUNT(*) AS migration_038_count FROM schema_migrations WHERE name='038_notifications.sql';
${checks.map((check) => check + ';').join('\n\n')}
SELECT IF((SELECT COUNT(*) FROM schema_migrations WHERE name='038_notifications.sql')=1
AND ${integrity},'MIGRATION_038_OK','MIGRATION_038_REVIEW_REQUIRED') AS result;
`
await fs.writeFile('database/hostinger/038_notifications_precheck.source.sql', precheck)
await fs.writeFile('database/hostinger/038_notifications_verify.source.sql', verify)
console.log(`${columns.length} columns, ${indexes.length} indexes and ${foreignKeys.length} foreign keys validated by generated SQL.`)
