-- Verificação da Migration 038
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Somente leitura. Campos e índices ausentes são reportados mesmo após importação parcial.
SELECT COUNT(*) AS migration_038_count FROM `u891593158_despachante`.`schema_migrations` WHERE name='038_notifications.sql';
SELECT e.table_name FROM (
SELECT 'notification_settings' AS table_name
UNION ALL
SELECT 'notification_preferences'
UNION ALL
SELECT 'notification_subscriptions'
UNION ALL
SELECT 'notification_templates'
UNION ALL
SELECT 'notification_campaigns'
UNION ALL
SELECT 'notification_events'
UNION ALL
SELECT 'notifications'
UNION ALL
SELECT 'notification_deliveries'
UNION ALL
SELECT 'notification_attempts'
) e LEFT JOIN information_schema.tables t
  ON t.table_schema = 'u891593158_despachante' AND t.table_name=e.table_name
  WHERE t.table_name IS NULL OR t.engine<>'InnoDB' OR t.table_collation<>'utf8mb4_unicode_ci';

SELECT e.table_name,e.column_name FROM (
SELECT 'notification_settings' AS table_name, 'id' AS column_name, 'tinyint unsigned' AS type, 'NO' AS nullable, '' AS expected_default, '0' AS has_default, '0' AS auto_update, '0' AS ascii_binary
UNION ALL
SELECT 'notification_settings', 'started_at', 'datetime(3)', 'NO', 'current_timestamp(3)', '1', '0', '0'
UNION ALL
SELECT 'notification_settings', 'automatic_channels', 'json', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_settings', 'updated_by', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_settings', 'updated_at', 'datetime', 'NO', 'current_timestamp', '1', '1', '0'
UNION ALL
SELECT 'notification_preferences', 'user_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'category', 'enum(''account'',''orders'',''documents'',''finance'',''referrals'',''promotions'')', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'email_enabled', 'tinyint(1)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'push_enabled', 'tinyint(1)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'internal_enabled', 'tinyint(1)', 'NO', '1', '1', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'updated_at', 'datetime(3)', 'NO', 'current_timestamp(3)', '1', '1', '0'
UNION ALL
SELECT 'notification_subscriptions', 'id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'endpoint_hash', 'char(64)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'user_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'session_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'endpoint', 'varchar(2048)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'p256dh', 'varchar(100)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'auth_secret', 'varchar(32)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'expires_at', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'updated_at', 'datetime', 'NO', 'current_timestamp', '1', '1', '0'
UNION ALL
SELECT 'notification_templates', 'event_type', 'varchar(64)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_templates', 'subject', 'varchar(180)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_templates', 'message', 'varchar(3000)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_templates', 'updated_by', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_templates', 'updated_at', 'datetime', 'NO', 'current_timestamp', '1', '1', '0'
UNION ALL
SELECT 'notification_campaigns', 'id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'idempotency_key', 'char(64)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'author_id', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'audience', 'varchar(24)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'selection', 'json', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'channels', 'json', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'category', 'enum(''account'',''orders'',''documents'',''finance'',''referrals'',''promotions'')', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'title', 'varchar(140)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'message', 'varchar(1500)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'destination', 'varchar(300)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'test_only', 'tinyint(1)', 'NO', '0', '1', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'cursor_user_id', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'expanded_at', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'created_at', 'datetime(3)', 'NO', 'current_timestamp(3)', '1', '0', '0'
UNION ALL
SELECT 'notification_events', 'event_key', 'varchar(125)', 'NO', '', '0', '0', '1'
UNION ALL
SELECT 'notification_events', 'created_at', 'datetime', 'NO', 'current_timestamp', '1', '0', '0'
UNION ALL
SELECT 'notifications', 'id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'user_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'event_key', 'varchar(125)', 'NO', '', '0', '0', '1'
UNION ALL
SELECT 'notifications', 'event_type', 'varchar(64)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'category', 'enum(''account'',''orders'',''documents'',''finance'',''referrals'',''promotions'')', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'title', 'varchar(140)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'message', 'varchar(1500)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'service_name', 'varchar(180)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'display_status', 'varchar(80)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'destination', 'varchar(300)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'scope_kind', 'varchar(24)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'scope_id', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'campaign_id', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'internal_visible', 'tinyint(1)', 'NO', '0', '1', '0', '0'
UNION ALL
SELECT 'notifications', 'test_only', 'tinyint(1)', 'NO', '0', '1', '0', '0'
UNION ALL
SELECT 'notifications', 'financial_environment', 'enum(''test'',''production'')', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'read_at', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'created_at', 'datetime(3)', 'NO', 'current_timestamp(3)', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'notification_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'channel', 'enum(''internal'',''email'',''push'')', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'device_key', 'char(36)', 'NO', '', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'status', 'enum(''queued'',''claimed'',''sending'',''available'',''accepted'',''simulated'',''failed'',''skipped'',''unknown'')', 'NO', 'queued', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'attempts', 'tinyint unsigned', 'NO', '0', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'next_attempt_at', 'datetime', 'NO', 'current_timestamp', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'lease_token', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'lease_until', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'error_code', 'varchar(64)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'finished_at', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'delivery_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'attempt_no', 'tinyint unsigned', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'outcome', 'varchar(24)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'error_code', 'varchar(64)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'created_at', 'datetime', 'NO', 'current_timestamp', '1', '0', '0'
) e LEFT JOIN information_schema.columns c
  ON c.table_schema = 'u891593158_despachante' AND c.table_name=e.table_name AND c.column_name=e.column_name
  WHERE c.column_name IS NULL OR c.is_nullable<>e.nullable
    OR NOT (REPLACE(REPLACE(REPLACE(LOWER(c.column_type),'tinyint(3)','tinyint'),'tinyint(4)','tinyint'),'tinyint(1)','tinyint')=REPLACE(e.type,'tinyint(1)','tinyint') OR (e.type='json' AND c.data_type IN ('json','longtext')))
    OR (e.has_default='1' AND LOWER(REPLACE(REPLACE(TRIM(BOTH CHAR(39) FROM COALESCE(c.column_default,'')),'()',''),'(3)',''))<>REPLACE(REPLACE(e.expected_default,'()',''),'(3)',''))
    OR (e.has_default='0' AND c.column_default IS NOT NULL AND UPPER(c.column_default)<>'NULL')
    OR (e.auto_update='1' AND LOWER(c.extra) NOT LIKE '%on update current_timestamp%')
    OR (e.ascii_binary='1' AND c.collation_name<>'ascii_bin');

SELECT e.table_name,e.index_name FROM (
SELECT 'notification_settings' AS table_name, 'PRIMARY' AS index_name, 'id' AS columns_in_index, '0' AS non_unique
UNION ALL
SELECT 'notification_preferences', 'PRIMARY', 'user_id,category', '0'
UNION ALL
SELECT 'notification_subscriptions', 'PRIMARY', 'id', '0'
UNION ALL
SELECT 'notification_subscriptions', 'uq_notification_push_endpoint', 'endpoint_hash', '0'
UNION ALL
SELECT 'notification_subscriptions', 'idx_notification_push_user', 'user_id,expires_at', '1'
UNION ALL
SELECT 'notification_subscriptions', 'idx_notification_push_session', 'session_id', '1'
UNION ALL
SELECT 'notification_templates', 'PRIMARY', 'event_type', '0'
UNION ALL
SELECT 'notification_campaigns', 'PRIMARY', 'id', '0'
UNION ALL
SELECT 'notification_campaigns', 'uq_notification_campaign_request', 'idempotency_key', '0'
UNION ALL
SELECT 'notification_campaigns', 'idx_notification_campaign_history', 'created_at,id', '1'
UNION ALL
SELECT 'notification_campaigns', 'idx_notification_campaign_pending', 'expanded_at,created_at', '1'
UNION ALL
SELECT 'notification_events', 'PRIMARY', 'event_key', '0'
UNION ALL
SELECT 'notification_events', 'idx_notification_events_retention', 'created_at', '1'
UNION ALL
SELECT 'notifications', 'PRIMARY', 'id', '0'
UNION ALL
SELECT 'notifications', 'uq_notifications_event_user', 'event_key,user_id', '0'
UNION ALL
SELECT 'notifications', 'idx_notifications_user_history', 'user_id,internal_visible,created_at,id', '1'
UNION ALL
SELECT 'notifications', 'idx_notifications_user_unread', 'user_id,internal_visible,read_at', '1'
UNION ALL
SELECT 'notifications', 'idx_notifications_retention', 'created_at', '1'
UNION ALL
SELECT 'notifications', 'idx_notifications_campaign_history', 'campaign_id', '1'
UNION ALL
SELECT 'notification_deliveries', 'PRIMARY', 'id', '0'
UNION ALL
SELECT 'notification_deliveries', 'uq_notification_delivery_target', 'notification_id,channel,device_key', '0'
UNION ALL
SELECT 'notification_deliveries', 'idx_notification_delivery_queue', 'status,next_attempt_at,id', '1'
UNION ALL
SELECT 'notification_deliveries', 'idx_notification_delivery_lease', 'status,lease_until', '1'
UNION ALL
SELECT 'notification_attempts', 'PRIMARY', 'delivery_id,attempt_no', '0'
) e LEFT JOIN
  (SELECT table_name,index_name,non_unique,GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') AS columns_in_index
   FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name IN ('notification_settings','notification_preferences','notification_subscriptions','notification_templates','notification_campaigns','notification_events','notifications','notification_deliveries','notification_attempts')
   GROUP BY table_name,index_name,non_unique) i
  ON i.table_name=e.table_name AND i.index_name=e.index_name
  WHERE i.index_name IS NULL OR i.non_unique<>e.non_unique OR i.columns_in_index<>e.columns_in_index;

SELECT e.table_name,e.constraint_name FROM (
SELECT 'notification_settings' AS table_name, 'fk_notification_settings_user' AS constraint_name, 'updated_by' AS column_name, 'users' AS referenced_table_name, 'id' AS referenced_column_name, 'SET NULL' AS delete_rule
UNION ALL
SELECT 'notification_preferences', 'fk_notification_preferences_user', 'user_id', 'users', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_subscriptions', 'fk_notification_push_user', 'user_id', 'users', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_subscriptions', 'fk_notification_push_session', 'session_id', 'sessions', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_templates', 'fk_notification_template_user', 'updated_by', 'users', 'id', 'SET NULL'
UNION ALL
SELECT 'notification_campaigns', 'fk_notification_campaign_author', 'author_id', 'users', 'id', 'SET NULL'
UNION ALL
SELECT 'notifications', 'fk_notifications_user', 'user_id', 'users', 'id', 'CASCADE'
UNION ALL
SELECT 'notifications', 'fk_notifications_campaign', 'campaign_id', 'notification_campaigns', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_deliveries', 'fk_notification_delivery_notification', 'notification_id', 'notifications', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_attempts', 'fk_notification_attempt_delivery', 'delivery_id', 'notification_deliveries', 'id', 'CASCADE'
) e LEFT JOIN information_schema.key_column_usage k
  ON k.table_schema = 'u891593158_despachante' AND k.table_name=e.table_name AND k.constraint_name=e.constraint_name AND k.ordinal_position=1
  LEFT JOIN information_schema.referential_constraints r
  ON r.constraint_schema=DATABASE() AND r.table_name=k.table_name AND r.constraint_name=k.constraint_name
  WHERE k.column_name IS NULL OR k.column_name<>e.column_name OR k.referenced_table_schema<>DATABASE()
    OR k.referenced_table_name<>e.referenced_table_name OR k.referenced_column_name<>e.referenced_column_name OR r.delete_rule<>e.delete_rule
    OR (SELECT COUNT(*) FROM information_schema.key_column_usage x WHERE x.table_schema = 'u891593158_despachante' AND x.table_name=e.table_name AND x.constraint_name=e.constraint_name)<>1;
SELECT IF((SELECT COUNT(*) FROM `u891593158_despachante`.`schema_migrations` WHERE name='038_notifications.sql')=1
AND NOT EXISTS (
SELECT e.table_name FROM (
SELECT 'notification_settings' AS table_name
UNION ALL
SELECT 'notification_preferences'
UNION ALL
SELECT 'notification_subscriptions'
UNION ALL
SELECT 'notification_templates'
UNION ALL
SELECT 'notification_campaigns'
UNION ALL
SELECT 'notification_events'
UNION ALL
SELECT 'notifications'
UNION ALL
SELECT 'notification_deliveries'
UNION ALL
SELECT 'notification_attempts'
) e LEFT JOIN information_schema.tables t
  ON t.table_schema = 'u891593158_despachante' AND t.table_name=e.table_name
  WHERE t.table_name IS NULL OR t.engine<>'InnoDB' OR t.table_collation<>'utf8mb4_unicode_ci'
)
AND NOT EXISTS (
SELECT e.table_name,e.column_name FROM (
SELECT 'notification_settings' AS table_name, 'id' AS column_name, 'tinyint unsigned' AS type, 'NO' AS nullable, '' AS expected_default, '0' AS has_default, '0' AS auto_update, '0' AS ascii_binary
UNION ALL
SELECT 'notification_settings', 'started_at', 'datetime(3)', 'NO', 'current_timestamp(3)', '1', '0', '0'
UNION ALL
SELECT 'notification_settings', 'automatic_channels', 'json', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_settings', 'updated_by', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_settings', 'updated_at', 'datetime', 'NO', 'current_timestamp', '1', '1', '0'
UNION ALL
SELECT 'notification_preferences', 'user_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'category', 'enum(''account'',''orders'',''documents'',''finance'',''referrals'',''promotions'')', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'email_enabled', 'tinyint(1)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'push_enabled', 'tinyint(1)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'internal_enabled', 'tinyint(1)', 'NO', '1', '1', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'updated_at', 'datetime(3)', 'NO', 'current_timestamp(3)', '1', '1', '0'
UNION ALL
SELECT 'notification_subscriptions', 'id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'endpoint_hash', 'char(64)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'user_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'session_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'endpoint', 'varchar(2048)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'p256dh', 'varchar(100)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'auth_secret', 'varchar(32)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'expires_at', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'updated_at', 'datetime', 'NO', 'current_timestamp', '1', '1', '0'
UNION ALL
SELECT 'notification_templates', 'event_type', 'varchar(64)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_templates', 'subject', 'varchar(180)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_templates', 'message', 'varchar(3000)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_templates', 'updated_by', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_templates', 'updated_at', 'datetime', 'NO', 'current_timestamp', '1', '1', '0'
UNION ALL
SELECT 'notification_campaigns', 'id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'idempotency_key', 'char(64)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'author_id', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'audience', 'varchar(24)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'selection', 'json', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'channels', 'json', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'category', 'enum(''account'',''orders'',''documents'',''finance'',''referrals'',''promotions'')', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'title', 'varchar(140)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'message', 'varchar(1500)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'destination', 'varchar(300)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'test_only', 'tinyint(1)', 'NO', '0', '1', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'cursor_user_id', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'expanded_at', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'created_at', 'datetime(3)', 'NO', 'current_timestamp(3)', '1', '0', '0'
UNION ALL
SELECT 'notification_events', 'event_key', 'varchar(125)', 'NO', '', '0', '0', '1'
UNION ALL
SELECT 'notification_events', 'created_at', 'datetime', 'NO', 'current_timestamp', '1', '0', '0'
UNION ALL
SELECT 'notifications', 'id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'user_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'event_key', 'varchar(125)', 'NO', '', '0', '0', '1'
UNION ALL
SELECT 'notifications', 'event_type', 'varchar(64)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'category', 'enum(''account'',''orders'',''documents'',''finance'',''referrals'',''promotions'')', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'title', 'varchar(140)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'message', 'varchar(1500)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'service_name', 'varchar(180)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'display_status', 'varchar(80)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'destination', 'varchar(300)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'scope_kind', 'varchar(24)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'scope_id', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'campaign_id', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'internal_visible', 'tinyint(1)', 'NO', '0', '1', '0', '0'
UNION ALL
SELECT 'notifications', 'test_only', 'tinyint(1)', 'NO', '0', '1', '0', '0'
UNION ALL
SELECT 'notifications', 'financial_environment', 'enum(''test'',''production'')', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'read_at', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'created_at', 'datetime(3)', 'NO', 'current_timestamp(3)', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'notification_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'channel', 'enum(''internal'',''email'',''push'')', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'device_key', 'char(36)', 'NO', '', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'status', 'enum(''queued'',''claimed'',''sending'',''available'',''accepted'',''simulated'',''failed'',''skipped'',''unknown'')', 'NO', 'queued', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'attempts', 'tinyint unsigned', 'NO', '0', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'next_attempt_at', 'datetime', 'NO', 'current_timestamp', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'lease_token', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'lease_until', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'error_code', 'varchar(64)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'finished_at', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'delivery_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'attempt_no', 'tinyint unsigned', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'outcome', 'varchar(24)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'error_code', 'varchar(64)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'created_at', 'datetime', 'NO', 'current_timestamp', '1', '0', '0'
) e LEFT JOIN information_schema.columns c
  ON c.table_schema = 'u891593158_despachante' AND c.table_name=e.table_name AND c.column_name=e.column_name
  WHERE c.column_name IS NULL OR c.is_nullable<>e.nullable
    OR NOT (REPLACE(REPLACE(REPLACE(LOWER(c.column_type),'tinyint(3)','tinyint'),'tinyint(4)','tinyint'),'tinyint(1)','tinyint')=REPLACE(e.type,'tinyint(1)','tinyint') OR (e.type='json' AND c.data_type IN ('json','longtext')))
    OR (e.has_default='1' AND LOWER(REPLACE(REPLACE(TRIM(BOTH CHAR(39) FROM COALESCE(c.column_default,'')),'()',''),'(3)',''))<>REPLACE(REPLACE(e.expected_default,'()',''),'(3)',''))
    OR (e.has_default='0' AND c.column_default IS NOT NULL AND UPPER(c.column_default)<>'NULL')
    OR (e.auto_update='1' AND LOWER(c.extra) NOT LIKE '%on update current_timestamp%')
    OR (e.ascii_binary='1' AND c.collation_name<>'ascii_bin')
)
AND NOT EXISTS (
SELECT e.table_name,e.index_name FROM (
SELECT 'notification_settings' AS table_name, 'PRIMARY' AS index_name, 'id' AS columns_in_index, '0' AS non_unique
UNION ALL
SELECT 'notification_preferences', 'PRIMARY', 'user_id,category', '0'
UNION ALL
SELECT 'notification_subscriptions', 'PRIMARY', 'id', '0'
UNION ALL
SELECT 'notification_subscriptions', 'uq_notification_push_endpoint', 'endpoint_hash', '0'
UNION ALL
SELECT 'notification_subscriptions', 'idx_notification_push_user', 'user_id,expires_at', '1'
UNION ALL
SELECT 'notification_subscriptions', 'idx_notification_push_session', 'session_id', '1'
UNION ALL
SELECT 'notification_templates', 'PRIMARY', 'event_type', '0'
UNION ALL
SELECT 'notification_campaigns', 'PRIMARY', 'id', '0'
UNION ALL
SELECT 'notification_campaigns', 'uq_notification_campaign_request', 'idempotency_key', '0'
UNION ALL
SELECT 'notification_campaigns', 'idx_notification_campaign_history', 'created_at,id', '1'
UNION ALL
SELECT 'notification_campaigns', 'idx_notification_campaign_pending', 'expanded_at,created_at', '1'
UNION ALL
SELECT 'notification_events', 'PRIMARY', 'event_key', '0'
UNION ALL
SELECT 'notification_events', 'idx_notification_events_retention', 'created_at', '1'
UNION ALL
SELECT 'notifications', 'PRIMARY', 'id', '0'
UNION ALL
SELECT 'notifications', 'uq_notifications_event_user', 'event_key,user_id', '0'
UNION ALL
SELECT 'notifications', 'idx_notifications_user_history', 'user_id,internal_visible,created_at,id', '1'
UNION ALL
SELECT 'notifications', 'idx_notifications_user_unread', 'user_id,internal_visible,read_at', '1'
UNION ALL
SELECT 'notifications', 'idx_notifications_retention', 'created_at', '1'
UNION ALL
SELECT 'notifications', 'idx_notifications_campaign_history', 'campaign_id', '1'
UNION ALL
SELECT 'notification_deliveries', 'PRIMARY', 'id', '0'
UNION ALL
SELECT 'notification_deliveries', 'uq_notification_delivery_target', 'notification_id,channel,device_key', '0'
UNION ALL
SELECT 'notification_deliveries', 'idx_notification_delivery_queue', 'status,next_attempt_at,id', '1'
UNION ALL
SELECT 'notification_deliveries', 'idx_notification_delivery_lease', 'status,lease_until', '1'
UNION ALL
SELECT 'notification_attempts', 'PRIMARY', 'delivery_id,attempt_no', '0'
) e LEFT JOIN
  (SELECT table_name,index_name,non_unique,GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') AS columns_in_index
   FROM information_schema.statistics WHERE table_schema = 'u891593158_despachante' AND table_name IN ('notification_settings','notification_preferences','notification_subscriptions','notification_templates','notification_campaigns','notification_events','notifications','notification_deliveries','notification_attempts')
   GROUP BY table_name,index_name,non_unique) i
  ON i.table_name=e.table_name AND i.index_name=e.index_name
  WHERE i.index_name IS NULL OR i.non_unique<>e.non_unique OR i.columns_in_index<>e.columns_in_index
)
AND NOT EXISTS (
SELECT e.table_name,e.constraint_name FROM (
SELECT 'notification_settings' AS table_name, 'fk_notification_settings_user' AS constraint_name, 'updated_by' AS column_name, 'users' AS referenced_table_name, 'id' AS referenced_column_name, 'SET NULL' AS delete_rule
UNION ALL
SELECT 'notification_preferences', 'fk_notification_preferences_user', 'user_id', 'users', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_subscriptions', 'fk_notification_push_user', 'user_id', 'users', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_subscriptions', 'fk_notification_push_session', 'session_id', 'sessions', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_templates', 'fk_notification_template_user', 'updated_by', 'users', 'id', 'SET NULL'
UNION ALL
SELECT 'notification_campaigns', 'fk_notification_campaign_author', 'author_id', 'users', 'id', 'SET NULL'
UNION ALL
SELECT 'notifications', 'fk_notifications_user', 'user_id', 'users', 'id', 'CASCADE'
UNION ALL
SELECT 'notifications', 'fk_notifications_campaign', 'campaign_id', 'notification_campaigns', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_deliveries', 'fk_notification_delivery_notification', 'notification_id', 'notifications', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_attempts', 'fk_notification_attempt_delivery', 'delivery_id', 'notification_deliveries', 'id', 'CASCADE'
) e LEFT JOIN information_schema.key_column_usage k
  ON k.table_schema = 'u891593158_despachante' AND k.table_name=e.table_name AND k.constraint_name=e.constraint_name AND k.ordinal_position=1
  LEFT JOIN information_schema.referential_constraints r
  ON r.constraint_schema=DATABASE() AND r.table_name=k.table_name AND r.constraint_name=k.constraint_name
  WHERE k.column_name IS NULL OR k.column_name<>e.column_name OR k.referenced_table_schema<>DATABASE()
    OR k.referenced_table_name<>e.referenced_table_name OR k.referenced_column_name<>e.referenced_column_name OR r.delete_rule<>e.delete_rule
    OR (SELECT COUNT(*) FROM information_schema.key_column_usage x WHERE x.table_schema = 'u891593158_despachante' AND x.table_name=e.table_name AND x.constraint_name=e.constraint_name)<>1
),'MIGRATION_038_OK','MIGRATION_038_REVIEW_REQUIRED') AS result;
