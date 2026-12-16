-- Pré-verificação da Migration 044
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_despachante.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_despachante`;
SELECT DATABASE() AS selected_database;

SELECT 'vehicle_transfer_settings' AS missing_table WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name = 'vehicle_transfer_settings');
SELECT 'vehicle_transfer_tutorial_steps' AS missing_table WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name = 'vehicle_transfer_tutorial_steps');
SELECT 'document_representatives' AS missing_dependency WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name = 'document_representatives');
SELECT 'service_order_tasks' AS required_existing_table WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'u891593158_despachante' AND table_name = 'service_order_tasks');
