-- Rollback manual da Migration 026.
-- Execute somente após revisar os valores atuais e confirmar que não houve alteração administrativa posterior.
START TRANSACTION;
UPDATE vehicle_modifications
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
DELETE FROM schema_migrations WHERE name = '026_group_a_modifications_homologation.sql';
COMMIT;
