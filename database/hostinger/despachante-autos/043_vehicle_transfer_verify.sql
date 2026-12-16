-- Verificação da Migration 043
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Migration 043 verify: execute depois da atualização; somente leitura.
SELECT DATABASE() AS selected_database;
SELECT 'MIGRATION_043_OK' AS status
WHERE (SELECT COUNT(*) FROM `u891593158_despachante`.`schema_migrations` WHERE name = '043_vehicle_transfer.sql') = 1
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`services` WHERE id = '43000000-0000-4000-8000-000000000001' AND code = 'VEHICLE_TRANSFER' AND is_active = 1 AND available_to_client = 1 AND available_to_partner = 1) = 1
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_versions` WHERE id = '43000000-0000-4000-8000-000000000002' AND service_id = '43000000-0000-4000-8000-000000000001' AND version_number = 1 AND status = 'PUBLISHED') = 1
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_ufs` WHERE service_id = '43000000-0000-4000-8000-000000000001' AND uf = 'SP' AND is_available = 1) = 1
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_form_fields` WHERE service_version_id = '43000000-0000-4000-8000-000000000002' AND field_key IN ('transfer.person_role','transfer.govbr_level','vehicle_target.plate','vehicle_target.renavam','transfer.vehicle_uf','transfer.document_type','transfer.debt_consultation')) = 7
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_billing_items` sbi JOIN `u891593158_despachante`.`billing_items` bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = '43000000-0000-4000-8000-000000000002' AND bi.code = 'VEHICLE_TRANSFER_SERVICE_FEE' AND bi.default_amount_cents = 7000 AND sbi.include_in_total = 1) = 1
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`technical_rules` WHERE service_version_id = '43000000-0000-4000-8000-000000000002' AND id IN ('43000000-0000-4000-8000-000000000050','43000000-0000-4000-8000-000000000051','43000000-0000-4000-8000-000000000052') AND status = 'PUBLISHED') = 3
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`operational_workflow_steps` WHERE service_code = 'VEHICLE_TRANSFER' AND id LIKE '43000000-%' AND is_active = 1) = 5;
SELECT 'DEBT_TASK_CONDITION_OK' AS status
WHERE EXISTS (SELECT 1 FROM `u891593158_despachante`.`operational_workflow_steps` WHERE service_code = 'VEHICLE_TRANSFER' AND step_code = 'DEBT_REVIEW' AND condition_json = '{"field":"transfer.debt_consultation","operator":"TRUE"}');
SELECT service_code, step_code, sequence_no, required_document_codes_json FROM `u891593158_despachante`.`operational_workflow_steps` WHERE service_code = 'VEHICLE_TRANSFER' ORDER BY sequence_no;
