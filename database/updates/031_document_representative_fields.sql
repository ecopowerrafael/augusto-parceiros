-- Migration 031: campos persistidos do procurador administrativo.
-- Importação manual pelo phpMyAdmin; não executar no startup.
USE `u891593158_doc`;
ALTER TABLE `u891593158_doc`.`document_representatives`
  ADD COLUMN IF NOT EXISTS nationality VARCHAR(80) NULL,
  ADD COLUMN IF NOT EXISTS issuing_authority VARCHAR(80) NULL,
  ADD COLUMN IF NOT EXISTS issuing_uf CHAR(2) NULL,
  ADD COLUMN IF NOT EXISTS cep VARCHAR(9) NULL,
  ADD COLUMN IF NOT EXISTS street VARCHAR(180) NULL,
  ADD COLUMN IF NOT EXISTS address_number VARCHAR(20) NULL,
  ADD COLUMN IF NOT EXISTS complement VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS neighborhood VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS municipality VARCHAR(120) NULL,
  ADD COLUMN IF NOT EXISTS address_uf CHAR(2) NULL,
  ADD COLUMN IF NOT EXISTS email VARCHAR(180) NULL,
  ADD COLUMN IF NOT EXISTS phone VARCHAR(30) NULL;
INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '031_document_representative_fields.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '031_document_representative_fields.sql');
