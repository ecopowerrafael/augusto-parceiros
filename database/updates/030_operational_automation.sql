-- Migration 030: etapas operacionais, tarefas e notificações internas.
-- Importação manual pelo phpMyAdmin; não executar no startup.
USE `u891593158_doc`;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`operational_workflow_steps` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  service_code VARCHAR(80) NOT NULL,
  step_code VARCHAR(80) NOT NULL,
  name VARCHAR(180) NOT NULL,
  description VARCHAR(1000) NULL,
  sequence_no INT NOT NULL DEFAULT 1,
  condition_json JSON NOT NULL,
  required_document_codes_json JSON NOT NULL,
  responsible_role VARCHAR(32) NOT NULL DEFAULT 'ADMINISTRATOR',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_workflow_step (service_code, step_code),
  KEY idx_workflow_step_active (service_code, is_active, sequence_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_order_tasks` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  step_id CHAR(36) NULL,
  task_code VARCHAR(100) NOT NULL,
  task_type VARCHAR(40) NOT NULL,
  title VARCHAR(180) NOT NULL,
  description VARCHAR(1000) NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'OPEN',
  priority VARCHAR(16) NOT NULL DEFAULT 'NORMAL',
  assigned_user_id CHAR(36) NULL,
  due_at DATETIME NULL,
  metadata_json JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_service_order_task (order_id, task_code),
  KEY idx_service_order_tasks_queue (status, priority, due_at),
  CONSTRAINT fk_service_order_task_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE,
  CONSTRAINT fk_service_order_task_step FOREIGN KEY (step_id) REFERENCES `u891593158_doc`.`operational_workflow_steps`(id) ON DELETE SET NULL,
  CONSTRAINT fk_service_order_task_assignee FOREIGN KEY (assigned_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`user_notifications` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  order_id CHAR(36) NULL,
  event_key VARCHAR(120) NOT NULL,
  title VARCHAR(180) NOT NULL,
  body VARCHAR(1000) NOT NULL,
  read_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_notification_event (user_id, event_key),
  KEY idx_user_notifications_unread (user_id, read_at, created_at),
  CONSTRAINT fk_user_notification_user FOREIGN KEY (user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_notification_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `u891593158_doc`.`operational_workflow_steps` (id, service_code, step_code, name, description, sequence_no, condition_json, required_document_codes_json, responsible_role) VALUES
('03000000-0000-4000-8000-000000000001', 'ENGINE_REGISTRATION', 'DOCUMENT_REVIEW', 'Conferir documentos', 'Conferir os documentos recebidos antes do protocolo.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000002', 'ENGINE_REGISTRATION', 'LEGAL_DECLARATION', 'Preparar declaração', 'Conferir declaração de procedência lícita quando aplicável.', 2, '{"all":[{"field":"engine.has_invoice","operator":"EQUALS","value":"NO"}]}', '["LEGAL_DECLARATION"]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000011', 'ENGINE_NO_INVOICE', 'DOCUMENT_REVIEW', 'Conferir documentos', 'Conferir os documentos recebidos antes do protocolo sem nota fiscal.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000012', 'ENGINE_NO_INVOICE', 'LEGAL_DECLARATION', 'Preparar declaração', 'Conferir declaração de procedência lícita do motor sem nota fiscal.', 2, '{}', '["LEGAL_DECLARATION"]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000003', 'LOWERED_SUSPENSION', 'TECHNICAL_REVIEW', 'Revisar requisitos técnicos', 'Conferir dados técnicos e documentação da suspensão.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000004', 'SUSPENSION_V1', 'TECHNICAL_REVIEW', 'Revisar requisitos técnicos', 'Conferir dados técnicos e documentação da suspensão.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000005', 'OTHER_MODIFICATIONS', 'MODIFICATION_REVIEW', 'Revisar modificação', 'Conferir compatibilidade técnica e documentos da modificação.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000006', 'MODIFICATIONS_V1', 'MODIFICATION_REVIEW', 'Revisar modificação', 'Conferir compatibilidade técnica e documentos da modificação.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000007', 'MOTOR_V1', 'MOTOR_REVIEW', 'Revisar cadastro de motor', 'Conferir motor instalado e documentação relacionada.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000008', 'GNV_INSTALLATION', 'AUTHORIZATION', 'Acompanhar autorização', 'Acompanhar a autorização operacional quando aplicável.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000009', 'COLOR_CHANGE', 'AUTHORIZATION', 'Acompanhar autorização', 'Acompanhar a autorização operacional quando aplicável.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000010', 'WHEELS_TIRES', 'TECHNICAL_REVIEW', 'Revisar rodas e pneus', 'Conferir medidas, contato e limites aplicáveis.', 1, '{}', '[]', 'ADMINISTRATOR')
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), updated_at = UTC_TIMESTAMP();
INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '030_operational_automation.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '030_operational_automation.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('operational_workflow_steps', 'service_order_tasks', 'user_notifications')) = 3
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_tasks' AND column_name IN ('order_id','task_code','task_type','status','priority','metadata_json')) = 6
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`operational_workflow_steps` WHERE id LIKE '03000000-%') = 12;
