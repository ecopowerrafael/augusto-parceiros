USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT COUNT(*) AS migration_032_count FROM `u891593158_doc`.`schema_migrations`
WHERE name = '032_document_recognition_profiles.sql';
SELECT COUNT(*) AS profile_table_present FROM information_schema.tables
WHERE table_schema = 'u891593158_doc' AND table_name = 'document_recognition_profiles';
SELECT COUNT(*) AS duplicate_profile_versions FROM (
  SELECT profile_key, version_no FROM `u891593158_doc`.`document_recognition_profiles`
  GROUP BY profile_key, version_no HAVING COUNT(*) > 1
) duplicates;
