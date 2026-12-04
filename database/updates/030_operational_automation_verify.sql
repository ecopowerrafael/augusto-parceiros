-- Verify somente leitura da Migration 030.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS migration_030_count FROM `u891593158_doc`.`schema_migrations` WHERE name = '030_operational_automation.sql';
SELECT 12 AS expected_seeded_workflow_steps,
       (SELECT COUNT(*) FROM `u891593158_doc`.`operational_workflow_steps` ws WHERE ws.id LIKE '03000000-%') AS actual_seeded_workflow_steps;
SELECT required_object, CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables t WHERE t.table_schema = 'u891593158_doc' AND t.table_name = required_object) THEN 'PRESENT' ELSE 'MISSING' END AS status FROM (SELECT 'operational_workflow_steps' AS required_object UNION ALL SELECT 'service_order_tasks' UNION ALL SELECT 'user_notifications') required_objects;
SELECT required_column, CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns c WHERE c.table_schema = 'u891593158_doc' AND c.table_name = required_column.table_name AND c.column_name = required_column.column_name) THEN 'PRESENT' ELSE 'MISSING' END AS status FROM (SELECT 'operational_workflow_steps' AS table_name, 'service_code' AS column_name, 'operational_workflow_steps.service_code' AS required_column UNION ALL SELECT 'operational_workflow_steps','step_code','operational_workflow_steps.step_code' UNION ALL SELECT 'operational_workflow_steps','condition_json','operational_workflow_steps.condition_json' UNION ALL SELECT 'operational_workflow_steps','required_document_codes_json','operational_workflow_steps.required_document_codes_json' UNION ALL SELECT 'operational_workflow_steps','responsible_role','operational_workflow_steps.responsible_role' UNION ALL SELECT 'service_order_tasks','order_id','service_order_tasks.order_id' UNION ALL SELECT 'service_order_tasks','step_id','service_order_tasks.step_id' UNION ALL SELECT 'service_order_tasks','task_code','service_order_tasks.task_code' UNION ALL SELECT 'service_order_tasks','task_type','service_order_tasks.task_type' UNION ALL SELECT 'service_order_tasks','status','service_order_tasks.status' UNION ALL SELECT 'service_order_tasks','priority','service_order_tasks.priority' UNION ALL SELECT 'service_order_tasks','assigned_user_id','service_order_tasks.assigned_user_id' UNION ALL SELECT 'service_order_tasks','metadata_json','service_order_tasks.metadata_json' UNION ALL SELECT 'user_notifications','user_id','user_notifications.user_id' UNION ALL SELECT 'user_notifications','order_id','user_notifications.order_id' UNION ALL SELECT 'user_notifications','event_key','user_notifications.event_key' UNION ALL SELECT 'user_notifications','title','user_notifications.title' UNION ALL SELECT 'user_notifications','body','user_notifications.body' UNION ALL SELECT 'user_notifications','read_at','user_notifications.read_at') required_column;
SELECT table_name, index_name, non_unique FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name IN ('operational_workflow_steps', 'service_order_tasks', 'user_notifications') AND index_name IN ('PRIMARY','uq_workflow_step','uq_service_order_task','uq_user_notification_event','idx_service_order_tasks_queue','idx_user_notifications_unread') GROUP BY table_name, index_name, non_unique;
SELECT constraint_name, table_name, referenced_table_name, CASE WHEN COUNT(*) > 0 THEN 'PRESENT' ELSE 'MISSING' END AS status FROM information_schema.key_column_usage WHERE table_schema = 'u891593158_doc' AND referenced_table_schema = 'u891593158_doc' AND constraint_name IN ('fk_service_order_task_order','fk_service_order_task_step','fk_service_order_task_assignee','fk_user_notification_user','fk_user_notification_order') GROUP BY constraint_name, table_name, referenced_table_name;
SELECT COUNT(*) AS duplicate_workflow_steps FROM (SELECT service_code, step_code FROM `u891593158_doc`.`operational_workflow_steps` GROUP BY service_code, step_code HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS duplicate_order_tasks FROM (SELECT order_id, task_code FROM `u891593158_doc`.`service_order_tasks` GROUP BY order_id, task_code HAVING COUNT(*) > 1) duplicates;
SELECT 'operational_workflow_steps' AS table_name, COUNT(*) AS seeded_rows FROM `u891593158_doc`.`operational_workflow_steps` ws WHERE ws.id LIKE '03000000-%';
SELECT expected.service_code AS expected_service_code, expected.step_code AS expected_step_code,
       CASE WHEN ws.id IS NULL THEN 'MISSING' ELSE 'PRESENT' END AS status
FROM (
  SELECT 'ENGINE_REGISTRATION' AS service_code, 'DOCUMENT_REVIEW' AS step_code UNION ALL
  SELECT 'ENGINE_REGISTRATION', 'LEGAL_DECLARATION' UNION ALL
  SELECT 'ENGINE_NO_INVOICE', 'DOCUMENT_REVIEW' UNION ALL
  SELECT 'ENGINE_NO_INVOICE', 'LEGAL_DECLARATION' UNION ALL
  SELECT 'LOWERED_SUSPENSION', 'TECHNICAL_REVIEW' UNION ALL
  SELECT 'SUSPENSION_V1', 'TECHNICAL_REVIEW' UNION ALL
  SELECT 'OTHER_MODIFICATIONS', 'MODIFICATION_REVIEW' UNION ALL
  SELECT 'MODIFICATIONS_V1', 'MODIFICATION_REVIEW' UNION ALL
  SELECT 'MOTOR_V1', 'MOTOR_REVIEW' UNION ALL
  SELECT 'GNV_INSTALLATION', 'AUTHORIZATION' UNION ALL
  SELECT 'COLOR_CHANGE', 'AUTHORIZATION' UNION ALL
  SELECT 'WHEELS_TIRES', 'TECHNICAL_REVIEW'
) expected
LEFT JOIN `u891593158_doc`.`operational_workflow_steps` ws
  ON ws.service_code = expected.service_code AND ws.step_code = expected.step_code AND ws.id LIKE '03000000-%'
ORDER BY expected.service_code, expected.step_code;
SELECT ws.id AS workflow_step_id, ws.service_code, ws.step_code, ws.condition_json, ws.required_document_codes_json, ws.responsible_role
FROM `u891593158_doc`.`operational_workflow_steps` ws
WHERE ws.id IN ('03000000-0000-4000-8000-000000000002', '03000000-0000-4000-8000-000000000012')
ORDER BY ws.id;
