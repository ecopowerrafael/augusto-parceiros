-- Migration 027 — escopos conservadores do catálogo por categoria veicular.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.
USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

START TRANSACTION;
DROP TEMPORARY TABLE IF EXISTS docmotor_027_expected_scopes;
CREATE TEMPORARY TABLE docmotor_027_expected_scopes (
  modification_code VARCHAR(80) NOT NULL,
  category_code VARCHAR(32) NOT NULL,
  PRIMARY KEY (modification_code, category_code)
) ENGINE=MEMORY;

INSERT INTO docmotor_027_expected_scopes (modification_code, category_code) VALUES
('COLOR_CHANGE','AUTOMOBILE'),('COLOR_CHANGE','PICKUP'),('COLOR_CHANGE','MOTORCYCLE'),('COLOR_CHANGE','TRUCK'),('COLOR_CHANGE','BUS'),
('WRAPPING','AUTOMOBILE'),('WRAPPING','PICKUP'),('WRAPPING','MOTORCYCLE'),('WRAPPING','TRUCK'),('WRAPPING','BUS'),
('WHEELS_TIRES','AUTOMOBILE'),('WHEELS_TIRES','PICKUP'),('WHEELS_TIRES','MOTORCYCLE'),('WHEELS_TIRES','TRUCK'),('WHEELS_TIRES','BUS'),
('SPECIES_COLLECTION','AUTOMOBILE'),('SPECIES_COLLECTION','PICKUP'),('SPECIES_COLLECTION','MOTORCYCLE'),('SPECIES_COLLECTION','TRUCK'),('SPECIES_COLLECTION','BUS'),
('SPECIES_COMPETITION','AUTOMOBILE'),('SPECIES_COMPETITION','PICKUP'),('SPECIES_COMPETITION','MOTORCYCLE'),('SPECIES_COMPETITION','TRUCK'),('SPECIES_COMPETITION','BUS'),
('SPECIES_OTHER','AUTOMOBILE'),('SPECIES_OTHER','PICKUP'),('SPECIES_OTHER','MOTORCYCLE'),('SPECIES_OTHER','TRUCK'),('SPECIES_OTHER','BUS'),
('OTHER_MODIFICATION','AUTOMOBILE'),('OTHER_MODIFICATION','PICKUP'),('OTHER_MODIFICATION','MOTORCYCLE'),('OTHER_MODIFICATION','TRUCK'),('OTHER_MODIFICATION','BUS'),
('GNV_INSTALLATION','AUTOMOBILE'),('GNV_INSTALLATION','PICKUP'),('GNV_INSTALLATION','TRUCK'),('GNV_INSTALLATION','BUS'),
('GNV_REMOVAL','AUTOMOBILE'),('GNV_REMOVAL','PICKUP'),('GNV_REMOVAL','TRUCK'),('GNV_REMOVAL','BUS'),
('FUEL_CHANGE','AUTOMOBILE'),('FUEL_CHANGE','PICKUP'),('FUEL_CHANGE','TRUCK'),('FUEL_CHANGE','BUS'),
('BODY_CHANGE','AUTOMOBILE'),('BODY_CHANGE','PICKUP'),('BODY_CHANGE','TRUCK'),('BODY_CHANGE','BUS'),
('MOTORHOME_CONVERSION','AUTOMOBILE'),('MOTORHOME_CONVERSION','PICKUP'),('MOTORHOME_CONVERSION','TRUCK'),('MOTORHOME_CONVERSION','BUS'),
('CHASSIS_LENGTHENING','AUTOMOBILE'),('CHASSIS_LENGTHENING','PICKUP'),('CHASSIS_LENGTHENING','TRUCK'),('CHASSIS_LENGTHENING','BUS'),
('CHASSIS_SHORTENING','AUTOMOBILE'),('CHASSIS_SHORTENING','PICKUP'),('CHASSIS_SHORTENING','TRUCK'),('CHASSIS_SHORTENING','BUS'),
('AXLE_ADDITION','PICKUP'),('AXLE_ADDITION','TRUCK'),('AXLE_ADDITION','BUS'),
('LOAD_DEVICE_CHANGE','MOTORCYCLE'),('LOAD_DEVICE_CHANGE','PICKUP'),('LOAD_DEVICE_CHANGE','TRUCK'),
('PCD_ADAPTATION','AUTOMOBILE'),('PCD_ADAPTATION','PICKUP'),
('DRIVING_SCHOOL_CONTROLS_INSTALLATION','AUTOMOBILE'),('DRIVING_SCHOOL_CONTROLS_INSTALLATION','PICKUP'),
('DRIVING_SCHOOL_CONTROLS_REMOVAL','AUTOMOBILE'),('DRIVING_SCHOOL_CONTROLS_REMOVAL','PICKUP'),
('PASSENGER_CAPACITY_CHANGE','AUTOMOBILE'),('PASSENGER_CAPACITY_CHANGE','PICKUP'),('PASSENGER_CAPACITY_CHANGE','TRUCK'),('PASSENGER_CAPACITY_CHANGE','BUS');

SELECT COUNT(*) AS expected_scope_pairs,
       SUM(vm.id IS NULL) AS missing_modification_rows,
       SUM(vc.id IS NULL) AS missing_category_rows
FROM docmotor_027_expected_scopes expected
LEFT JOIN `u891593158_doc`.`vehicle_modifications` vm ON vm.code = expected.modification_code
LEFT JOIN `u891593158_doc`.`vehicle_categories` vc ON vc.code = expected.category_code;

-- A inserção não silencia erros: falhas reais interrompem a execução.
-- Apenas a colisão da chave primária é tratada, mantendo a operação idempotente.
INSERT INTO `u891593158_doc`.`vehicle_modification_categories` (modification_id, vehicle_category_id)
SELECT vm.id, vc.id
FROM docmotor_027_expected_scopes expected
JOIN `u891593158_doc`.`vehicle_modifications` vm ON vm.code = expected.modification_code
JOIN `u891593158_doc`.`vehicle_categories` vc ON vc.code = expected.category_code
WHERE NOT EXISTS (
  SELECT 1
  FROM `u891593158_doc`.`vehicle_modification_categories` existing
  WHERE existing.modification_id = vm.id
    AND existing.vehicle_category_id = vc.id
);

SELECT COUNT(*) AS missing_scope_pairs_before_registration
FROM docmotor_027_expected_scopes expected
LEFT JOIN `u891593158_doc`.`vehicle_modifications` vm ON vm.code = expected.modification_code
LEFT JOIN `u891593158_doc`.`vehicle_categories` vc ON vc.code = expected.category_code
LEFT JOIN `u891593158_doc`.`vehicle_modification_categories` vmc ON vmc.modification_id = vm.id AND vmc.vehicle_category_id = vc.id
WHERE vm.id IS NULL OR vc.id IS NULL OR vmc.modification_id IS NULL;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '027_vehicle_modification_category_scopes.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '027_vehicle_modification_category_scopes.sql')
  AND NOT EXISTS (
    SELECT 1
    FROM docmotor_027_expected_scopes expected
    LEFT JOIN `u891593158_doc`.`vehicle_modifications` vm ON vm.code = expected.modification_code
    LEFT JOIN `u891593158_doc`.`vehicle_categories` vc ON vc.code = expected.category_code
    LEFT JOIN `u891593158_doc`.`vehicle_modification_categories` vmc ON vmc.modification_id = vm.id AND vmc.vehicle_category_id = vc.id
    WHERE vm.id IS NULL OR vc.id IS NULL OR vmc.modification_id IS NULL
  );

COMMIT;
DROP TEMPORARY TABLE IF EXISTS docmotor_027_expected_scopes;
