-- Pré-verificação da Migration 025
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

-- Pré-verificação somente leitura da Migration 025.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_tracking_table_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'schema_migrations';
SELECT COUNT(*) AS required_tables_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('users', 'schema_migrations');
SELECT COUNT(*) AS consultation_tables_present FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('consultation_catalog', 'consultation_uf_prices');
SELECT COUNT(*) AS catalog_columns_present FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'consultation_catalog' AND column_name IN ('code', 'title', 'description', 'input_types_json', 'required_inputs_json', 'client_price_cents', 'status', 'privacy_reviewed');
SELECT COUNT(*) AS catalog_columns_expected FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'consultation_catalog' AND column_name IN ('code', 'title', 'description', 'input_types_json', 'required_inputs_json', 'source_cost_cents', 'source_price_type', 'source_has_variants', 'requires_privacy_review', 'price_confirmation_required', 'client_price_cents', 'price_mode', 'partner_discount_percent', 'status', 'is_crlv', 'display_order', 'highlighted', 'privacy_reviewed');
SELECT COUNT(*) AS crlv_price_columns_expected FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'consultation_uf_prices' AND column_name IN ('service_code', 'uf', 'uf_name', 'client_price_cents', 'price_mode');
