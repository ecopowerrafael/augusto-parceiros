-- Verificação da Migration 045
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

SELECT 'MIGRATION_045_OK' AS result
WHERE (SELECT COUNT(*) FROM `u891593158_despachante`.`schema_migrations` WHERE name='045_vehicle_transfer_receipt_eligibility.sql')=1
AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_form_fields` f JOIN `u891593158_despachante`.`service_versions` v ON v.id=f.service_version_id JOIN `u891593158_despachante`.`services` s ON s.id=v.service_id WHERE s.code='VEHICLE_TRANSFER' AND v.status='PUBLISHED' AND f.field_key='transfer.document_type' AND f.label='Qual é o tipo de recibo de transferência do veículo?')=1
AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_field_options` o JOIN `u891593158_despachante`.`service_form_fields` f ON f.id=o.field_id JOIN `u891593158_despachante`.`service_versions` v ON v.id=f.service_version_id JOIN `u891593158_despachante`.`services` s ON s.id=v.service_id WHERE s.code='VEHICLE_TRANSFER' AND v.status='PUBLISHED' AND f.field_key='transfer.document_type' AND o.option_value IN ('CRV_PAPER','ATPV_E_DIGITAL','UNKNOWN') AND o.option_label IN ('Recibo verde antigo (CRV em papel)','Recibo digital (ATPV-e)','Não sei informar'))=3
AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_documents` d JOIN `u891593158_despachante`.`service_versions` v ON v.id=d.service_version_id JOIN `u891593158_despachante`.`services` s ON s.id=v.service_id WHERE s.code='VEHICLE_TRANSFER' AND v.status='PUBLISHED' AND d.document_code='SALE_DOCUMENT' AND d.requirement_type='MANUAL_REVIEW')=1
AND (SELECT COUNT(*) FROM `u891593158_despachante`.`technical_rules` WHERE id IN ('45000000-0000-4000-8000-000000000050','45000000-0000-4000-8000-000000000051'))=2
AND (SELECT COUNT(*) FROM `u891593158_despachante`.`operational_workflow_steps` WHERE service_code='VEHICLE_TRANSFER' AND step_code='DOCUMENT_REVIEW' AND JSON_CONTAINS(required_document_codes_json, '"SALE_DOCUMENT"'))=0;
