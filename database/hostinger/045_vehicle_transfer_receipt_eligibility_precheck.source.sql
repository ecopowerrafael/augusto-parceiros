SELECT 'services' AS missing_dependency WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='__DOCMOTOR_DATABASE__' AND table_name='services')
UNION ALL SELECT 'service_versions' WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='__DOCMOTOR_DATABASE__' AND table_name='service_versions')
UNION ALL SELECT 'service_form_fields' WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='__DOCMOTOR_DATABASE__' AND table_name='service_form_fields')
UNION ALL SELECT 'service_field_options' WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='__DOCMOTOR_DATABASE__' AND table_name='service_field_options')
UNION ALL SELECT 'service_documents' WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='__DOCMOTOR_DATABASE__' AND table_name='service_documents')
UNION ALL SELECT 'technical_rules' WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='__DOCMOTOR_DATABASE__' AND table_name='technical_rules')
UNION ALL SELECT 'operational_workflow_steps' WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='__DOCMOTOR_DATABASE__' AND table_name='operational_workflow_steps')
UNION ALL SELECT 'schema_migrations' WHERE NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='__DOCMOTOR_DATABASE__' AND table_name='schema_migrations');
SELECT COUNT(*) AS migration_045_registration_table_present FROM information_schema.tables WHERE table_schema='__DOCMOTOR_DATABASE__' AND table_name='schema_migrations';
SELECT COUNT(*) AS published_transfer_service_tables_present FROM information_schema.tables WHERE table_schema='__DOCMOTOR_DATABASE__' AND table_name IN ('services','service_versions');
