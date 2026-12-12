-- Pré-verificação da Migration 041
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Somente leitura. Interrompa se faltar uma dependência ou se a estrutura de users divergir.
SELECT VERSION() AS server_version, DATABASE() AS selected_database;
SELECT d.required_table, IF(t.table_name IS NULL,'MISSING','OK') AS dependency
FROM (SELECT 'users' required_table UNION ALL SELECT 'schema_migrations' UNION ALL SELECT 'integration_credentials'
 UNION ALL SELECT 'sessions' UNION ALL SELECT 'rate_limit_events' UNION ALL SELECT 'audit_logs') d
LEFT JOIN information_schema.tables t ON t.table_schema = 'u891593158_despachante' AND t.table_name=d.required_table;
SELECT column_name,column_type,is_nullable,column_key,collation_name FROM information_schema.columns
WHERE table_schema = 'u891593158_despachante' AND table_name='users' AND column_name IN ('id','password_hash','cpf','email','whatsapp');
SELECT table_name,engine,table_collation FROM information_schema.tables
WHERE table_schema = 'u891593158_despachante' AND table_name IN ('users','google_identities','google_auth_challenges');
