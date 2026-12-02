-- Atualização da Migration 026
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Migration 026: homologação declarativa individual do Grupo A em São Paulo.
-- Atualiza somente COLOR_CHANGE, WRAPPING e WHEELS_TIRES já existentes.
-- Importação manual pelo phpMyAdmin. Não executar no startup.

UPDATE `u891593158_doc`.`vehicle_modifications`
SET requires_prior_authorization = 1,
    requires_csv = 0,
    requires_ecv = 1,
    requires_manual_review = 0,
    legal_status = 'CONFIRMED',
    official_reference_url = CASE
      WHEN code IN ('COLOR_CHANGE', 'WRAPPING') AND (official_reference_url IS NULL OR official_reference_url = '') THEN 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf'
      WHEN code = 'WHEELS_TIRES' AND (official_reference_url IS NULL OR official_reference_url = '') THEN 'https://poupatempo.sp.gov.br/carta/164A8FA3-1786-4544-981D-30E0C543EAF4'
      ELSE official_reference_url
    END,
    updated_at = UTC_TIMESTAMP()
WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES')
  AND status = 'ACTIVE'
  AND legal_status = 'A_CONFIRMAR';

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '026_group_a_modifications_homologation.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '026_group_a_modifications_homologation.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`vehicle_modifications` WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES') AND status = 'ACTIVE' AND legal_status = 'CONFIRMED' AND requires_manual_review = 0 AND requires_prior_authorization = 1 AND requires_csv = 0 AND requires_ecv = 1) = 3;
