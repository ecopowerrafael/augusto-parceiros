-- Migration 031 verify: somente leitura.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS migration_031_count
FROM `u891593158_doc`.`schema_migrations`
WHERE name = '031_document_representative_fields.sql';
SELECT COUNT(*) AS expected_columns, SUM(column_name IS NOT NULL) AS present_columns
FROM information_schema.columns
WHERE table_schema = 'u891593158_doc'
  AND table_name = 'document_representatives'
  AND column_name IN ('nationality','issuing_authority','issuing_uf','cep','street','address_number','complement','neighborhood','municipality','address_uf','email','phone');
