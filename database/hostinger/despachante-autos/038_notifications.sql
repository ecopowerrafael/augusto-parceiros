-- Atualização da Migration 038
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`notification_settings` (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  automatic_channels JSON NOT NULL,
  updated_by CHAR(36) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_notification_settings_user FOREIGN KEY (updated_by) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`notification_preferences` (
  user_id CHAR(36) NOT NULL,
  category ENUM('ACCOUNT','ORDERS','DOCUMENTS','FINANCE','REFERRALS','PROMOTIONS') NOT NULL,
  email_enabled TINYINT(1) NOT NULL,
  push_enabled TINYINT(1) NOT NULL,
  internal_enabled TINYINT(1) NOT NULL DEFAULT 1,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, category),
  CONSTRAINT fk_notification_preferences_user FOREIGN KEY (user_id) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`notification_subscriptions` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  endpoint_hash CHAR(64) NOT NULL,
  user_id CHAR(36) NOT NULL,
  session_id CHAR(36) NOT NULL,
  endpoint VARCHAR(2048) NOT NULL,
  p256dh VARCHAR(100) NOT NULL,
  auth_secret VARCHAR(32) NOT NULL,
  expires_at DATETIME NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_notification_push_endpoint (endpoint_hash),
  KEY idx_notification_push_user (user_id, expires_at),
  KEY idx_notification_push_session (session_id),
  CONSTRAINT fk_notification_push_user FOREIGN KEY (user_id) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE CASCADE,
  CONSTRAINT fk_notification_push_session FOREIGN KEY (session_id) REFERENCES `u891593158_despachante`.`sessions`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`notification_templates` (
  event_type VARCHAR(64) NOT NULL PRIMARY KEY,
  subject VARCHAR(180) NOT NULL,
  message VARCHAR(3000) NOT NULL,
  updated_by CHAR(36) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_notification_template_user FOREIGN KEY (updated_by) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`notification_campaigns` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  idempotency_key CHAR(64) NOT NULL,
  author_id CHAR(36) NULL,
  audience VARCHAR(24) NOT NULL,
  selection JSON NOT NULL,
  channels JSON NOT NULL,
  category ENUM('ACCOUNT','ORDERS','DOCUMENTS','FINANCE','REFERRALS','PROMOTIONS') NOT NULL,
  title VARCHAR(140) NOT NULL,
  message VARCHAR(1500) NOT NULL,
  destination VARCHAR(300) NOT NULL,
  test_only TINYINT(1) NOT NULL DEFAULT 0,
  cursor_user_id CHAR(36) NULL,
  expanded_at DATETIME NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_notification_campaign_request (idempotency_key),
  KEY idx_notification_campaign_history (created_at, id),
  KEY idx_notification_campaign_pending (expanded_at, created_at),
  CONSTRAINT fk_notification_campaign_author FOREIGN KEY (author_id) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`notification_events` (
  event_key VARCHAR(125) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_notification_events_retention (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`notifications` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  event_key VARCHAR(125) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  category ENUM('ACCOUNT','ORDERS','DOCUMENTS','FINANCE','REFERRALS','PROMOTIONS') NOT NULL,
  title VARCHAR(140) NOT NULL,
  message VARCHAR(1500) NOT NULL,
  service_name VARCHAR(180) NULL,
  display_status VARCHAR(80) NULL,
  destination VARCHAR(300) NOT NULL,
  scope_kind VARCHAR(24) NULL,
  scope_id CHAR(36) NULL,
  campaign_id CHAR(36) NULL,
  internal_visible TINYINT(1) NOT NULL DEFAULT 0,
  test_only TINYINT(1) NOT NULL DEFAULT 0,
  financial_environment ENUM('TEST','PRODUCTION') NULL,
  read_at DATETIME NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_notifications_event_user (event_key, user_id),
  KEY idx_notifications_user_history (user_id, internal_visible, created_at, id),
  KEY idx_notifications_user_unread (user_id, internal_visible, read_at),
  KEY idx_notifications_retention (created_at),
  KEY idx_notifications_campaign_history (campaign_id),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES `u891593158_despachante`.`users`(id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_campaign FOREIGN KEY (campaign_id) REFERENCES `u891593158_despachante`.`notification_campaigns`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`notification_deliveries` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  notification_id CHAR(36) NOT NULL,
  channel ENUM('INTERNAL','EMAIL','PUSH') NOT NULL,
  device_key CHAR(36) NOT NULL DEFAULT '',
  status ENUM('QUEUED','CLAIMED','SENDING','AVAILABLE','ACCEPTED','SIMULATED','FAILED','SKIPPED','UNKNOWN') NOT NULL DEFAULT 'QUEUED',
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  next_attempt_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  lease_token CHAR(36) NULL,
  lease_until DATETIME NULL,
  error_code VARCHAR(64) NULL,
  finished_at DATETIME NULL,
  UNIQUE KEY uq_notification_delivery_target (notification_id, channel, device_key),
  KEY idx_notification_delivery_queue (status, next_attempt_at, id),
  KEY idx_notification_delivery_lease (status, lease_until),
  CONSTRAINT fk_notification_delivery_notification FOREIGN KEY (notification_id) REFERENCES `u891593158_despachante`.`notifications`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_despachante`.`notification_attempts` (
  delivery_id CHAR(36) NOT NULL,
  attempt_no TINYINT UNSIGNED NOT NULL,
  outcome VARCHAR(24) NOT NULL,
  error_code VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (delivery_id, attempt_no),
  CONSTRAINT fk_notification_attempt_delivery FOREIGN KEY (delivery_id) REFERENCES `u891593158_despachante`.`notification_deliveries`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_despachante`.`notification_settings` (id, started_at, automatic_channels)
SELECT 1, UTC_TIMESTAMP(3), JSON_OBJECT()
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_despachante`.`notification_settings` WHERE id = 1);

INSERT INTO `u891593158_despachante`.`schema_migrations` (name)
SELECT '038_notifications.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_despachante`.`schema_migrations` WHERE name = '038_notifications.sql')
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
)
AND (SELECT COUNT(*) FROM `u891593158_despachante`.`notification_settings` WHERE id=1 AND started_at IS NOT NULL AND JSON_VALID(automatic_channels))=1;
