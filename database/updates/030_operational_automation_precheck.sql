-- Precheck somente leitura da Migration 030.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT table_name, table_type FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('service_orders', 'users', 'operational_workflow_steps', 'service_order_tasks', 'user_notifications');
SELECT required_object, CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables t WHERE t.table_schema = 'u891593158_doc' AND t.table_name = required_object) THEN 'PRESENT' ELSE 'MISSING' END AS status FROM (SELECT 'service_orders' AS required_object UNION ALL SELECT 'users' UNION ALL SELECT 'operational_workflow_steps' UNION ALL SELECT 'service_order_tasks' UNION ALL SELECT 'user_notifications') required_objects;
SELECT table_name, column_name, column_type FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name IN ('operational_workflow_steps', 'service_order_tasks', 'user_notifications') ORDER BY table_name, ordinal_position;
SELECT COUNT(*) AS migration_030_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '030_operational_automation.sql';
SELECT 12 AS expected_seeded_workflow_steps;
