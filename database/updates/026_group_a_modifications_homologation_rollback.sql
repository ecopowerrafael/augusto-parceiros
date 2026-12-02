-- Rollback manual da Migration 026
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Rollback manual da Migration 026.
-- Execute somente após revisar os valores atuais e confirmar que não houve alteração administrativa posterior.
START TRANSACTION;
UPDATE `u891593158_doc`.`vehicle_modifications`
SET requires_prior_authorization = 0,
    requires_csv = 0,
    requires_ecv = 0,
    requires_manual_review = 0,
    legal_status = 'A_CONFIRMAR',
    updated_at = UTC_TIMESTAMP()
WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES')
  AND status = 'ACTIVE'
  AND legal_status = 'CONFIRMED'
  AND requires_prior_authorization = 1
  AND requires_csv = 0
  AND requires_ecv = 1
  AND requires_manual_review = 0;
DELETE FROM `u891593158_doc`.`schema_migrations` WHERE name = '026_group_a_modifications_homologation.sql';
COMMIT;
