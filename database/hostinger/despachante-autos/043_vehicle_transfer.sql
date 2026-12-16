-- Atualização da Migration 043
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

-- Migration 043: transferência de veículo e comunicação de venda.
-- Apenas dados declarativos; não altera pedidos, pagamentos ou snapshots históricos.

INSERT INTO `u891593158_despachante`.`services` (id, code, name, slug, short_description, detailed_description, category, service_type, availability_mode, is_active, available_to_client, available_to_partner, display_order, general_guidance)
VALUES ('43000000-0000-4000-8000-000000000001', 'VEHICLE_TRANSFER', 'Transferência de veículo', 'transferencia-de-veiculo', 'Comunicação de venda e orientação inicial para transferência digital em São Paulo.', 'O honorário inicial corresponde à comunicação de venda. Taxas públicas, débitos, vistorias e demais etapas da transferência completa são tratados separadamente, mediante orçamento e aceite.', 'Documentação veicular', 'MAIN', 'CONFIGURED', 1, 1, 1, 70, 'Disponibilidade inicial para veículos registrados em São Paulo; não representa promessa de conclusão ou aprovação oficial.')
ON DUPLICATE KEY UPDATE name = VALUES(name), slug = VALUES(slug), short_description = VALUES(short_description), detailed_description = VALUES(detailed_description), category = VALUES(category), service_type = VALUES(service_type), availability_mode = VALUES(availability_mode), is_active = VALUES(is_active), available_to_client = VALUES(available_to_client), available_to_partner = VALUES(available_to_partner), display_order = VALUES(display_order), general_guidance = VALUES(general_guidance), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_despachante`.`service_ufs` (service_id, uf, is_available)
SELECT s.id, 'SP', 1 FROM `u891593158_despachante`.`services` s WHERE s.code = 'VEHICLE_TRANSFER'
ON DUPLICATE KEY UPDATE is_available = VALUES(is_available);

INSERT INTO `u891593158_despachante`.`service_versions` (id, service_id, version_number, status, change_summary, published_at)
SELECT '43000000-0000-4000-8000-000000000002', s.id, 1, 'PUBLISHED', 'Serviço inicial de comunicação de venda e orientação para transferência digital em SP.', CURRENT_TIMESTAMP
FROM `u891593158_despachante`.`services` s WHERE s.code = 'VEHICLE_TRANSFER'
ON DUPLICATE KEY UPDATE status = VALUES(status), change_summary = VALUES(change_summary), published_at = COALESCE(`u891593158_despachante`.`service_versions`.published_at, VALUES(published_at)), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_despachante`.`service_form_sections` (id, service_version_id, stable_key, label, description, display_order)
VALUES
('43000000-0000-4000-8000-000000000010', '43000000-0000-4000-8000-000000000002', 'transfer', 'Comunicação de venda', 'Informe a posição na operação e os dados necessários para a análise inicial.', 10),
('43000000-0000-4000-8000-000000000011', '43000000-0000-4000-8000-000000000002', 'vehicle', 'Dados do veículo', 'A disponibilidade inicial é para veículos registrados em São Paulo.', 20)
ON DUPLICATE KEY UPDATE label = VALUES(label), description = VALUES(description), display_order = VALUES(display_order), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_despachante`.`service_form_fields` (id, service_version_id, section_id, field_key, label, description, field_type, is_required, display_order, visibility_condition, required_condition, data_origin)
VALUES
('43000000-0000-4000-8000-000000000020', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000010', 'transfer.person_role', 'Você é comprador ou vendedor?', 'A comunicação de venda será analisada conforme a posição informada.', 'SINGLE_SELECT', 1, 10, NULL, NULL, 'MANUAL'),
('43000000-0000-4000-8000-000000000021', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000010', 'transfer.govbr_level', 'Você possui acesso à conta Gov.br nível prata ou ouro?', 'Acesse o canal oficial com sua própria conta. Nunca informe senha ou código de autenticação.', 'SINGLE_SELECT', 1, 20, NULL, NULL, 'MANUAL'),
('43000000-0000-4000-8000-000000000022', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000011', 'vehicle_target.plate', 'Placa do veículo', 'Aceitamos placa antiga ou padrão Mercosul.', 'VEHICLE_PLATE', 1, 30, NULL, NULL, 'MANUAL'),
('43000000-0000-4000-8000-000000000023', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000011', 'vehicle_target.renavam', 'RENAVAM', 'Informe o número conforme o documento do veículo.', 'TEXT', 1, 40, NULL, NULL, 'MANUAL'),
('43000000-0000-4000-8000-000000000024', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000011', 'transfer.vehicle_uf', 'UF de registro do veículo', 'Disponibilidade inicial somente para São Paulo.', 'SINGLE_SELECT', 1, 50, NULL, NULL, 'MANUAL'),
('43000000-0000-4000-8000-000000000025', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000011', 'transfer.document_type', 'Tipo de documento de venda', 'Selecione o documento disponível para a operação.', 'SINGLE_SELECT', 1, 60, NULL, NULL, 'MANUAL'),
('43000000-0000-4000-8000-000000000026', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000010', 'transfer.debt_consultation', 'Desejo consultar os débitos do veículo', 'A consulta é manual e não gera cobrança automática. Eventual etapa complementar dependerá de orçamento e aceite.', 'CHECKBOX', 0, 70, NULL, NULL, 'MANUAL')
ON DUPLICATE KEY UPDATE label = VALUES(label), description = VALUES(description), field_type = VALUES(field_type), is_required = VALUES(is_required), display_order = VALUES(display_order), visibility_condition = VALUES(visibility_condition), required_condition = VALUES(required_condition), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_despachante`.`service_field_options` (id, field_id, option_value, option_label, display_order)
VALUES
('43000000-0000-4000-8000-000000000030', '43000000-0000-4000-8000-000000000020', 'BUYER', 'Comprador', 10),
('43000000-0000-4000-8000-000000000031', '43000000-0000-4000-8000-000000000020', 'SELLER', 'Vendedor', 20),
('43000000-0000-4000-8000-000000000032', '43000000-0000-4000-8000-000000000021', 'SILVER_OR_GOLD', 'Sim', 10),
('43000000-0000-4000-8000-000000000033', '43000000-0000-4000-8000-000000000021', 'NO', 'Não', 20),
('43000000-0000-4000-8000-000000000034', '43000000-0000-4000-8000-000000000021', 'UNKNOWN', 'Não sei', 30),
('43000000-0000-4000-8000-000000000035', '43000000-0000-4000-8000-000000000024', 'SP', 'São Paulo', 10),
('43000000-0000-4000-8000-000000000036', '43000000-0000-4000-8000-000000000025', 'ATPV_E_DIGITAL', 'ATPV-e digital', 10),
('43000000-0000-4000-8000-000000000037', '43000000-0000-4000-8000-000000000025', 'CRV_PAPER', 'Recibo/CRV em papel', 20),
('43000000-0000-4000-8000-000000000038', '43000000-0000-4000-8000-000000000025', 'UNKNOWN', 'Ainda não sei', 30)
ON DUPLICATE KEY UPDATE option_label = VALUES(option_label), display_order = VALUES(display_order);

INSERT INTO `u891593158_despachante`.`billing_items` (id, code, name, description, financial_category, default_amount_cents, status, charge_nature, amount_status, payment_mode, is_public_fee)
VALUES ('43000000-0000-4000-8000-000000000040', 'VEHICLE_TRANSFER_SERVICE_FEE', 'Honorário — comunicação de venda', 'Honorário inicial pela comunicação de venda; não corresponde à transferência completa.', 'HONORARY', 7000, 'PUBLISHED', 'HONORARY', 'FIXED', 'DOC_MOTOR', 0)
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), financial_category = VALUES(financial_category), default_amount_cents = VALUES(default_amount_cents), status = VALUES(status), charge_nature = VALUES(charge_nature), amount_status = VALUES(amount_status), payment_mode = VALUES(payment_mode), is_public_fee = VALUES(is_public_fee), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_despachante`.`service_billing_items` (id, service_version_id, billing_item_id, billing_mode, quantity, amount_override_cents, visible_to_partner, visible_to_client, include_in_total, display_order)
VALUES ('43000000-0000-4000-0000-000000000041', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000040', 'REQUIRED', 1, NULL, 1, 1, 1, 10)
ON DUPLICATE KEY UPDATE billing_mode = VALUES(billing_mode), quantity = VALUES(quantity), amount_override_cents = VALUES(amount_override_cents), visible_to_partner = VALUES(visible_to_partner), visible_to_client = VALUES(visible_to_client), include_in_total = VALUES(include_in_total), display_order = VALUES(display_order), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_despachante`.`technical_rules` (id, service_id, service_version_id, name, description, conditions, technical_limits, expected_result, reference_text, status, priority, version)
VALUES
('43000000-0000-4000-8000-000000000050', '43000000-0000-4000-8000-000000000001', '43000000-0000-4000-8000-000000000002', 'Veículo fora do escopo inicial', 'A disponibilidade inicial é exclusiva para veículos registrados em São Paulo.', '{"field":"transfer.vehicle_uf","operator":"NOT_EQUALS","value":"SP"}', '{}', 'OUT_OF_CRITERIA', 'Procedimento oficial do Detran-SP; confirmar o caso concreto.', 'PUBLISHED', 10, 1),
('43000000-0000-4000-8000-000000000051', '43000000-0000-4000-8000-000000000001', '43000000-0000-4000-8000-000000000002', 'Acesso Gov.br não disponível', 'O fluxo exige acesso a conta Gov.br prata ou ouro.', '{"any":[{"field":"transfer.govbr_level","operator":"EQUALS","value":"NO"},{"field":"transfer.govbr_level","operator":"EQUALS","value":"UNKNOWN"}]}', '{}', 'OUT_OF_CRITERIA', 'Não compartilhe senha ou código de autenticação.', 'PUBLISHED', 20, 1),
('43000000-0000-4000-8000-000000000052', '43000000-0000-4000-8000-000000000001', '43000000-0000-4000-8000-000000000002', 'Comunicação de venda elegível para análise inicial', 'Dados mínimos compatíveis com o escopo inicial do serviço.', '{"all":[{"field":"transfer.vehicle_uf","operator":"EQUALS","value":"SP"},{"field":"transfer.govbr_level","operator":"EQUALS","value":"SILVER_OR_GOLD"}]}', '{}', 'VIABLE', 'O resultado é orientativo e não representa aprovação oficial.', 'PUBLISHED', 100, 1)
ON DUPLICATE KEY UPDATE description = VALUES(description), conditions = VALUES(conditions), expected_result = VALUES(expected_result), reference_text = VALUES(reference_text), status = VALUES(status), priority = VALUES(priority), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_despachante`.`service_documents` (id, service_version_id, document_code, name, description, requirement_type, condition_expression, display_order)
VALUES
('43000000-0000-4000-8000-000000000060', '43000000-0000-4000-8000-000000000002', 'SALE_DOCUMENT', 'ATPV-e ou recibo de compra e venda', 'Documento de venda correspondente ao procedimento aplicável.', 'REQUIRED', NULL, 10),
('43000000-0000-4000-8000-000000000061', '43000000-0000-4000-8000-000000000002', 'VEHICLE_REGISTRATION', 'CRLV — documento do veículo', 'Documento atual do veículo.', 'REQUIRED', NULL, 20),
('43000000-0000-4000-8000-000000000062', '43000000-0000-4000-8000-000000000002', 'OWNER_IDENTIFICATION', 'Documento de identificação', 'Identificação da parte correspondente ao documento de venda.', 'REQUIRED', NULL, 30),
('43000000-0000-4000-8000-000000000063', '43000000-0000-4000-8000-000000000002', 'POWER_OF_ATTORNEY', 'Procuração eletrônica', 'Será disponibilizada após o pagamento e deverá ser verificada pela equipe.', 'REQUIRED', NULL, 40),
('43000000-0000-4000-8000-000000000064', '43000000-0000-4000-8000-000000000002', 'DEBT_RESULT', 'Resultado da consulta de débitos', 'Documento ou registro operacional quando a consulta manual for solicitada.', 'OPTIONAL', '{"field":"transfer.debt_consultation","operator":"TRUE"}', 50),
('43000000-0000-4000-8000-000000000065', '43000000-0000-4000-8000-000000000002', 'SALE_PROOF', 'Comprovante da comunicação de venda', 'Comprovante final registrado pela equipe.', 'OPTIONAL', NULL, 60)
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), requirement_type = VALUES(requirement_type), condition_expression = VALUES(condition_expression), display_order = VALUES(display_order), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_despachante`.`service_messages` (id, service_version_id, message_key, severity, content, condition_expression, display_order)
VALUES
('43000000-0000-4000-8000-000000000070', '43000000-0000-4000-8000-000000000002', 'COMMUNICATION_OF_SALE_SCOPE', 'INFO', 'O honorário inicial corresponde à comunicação de venda e não à transferência completa do veículo.', NULL, 10),
('43000000-0000-4000-8000-000000000071', '43000000-0000-4000-8000-000000000002', 'EXTERNAL_COSTS_NOTE', 'INFO', 'Taxas públicas, débitos, vistorias e demais etapas não estão incluídos neste honorário inicial e serão tratados separadamente, mediante orçamento e aceite.', NULL, 20),
('43000000-0000-4000-8000-000000000072', '43000000-0000-4000-8000-000000000002', 'GOVBR_GUIDANCE', 'WARNING', 'Para este fluxo, é necessário acesso a uma conta Gov.br nível prata ou ouro. Nunca compartilhe sua senha ou código de autenticação.', '{"any":[{"field":"transfer.govbr_level","operator":"EQUALS","value":"NO"},{"field":"transfer.govbr_level","operator":"EQUALS","value":"UNKNOWN"}]}', 30),
('43000000-0000-4000-8000-000000000073', '43000000-0000-4000-8000-000000000002', 'DEBT_CONSULTATION_NOTE', 'INFO', 'A consulta de débitos solicitada será manual. O resultado e qualquer etapa complementar serão informados para aceite; nenhuma cobrança adicional é automática.', '{"field":"transfer.debt_consultation","operator":"TRUE"}', 40)
ON DUPLICATE KEY UPDATE severity = VALUES(severity), content = VALUES(content), condition_expression = VALUES(condition_expression), display_order = VALUES(display_order), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_despachante`.`operational_workflow_steps` (id, service_code, step_code, name, description, sequence_no, condition_json, required_document_codes_json, responsible_role)
VALUES
('43000000-0000-4000-8000-000000000080', 'VEHICLE_TRANSFER', 'DOCUMENT_REVIEW', 'Analisar documentos da comunicação de venda', 'Conferir o documento de venda, o CRLV e a identificação.', 1, '{}', '["SALE_DOCUMENT","VEHICLE_REGISTRATION","OWNER_IDENTIFICATION"]', 'ADMINISTRATOR'),
('43000000-0000-4000-8000-000000000081', 'VEHICLE_TRANSFER', 'DEBT_REVIEW', 'Consultar débitos do veículo', 'Registrar a consulta manual e eventual orçamento complementar.', 2, '{"field":"transfer.debt_consultation","operator":"TRUE"}', '["DEBT_RESULT"]', 'ADMINISTRATOR'),
('43000000-0000-4000-8000-000000000082', 'VEHICLE_TRANSFER', 'AUTHORIZATION', 'Aguardar procuração eletrônica', 'Liberar a procuração somente após a confirmação real do pagamento e verificar o comprovante recebido.', 3, '{}', '["POWER_OF_ATTORNEY"]', 'ADMINISTRATOR'),
('43000000-0000-4000-8000-000000000083', 'VEHICLE_TRANSFER', 'TECHNICAL_REVIEW', 'Analisar elegibilidade e documentos', 'Conferir o procedimento oficial aplicável antes de iniciar a comunicação de venda.', 4, '{}', '[]', 'ADMINISTRATOR'),
('43000000-0000-4000-8000-000000000084', 'VEHICLE_TRANSFER', 'COMPLETION', 'Confirmar comunicação de venda', 'Registrar o comprovante final. Esta etapa não representa a conclusão da transferência completa.', 5, '{}', '["SALE_PROOF"]', 'ADMINISTRATOR')
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), sequence_no = VALUES(sequence_no), condition_json = VALUES(condition_json), required_document_codes_json = VALUES(required_document_codes_json), responsible_role = VALUES(responsible_role), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_despachante`.`schema_migrations` (name)
SELECT '043_vehicle_transfer.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_despachante`.`schema_migrations` WHERE name = '043_vehicle_transfer.sql')
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`services` WHERE code = 'VEHICLE_TRANSFER' AND is_active = 1 AND available_to_client = 1 AND available_to_partner = 1) = 1
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_versions` WHERE id = '43000000-0000-4000-8000-000000000002' AND service_id = '43000000-0000-4000-8000-000000000001' AND version_number = 1 AND status = 'PUBLISHED') = 1
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_ufs` WHERE service_id = '43000000-0000-4000-8000-000000000001' AND uf = 'SP' AND is_available = 1) = 1
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_form_fields` WHERE service_version_id = '43000000-0000-4000-8000-000000000002' AND field_key IN ('transfer.person_role','transfer.govbr_level','vehicle_target.plate','vehicle_target.renavam','transfer.vehicle_uf','transfer.document_type','transfer.debt_consultation')) = 7
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_field_options` WHERE field_id IN ('43000000-0000-4000-8000-000000000020','43000000-0000-4000-8000-000000000021','43000000-0000-4000-8000-000000000024','43000000-0000-4000-8000-000000000025')) = 9
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_billing_items` sbi JOIN `u891593158_despachante`.`billing_items` bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = '43000000-0000-4000-8000-000000000002' AND bi.code = 'VEHICLE_TRANSFER_SERVICE_FEE' AND bi.default_amount_cents = 7000 AND sbi.include_in_total = 1) = 1
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`technical_rules` WHERE service_version_id = '43000000-0000-4000-8000-000000000002' AND id IN ('43000000-0000-4000-8000-000000000050','43000000-0000-4000-8000-000000000051','43000000-0000-4000-8000-000000000052') AND status = 'PUBLISHED') = 3
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`service_documents` WHERE service_version_id = '43000000-0000-4000-8000-000000000002' AND document_code IN ('SALE_DOCUMENT','VEHICLE_REGISTRATION','OWNER_IDENTIFICATION','POWER_OF_ATTORNEY')) = 4
  AND (SELECT COUNT(*) FROM `u891593158_despachante`.`operational_workflow_steps` WHERE service_code = 'VEHICLE_TRANSFER' AND id LIKE '43000000-%' AND is_active = 1) = 5;
