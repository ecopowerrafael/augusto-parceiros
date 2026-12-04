-- Migration 031 precheck: campos cadastrais do procurador.
-- Somente leitura; não executar no startup.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT table_name, column_name
FROM information_schema.columns
WHERE table_schema = 'u891593158_doc'
  AND table_name = 'document_representatives'
  AND column_name IN ('nationality','issuing_authority','issuing_uf','cep','street','address_number','complement','neighborhood','municipality','address_uf','email','phone')
ORDER BY ordinal_position;
SELECT COUNT(*) AS migration_031_count
FROM `u891593158_doc`.`schema_migrations`
WHERE name = '031_document_representative_fields.sql';
