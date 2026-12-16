USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT 'MIGRATION_044_OK' AS result
WHERE (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('vehicle_transfer_settings','vehicle_transfer_tutorial_steps') AND engine='InnoDB') = 2
AND (SELECT GROUP_CONCAT(column_name ORDER BY ordinal_position) FROM information_schema.columns WHERE table_schema='u891593158_doc' AND table_name='vehicle_transfer_settings') = 'id,service_code,procurator_id,procurator_name,procurator_document,official_link,validity,powers,instructions,created_by,updated_by,created_at,updated_at'
AND (SELECT GROUP_CONCAT(column_name ORDER BY ordinal_position) FROM information_schema.columns WHERE table_schema='u891593158_doc' AND table_name='vehicle_transfer_tutorial_steps') = 'id,settings_id,storage_key,mime_type,width,height,title,description,sort_order,created_by,created_at,updated_at'
AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index) FROM information_schema.statistics WHERE table_schema='u891593158_doc' AND table_name='vehicle_transfer_settings' AND index_name='PRIMARY') = 'id'
AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index) FROM information_schema.statistics WHERE table_schema='u891593158_doc' AND table_name='vehicle_transfer_tutorial_steps' AND index_name='PRIMARY') = 'id'
AND (SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema='u891593158_doc' AND table_name='vehicle_transfer_settings' AND constraint_type='FOREIGN KEY') = 3
AND (SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema='u891593158_doc' AND table_name='vehicle_transfer_tutorial_steps' AND constraint_type='FOREIGN KEY') = 2
AND (SELECT COUNT(*) FROM schema_migrations WHERE name='044_vehicle_transfer_poa.sql') = 1;
