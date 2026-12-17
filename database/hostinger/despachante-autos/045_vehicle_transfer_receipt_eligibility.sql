-- Atualização da Migration 045
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Migration 045: regras de elegibilidade e documentos operacionais da transferência.
-- Atualiza somente a configuração publicada; não altera pedidos, pagamentos ou snapshots.
UPDATE `u891593158_despachante`.`service_form_fields` f
JOIN `u891593158_despachante`.`service_versions` v ON v.id = f.service_version_id AND v.status = 'PUBLISHED'
JOIN `u891593158_despachante`.`services` s ON s.id = v.service_id AND s.code = 'VEHICLE_TRANSFER'
SET f.label = 'Qual é o tipo de recibo de transferência do veículo?',
    f.description = 'Essa informação define se o atendimento pode ser contratado.'
WHERE f.field_key = 'transfer.document_type';

UPDATE `u891593158_despachante`.`service_field_options` o
JOIN `u891593158_despachante`.`service_form_fields` f ON f.id = o.field_id AND f.field_key = 'transfer.document_type'
JOIN `u891593158_despachante`.`service_versions` v ON v.id = f.service_version_id AND v.status = 'PUBLISHED'
JOIN `u891593158_despachante`.`services` s ON s.id = v.service_id AND s.code = 'VEHICLE_TRANSFER'
SET o.option_label = CASE o.option_value
  WHEN 'CRV_PAPER' THEN 'Recibo verde antigo (CRV em papel)'
  WHEN 'ATPV_E_DIGITAL' THEN 'Recibo digital (ATPV-e)'
  WHEN 'UNKNOWN' THEN 'Não sei informar'
  ELSE o.option_label END
WHERE o.option_value IN ('CRV_PAPER', 'ATPV_E_DIGITAL', 'UNKNOWN');

UPDATE `u891593158_despachante`.`service_documents` d
JOIN `u891593158_despachante`.`service_versions` v ON v.id = d.service_version_id AND v.status = 'PUBLISHED'
JOIN `u891593158_despachante`.`services` s ON s.id = v.service_id AND s.code = 'VEHICLE_TRANSFER'
SET d.requirement_type = 'MANUAL_REVIEW',
    d.condition_expression = NULL,
    d.name = 'ATPV-e operacional',
    d.description = 'Documento produzido e anexado pela equipe administrativa após a contratação.'
WHERE d.document_code = 'SALE_DOCUMENT';

UPDATE `u891593158_despachante`.`operational_workflow_steps`
SET required_document_codes_json = JSON_ARRAY('VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION'),
    description = 'Conferir o CRLV e a identificação. A ATPV-e é produzida e anexada pela equipe administrativa.'
WHERE service_code = 'VEHICLE_TRANSFER' AND step_code = 'DOCUMENT_REVIEW' AND is_active = 1;

UPDATE `u891593158_despachante`.`technical_rules` r
JOIN `u891593158_despachante`.`service_versions` v ON v.id = r.service_version_id AND v.status = 'PUBLISHED'
JOIN `u891593158_despachante`.`services` s ON s.id = v.service_id AND s.code = 'VEHICLE_TRANSFER'
SET r.conditions = '{"all":[{"field":"transfer.vehicle_uf","operator":"EQUALS","value":"SP"},{"field":"transfer.govbr_level","operator":"EQUALS","value":"SILVER_OR_GOLD"},{"field":"transfer.document_type","operator":"EQUALS","value":"ATPV_E_DIGITAL"}]}',
    r.description = 'Dados mínimos compatíveis com a comunicação de venda digital no escopo inicial do serviço.'
WHERE r.name = 'Comunicação de venda elegível para análise inicial';

INSERT INTO `u891593158_despachante`.`technical_rules` (id, service_id, service_version_id, name, description, conditions, technical_limits, expected_result, reference_text, status, priority, version)
SELECT '45000000-0000-4000-8000-000000000050', s.id, v.id, 'Recibo verde antigo não aceito', 'O recibo verde antigo (CRV em papel) não está disponível para contratação neste serviço.', '{"field":"transfer.document_type","operator":"EQUALS","value":"CRV_PAPER"}', '{}', 'OUT_OF_CRITERIA', 'Regra comercial da instalação; confirmar o procedimento oficial aplicável.', 'PUBLISHED', 15, 1
FROM `u891593158_despachante`.`services` s JOIN `u891593158_despachante`.`service_versions` v ON v.service_id = s.id AND v.status = 'PUBLISHED'
WHERE s.code = 'VEHICLE_TRANSFER' AND NOT EXISTS (SELECT 1 FROM `u891593158_despachante`.`technical_rules` WHERE id = '45000000-0000-4000-8000-000000000050');

INSERT INTO `u891593158_despachante`.`technical_rules` (id, service_id, service_version_id, name, description, conditions, technical_limits, expected_result, reference_text, status, priority, version)
SELECT '45000000-0000-4000-8000-000000000051', s.id, v.id, 'Tipo de recibo não confirmado', 'Confirme o tipo de recibo com o suporte antes de contratar o serviço.', '{"field":"transfer.document_type","operator":"EQUALS","value":"UNKNOWN"}', '{}', 'MANUAL_REVIEW', 'A equipe deve orientar o caso antes de qualquer pagamento.', 'PUBLISHED', 16, 1
FROM `u891593158_despachante`.`services` s JOIN `u891593158_despachante`.`service_versions` v ON v.service_id = s.id AND v.status = 'PUBLISHED'
WHERE s.code = 'VEHICLE_TRANSFER' AND NOT EXISTS (SELECT 1 FROM `u891593158_despachante`.`technical_rules` WHERE id = '45000000-0000-4000-8000-000000000051');

INSERT INTO `u891593158_despachante`.`schema_migrations`(name)
SELECT '045_vehicle_transfer_receipt_eligibility.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_despachante`.`schema_migrations` WHERE name = '045_vehicle_transfer_receipt_eligibility.sql')
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_form_fields` f JOIN `u891593158_despachante`.`service_versions` v ON v.id=f.service_version_id JOIN `u891593158_despachante`.`services` s ON s.id=v.service_id WHERE s.code='VEHICLE_TRANSFER' AND v.status='PUBLISHED' AND f.field_key='transfer.document_type' AND f.label='Qual é o tipo de recibo de transferência do veículo?') = 1
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`technical_rules` r JOIN `u891593158_despachante`.`service_versions` v ON v.id=r.service_version_id JOIN `u891593158_despachante`.`services` s ON s.id=v.service_id WHERE s.code='VEHICLE_TRANSFER' AND v.status='PUBLISHED' AND r.id IN ('45000000-0000-4000-8000-000000000050','45000000-0000-4000-8000-000000000051')) = 2;
