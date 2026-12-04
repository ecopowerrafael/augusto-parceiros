-- Precheck somente leitura da Migration 030.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT table_name, table_type FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('service_orders', 'users', 'operational_workflow_steps', 'service_order_tasks', 'user_notifications');
SELECT table_name, column_name, column_type FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name IN ('operational_workflow_steps', 'service_order_tasks', 'user_notifications') ORDER BY table_name, ordinal_position;
SELECT COUNT(*) AS migration_030_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '030_operational_automation.sql';
