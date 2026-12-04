-- Verificação da Migration 027 — somente leitura.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT VERSION() AS mysql_version;

SELECT COUNT(*) AS migration_027_count
FROM `u891593158_doc`.`schema_migrations`
WHERE name = '027_vehicle_modification_category_scopes.sql';

SELECT COUNT(*) AS duplicate_scope_rows
FROM (SELECT modification_id, vehicle_category_id
      FROM `u891593158_doc`.`vehicle_modification_categories`
      GROUP BY modification_id, vehicle_category_id
      HAVING COUNT(*) > 1) duplicates;

SELECT expected.category_code, expected.expected_count, COUNT(vmc.modification_id) AS current_count
FROM (
  SELECT 'AUTOMOBILE' AS category_code, 19 AS expected_count UNION ALL
  SELECT 'PICKUP', 21 UNION ALL
  SELECT 'MOTORCYCLE', 8 UNION ALL
  SELECT 'TRUCK', 18 UNION ALL
  SELECT 'BUS', 17
) expected
LEFT JOIN `u891593158_doc`.`vehicle_categories` vc ON vc.code = expected.category_code
LEFT JOIN `u891593158_doc`.`vehicle_modification_categories` vmc ON vmc.vehicle_category_id = vc.id
LEFT JOIN `u891593158_doc`.`vehicle_modifications` vm ON vm.id = vmc.modification_id
  AND vm.code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES', 'GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'BODY_CHANGE', 'MOTORHOME_CONVERSION', 'CHASSIS_LENGTHENING', 'CHASSIS_SHORTENING', 'AXLE_ADDITION', 'PCD_ADAPTATION', 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', 'DRIVING_SCHOOL_CONTROLS_REMOVAL', 'PASSENGER_CAPACITY_CHANGE', 'SPECIES_COLLECTION', 'SPECIES_COMPETITION', 'SPECIES_OTHER', 'LOAD_DEVICE_CHANGE', 'OTHER_MODIFICATION')
GROUP BY expected.category_code, expected.expected_count
ORDER BY FIELD(expected.category_code, 'AUTOMOBILE', 'PICKUP', 'MOTORCYCLE', 'TRUCK', 'BUS');

SELECT code, COUNT(vmc.vehicle_category_id) AS category_scope_count
FROM `u891593158_doc`.`vehicle_modifications` vm
LEFT JOIN `u891593158_doc`.`vehicle_modification_categories` vmc ON vmc.modification_id = vm.id
WHERE vm.code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES', 'GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'BODY_CHANGE', 'MOTORHOME_CONVERSION', 'CHASSIS_LENGTHENING', 'CHASSIS_SHORTENING', 'AXLE_ADDITION', 'PCD_ADAPTATION', 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', 'DRIVING_SCHOOL_CONTROLS_REMOVAL', 'PASSENGER_CAPACITY_CHANGE', 'SPECIES_COLLECTION', 'SPECIES_COMPETITION', 'SPECIES_OTHER', 'LOAD_DEVICE_CHANGE', 'OTHER_MODIFICATION')
GROUP BY code
ORDER BY code;
