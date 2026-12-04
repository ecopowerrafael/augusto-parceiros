-- Pré-verificação da Migration 027 — escopos por categoria veicular.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT VERSION() AS mysql_version;

SELECT table_name, COUNT(*) AS table_present
FROM information_schema.tables
WHERE table_schema = 'u891593158_doc'
  AND table_name IN ('schema_migrations', 'vehicle_modifications', 'vehicle_categories', 'vehicle_modification_categories')
GROUP BY table_name
ORDER BY table_name;

SELECT COUNT(*) AS migration_027_already_registered
FROM `u891593158_doc`.`schema_migrations`
WHERE name = '027_vehicle_modification_category_scopes.sql';

SELECT vc.code AS category_code, COUNT(vmc.modification_id) AS current_scope_count
FROM `u891593158_doc`.`vehicle_categories` vc
LEFT JOIN `u891593158_doc`.`vehicle_modification_categories` vmc ON vmc.vehicle_category_id = vc.id
WHERE vc.code IN ('AUTOMOBILE', 'PICKUP', 'MOTORCYCLE', 'TRUCK', 'BUS')
GROUP BY vc.code
ORDER BY FIELD(vc.code, 'AUTOMOBILE', 'PICKUP', 'MOTORCYCLE', 'TRUCK', 'BUS');

SELECT code, status, COUNT(*) AS catalog_count
FROM `u891593158_doc`.`vehicle_modifications`
WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES', 'GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'BODY_CHANGE', 'MOTORHOME_CONVERSION', 'CHASSIS_LENGTHENING', 'CHASSIS_SHORTENING', 'AXLE_ADDITION', 'PCD_ADAPTATION', 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', 'DRIVING_SCHOOL_CONTROLS_REMOVAL', 'PASSENGER_CAPACITY_CHANGE', 'SPECIES_COLLECTION', 'SPECIES_COMPETITION', 'SPECIES_OTHER', 'LOAD_DEVICE_CHANGE', 'OTHER_MODIFICATION')
GROUP BY code, status
ORDER BY code, status;
