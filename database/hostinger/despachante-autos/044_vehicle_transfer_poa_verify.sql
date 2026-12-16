-- Verificação da Migration 044
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

SELECT 'MIGRATION_044_OK' AS result WHERE (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='u891593158_despachante' AND table_name IN ('vehicle_transfer_settings','vehicle_transfer_tutorial_steps') AND engine='InnoDB')=2 AND (SELECT GROUP_CONCAT(column_name ORDER BY ordinal_position) FROM information_schema.columns WHERE table_schema='u891593158_despachante' AND table_name='vehicle_transfer_settings')='id,service_code,procurator_id,procurator_name,procurator_document,official_link,validity,powers,instructions,created_by,updated_by,created_at,updated_at' AND (SELECT GROUP_CONCAT(column_name ORDER BY ordinal_position) FROM information_schema.columns WHERE table_schema='u891593158_despachante' AND table_name='vehicle_transfer_tutorial_steps')='id,settings_id,storage_key,mime_type,width,height,title,description,sort_order,created_by,created_at,updated_at' AND (SELECT COUNT(*) FROM `u891593158_despachante`.`schema_migrations` WHERE name='044_vehicle_transfer_poa.sql')=1;
