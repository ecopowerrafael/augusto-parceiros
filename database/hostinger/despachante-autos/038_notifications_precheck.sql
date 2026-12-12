-- Pré-verificação da Migration 038
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Somente leitura. Estruturas ausentes são exibidas sem consultar seu conteúdo.
SELECT VERSION() AS database_version;
SELECT e.table_name,IF(t.table_name IS NULL,'MISSING_REQUIRED_TABLE','BASE_TABLE_OK') AS result
FROM (SELECT 'users' AS table_name UNION ALL SELECT 'sessions' UNION ALL SELECT 'schema_migrations'
  UNION ALL SELECT 'order_events' UNION ALL SELECT 'service_order_document_events' UNION ALL SELECT 'audit_logs'
  UNION ALL SELECT 'wallet_ledger' UNION ALL SELECT 'referral_attributions' UNION ALL SELECT 'representative_partner_links'
  UNION ALL SELECT 'budgets' UNION ALL SELECT 'service_orders' UNION ALL SELECT 'order_payments'
  UNION ALL SELECT 'partner_companies' UNION ALL SELECT 'company_members'
  UNION ALL SELECT 'service_order_documents' UNION ALL SELECT 'service_order_document_requests') e
LEFT JOIN information_schema.tables t ON t.table_schema = 'u891593158_despachante' AND t.table_name=e.table_name;
SELECT e.table_name,IF(t.table_name IS NULL,'WILL_CREATE','PRESENT_REVIEW_VERIFY') AS result
FROM (SELECT 'notification_settings' AS table_name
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
SELECT 'notification_attempts') e LEFT JOIN information_schema.tables t ON t.table_schema = 'u891593158_despachante' AND t.table_name=e.table_name;
-- Se houver MISSING_REQUIRED_TABLE, interromper a instalação.
