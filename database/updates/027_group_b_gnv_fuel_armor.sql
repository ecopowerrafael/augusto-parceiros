-- Atualização da Migration 027 — Grupo B: GNV, combustível e blindagem.
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc. Importação manual; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

START TRANSACTION;

-- Só normaliza os registros iniciais ainda não confirmados. Configurações administrativas posteriores são preservadas.
UPDATE `u891593158_doc`.`vehicle_modifications`
SET requires_prior_authorization = 1,
    requires_csv = 1,
    requires_ecv = 0,
    requires_manual_review = 0,
    requires_description = 0,
    legal_status = 'CONFIRMED',
    official_reference_url = CASE
      WHEN code IN ('GNV_INSTALLATION', 'GNV_REMOVAL') THEN 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf'
      WHEN code = 'FUEL_CHANGE' THEN 'https://www.gov.br/transportes/pt-br/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022ANEXO.pdf'
      ELSE 'https://www.gov.br/transportes/pt-br/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022ANEXO.pdf'
    END,
    guidance = CASE
      WHEN code = 'GNV_INSTALLATION' THEN 'Orçamento automático somente com empresa registrada no Inmetro, documentação compatível e componentes informados; CSV e atualização cadastral permanecem etapas operacionais.'
      WHEN code = 'GNV_REMOVAL' THEN 'Retirada de GNV é analisada separadamente da instalação; documentação do serviço, CSV e atualização cadastral permanecem etapas operacionais.'
      WHEN code = 'FUEL_CHANGE' THEN 'Alteração de combustível exige enquadramento técnico, documentação e conferência do combustível pretendido; casos desconhecidos ou incompatíveis seguem para análise.'
      WHEN code = 'SECURITY_ARMOR_INSTALLATION' THEN 'Blindagem exige documentação e inspeção; alteração estrutural ou informação desconhecida segue para análise manual. Não pressupõe autorização do Exército.'
      ELSE 'Retirada de blindagem sem alteração estrutural pode seguir o fluxo inicial com documentação; divergências e exigências do caso concreto seguem para análise manual.'
    END,
    updated_at = UTC_TIMESTAMP()
WHERE code IN ('GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL')
  AND status = 'ACTIVE'
  AND legal_status = 'A_CONFIRMAR';

-- O vínculo de categoria é cumulativo e idempotente; não remove vínculos administrativos existentes.
INSERT INTO `u891593158_doc`.`vehicle_modification_categories` (modification_id, vehicle_category_id)
SELECT vm.id, vc.id
FROM `u891593158_doc`.`vehicle_modifications` vm
CROSS JOIN `u891593158_doc`.`vehicle_categories` vc
WHERE vm.code IN ('GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL')
  AND vc.code IN ('AUTOMOBILE', 'PICKUP', 'TRUCK', 'BUS', 'OTHER')
ON DUPLICATE KEY UPDATE modification_id = VALUES(modification_id);

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '027_group_b_gnv_fuel_armor.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '027_group_b_gnv_fuel_armor.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`vehicle_modifications` WHERE code IN ('GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL') AND status = 'ACTIVE' AND legal_status = 'CONFIRMED' AND requires_manual_review = 0 AND requires_description = 0 AND requires_csv = 1) = 5;

COMMIT;

