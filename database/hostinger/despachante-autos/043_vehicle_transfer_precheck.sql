-- Pré-verificação da Migration 043
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Migration 043 precheck: somente leitura. Execute antes da atualização no banco alvo.
SELECT DATABASE() AS selected_database;
SELECT table_name, engine, table_collation
FROM information_schema.tables
WHERE table_schema = 'u891593158_despachante'
  AND table_name IN ('schema_migrations','services','service_versions','service_ufs','service_form_sections','service_form_fields','service_field_options','billing_items','service_billing_items','technical_rules','service_documents','service_messages','operational_workflow_steps');
SELECT 'DEPENDENCIES_OK' AS status
WHERE (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name IN ('schema_migrations','services','service_versions','service_ufs','service_form_sections','service_form_fields','service_field_options','billing_items','service_billing_items','technical_rules','service_documents','service_messages','operational_workflow_steps')) = 13;
SELECT code, name, is_active, available_to_client, available_to_partner
FROM `u891593158_despachante`.`services` WHERE code = 'VEHICLE_TRANSFER';
SELECT 'SERVICE_ALREADY_PRESENT' AS status
WHERE EXISTS (SELECT 1 FROM `u891593158_despachante`.`services` WHERE code = 'VEHICLE_TRANSFER');
