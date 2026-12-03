-- Rollback manual da Migration 027 — requer revisão do estado administrativo antes da execução.
-- Não executar automaticamente e não remover o registro histórico sem decisão explícita.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT 'ROLLBACK_REQUIRES_REVIEW_OF_ADMINISTRATIVE_OVERRIDES' AS rollback_status;
START TRANSACTION;
UPDATE `u891593158_doc`.`vehicle_modifications`
SET requires_prior_authorization = 1, requires_csv = 1, requires_ecv = 1,
    requires_manual_review = 1, requires_description = 1,
    legal_status = 'A_CONFIRMAR', official_reference_url = NULL,
    guidance = 'Exigências legais e documentais devem ser confirmadas antes da contratação.', updated_at = UTC_TIMESTAMP()
WHERE code IN ('GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL')
  AND legal_status = 'CONFIRMED';
COMMIT;

