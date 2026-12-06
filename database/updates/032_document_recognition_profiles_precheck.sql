USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;
SELECT '032_document_recognition_profiles' AS required_table,
       COUNT(*) AS present
FROM information_schema.tables
WHERE table_schema = 'u891593158_doc' AND table_name = 'document_recognition_profiles';
SELECT 'users' AS required_table, COUNT(*) AS present
FROM information_schema.tables
WHERE table_schema = 'u891593158_doc' AND table_name = 'users';
