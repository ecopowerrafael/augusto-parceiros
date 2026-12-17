-- Instalação completa da estrutura Doc Motor
-- Gerado por scripts/generate-hostinger-sql.mjs.
-- Banco alvo: u891593158_doc.
-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.

USE `u891593158_doc`;
SELECT DATABASE() AS selected_database;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`schema_migrations` (name VARCHAR(255) NOT NULL PRIMARY KEY, applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`users` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  role VARCHAR(24) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
  name VARCHAR(180) NOT NULL,
  cpf VARCHAR(14) NULL,
  email VARCHAR(255) NOT NULL,
  whatsapp VARCHAR(30) NULL,
  password_hash VARCHAR(255) NOT NULL,
  terms_accepted_at DATETIME NULL,
  privacy_acknowledged_at DATETIME NULL,
  approved_at DATETIME NULL,
  approved_by CHAR(36) NULL,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_cpf (cpf),
  KEY idx_users_role_status (role, status),
  CONSTRAINT fk_users_approved_by FOREIGN KEY (approved_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`partner_companies` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  person_type VARCHAR(2) NOT NULL,
  legal_name VARCHAR(180) NOT NULL,
  trade_name VARCHAR(180) NULL,
  cpf_cnpj VARCHAR(18) NOT NULL,
  responsible_name VARCHAR(180) NOT NULL,
  email VARCHAR(255) NOT NULL,
  whatsapp VARCHAR(30) NOT NULL,
  zip_code VARCHAR(10) NULL,
  address VARCHAR(180) NULL,
  address_number VARCHAR(20) NULL,
  complement VARCHAR(120) NULL,
  neighborhood VARCHAR(120) NULL,
  city VARCHAR(120) NULL,
  state CHAR(2) NULL,
  segment VARCHAR(80) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
  rejection_reason VARCHAR(500) NULL,
  approved_at DATETIME NULL,
  approved_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_partner_cpf_cnpj (cpf_cnpj),
  KEY idx_partner_status_created (status, created_at),
  CONSTRAINT fk_partner_approved_by FOREIGN KEY (approved_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`company_members` (
  company_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  company_role VARCHAR(24) NOT NULL DEFAULT 'COLLABORATOR',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (company_id, user_id),
  KEY idx_members_user (user_id),
  CONSTRAINT fk_members_company FOREIGN KEY (company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE CASCADE,
  CONSTRAINT fk_members_user FOREIGN KEY (user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`client_profiles` (
  user_id CHAR(36) NOT NULL PRIMARY KEY,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_client_user FOREIGN KEY (user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`sessions` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  csrf_token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  user_agent VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_sessions_token (token_hash),
  KEY idx_sessions_user_active (user_id, revoked_at, expires_at),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`password_reset_tokens` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_reset_token (token_hash),
  KEY idx_reset_user (user_id, expires_at),
  CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`rate_limit_events` (
  bucket_key VARCHAR(180) NOT NULL,
  window_started_at DATETIME NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket_key, window_started_at),
  KEY idx_rate_limit_window (window_started_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`audit_logs` (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  actor_user_id CHAR(36) NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id CHAR(36) NULL,
  metadata JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_actor_created (actor_user_id, created_at),
  KEY idx_audit_entity_created (entity_type, entity_id, created_at),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- Registra a migration somente se as oito tabelas da Fase 2 existirem.
INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '001_initial.sql'
FROM information_schema.tables
WHERE table_schema = 'u891593158_doc'
  AND table_name IN ('users', 'partner_companies', 'company_members', 'client_profiles', 'sessions', 'password_reset_tokens', 'rate_limit_events', 'audit_logs')
GROUP BY table_schema
HAVING COUNT(*) = 8
   AND NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '001_initial.sql');

-- Doc Motor Fase 3.1: catálogo no-code de serviços, formulários, cobranças e regras.
-- Manual pelo phpMyAdmin. Não contém DROP, não executa alterações no startup e não cria preços publicados.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`brazilian_states` (
  `uf` CHAR(2) NOT NULL PRIMARY KEY,
  `name` VARCHAR(80) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`vehicle_categories` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `code` VARCHAR(40) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_vehicle_categories_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`services` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `code` VARCHAR(60) NOT NULL,
  `name` VARCHAR(180) NOT NULL,
  `slug` VARCHAR(180) NOT NULL,
  `short_description` VARCHAR(500) NULL,
  `detailed_description` TEXT NULL,
  `category` VARCHAR(80) NOT NULL,
  `service_type` VARCHAR(24) NOT NULL DEFAULT 'MAIN',
  `availability_mode` VARCHAR(16) NOT NULL DEFAULT 'ALL',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `available_to_client` TINYINT(1) NOT NULL DEFAULT 1,
  `available_to_partner` TINYINT(1) NOT NULL DEFAULT 1,
  `display_order` INT NOT NULL DEFAULT 0,
  `general_guidance` TEXT NULL,
  `internal_notes` TEXT NULL,
  `created_by` CHAR(36) NULL,
  `updated_by` CHAR(36) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_services_code` (`code`),
  UNIQUE KEY `uq_services_slug` (`slug`),
  KEY `idx_services_active_order` (`is_active`, `display_order`),
  KEY `idx_services_type_category` (`service_type`, `category`),
  CONSTRAINT `fk_services_created_by` FOREIGN KEY (`created_by`) REFERENCES `u891593158_doc`.`users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_services_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `u891593158_doc`.`users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_vehicle_categories` (
  `service_id` CHAR(36) NOT NULL,
  `vehicle_category_id` CHAR(36) NOT NULL,
  PRIMARY KEY (`service_id`, `vehicle_category_id`),
  CONSTRAINT `fk_svc_service` FOREIGN KEY (`service_id`) REFERENCES `u891593158_doc`.`services` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_svc_vehicle_category` FOREIGN KEY (`vehicle_category_id`) REFERENCES `u891593158_doc`.`vehicle_categories` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_ufs` (
  `service_id` CHAR(36) NOT NULL,
  `uf` CHAR(2) NOT NULL,
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`service_id`, `uf`),
  CONSTRAINT `fk_service_ufs_service` FOREIGN KEY (`service_id`) REFERENCES `u891593158_doc`.`services` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_service_ufs_state` FOREIGN KEY (`uf`) REFERENCES `u891593158_doc`.`brazilian_states` (`uf`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_relations` (
  `service_id` CHAR(36) NOT NULL,
  `related_service_id` CHAR(36) NOT NULL,
  `relation_type` VARCHAR(24) NOT NULL,
  `condition_description` VARCHAR(500) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`service_id`, `related_service_id`),
  CONSTRAINT `fk_service_relations_service` FOREIGN KEY (`service_id`) REFERENCES `u891593158_doc`.`services` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_service_relations_related` FOREIGN KEY (`related_service_id`) REFERENCES `u891593158_doc`.`services` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_versions` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  service_id CHAR(36) NOT NULL,
  version_number INT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
  source_version_id CHAR(36) NULL,
  change_summary VARCHAR(500) NULL,
  published_at DATETIME NULL,
  archived_at DATETIME NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_service_versions_number (service_id, version_number),
  KEY idx_service_versions_status (service_id, status),
  CONSTRAINT fk_service_versions_service FOREIGN KEY (service_id) REFERENCES `u891593158_doc`.`services` (id) ON DELETE CASCADE,
  CONSTRAINT fk_service_versions_source FOREIGN KEY (source_version_id) REFERENCES `u891593158_doc`.`service_versions` (id) ON DELETE SET NULL,
  CONSTRAINT fk_service_versions_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users` (id) ON DELETE SET NULL,
  CONSTRAINT fk_service_versions_updated_by FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users` (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_form_sections` (
  id CHAR(36) NOT NULL PRIMARY KEY, service_version_id CHAR(36) NOT NULL, stable_key VARCHAR(80) NOT NULL,
  label VARCHAR(180) NOT NULL, description VARCHAR(500) NULL, display_order INT NOT NULL DEFAULT 0, visibility_condition JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_form_sections_key (service_version_id, stable_key),
  CONSTRAINT fk_form_sections_version FOREIGN KEY (service_version_id) REFERENCES `u891593158_doc`.`service_versions` (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_form_fields` (
  id CHAR(36) NOT NULL PRIMARY KEY, service_version_id CHAR(36) NOT NULL, section_id CHAR(36) NULL, field_key VARCHAR(100) NOT NULL,
  label VARCHAR(180) NOT NULL, description VARCHAR(500) NULL, placeholder VARCHAR(180) NULL, field_type VARCHAR(32) NOT NULL,
  default_value JSON NULL, unit VARCHAR(32) NULL, is_required TINYINT(1) NOT NULL DEFAULT 0, is_editable TINYINT(1) NOT NULL DEFAULT 1,
  min_value DECIMAL(18,6) NULL, max_value DECIMAL(18,6) NULL, display_order INT NOT NULL DEFAULT 0,
  visibility_condition JSON NULL, required_condition JSON NULL, editability_condition JSON NULL, data_origin VARCHAR(24) NOT NULL DEFAULT 'MANUAL',
  source_path VARCHAR(180) NULL, calculation JSON NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_form_fields_key (service_version_id, field_key),
  KEY idx_form_fields_order (service_version_id, display_order),
  CONSTRAINT fk_form_fields_version FOREIGN KEY (service_version_id) REFERENCES `u891593158_doc`.`service_versions` (id) ON DELETE CASCADE,
  CONSTRAINT fk_form_fields_section FOREIGN KEY (section_id) REFERENCES `u891593158_doc`.`service_form_sections` (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_field_options` (
  id CHAR(36) NOT NULL PRIMARY KEY, field_id CHAR(36) NOT NULL, option_value VARCHAR(120) NOT NULL, option_label VARCHAR(180) NOT NULL,
  display_order INT NOT NULL DEFAULT 0, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_field_options_value (field_id, option_value),
  CONSTRAINT fk_field_options_field FOREIGN KEY (field_id) REFERENCES `u891593158_doc`.`service_form_fields` (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_data_sources` (
  id CHAR(36) NOT NULL PRIMARY KEY, code VARCHAR(60) NOT NULL, name VARCHAR(180) NOT NULL, provider_type VARCHAR(32) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'SIMULATED', supported_fields JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_data_sources_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_external_queries` (
  id CHAR(36) NOT NULL PRIMARY KEY, service_version_id CHAR(36) NOT NULL, source_id CHAR(36) NOT NULL, query_key VARCHAR(80) NOT NULL,
  label VARCHAR(180) NOT NULL, context_key VARCHAR(80) NOT NULL, plate_field_key VARCHAR(100) NULL, is_required TINYINT(1) NOT NULL DEFAULT 0,
  is_enabled TINYINT(1) NOT NULL DEFAULT 1, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_external_queries_key (service_version_id, query_key),
  CONSTRAINT fk_external_queries_version FOREIGN KEY (service_version_id) REFERENCES `u891593158_doc`.`service_versions` (id) ON DELETE CASCADE,
  CONSTRAINT fk_external_queries_source FOREIGN KEY (source_id) REFERENCES `u891593158_doc`.`service_data_sources` (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_query_mappings` (
  id CHAR(36) NOT NULL PRIMARY KEY, query_id CHAR(36) NOT NULL, target_field_key VARCHAR(100) NOT NULL, normalized_path VARCHAR(180) NOT NULL,
  data_origin VARCHAR(24) NOT NULL DEFAULT 'EXTERNAL', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_query_mappings_path (query_id, target_field_key, normalized_path),
  CONSTRAINT fk_query_mappings_query FOREIGN KEY (query_id) REFERENCES `u891593158_doc`.`service_external_queries` (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`price_tables` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `code` VARCHAR(60) NOT NULL,
  `name` VARCHAR(180) NOT NULL,
  `description` VARCHAR(500) NULL,
  `status` VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
  `valid_from` DATE NULL,
  `valid_until` DATE NULL,
  `created_by` CHAR(36) NULL,
  `updated_by` CHAR(36) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_price_tables_code` (`code`),
  KEY `idx_price_tables_status_validity` (`status`, `valid_from`, `valid_until`),
  CONSTRAINT `fk_price_tables_created_by` FOREIGN KEY (`created_by`) REFERENCES `u891593158_doc`.`users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_price_tables_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `u891593158_doc`.`users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`billing_items` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  code VARCHAR(80) NOT NULL,
  name VARCHAR(180) NOT NULL,
  description VARCHAR(500) NULL,
  financial_category VARCHAR(80) NOT NULL,
  default_amount_cents BIGINT UNSIGNED NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
  valid_from DATE NULL,
  valid_until DATE NULL,
  uf CHAR(2) NULL,
  vehicle_category_id CHAR(36) NULL,
  commercial_profile VARCHAR(16) NULL,
  partner_company_id CHAR(36) NULL,
  charge_nature VARCHAR(32) NOT NULL,
  amount_status VARCHAR(32) NOT NULL DEFAULT 'NOT_DEFINED',
  payment_mode VARCHAR(32) NOT NULL DEFAULT 'UNDEFINED',
  is_public_fee TINYINT(1) NOT NULL DEFAULT 0,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_billing_items_code (code),
  CONSTRAINT fk_billing_items_state FOREIGN KEY (uf) REFERENCES `u891593158_doc`.`brazilian_states` (uf) ON DELETE RESTRICT,
  CONSTRAINT fk_billing_items_vehicle FOREIGN KEY (vehicle_category_id) REFERENCES `u891593158_doc`.`vehicle_categories` (id) ON DELETE RESTRICT,
  CONSTRAINT fk_billing_items_partner FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies` (id) ON DELETE RESTRICT,
  CONSTRAINT fk_billing_items_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users` (id) ON DELETE SET NULL,
  CONSTRAINT fk_billing_items_updated_by FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users` (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_billing_items` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  service_version_id CHAR(36) NOT NULL,
  billing_item_id CHAR(36) NOT NULL,
  billing_mode VARCHAR(24) NOT NULL DEFAULT 'REQUIRED',
  quantity DECIMAL(12,3) NOT NULL DEFAULT 1,
  amount_override_cents BIGINT UNSIGNED NULL,
  discount_allowed TINYINT(1) NOT NULL DEFAULT 0,
  editable_by_admin TINYINT(1) NOT NULL DEFAULT 1,
  visible_to_partner TINYINT(1) NOT NULL DEFAULT 1,
  visible_to_client TINYINT(1) NOT NULL DEFAULT 1,
  include_in_total TINYINT(1) NOT NULL DEFAULT 1,
  condition_expression JSON NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_service_billing_items (service_version_id, billing_item_id),
  CONSTRAINT fk_service_billing_items_version FOREIGN KEY (service_version_id) REFERENCES `u891593158_doc`.`service_versions` (id) ON DELETE CASCADE,
  CONSTRAINT fk_service_billing_items_item FOREIGN KEY (billing_item_id) REFERENCES `u891593158_doc`.`billing_items` (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_prices` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `price_table_id` CHAR(36) NOT NULL,
  `service_id` CHAR(36) NOT NULL,
  `commercial_profile` VARCHAR(16) NOT NULL,
  `partner_company_id` CHAR(36) NULL,
  `vehicle_category_id` CHAR(36) NULL,
  `uf` CHAR(2) NULL,
  `price_type` VARCHAR(24) NOT NULL DEFAULT 'UNDEFINED',
  `amount_cents` BIGINT UNSIGNED NULL,
  `valid_from` DATE NULL,
  `valid_until` DATE NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `notes` VARCHAR(500) NULL,
  `created_by` CHAR(36) NULL,
  `updated_by` CHAR(36) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_service_prices_lookup` (`service_id`, `commercial_profile`, `uf`, `vehicle_category_id`, `is_active`),
  KEY `idx_service_prices_partner` (`partner_company_id`, `is_active`),
  KEY `idx_service_prices_validity` (`valid_from`, `valid_until`),
  CONSTRAINT `fk_service_prices_table` FOREIGN KEY (`price_table_id`) REFERENCES `u891593158_doc`.`price_tables` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_service_prices_service` FOREIGN KEY (`service_id`) REFERENCES `u891593158_doc`.`services` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_service_prices_partner` FOREIGN KEY (`partner_company_id`) REFERENCES `u891593158_doc`.`partner_companies` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_service_prices_vehicle` FOREIGN KEY (`vehicle_category_id`) REFERENCES `u891593158_doc`.`vehicle_categories` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_service_prices_state` FOREIGN KEY (`uf`) REFERENCES `u891593158_doc`.`brazilian_states` (`uf`) ON DELETE RESTRICT,
  CONSTRAINT `fk_service_prices_created_by` FOREIGN KEY (`created_by`) REFERENCES `u891593158_doc`.`users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_service_prices_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `u891593158_doc`.`users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_price_components` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `service_price_id` CHAR(36) NOT NULL,
  `component_type` VARCHAR(40) NOT NULL,
  `charge_mode` VARCHAR(24) NOT NULL,
  `amount_cents` BIGINT UNSIGNED NULL,
  `notes` VARCHAR(500) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_price_components_price` (`service_price_id`),
  CONSTRAINT `fk_price_components_price` FOREIGN KEY (`service_price_id`) REFERENCES `u891593158_doc`.`service_prices` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`technical_rules` (
  `id` CHAR(36) NOT NULL PRIMARY KEY,
  `service_id` CHAR(36) NOT NULL,
  `service_version_id` CHAR(36) NULL,
  `name` VARCHAR(180) NOT NULL,
  `description` TEXT NULL,
  `vehicle_category_id` CHAR(36) NULL,
  `uf` CHAR(2) NULL,
  `conditions` JSON NULL,
  `technical_limits` JSON NULL,
  `expected_result` VARCHAR(40) NOT NULL,
  `reference_text` VARCHAR(500) NULL,
  `last_verified_at` DATE NULL,
  `status` VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
  `priority` INT NOT NULL DEFAULT 100,
  `version` INT NOT NULL DEFAULT 1,
  `internal_notes` TEXT NULL,
  `created_by` CHAR(36) NULL,
  `updated_by` CHAR(36) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_rules_lookup` (`service_id`, `service_version_id`, `vehicle_category_id`, `uf`, `status`, `priority`),
  CONSTRAINT `fk_rules_service` FOREIGN KEY (`service_id`) REFERENCES `u891593158_doc`.`services` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_rules_version` FOREIGN KEY (`service_version_id`) REFERENCES `u891593158_doc`.`service_versions` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_rules_vehicle` FOREIGN KEY (`vehicle_category_id`) REFERENCES `u891593158_doc`.`vehicle_categories` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_rules_state` FOREIGN KEY (`uf`) REFERENCES `u891593158_doc`.`brazilian_states` (`uf`) ON DELETE RESTRICT,
  CONSTRAINT `fk_rules_created_by` FOREIGN KEY (`created_by`) REFERENCES `u891593158_doc`.`users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_rules_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `u891593158_doc`.`users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`technical_rule_actions` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  technical_rule_id CHAR(36) NOT NULL,
  action_type VARCHAR(40) NOT NULL,
  target_key VARCHAR(180) NULL,
  payload JSON NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_rule_actions_order (technical_rule_id, display_order),
  CONSTRAINT fk_rule_actions_rule FOREIGN KEY (technical_rule_id) REFERENCES `u891593158_doc`.`technical_rules` (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_documents` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  service_version_id CHAR(36) NOT NULL,
  document_code VARCHAR(80) NOT NULL,
  name VARCHAR(180) NOT NULL,
  description VARCHAR(500) NULL,
  requirement_type VARCHAR(24) NOT NULL DEFAULT 'OPTIONAL',
  condition_expression JSON NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_service_documents_code (service_version_id, document_code),
  CONSTRAINT fk_service_documents_version FOREIGN KEY (service_version_id) REFERENCES `u891593158_doc`.`service_versions` (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_messages` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  service_version_id CHAR(36) NOT NULL,
  message_key VARCHAR(80) NOT NULL,
  severity VARCHAR(16) NOT NULL DEFAULT 'INFO',
  content TEXT NOT NULL,
  condition_expression JSON NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_service_messages_key (service_version_id, message_key),
  CONSTRAINT fk_service_messages_version FOREIGN KEY (service_version_id) REFERENCES `u891593158_doc`.`service_versions` (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`technical_rule_services` (
  `technical_rule_id` CHAR(36) NOT NULL,
  `service_id` CHAR(36) NOT NULL,
  `relation_type` VARCHAR(24) NOT NULL DEFAULT 'CONDITIONAL',
  PRIMARY KEY (`technical_rule_id`, `service_id`),
  CONSTRAINT `fk_rule_services_rule` FOREIGN KEY (`technical_rule_id`) REFERENCES `u891593158_doc`.`technical_rules` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rule_services_service` FOREIGN KEY (`service_id`) REFERENCES `u891593158_doc`.`services` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`brazilian_states` (`uf`, `name`) VALUES
('AC', 'Acre'), ('AL', 'Alagoas'), ('AP', 'Amapá'), ('AM', 'Amazonas'), ('BA', 'Bahia'), ('CE', 'Ceará'), ('DF', 'Distrito Federal'), ('ES', 'Espírito Santo'), ('GO', 'Goiás'), ('MA', 'Maranhão'), ('MT', 'Mato Grosso'), ('MS', 'Mato Grosso do Sul'), ('MG', 'Minas Gerais'), ('PA', 'Pará'), ('PB', 'Paraíba'), ('PR', 'Paraná'), ('PE', 'Pernambuco'), ('PI', 'Piauí'), ('RJ', 'Rio de Janeiro'), ('RN', 'Rio Grande do Norte'), ('RS', 'Rio Grande do Sul'), ('RO', 'Rondônia'), ('RR', 'Roraima'), ('SC', 'Santa Catarina'), ('SP', 'São Paulo'), ('SE', 'Sergipe'), ('TO', 'Tocantins')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

INSERT INTO `u891593158_doc`.`vehicle_categories` (`id`, `code`, `name`) VALUES
('30000000-0000-4000-8000-000000000001', 'MOTORCYCLE', 'Motocicleta'),
('30000000-0000-4000-8000-000000000002', 'AUTOMOBILE', 'Automóvel'),
('30000000-0000-4000-8000-000000000003', 'PICKUP', 'Caminhonete'),
('30000000-0000-4000-8000-000000000004', 'TRUCK', 'Caminhão'),
('30000000-0000-4000-8000-000000000005', 'BUS', 'Ônibus'),
('30000000-0000-4000-8000-000000000006', 'OTHER', 'Outros')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

INSERT INTO `u891593158_doc`.`services` (`id`, `code`, `name`, `slug`, `short_description`, `category`, `service_type`, `display_order`) VALUES
('31000000-0000-4000-8000-000000000001', 'ENGINE_REGISTRATION', 'Cadastro de motor', 'cadastro-de-motor', 'Regularização documental de motor substituído.', 'Documentação veicular', 'MAIN', 10),
('31000000-0000-4000-8000-000000000002', 'LOWERED_SUSPENSION', 'Regularização de suspensão rebaixada', 'regularizacao-de-suspensao-rebaixada', 'Orientação para veículos com suspensão modificada.', 'Modificações veiculares', 'MAIN', 20),
('31000000-0000-4000-8000-000000000003', 'WHEELS_TIRES', 'Regularização de pneus e rodas', 'regularizacao-de-pneus-e-rodas', 'Análise documental de alterações em rodas e pneus.', 'Modificações veiculares', 'MAIN', 30),
('31000000-0000-4000-8000-000000000004', 'VEHICLE_MODIFICATIONS', 'Regularização de modificações veiculares', 'regularizacao-de-modificacoes-veiculares', 'Avaliação de alterações nas características originais.', 'Modificações veiculares', 'MAIN', 40),
('31000000-0000-4000-8000-000000000005', 'MODIFICATION_AUTHORIZATION', 'Solicitação de autorização para modificação', 'solicitacao-de-autorizacao-para-modificacao', 'Serviço complementar sujeito à análise.', 'Serviços complementares', 'COMPLEMENTARY', 50),
('31000000-0000-4000-8000-000000000006', 'ITL_CSV_INSPECTION', 'Inspeção veicular / CSV', 'inspecao-veicular-csv', 'Serviço complementar de inspeção, quando aplicável.', 'Serviços complementares', 'COMPLEMENTARY', 60)
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `slug` = VALUES(`slug`), `updated_at` = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`service_relations` (`service_id`, `related_service_id`, `relation_type`, `condition_description`) VALUES
('31000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000005', 'CONDITIONAL', 'Sujeito à análise técnica e administrativa.'),
('31000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000006', 'CONDITIONAL', 'Sujeito à exigência aplicável ao caso.')
ON DUPLICATE KEY UPDATE `relation_type` = VALUES(`relation_type`), `condition_description` = VALUES(`condition_description`);

INSERT INTO `u891593158_doc`.`service_versions` (id, service_id, version_number, status, change_summary)
VALUES ('33000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000001', 1, 'DRAFT', 'Configuração inicial no-code para validação administrativa.')
ON DUPLICATE KEY UPDATE change_summary = VALUES(change_summary), updated_at = CURRENT_TIMESTAMP;

-- Políticas preliminares, inativas até validação normativa e configuração administrativa.
INSERT INTO `u891593158_doc`.`technical_rules` (id, service_id, service_version_id, name, description, vehicle_category_id, conditions, technical_limits, expected_result, status, priority, version) VALUES
('32000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Motocicleta com mesma cilindrada', 'Política operacional preliminar; não representa garantia legal.', '30000000-0000-4000-8000-000000000001', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.engine_cc', 'operator', 'EQUALS', 'valueField', 'vehicle_donor.engine_cc'))), JSON_OBJECT(), 'VIABLE', 'DRAFT', 10, 1),
('32000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Motocicleta com cilindrada diferente', 'Fora dos critérios automatizados preliminares.', '30000000-0000-4000-8000-000000000001', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.engine_cc', 'operator', 'NOT_EQUALS', 'valueField', 'vehicle_donor.engine_cc'))), JSON_OBJECT(), 'OUT_OF_CRITERIA', 'DRAFT', 20, 1),
('32000000-0000-4000-8000-000000000003', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Automóvel com mesma potência e cilindrada', 'Sujeito às demais exigências documentais.', '30000000-0000-4000-8000-000000000002', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.power_cv', 'operator', 'EQUALS', 'valueField', 'vehicle_donor.power_cv'), JSON_OBJECT('field', 'vehicle_target.engine_cc', 'operator', 'EQUALS', 'valueField', 'vehicle_donor.engine_cc'))), JSON_OBJECT(), 'VIABLE', 'DRAFT', 10, 1),
('32000000-0000-4000-8000-000000000004', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Automóvel com alteração de potência até 10%', 'Política preliminar com análise de modificação e exigências complementares.', '30000000-0000-4000-8000-000000000002', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'GREATER_THAN', 'value', 0), JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'LESS_OR_EQUAL', 'value', 10))), JSON_OBJECT('max_increase_percent', 10), 'VIABLE_WITH_REQUIREMENTS', 'DRAFT', 20, 1),
('32000000-0000-4000-8000-000000000005', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Automóvel com aumento superior a 10%', 'Fora dos critérios automatizados preliminares.', '30000000-0000-4000-8000-000000000002', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'GREATER_THAN', 'value', 10))), JSON_OBJECT('max_increase_percent', 10), 'OUT_OF_CRITERIA', 'DRAFT', 30, 1),
('32000000-0000-4000-8000-000000000006', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Automóvel com dados técnicos insuficientes', 'Encaminhar para análise manual.', '30000000-0000-4000-8000-000000000002', JSON_OBJECT('any', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.power_cv', 'operator', 'EMPTY'), JSON_OBJECT('field', 'vehicle_donor.power_cv', 'operator', 'EMPTY'))), JSON_OBJECT(), 'MANUAL_REVIEW', 'DRAFT', 40, 1),
('32000000-0000-4000-8000-000000000007', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Caminhão com alteração técnica', 'Sem limite operacional fixo; CSV e demais exigências pendentes de validação.', '30000000-0000-4000-8000-000000000004', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'EQUALS', 'value', 'TRUCK'))), JSON_OBJECT(), 'MANUAL_REVIEW', 'DRAFT', 10, 1),
('32000000-0000-4000-8000-000000000008', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Outras categorias', 'Análise manual até definição de regra específica.', '30000000-0000-4000-8000-000000000006', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'EQUALS', 'value', 'OTHER'))), JSON_OBJECT(), 'MANUAL_REVIEW', 'DRAFT', 100, 1)
ON DUPLICATE KEY UPDATE name = VALUES(name), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`service_data_sources` (id, code, name, provider_type, status, supported_fields)
VALUES ('34000000-0000-4000-8000-000000000001', 'VEHICLE_PROVIDER_PENDING', 'Consulta veicular — provedor a definir', 'VEHICLE_API', 'SIMULATED', JSON_ARRAY('vehicle_target.category', 'vehicle_target.state', 'vehicle_target.power_cv', 'vehicle_target.engine_cc', 'vehicle_target.fuel', 'vehicle_donor.power_cv', 'vehicle_donor.engine_cc', 'vehicle_donor.fuel'))
ON DUPLICATE KEY UPDATE name = VALUES(name), status = VALUES(status), supported_fields = VALUES(supported_fields);

INSERT INTO `u891593158_doc`.`service_form_sections` (id, service_version_id, stable_key, label, description, display_order)
VALUES ('35000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'vehicle_target', 'Veículo que receberá o motor', 'Dados do veículo principal.', 10),
       ('35000000-0000-4000-8000-000000000002', '33000000-0000-4000-8000-000000000001', 'engine_origin', 'Motor de origem', 'Identificação e dados técnicos do motor.', 20)
ON DUPLICATE KEY UPDATE label = VALUES(label), description = VALUES(description), display_order = VALUES(display_order);

INSERT INTO `u891593158_doc`.`service_form_fields` (id, service_version_id, section_id, field_key, label, field_type, is_required, display_order, data_origin)
VALUES ('36000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000001', 'vehicle_target.plate', 'Placa do veículo que receberá o motor', 'VEHICLE_PLATE', 1, 10, 'MANUAL'),
       ('36000000-0000-4000-8000-000000000002', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000001', 'vehicle_target.category', 'Categoria veicular', 'SINGLE_SELECT', 1, 20, 'MANUAL'),
       ('36000000-0000-4000-8000-000000000003', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000001', 'vehicle_target.state', 'UF do veículo', 'SINGLE_SELECT', 1, 30, 'MANUAL'),
       ('36000000-0000-4000-8000-000000000004', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000001', 'vehicle_target.power_cv', 'Potência original (CV)', 'DECIMAL', 0, 40, 'MANUAL'),
       ('36000000-0000-4000-8000-000000000005', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000001', 'vehicle_target.engine_cc', 'Cilindrada original (cm³)', 'INTEGER', 0, 50, 'MANUAL'),
       ('36000000-0000-4000-8000-000000000006', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000001', 'vehicle_target.fuel', 'Combustível original', 'TEXT', 0, 60, 'MANUAL'),
       ('36000000-0000-4000-8000-000000000007', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000002', 'engine.has_invoice', 'O motor possui nota fiscal?', 'YES_NO', 1, 70, 'MANUAL'),
       ('36000000-0000-4000-8000-000000000008', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000002', 'engine.identification_mode', 'Como identificar o motor de origem?', 'SINGLE_SELECT', 1, 80, 'MANUAL'),
       ('36000000-0000-4000-8000-000000000009', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000002', 'vehicle_donor.plate', 'Placa do veículo de origem', 'VEHICLE_PLATE', 0, 90, 'MANUAL'),
       ('36000000-0000-4000-8000-000000000010', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000002', 'vehicle_donor.power_cv', 'Potência do motor (CV)', 'DECIMAL', 0, 100, 'MANUAL'),
       ('36000000-0000-4000-8000-000000000011', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000002', 'vehicle_donor.engine_cc', 'Cilindrada do motor (cm³)', 'INTEGER', 0, 110, 'MANUAL'),
       ('36000000-0000-4000-8000-000000000012', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000002', 'vehicle_donor.fuel', 'Combustível do motor', 'TEXT', 0, 120, 'MANUAL'),
       ('36000000-0000-4000-8000-000000000013', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000002', 'engine.power_variation_percent', 'Variação percentual de potência', 'CALCULATED', 0, 130, 'CALCULATED')
ON DUPLICATE KEY UPDATE label = VALUES(label), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`service_field_options` (id, field_id, option_value, option_label, display_order)
VALUES ('37000000-0000-4000-8000-000000000001', '36000000-0000-4000-8000-000000000002', 'MOTORCYCLE', 'Motocicleta', 10),
       ('37000000-0000-4000-8000-000000000002', '36000000-0000-4000-8000-000000000002', 'AUTOMOBILE', 'Automóvel', 20),
       ('37000000-0000-4000-8000-000000000003', '36000000-0000-4000-8000-000000000002', 'TRUCK', 'Caminhão', 30),
       ('37000000-0000-4000-8000-000000000004', '36000000-0000-4000-8000-000000000002', 'OTHER', 'Outra categoria', 40),
       ('37000000-0000-4000-8000-000000000005', '36000000-0000-4000-8000-000000000008', 'PLATE', 'Consultar pela placa', 10),
       ('37000000-0000-4000-8000-000000000006', '36000000-0000-4000-8000-000000000008', 'MANUAL', 'Informar dados manualmente', 20)
ON DUPLICATE KEY UPDATE option_label = VALUES(option_label), display_order = VALUES(display_order);

INSERT INTO `u891593158_doc`.`billing_items` (id, code, name, description, financial_category, default_amount_cents, status, charge_nature, amount_status, payment_mode, is_public_fee)
VALUES ('39000000-0000-0000-8000-000000000001', 'TRANSFER_FEE', 'Taxa de transferência', 'Valor comercial informado pelo proprietário; confirmar vigência e natureza antes da publicação.', 'DOCUMENTATION', 29580, 'DRAFT', 'PUBLIC_FEE', 'INFORMED', 'CLIENT_DIRECT', 0),
       ('39000000-0000-0000-8000-000000000002', 'SERVICE_FEE', 'Honorário', 'Honorário comercial informado pelo proprietário.', 'HONORARY', 16000, 'DRAFT', 'HONORARY', 'INFORMED', 'DOC_MOTOR', 0),
       ('39000000-0000-0000-8000-000000000003', 'ENGINE_REGISTRATION', 'Cadastro de motor', 'Serviço próprio informado pelo proprietário.', 'ENGINE', 30000, 'DRAFT', 'OWN_SERVICE', 'INFORMED', 'DOC_MOTOR', 0),
       ('39000000-0000-0000-8000-000000000004', 'ENGINE_NO_INVOICE', 'Adicional sem nota fiscal', 'Aplicável somente quando configurado pela regra do serviço.', 'ENGINE', 30000, 'DRAFT', 'OWN_SERVICE', 'INFORMED', 'DOC_MOTOR', 0),
       ('39000000-0000-0000-8000-000000000006', 'MODIFICATION_REQUEST', 'Solicitação de modificação', 'Aplicabilidade depende da categoria e da regra técnica publicada.', 'TECHNICAL', 30000, 'DRAFT', 'OWN_SERVICE', 'INFORMED', 'DOC_MOTOR', 0)
ON DUPLICATE KEY UPDATE name = VALUES(name), default_amount_cents = VALUES(default_amount_cents), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`service_billing_items` (id, service_version_id, billing_item_id, billing_mode, display_order, condition_expression)
VALUES ('38000000-0000-0000-8000-000000000001', '33000000-0000-4000-8000-000000000001', '39000000-0000-0000-8000-000000000001', 'REQUIRED', 10, NULL),
       ('38000000-0000-0000-8000-000000000002', '33000000-0000-4000-8000-000000000001', '39000000-0000-0000-8000-000000000002', 'REQUIRED', 20, NULL),
       ('38000000-0000-0000-8000-000000000003', '33000000-0000-4000-8000-000000000001', '39000000-0000-0000-8000-000000000003', 'REQUIRED', 30, NULL),
       ('38000000-0000-0000-8000-000000000004', '33000000-0000-4000-8000-000000000001', '39000000-0000-0000-8000-000000000004', 'CONDITIONAL', 40, JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'engine.has_invoice', 'operator', 'EQUALS', 'value', 'NO')))),
       ('38000000-0000-0000-8000-000000000006', '33000000-0000-4000-8000-000000000001', '39000000-0000-0000-8000-000000000006', 'CONDITIONAL', 60, JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'GREATER_THAN', 'value', 0), JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'LESS_OR_EQUAL', 'value', 10))))
ON DUPLICATE KEY UPDATE billing_mode = VALUES(billing_mode), condition_expression = VALUES(condition_expression);

INSERT INTO `u891593158_doc`.`service_documents` (id, service_version_id, document_code, name, requirement_type, condition_expression, display_order)
VALUES ('3A000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'ENGINE_INVOICE', 'Nota fiscal do motor', 'CONDITIONAL', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'engine.has_invoice', 'operator', 'EQUALS', 'value', 'YES'))), 10),
       ('3A000000-0000-4000-8000-000000000002', '33000000-0000-4000-8000-000000000001', 'VEHICLE_REGISTRATION', 'CRLV-e do veículo', 'REQUIRED', NULL, 20)
ON DUPLICATE KEY UPDATE name = VALUES(name), requirement_type = VALUES(requirement_type), condition_expression = VALUES(condition_expression);

INSERT INTO `u891593158_doc`.`technical_rule_actions` (id, technical_rule_id, action_type, target_key, payload, display_order)
VALUES ('3B000000-0000-4000-8000-000000000001', '32000000-0000-4000-8000-000000000004', 'ADD_BILLING_ITEM', 'MODIFICATION_REQUEST', JSON_OBJECT('billingMode', 'CONDITIONAL'), 10),
       ('3B000000-0000-4000-8000-000000000002', '32000000-0000-4000-8000-000000000004', 'ADD_BILLING_ITEM', 'ITL_CSV_INSPECTION', JSON_OBJECT('valueStatus', 'NOT_DEFINED'), 20),
       ('3B000000-0000-4000-8000-000000000003', '32000000-0000-4000-8000-000000000005', 'BLOCK_AUTOMATED_QUOTE', NULL, JSON_OBJECT('reason', 'Aumento superior a 10%'), 10),
       ('3B000000-0000-4000-8000-000000000004', '32000000-0000-4000-8000-000000000006', 'MANUAL_REVIEW', NULL, JSON_OBJECT('reason', 'Dados técnicos insuficientes'), 10)
ON DUPLICATE KEY UPDATE action_type = VALUES(action_type), payload = VALUES(payload), display_order = VALUES(display_order);

INSERT INTO `u891593158_doc`.`schema_migrations` (`name`)
SELECT '002_services_pricing_rules.sql'
FROM `information_schema`.`tables`
WHERE table_schema = 'u891593158_doc'
  AND `table_name` IN ('brazilian_states', 'vehicle_categories', 'services', 'service_vehicle_categories', 'service_ufs', 'service_relations', 'service_versions', 'service_form_sections', 'service_form_fields', 'service_field_options', 'service_data_sources', 'service_external_queries', 'service_query_mappings', 'price_tables', 'billing_items', 'service_prices', 'service_price_components', 'service_billing_items', 'technical_rules', 'technical_rule_actions', 'technical_rule_services', 'service_documents', 'service_messages')
GROUP BY `table_schema`
HAVING COUNT(*) = 23
   AND NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE `name` = '002_services_pricing_rules.sql');


-- Doc Motor Fase 3.1: completar a configuração no-code do serviço de cadastro de motor.
-- Migration incremental; não reexecutar 001/002 e não contém DROP/TRUNCATE.

UPDATE `u891593158_doc`.`service_form_fields`
SET calculation = JSON_OBJECT(
  'operation', 'PERCENT_VARIATION',
  'operands', JSON_ARRAY(
    JSON_OBJECT('field', 'vehicle_target.power_cv'),
    JSON_OBJECT('field', 'vehicle_donor.power_cv')
  ),
  'decimals', 2
), data_origin = 'CALCULATED', updated_at = UTC_TIMESTAMP()
WHERE id = '36000000-0000-4000-8000-000000000013';

UPDATE `u891593158_doc`.`service_form_fields`
SET visibility_condition = JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'engine.identification_mode', 'operator', 'EQUALS', 'value', 'PLATE'))), updated_at = UTC_TIMESTAMP()
WHERE id = '36000000-0000-4000-8000-000000000009';

UPDATE `u891593158_doc`.`service_form_fields`
SET visibility_condition = JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'engine.identification_mode', 'operator', 'EQUALS', 'value', 'MANUAL'))), updated_at = UTC_TIMESTAMP()
WHERE id IN ('36000000-0000-4000-8000-000000000010', '36000000-0000-4000-8000-000000000011', '36000000-0000-4000-8000-000000000012');

INSERT INTO `u891593158_doc`.`service_field_options` (id, field_id, option_value, option_label, display_order) VALUES
('3C000000-0000-4000-8000-000000000001', '36000000-0000-4000-8000-000000000003', 'AC', 'Acre', 10),
('3C000000-0000-4000-8000-000000000002', '36000000-0000-4000-8000-000000000003', 'AL', 'Alagoas', 20),
('3C000000-0000-4000-8000-000000000003', '36000000-0000-4000-8000-000000000003', 'AP', 'Amapá', 30),
('3C000000-0000-4000-8000-000000000004', '36000000-0000-4000-8000-000000000003', 'AM', 'Amazonas', 40),
('3C000000-0000-4000-8000-000000000005', '36000000-0000-4000-8000-000000000003', 'BA', 'Bahia', 50),
('3C000000-0000-4000-8000-000000000006', '36000000-0000-4000-8000-000000000003', 'CE', 'Ceará', 60),
('3C000000-0000-4000-8000-000000000007', '36000000-0000-4000-8000-000000000003', 'DF', 'Distrito Federal', 70),
('3C000000-0000-4000-8000-000000000008', '36000000-0000-4000-8000-000000000003', 'ES', 'Espírito Santo', 80),
('3C000000-0000-4000-8000-000000000009', '36000000-0000-4000-8000-000000000003', 'GO', 'Goiás', 90),
('3C000000-0000-4000-8000-000000000010', '36000000-0000-4000-8000-000000000003', 'MA', 'Maranhão', 100),
('3C000000-0000-4000-8000-000000000011', '36000000-0000-4000-8000-000000000003', 'MT', 'Mato Grosso', 110),
('3C000000-0000-4000-8000-000000000012', '36000000-0000-4000-8000-000000000003', 'MS', 'Mato Grosso do Sul', 120),
('3C000000-0000-4000-8000-000000000013', '36000000-0000-4000-8000-000000000003', 'MG', 'Minas Gerais', 130),
('3C000000-0000-4000-8000-000000000014', '36000000-0000-4000-8000-000000000003', 'PA', 'Pará', 140),
('3C000000-0000-4000-8000-000000000015', '36000000-0000-4000-8000-000000000003', 'PB', 'Paraíba', 150),
('3C000000-0000-4000-8000-000000000016', '36000000-0000-4000-8000-000000000003', 'PR', 'Paraná', 160),
('3C000000-0000-4000-8000-000000000017', '36000000-0000-4000-8000-000000000003', 'PE', 'Pernambuco', 170),
('3C000000-0000-4000-8000-000000000018', '36000000-0000-4000-8000-000000000003', 'PI', 'Piauí', 180),
('3C000000-0000-4000-8000-000000000019', '36000000-0000-4000-8000-000000000003', 'RJ', 'Rio de Janeiro', 190),
('3C000000-0000-4000-8000-000000000020', '36000000-0000-4000-8000-000000000003', 'RN', 'Rio Grande do Norte', 200),
('3C000000-0000-4000-8000-000000000021', '36000000-0000-4000-8000-000000000003', 'RS', 'Rio Grande do Sul', 210),
('3C000000-0000-4000-8000-000000000022', '36000000-0000-4000-8000-000000000003', 'RO', 'Rondônia', 220),
('3C000000-0000-4000-8000-000000000023', '36000000-0000-4000-8000-000000000003', 'RR', 'Roraima', 230),
('3C000000-0000-4000-8000-000000000024', '36000000-0000-4000-8000-000000000003', 'SC', 'Santa Catarina', 240),
('3C000000-0000-4000-8000-000000000025', '36000000-0000-4000-8000-000000000003', 'SP', 'São Paulo', 250),
('3C000000-0000-4000-8000-000000000026', '36000000-0000-4000-8000-000000000003', 'SE', 'Sergipe', 260),
('3C000000-0000-4000-8000-000000000027', '36000000-0000-4000-8000-000000000003', 'TO', 'Tocantins', 270)
ON DUPLICATE KEY UPDATE option_label = VALUES(option_label), display_order = VALUES(display_order);

INSERT INTO `u891593158_doc`.`billing_items` (id, code, name, description, financial_category, default_amount_cents, status, charge_nature, amount_status, payment_mode, is_public_fee)
VALUES ('3F000000-0000-4000-8000-000000000001', 'ITL_CSV_INSPECTION', 'Inspeção ITL / CSV', 'Valor não definido; exigir confirmação administrativa antes de qualquer publicação comercial.', 'TECHNICAL', NULL, 'DRAFT', 'THIRD_PARTY', 'NOT_DEFINED', 'UNDEFINED', 0)
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), default_amount_cents = VALUES(default_amount_cents), status = VALUES(status), amount_status = VALUES(amount_status), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`service_billing_items` (id, service_version_id, billing_item_id, billing_mode, display_order, condition_expression)
VALUES ('40000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', '3F000000-0000-4000-8000-000000000001', 'CONDITIONAL', 70, NULL)
ON DUPLICATE KEY UPDATE billing_mode = VALUES(billing_mode), display_order = VALUES(display_order);

INSERT INTO `u891593158_doc`.`service_external_queries` (id, service_version_id, source_id, query_key, label, context_key, plate_field_key, is_required, is_enabled) VALUES
('3D000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', '34000000-0000-4000-8000-000000000001', 'TARGET_VEHICLE', 'Consulta do veículo principal', 'vehicle_target', 'vehicle_target.plate', 1, 1),
('3D000000-0000-4000-8000-000000000002', '33000000-0000-4000-8000-000000000001', '34000000-0000-4000-8000-000000000001', 'DONOR_VEHICLE', 'Consulta do veículo doador', 'vehicle_donor', 'vehicle_donor.plate', 0, 1)
ON DUPLICATE KEY UPDATE label = VALUES(label), plate_field_key = VALUES(plate_field_key), is_required = VALUES(is_required), is_enabled = VALUES(is_enabled);

INSERT INTO `u891593158_doc`.`service_query_mappings` (id, query_id, target_field_key, normalized_path, data_origin) VALUES
('3E000000-0000-4000-8000-000000000001', '3D000000-0000-4000-8000-000000000001', 'vehicle_target.category', 'category', 'EXTERNAL'),
('3E000000-0000-4000-8000-000000000002', '3D000000-0000-4000-8000-000000000001', 'vehicle_target.state', 'state', 'EXTERNAL'),
('3E000000-0000-4000-8000-000000000003', '3D000000-0000-4000-8000-000000000001', 'vehicle_target.power_cv', 'power_cv', 'EXTERNAL'),
('3E000000-0000-4000-8000-000000000004', '3D000000-0000-4000-8000-000000000001', 'vehicle_target.engine_cc', 'engine_cc', 'EXTERNAL'),
('3E000000-0000-4000-8000-000000000005', '3D000000-0000-4000-8000-000000000001', 'vehicle_target.fuel', 'fuel', 'EXTERNAL'),
('3E000000-0000-4000-8000-000000000006', '3D000000-0000-4000-8000-000000000002', 'vehicle_donor.power_cv', 'power_cv', 'EXTERNAL'),
('3E000000-0000-4000-8000-000000000007', '3D000000-0000-4000-8000-000000000002', 'vehicle_donor.engine_cc', 'engine_cc', 'EXTERNAL'),
('3E000000-0000-4000-8000-000000000008', '3D000000-0000-4000-8000-000000000002', 'vehicle_donor.fuel', 'fuel', 'EXTERNAL')
ON DUPLICATE KEY UPDATE normalized_path = VALUES(normalized_path), data_origin = VALUES(data_origin);

INSERT INTO `u891593158_doc`.`technical_rules` (id, service_id, service_version_id, name, description, vehicle_category_id, conditions, technical_limits, expected_result, status, priority, version) VALUES
('41000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Automóvel com redução de potência', 'Política preliminar com análise de modificação e inspeção; não representa garantia legal.', '30000000-0000-4000-8000-000000000002', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'LESS_THAN', 'value', 0))), JSON_OBJECT(), 'VIABLE_WITH_REQUIREMENTS', 'DRAFT', 21, 1),
('41000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Automóvel com mesma potência e cilindrada diferente', 'Análise manual até definição da regra específica.', '30000000-0000-4000-8000-000000000002', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.power_cv', 'operator', 'EQUALS', 'valueField', 'vehicle_donor.power_cv'), JSON_OBJECT('field', 'vehicle_target.engine_cc', 'operator', 'NOT_EQUALS', 'valueField', 'vehicle_donor.engine_cc'))), JSON_OBJECT(), 'MANUAL_REVIEW', 'DRAFT', 22, 1),
('41000000-0000-4000-8000-000000000003', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Automóvel com alteração de combustível', 'Análise manual até definição da regra específica.', '30000000-0000-4000-8000-000000000002', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.fuel', 'operator', 'NOT_EQUALS', 'valueField', 'vehicle_donor.fuel'))), JSON_OBJECT(), 'MANUAL_REVIEW', 'DRAFT', 23, 1)
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), conditions = VALUES(conditions), expected_result = VALUES(expected_result), status = VALUES(status), priority = VALUES(priority), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`technical_rule_actions` (id, technical_rule_id, action_type, target_key, payload, display_order) VALUES
('42000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000001', 'ADD_BILLING_ITEM', 'MODIFICATION_REQUEST', JSON_OBJECT('billingMode', 'CONDITIONAL'), 10),
('42000000-0000-4000-8000-000000000002', '41000000-0000-4000-8000-000000000001', 'ADD_BILLING_ITEM', 'ITL_CSV_INSPECTION', JSON_OBJECT('valueStatus', 'NOT_DEFINED'), 20)
ON DUPLICATE KEY UPDATE action_type = VALUES(action_type), target_key = VALUES(target_key), payload = VALUES(payload), display_order = VALUES(display_order);

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '003_complete_engine_service_seed.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '003_complete_engine_service_seed.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_field_options` WHERE field_id = '36000000-0000-4000-8000-000000000003') = 27
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_external_queries` WHERE service_version_id = '33000000-0000-4000-8000-000000000001') = 2
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_query_mappings` WHERE query_id IN (SELECT id FROM `u891593158_doc`.`service_external_queries` WHERE service_version_id = '33000000-0000-4000-8000-000000000001')) = 8
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_form_fields` WHERE id = '36000000-0000-4000-8000-000000000013' AND calculation IS NOT NULL) = 1
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`billing_items` WHERE code = 'ITL_CSV_INSPECTION') = 1
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`technical_rules` WHERE service_version_id = '33000000-0000-4000-8000-000000000001' AND id IN ('32000000-0000-4000-8000-000000000001', '32000000-0000-4000-8000-000000000002', '32000000-0000-4000-8000-000000000003', '32000000-0000-4000-8000-000000000004', '32000000-0000-4000-8000-000000000005', '32000000-0000-4000-8000-000000000006', '32000000-0000-4000-8000-000000000007', '32000000-0000-4000-8000-000000000008', '41000000-0000-4000-8000-000000000001', '41000000-0000-4000-8000-000000000002', '41000000-0000-4000-8000-000000000003')) = 11;


-- Doc Motor Fase 3.5: configuração genérica de comissionamento.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`commission_settings` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  default_model VARCHAR(32) NOT NULL DEFAULT 'NONE',
  default_percentage DECIMAL(7,4) NULL,
  default_fixed_amount_cents BIGINT UNSIGNED NULL,
  representative_default_amount_cents BIGINT UNSIGNED NOT NULL DEFAULT 7500,
  honorarium_only TINYINT(1) NOT NULL DEFAULT 0,
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_commission_settings_updated_by FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`partner_commission_overrides` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  partner_company_id CHAR(36) NOT NULL,
  model VARCHAR(32) NOT NULL,
  percentage DECIMAL(7,4) NULL,
  fixed_amount_cents BIGINT UNSIGNED NULL,
  honorarium_only TINYINT(1) NOT NULL DEFAULT 0,
  notes VARCHAR(500) NULL,
  valid_from DATE NULL,
  valid_until DATE NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_partner_commission_override (partner_company_id),
  KEY idx_partner_commission_validity (valid_from, valid_until),
  CONSTRAINT fk_partner_commission_company FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE CASCADE,
  CONSTRAINT fk_partner_commission_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_partner_commission_updated_by FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`commission_settings` (id, default_model, default_percentage, default_fixed_amount_cents, honorarium_only)
VALUES ('45000000-0000-4000-8000-000000000001', 'NONE', NULL, NULL, 0)
ON DUPLICATE KEY UPDATE id = id;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '004_partner_commissions.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '004_partner_commissions.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('commission_settings', 'partner_commission_overrides')) = 2;


-- Doc Motor Fase 3.6: configurações gerais persistidas.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`application_settings` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  company_name VARCHAR(180) NOT NULL DEFAULT 'Doc Motor',
  support_whatsapp VARCHAR(30) NULL,
  support_email VARCHAR(255) NULL,
  city VARCHAR(120) NULL,
  state CHAR(2) NULL,
  privacy_url VARCHAR(500) NULL,
  terms_url VARCHAR(500) NULL,
  timezone VARCHAR(64) NOT NULL DEFAULT 'America/Sao_Paulo',
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_application_settings_updated_by FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`application_settings` (id, company_name, timezone)
VALUES ('55000000-0000-4000-8000-000000000001', 'Doc Motor', 'America/Sao_Paulo')
ON DUPLICATE KEY UPDATE id = id;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '005_application_settings.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '005_application_settings.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings') = 1;


-- Fase 3.7: metadados persistidos para normalização do simulador.
-- Incremental e não destrutiva. Não executar antes do precheck da Hostinger.

UPDATE `u891593158_doc`.`service_form_fields`
SET field_type = 'SINGLE_SELECT', updated_at = UTC_TIMESTAMP()
WHERE field_key IN ('vehicle_target.fuel', 'vehicle_donor.fuel')
  AND field_type IN ('TEXT', 'SINGLE_SELECT', 'RADIO');

UPDATE `u891593158_doc`.`service_form_fields`
SET unit = 'cm³', updated_at = UTC_TIMESTAMP()
WHERE (field_key IN ('vehicle_target.engine_cc', 'vehicle_donor.engine_cc') OR field_key LIKE '%.cylinder_cc')
  AND (unit IS NULL OR unit = '');

INSERT INTO `u891593158_doc`.`service_field_options` (id, field_id, option_value, option_label, display_order)
SELECT UUID(), f.id, seed.option_value, seed.option_label, seed.display_order
FROM `u891593158_doc`.`service_form_fields` f
JOIN (
  SELECT 'ALCOHOL' AS option_value, 'Álcool' AS option_label, 10 AS display_order
  UNION ALL SELECT 'GASOLINE', 'Gasolina', 20
  UNION ALL SELECT 'DIESEL', 'Diesel', 30
  UNION ALL SELECT 'FLEX', 'Flex', 40
) seed
WHERE f.field_key IN ('vehicle_target.fuel', 'vehicle_donor.fuel')
  AND NOT EXISTS (
    SELECT 1 FROM `u891593158_doc`.`service_field_options` existing
    WHERE existing.field_id = f.id AND existing.option_value = seed.option_value
  );

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '006_simulator_input_normalization.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '006_simulator_input_normalization.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_form_fields` WHERE field_key IN ('vehicle_target.fuel', 'vehicle_donor.fuel', 'vehicle_target.engine_cc', 'vehicle_donor.engine_cc')) >= 4
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_field_options` o JOIN `u891593158_doc`.`service_form_fields` f ON f.id = o.field_id WHERE f.field_key IN ('vehicle_target.fuel', 'vehicle_donor.fuel') AND o.option_value IN ('ALCOHOL', 'GASOLINE', 'DIESEL', 'FLEX')) >= 8;


-- Doc Motor Fase 3.9: regras autorizadas, formulário condicional e documentos comerciais.
-- Migration incremental, não destrutiva. Executar manualmente após o precheck.

ALTER TABLE `u891593158_doc`.`application_settings`
  ADD COLUMN IF NOT EXISTS manual_whatsapp VARCHAR(30) NULL,
  ADD COLUMN IF NOT EXISTS manual_team_name VARCHAR(180) NULL,
  ADD COLUMN IF NOT EXISTS manual_message_template TEXT NULL;

INSERT INTO `u891593158_doc`.`service_field_options` (id, field_id, option_value, option_label, display_order)
VALUES ('37000000-0000-4000-8000-000000000007', '36000000-0000-4000-8000-000000000002', 'BUS', 'Ônibus', 35)
ON DUPLICATE KEY UPDATE option_label = VALUES(option_label), display_order = VALUES(display_order);

INSERT INTO `u891593158_doc`.`service_form_fields` (id, service_version_id, section_id, field_key, label, description, field_type, default_value, is_required, display_order, visibility_condition, required_condition, data_origin, calculation)
VALUES
('36000000-0000-4000-8000-000000000014', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000002', 'engine.cylinder_variation_percent', 'Variação percentual de cilindrada', 'Comparação calculada entre os dados técnicos informados.', 'CALCULATED', NULL, 0, 135, NULL, NULL, 'CALCULATED', JSON_OBJECT('operation', 'PERCENT_VARIATION', 'operands', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_donor.engine_cc'), JSON_OBJECT('field', 'vehicle_target.engine_cc')), 'decimals', 6)),
('36000000-0000-4000-8000-000000000015', '33000000-0000-4000-8000-000000000001', '35000000-0000-4000-8000-000000000002', 'motorcycle.compatibility_declaration', 'Declaro que o motor que será instalado possui a mesma cilindrada do motor original da motocicleta.', 'Declaração manual de compatibilidade para análise preliminar.', 'CHECKBOX', FALSE, 0, 140, JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'EQUALS', 'value', 'MOTORCYCLE'), JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'EQUALS', 'value', 'MOTORCYCLE'), 'MANUAL', JSON_OBJECT('default', FALSE))
ON DUPLICATE KEY UPDATE label = VALUES(label), description = VALUES(description), field_type = VALUES(field_type), default_value = VALUES(default_value), is_required = VALUES(is_required), display_order = VALUES(display_order), visibility_condition = VALUES(visibility_condition), required_condition = VALUES(required_condition), data_origin = VALUES(data_origin), calculation = VALUES(calculation), updated_at = UTC_TIMESTAMP();

UPDATE `u891593158_doc`.`service_form_fields`
SET visibility_condition = JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'NOT_EQUALS', 'value', 'MOTORCYCLE'), updated_at = UTC_TIMESTAMP()
WHERE id IN ('36000000-0000-4000-8000-000000000004', '36000000-0000-4000-8000-000000000005');

UPDATE `u891593158_doc`.`service_form_fields`
SET visibility_condition = JSON_OBJECT('all', JSON_ARRAY(
  JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'NOT_EQUALS', 'value', 'MOTORCYCLE'),
  JSON_OBJECT('field', 'engine.identification_mode', 'operator', 'EQUALS', 'value', 'MANUAL')
)), updated_at = UTC_TIMESTAMP()
WHERE id IN ('36000000-0000-4000-8000-000000000010', '36000000-0000-4000-8000-000000000011');

UPDATE `u891593158_doc`.`service_billing_items` sbi JOIN `u891593158_doc`.`billing_items` bi ON bi.id = sbi.billing_item_id
SET sbi.billing_mode = 'CONDITIONAL', sbi.condition_expression = '{"any":[{"all":[{"field":"vehicle_target.category","operator":"IN_LIST","values":["AUTOMOBILE","TRUCK","BUS"]},{"any":[{"field":"engine.power_variation_percent","operator":"NOT_EQUALS","value":0},{"field":"engine.cylinder_variation_percent","operator":"NOT_EQUALS","value":0},{"field":"vehicle_target.fuel","operator":"NOT_EQUALS","valueField":"vehicle_donor.fuel"}]}]},{"all":[{"field":"vehicle_target.category","operator":"EQUALS","value":"MOTORCYCLE"},{"field":"vehicle_target.fuel","operator":"NOT_EQUALS","valueField":"vehicle_donor.fuel"}]}]}'
WHERE sbi.service_version_id = '33000000-0000-4000-8000-000000000001' AND bi.code = 'MODIFICATION_REQUEST';

UPDATE `u891593158_doc`.`service_billing_items` sbi JOIN `u891593158_doc`.`billing_items` bi ON bi.id = sbi.billing_item_id
SET sbi.billing_mode = 'OPTIONAL', sbi.include_in_total = 0, sbi.visible_to_client = 0, sbi.visible_to_partner = 0, sbi.condition_expression = NULL
WHERE sbi.service_version_id = '33000000-0000-4000-8000-000000000001' AND bi.code = 'ITL_CSV_INSPECTION';

UPDATE `u891593158_doc`.`technical_rule_actions` a
JOIN `u891593158_doc`.`technical_rules` r ON r.id = a.technical_rule_id
SET a.action_type = 'SHOW_GUIDANCE', a.target_key = NULL, a.payload = JSON_OBJECT('message', 'Eventuais despesas externas de vistoria ou inspeção não estão incluídas no orçamento.')
WHERE a.target_key = 'ITL_CSV_INSPECTION'
  AND r.service_id = '31000000-0000-4000-8000-000000000001'
  AND r.service_version_id = '33000000-0000-4000-8000-000000000001';

UPDATE `u891593158_doc`.`technical_rules`
SET status = 'ARCHIVED', updated_at = UTC_TIMESTAMP()
WHERE id IN ('32000000-0000-4000-8000-000000000001', '32000000-0000-4000-8000-000000000002', '41000000-0000-4000-8000-000000000002', '41000000-0000-4000-8000-000000000003');

INSERT INTO `u891593158_doc`.`technical_rules` (id, service_id, service_version_id, name, description, vehicle_category_id, conditions, technical_limits, expected_result, status, priority, version)
VALUES
('43000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Veículo fora de São Paulo', 'O veículo está registrado fora do estado de São Paulo. Será necessária uma análise individual para verificar a disponibilidade do serviço e os procedimentos aplicáveis.', NULL, JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.state', 'operator', 'NOT_EQUALS', 'value', 'SP'))), '{}', 'MANUAL_REVIEW', 'DRAFT', 1, 1),
('43000000-0000-4000-8000-000000000009', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Dados técnicos insuficientes', 'Potência, cilindrada e combustível dos veículos não foram informados em quantidade suficiente para uma análise automática.', NULL, JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'IN_LIST', 'values', JSON_ARRAY('AUTOMOBILE', 'TRUCK', 'BUS')), JSON_OBJECT('any', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.power_cv', 'operator', 'EMPTY'), JSON_OBJECT('field', 'vehicle_target.engine_cc', 'operator', 'EMPTY'), JSON_OBJECT('field', 'vehicle_target.fuel', 'operator', 'EMPTY'), JSON_OBJECT('field', 'vehicle_donor.power_cv', 'operator', 'EMPTY'), JSON_OBJECT('field', 'vehicle_donor.engine_cc', 'operator', 'EMPTY'), JSON_OBJECT('field', 'vehicle_donor.fuel', 'operator', 'EMPTY'))))), JSON_OBJECT(), 'MANUAL_REVIEW', 'DRAFT', 3, 1),
('43000000-0000-4000-8000-000000000002', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Motocicleta sem declaração de compatibilidade', 'A compatibilidade da cilindrada da motocicleta não foi confirmada.', '30000000-0000-4000-8000-000000000001', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'motorcycle.compatibility_declaration', 'operator', 'FALSE'))), JSON_OBJECT(), 'MANUAL_REVIEW', 'DRAFT', 2, 1),
('43000000-0000-4000-8000-000000000003', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Motocicleta com compatibilidade declarada', 'Compatibilidade declarada para orçamento preliminar, sujeita à conferência documental.', '30000000-0000-4000-8000-000000000001', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'motorcycle.compatibility_declaration', 'operator', 'TRUE'))), JSON_OBJECT(), 'VIABLE', 'DRAFT', 10, 1),
('43000000-0000-4000-8000-000000000004', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Automóvel sem alteração fora dos limites', 'Mesma potência e cilindrada, com combustível compatível.', '30000000-0000-4000-8000-000000000002', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'EQUALS', 'value', 0), JSON_OBJECT('field', 'engine.cylinder_variation_percent', 'operator', 'EQUALS', 'value', 0), JSON_OBJECT('field', 'vehicle_target.fuel', 'operator', 'EQUALS', 'valueField', 'vehicle_donor.fuel'))), JSON_OBJECT(), 'VIABLE', 'DRAFT', 10, 1),
('43000000-0000-4000-8000-000000000008', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Automóvel com alteração dentro do limite', 'Qualquer alteração de potência, cilindrada ou combustível, desde que os aumentos de potência e cilindrada não ultrapassem 10%, exige solicitação de modificação.', '30000000-0000-4000-8000-000000000002', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('any', JSON_ARRAY(JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'NOT_EQUALS', 'value', 0), JSON_OBJECT('field', 'engine.cylinder_variation_percent', 'operator', 'NOT_EQUALS', 'value', 0), JSON_OBJECT('field', 'vehicle_target.fuel', 'operator', 'NOT_EQUALS', 'valueField', 'vehicle_donor.fuel'))), JSON_OBJECT('any', JSON_ARRAY(JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'EMPTY'), JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'LESS_OR_EQUAL', 'value', 10))), JSON_OBJECT('any', JSON_ARRAY(JSON_OBJECT('field', 'engine.cylinder_variation_percent', 'operator', 'EMPTY'), JSON_OBJECT('field', 'engine.cylinder_variation_percent', 'operator', 'LESS_OR_EQUAL', 'value', 10))))), JSON_OBJECT('max_increase_percent', 10), 'VIABLE_WITH_REQUIREMENTS', 'DRAFT', 20, 1),
('43000000-0000-4000-8000-000000000005', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Cilindrada acima de 10%', 'Aumento de cilindrada superior a 10% está fora dos critérios automáticos.', '30000000-0000-4000-8000-000000000002', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'engine.cylinder_variation_percent', 'operator', 'GREATER_THAN', 'value', 10))), JSON_OBJECT('max_increase_percent', 10), 'OUT_OF_CRITERIA', 'DRAFT', 25, 1),
('43000000-0000-4000-8000-000000000011', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Potência acima de 10%', 'Aumento de potência superior a 10% está fora dos critérios automáticos.', '30000000-0000-4000-8000-000000000002', JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'GREATER_THAN', 'value', 10))), JSON_OBJECT('max_increase_percent', 10), 'OUT_OF_CRITERIA', 'DRAFT', 25, 1),
('43000000-0000-4000-8000-000000000006', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Caminhões e ônibus com alteração técnica', 'Caminhões e ônibus não possuem limite percentual automático nesta política; qualquer alteração de potência, cilindrada ou combustível exige modificação.', NULL, JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'IN_LIST', 'values', JSON_ARRAY('TRUCK', 'BUS')), JSON_OBJECT('any', JSON_ARRAY(JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'NOT_EQUALS', 'value', 0), JSON_OBJECT('field', 'engine.cylinder_variation_percent', 'operator', 'NOT_EQUALS', 'value', 0), JSON_OBJECT('field', 'vehicle_target.fuel', 'operator', 'NOT_EQUALS', 'valueField', 'vehicle_donor.fuel'))))), JSON_OBJECT(), 'VIABLE_WITH_REQUIREMENTS', 'DRAFT', 20, 1),
('43000000-0000-4000-8000-000000000010', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Caminhões e ônibus sem alteração', 'Mesma potência, cilindrada e combustível.', NULL, JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'IN_LIST', 'values', JSON_ARRAY('TRUCK', 'BUS')), JSON_OBJECT('field', 'engine.power_variation_percent', 'operator', 'EQUALS', 'value', 0), JSON_OBJECT('field', 'engine.cylinder_variation_percent', 'operator', 'EQUALS', 'value', 0), JSON_OBJECT('field', 'vehicle_target.fuel', 'operator', 'EQUALS', 'valueField', 'vehicle_donor.fuel'))), JSON_OBJECT(), 'VIABLE', 'DRAFT', 10, 1),
('43000000-0000-4000-8000-000000000007', '31000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'Categoria sem regra específica', 'A categoria informada ainda precisa de análise manual.', NULL, JSON_OBJECT('all', JSON_ARRAY(JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'NOT_IN_LIST', 'values', JSON_ARRAY('AUTOMOBILE', 'MOTORCYCLE', 'TRUCK', 'BUS')))), JSON_OBJECT(), 'MANUAL_REVIEW', 'DRAFT', 90, 1)
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), conditions = VALUES(conditions), vehicle_category_id = VALUES(vehicle_category_id), expected_result = VALUES(expected_result), status = VALUES(status), priority = VALUES(priority), updated_at = UTC_TIMESTAMP();

INSERT INTO `u891593158_doc`.`service_documents` (id, service_version_id, document_code, name, description, requirement_type, condition_expression, display_order)
VALUES
('3A000000-0000-4000-8000-000000000003', '33000000-0000-4000-8000-000000000001', 'OWNER_IDENTIFICATION', 'Documento de identificação do proprietário', 'Se o recibo de transferência estiver preenchido, será considerado o comprador identificado no documento.', 'REQUIRED', NULL, 20),
('3A000000-0000-4000-8000-000000000004', '33000000-0000-4000-8000-000000000001', 'ECV_REPORT', 'Laudo de vistoria veicular (ECV)', 'Como realizar a vistoria: realize a vistoria em sua cidade ou na região mais próxima, em qualquer empresa de vistoria credenciada pelo Detran. É normal que o laudo apresente reprovação devido à divergência na numeração do motor; esse documento será utilizado no processo de regularização. Após realizar a vistoria, anexe o laudo nesta página. Segunda vistoria: após concluirmos o cadastro do motor, você poderá retornar à mesma empresa para uma nova avaliação, respeitando o prazo e as condições de retorno gratuito aplicáveis. Já realizou a vistoria? Envie o laudo que possui, mesmo que esteja vencido, para análise da equipe.', 'REQUIRED', NULL, 30)
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), requirement_type = VALUES(requirement_type), condition_expression = VALUES(condition_expression), display_order = VALUES(display_order), updated_at = UTC_TIMESTAMP();

UPDATE `u891593158_doc`.`service_documents` SET name = 'CRLV (Documento do veículo)', description = 'Documento do veículo.', requirement_type = 'REQUIRED', condition_expression = NULL, display_order = 10 WHERE service_version_id = '33000000-0000-4000-8000-000000000001' AND document_code = 'VEHICLE_REGISTRATION';
UPDATE `u891593158_doc`.`service_documents` SET name = 'Nota fiscal do motor', description = 'Nota fiscal do motor, caso possua.', requirement_type = 'CONDITIONAL', condition_expression = JSON_OBJECT('field', 'engine.has_invoice', 'operator', 'EQUALS', 'value', 'YES'), display_order = 40 WHERE service_version_id = '33000000-0000-4000-8000-000000000001' AND document_code = 'ENGINE_INVOICE';

INSERT INTO `u891593158_doc`.`service_messages` (id, service_version_id, message_key, severity, content, condition_expression, display_order)
VALUES
('44000000-0000-4000-8000-000000000001', '33000000-0000-4000-8000-000000000001', 'MANUAL_REVIEW_TITLE', 'WARNING', 'Seu cadastro não é viável pela análise automática.', NULL, 10),
('44000000-0000-4000-8000-000000000002', '33000000-0000-4000-8000-000000000001', 'MANUAL_REVIEW_GUIDANCE', 'INFO', 'Mas ainda é possível solicitar uma análise manual com um de nossos consultores.', NULL, 20),
('44000000-0000-4000-8000-000000000003', '33000000-0000-4000-8000-000000000001', 'DOCUMENTS_NOTE', 'INFO', 'Em casos de modificação veicular, nossa equipe poderá solicitar documentos adicionais.', NULL, 30),
('44000000-0000-4000-8000-000000000004', '33000000-0000-4000-8000-000000000001', 'EXTERNAL_EXPENSES', 'INFO', 'Eventuais despesas externas de vistoria ou inspeção não estão incluídas no orçamento e serão pagas diretamente às empresas responsáveis.', NULL, 40)
ON DUPLICATE KEY UPDATE severity = VALUES(severity), content = VALUES(content), condition_expression = VALUES(condition_expression), display_order = VALUES(display_order), updated_at = UTC_TIMESTAMP();

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '007_engine_rules_and_documents.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '007_engine_rules_and_documents.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_form_fields` WHERE id IN ('36000000-0000-4000-8000-000000000014', '36000000-0000-4000-8000-000000000015')) = 2
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`technical_rules` WHERE id IN ('43000000-0000-4000-8000-000000000001', '43000000-0000-4000-8000-000000000007')) = 2
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_documents` WHERE service_version_id = '33000000-0000-4000-8000-000000000001' AND document_code IN ('ENGINE_INVOICE', 'VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION', 'ECV_REPORT')) = 4
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`technical_rules` WHERE id IN ('43000000-0000-4000-8000-000000000001', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000003', '43000000-0000-4000-8000-000000000004', '43000000-0000-4000-8000-000000000005', '43000000-0000-4000-8000-000000000006', '43000000-0000-4000-8000-000000000007', '43000000-0000-4000-8000-000000000008', '43000000-0000-4000-8000-000000000009', '43000000-0000-4000-8000-000000000010', '43000000-0000-4000-8000-000000000011')) = 11
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_messages` WHERE service_version_id = '33000000-0000-4000-8000-000000000001' AND message_key IN ('MANUAL_REVIEW_TITLE', 'MANUAL_REVIEW_GUIDANCE', 'DOCUMENTS_NOTE', 'EXTERNAL_EXPENSES')) = 4
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings' AND column_name IN ('manual_whatsapp', 'manual_team_name', 'manual_message_template')) = 3
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_billing_items` sbi JOIN `u891593158_doc`.`billing_items` bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = '33000000-0000-4000-8000-000000000001' AND bi.code = 'MODIFICATION_REQUEST') = 1
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_billing_items` sbi JOIN `u891593158_doc`.`billing_items` bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = '33000000-0000-4000-8000-000000000001' AND bi.code = 'ITL_CSV_INSPECTION' AND sbi.include_in_total = 0 AND sbi.visible_to_client = 0 AND sbi.visible_to_partner = 0) = 1;


-- Doc Motor Fase 3.11: tornar a identificação do motor não aplicável a motocicletas.
-- Migration incremental e não destrutiva. Não executar migrations anteriores novamente.

UPDATE `u891593158_doc`.`service_form_fields`
SET is_required = 1,
    visibility_condition = JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'IN_LIST', 'values', JSON_ARRAY('AUTOMOBILE', 'TRUCK', 'BUS')),
    required_condition = JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'IN_LIST', 'values', JSON_ARRAY('AUTOMOBILE', 'TRUCK', 'BUS')),
    updated_at = UTC_TIMESTAMP()
WHERE service_version_id = '33000000-0000-4000-8000-000000000001'
  AND field_key = 'engine.identification_mode';

UPDATE `u891593158_doc`.`service_form_fields`
SET description = 'Ambiente de simulação: informe dados técnicos fictícios do veículo de origem. A integração operacional com provedor externo será implementada na Fase 4.',
    updated_at = UTC_TIMESTAMP()
WHERE service_version_id = '33000000-0000-4000-8000-000000000001'
  AND field_key = 'engine.identification_mode';

UPDATE `u891593158_doc`.`service_form_fields`
SET description = 'Atenção: motocicletas somente podem ser cadastradas automaticamente com motor de mesma cilindrada original, independentemente do ano de fabricação do motor ou da motocicleta. Um motor de 150 ou 160 cilindradas não pode ser cadastrado automaticamente em motocicleta de 125 cilindradas, ou vice-versa.',
    updated_at = UTC_TIMESTAMP()
WHERE service_version_id = '33000000-0000-4000-8000-000000000001'
  AND field_key = 'motorcycle.compatibility_declaration';

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '008_motorcycle_visibility_consistency.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '008_motorcycle_visibility_consistency.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_form_fields` WHERE service_version_id = '33000000-0000-4000-8000-000000000001' AND field_key = 'engine.identification_mode' AND is_required = 1 AND visibility_condition IS NOT NULL AND required_condition IS NOT NULL) = 1;


-- Doc Motor Fase 3.12: consistência final do simulador declarativo.
-- Migration incremental e não destrutiva. Não executar migrations anteriores novamente.

UPDATE `u891593158_doc`.`service_form_fields`
SET visibility_condition = JSON_OBJECT('all', JSON_ARRAY(
  JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'IN_LIST', 'values', JSON_ARRAY('AUTOMOBILE', 'TRUCK', 'BUS')),
  JSON_OBJECT('field', 'engine.identification_mode', 'operator', 'EQUALS', 'value', 'PLATE')
)), updated_at = UTC_TIMESTAMP()
WHERE service_version_id = '33000000-0000-4000-8000-000000000001' AND field_key = 'vehicle_donor.plate';

UPDATE `u891593158_doc`.`service_form_fields`
SET visibility_condition = JSON_OBJECT('all', JSON_ARRAY(
  JSON_OBJECT('field', 'vehicle_target.category', 'operator', 'IN_LIST', 'values', JSON_ARRAY('AUTOMOBILE', 'TRUCK', 'BUS')),
  JSON_OBJECT('field', 'engine.identification_mode', 'operator', 'IN_LIST', 'values', JSON_ARRAY('PLATE', 'MANUAL'))
)), updated_at = UTC_TIMESTAMP()
WHERE service_version_id = '33000000-0000-4000-8000-000000000001' AND field_key IN ('vehicle_donor.power_cv', 'vehicle_donor.engine_cc', 'vehicle_donor.fuel');

UPDATE `u891593158_doc`.`service_form_fields`
SET label = 'Declaro que o motor que será instalado possui a mesma cilindrada do motor original da motocicleta.',
    description = '⚠ Atenção à cilindrada do motor\n\nMotocicletas somente podem ser cadastradas automaticamente quando a cilindrada do motor instalado for igual à do motor original.\n\nExemplos:\n✓ 125 cc → 125 cc: compatível\n✕ 125 cc → 150 cc: análise manual necessária\n✕ 160 cc → 125 cc: análise manual necessária',
    updated_at = UTC_TIMESTAMP()
WHERE service_version_id = '33000000-0000-4000-8000-000000000001' AND field_key = 'motorcycle.compatibility_declaration';

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '009_simulator_final_visibility.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '009_simulator_final_visibility.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_form_fields` WHERE service_version_id = '33000000-0000-4000-8000-000000000001' AND field_key IN ('vehicle_donor.plate', 'vehicle_donor.power_cv', 'vehicle_donor.engine_cc', 'vehicle_donor.fuel', 'motorcycle.compatibility_declaration')) = 5;


-- Doc Motor Fase 3.13: catálogo central de modificações e serviço de suspensão.
-- Migration incremental e não destrutiva. Executar manualmente após o precheck.

ALTER TABLE `u891593158_doc`.`service_billing_items` ADD COLUMN IF NOT EXISTS quantity_expression JSON NULL;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`vehicle_modifications` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  code VARCHAR(80) NOT NULL,
  name VARCHAR(180) NOT NULL,
  category VARCHAR(80) NOT NULL,
  description VARCHAR(500) NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
  display_order INT NOT NULL DEFAULT 0,
  billing_item_id CHAR(36) NULL,
  requires_prior_authorization TINYINT(1) NOT NULL DEFAULT 0,
  requires_csv TINYINT(1) NOT NULL DEFAULT 0,
  requires_ecv TINYINT(1) NOT NULL DEFAULT 0,
  requires_manual_review TINYINT(1) NOT NULL DEFAULT 0,
  requires_description TINYINT(1) NOT NULL DEFAULT 0,
  official_reference_url VARCHAR(500) NULL,
  guidance TEXT NULL,
  legal_status VARCHAR(32) NOT NULL DEFAULT 'A_CONFIRMAR',
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_vehicle_modifications_code (code),
  KEY idx_vehicle_modifications_status_order (status, display_order),
  CONSTRAINT fk_vehicle_modification_billing FOREIGN KEY (billing_item_id) REFERENCES `u891593158_doc`.`billing_items` (id) ON DELETE SET NULL,
  CONSTRAINT fk_vehicle_modification_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users` (id) ON DELETE SET NULL,
  CONSTRAINT fk_vehicle_modification_updated_by FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users` (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`vehicle_modification_categories` (
  modification_id CHAR(36) NOT NULL,
  vehicle_category_id CHAR(36) NOT NULL,
  PRIMARY KEY (modification_id, vehicle_category_id),
  CONSTRAINT fk_modification_categories_modification FOREIGN KEY (modification_id) REFERENCES `u891593158_doc`.`vehicle_modifications` (id) ON DELETE CASCADE,
  CONSTRAINT fk_modification_categories_vehicle FOREIGN KEY (vehicle_category_id) REFERENCES `u891593158_doc`.`vehicle_categories` (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`vehicle_modification_ufs` (
  modification_id CHAR(36) NOT NULL,
  uf CHAR(2) NOT NULL,
  PRIMARY KEY (modification_id, uf),
  CONSTRAINT fk_modification_ufs_modification FOREIGN KEY (modification_id) REFERENCES `u891593158_doc`.`vehicle_modifications` (id) ON DELETE CASCADE,
  CONSTRAINT fk_modification_ufs_state FOREIGN KEY (uf) REFERENCES `u891593158_doc`.`brazilian_states` (uf) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`vehicle_modification_documents` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  modification_id CHAR(36) NOT NULL,
  document_code VARCHAR(80) NOT NULL,
  name VARCHAR(180) NOT NULL,
  requirement_type VARCHAR(24) NOT NULL DEFAULT 'A_CONFIRMAR',
  description VARCHAR(500) NULL,
  condition_expression JSON NULL,
  display_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_modification_document (modification_id, document_code),
  CONSTRAINT fk_modification_documents_modification FOREIGN KEY (modification_id) REFERENCES `u891593158_doc`.`vehicle_modifications` (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`vehicle_modification_messages` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  modification_id CHAR(36) NOT NULL,
  message_key VARCHAR(80) NOT NULL,
  severity VARCHAR(16) NOT NULL DEFAULT 'INFO',
  content VARCHAR(1000) NOT NULL,
  condition_expression JSON NULL,
  display_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_modification_message (modification_id, message_key),
  CONSTRAINT fk_modification_messages_modification FOREIGN KEY (modification_id) REFERENCES `u891593158_doc`.`vehicle_modifications` (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

UPDATE `u891593158_doc`.`services` SET name = 'Regularização de suspensão', slug = 'regularizacao-de-suspensao', short_description = 'Orientação para rebaixamento, elevação, kits Lift e outras alterações de suspensão.', updated_at = UTC_TIMESTAMP() WHERE code = 'LOWERED_SUSPENSION';

INSERT INTO `u891593158_doc`.`billing_items` (id, code, name, description, financial_category, default_amount_cents, status, charge_nature, amount_status, payment_mode, is_public_fee)
VALUES
('59000000-0000-4000-8000-000000000001', 'SUSPENSION_REGULARIZATION', 'Regularização de suspensão', 'Valor comercial de referência, sujeito à configuração administrativa.', 'SUSPENSION', 30000, 'DRAFT', 'OWN_SERVICE', 'INFORMED', 'DOC_MOTOR', 0),
('59000000-0000-4000-8000-000000000002', 'WHEELS_TIRES_REGULARIZATION', 'Regularização de rodas e pneus', 'Uma modificação comercial para rodas, pneus ou ambos.', 'WHEELS_TIRES', 30000, 'DRAFT', 'OWN_SERVICE', 'INFORMED', 'DOC_MOTOR', 0),
('59000000-0000-4000-8000-000000000003', 'ADDITIONAL_MODIFICATION', 'Modificação adicional', 'Cobrança por modificação adicional válida.', 'MODIFICATION', 30000, 'DRAFT', 'OWN_SERVICE', 'INFORMED', 'DOC_MOTOR', 0)
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), default_amount_cents = VALUES(default_amount_cents), updated_at = UTC_TIMESTAMP();

INSERT INTO `u891593158_doc`.`vehicle_modifications` (id, code, name, category, description, status, display_order, billing_item_id, requires_prior_authorization, requires_csv, requires_ecv, requires_manual_review, requires_description, official_reference_url, guidance, legal_status)
VALUES
('58000000-0000-4000-8000-000000000001', 'SUSPENSION_LOWERING', 'Rebaixamento de suspensão', 'Suspensão', 'Rebaixamento de suspensão, sujeito à análise técnica e documental.', 'ACTIVE', 10, '59000000-0000-4000-8000-000000000001', 0, 1, 1, 0, 0, 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf', 'A configuração é comercial e preliminar; não representa autorização do Detran.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000002', 'SUSPENSION_LIFT', 'Elevação de suspensão / Kit Lift', 'Suspensão', 'Elevação, kit Lift ou alteração equivalente.', 'ACTIVE', 20, '59000000-0000-4000-8000-000000000001', 0, 1, 1, 1, 0, 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf', 'Veículos pesados e categorias sem regra específica seguem para análise manual.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000003', 'SUSPENSION_OTHER', 'Outras alterações de suspensão', 'Suspensão', 'Outra modificação na suspensão.', 'ACTIVE', 30, '59000000-0000-4000-8000-000000000001', 0, 1, 1, 1, 1, 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf', 'Descreva a alteração para análise individual.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000004', 'WHEELS_TIRES', 'Alteração do conjunto de rodas e pneus', 'Rodas e pneus', 'Uma modificação comercial para rodas, pneus ou ambos.', 'ACTIVE', 40, '59000000-0000-4000-8000-000000000002', 0, 0, 0, 0, 0, 'https://www.poupatempo.sp.gov.br/carta/3C5B0216-DF40-4427-BAB4-A6E5FF55B353', 'A dispensa de CSV específico depende do procedimento aplicável; outras exigências podem existir.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000005', 'GNV_INSTALLATION', 'Instalação de GNV', 'Combustível e GNV', 'Instalação ou regularização de GNV.', 'ACTIVE', 50, '59000000-0000-4000-8000-000000000003', 1, 1, 0, 1, 0, 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf', 'Revisar e homologar no painel após conferir documentação, categorias e referência oficial.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000006', 'GNV_REMOVAL', 'Retirada de GNV', 'Combustível e GNV', 'Retirada de GNV.', 'ACTIVE', 60, '59000000-0000-4000-8000-000000000003', 1, 1, 0, 1, 0, 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf', 'Revisar e homologar no painel após conferir documentação, categorias e referência oficial.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000007', 'FUEL_CHANGE', 'Alteração de combustível', 'Combustível e GNV', 'Alteração de combustível.', 'ACTIVE', 70, '59000000-0000-4000-8000-000000000003', 1, 1, 0, 1, 0, 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022ANEXO.pdf', 'Revisar e homologar no painel após conferir documentação, categorias e referência oficial.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000008', 'SECURITY_ARMOR_INSTALLATION', 'Instalação de blindagem', 'Segurança', 'Instalação de blindagem.', 'ACTIVE', 80, '59000000-0000-4000-8000-000000000003', 1, 1, 0, 1, 0, 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022ANEXO.pdf', 'Revisar e homologar no painel após conferir documentação, categorias e referência oficial.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000009', 'SECURITY_ARMOR_REMOVAL', 'Retirada de blindagem', 'Segurança', 'Retirada de blindagem.', 'ACTIVE', 90, '59000000-0000-4000-8000-000000000003', 1, 1, 0, 1, 0, 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022ANEXO.pdf', 'Revisar e homologar no painel após conferir documentação, categorias e referência oficial.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000010', 'POWER_CHANGE', 'Alteração de potência', 'Motor e potência', 'Alteração de potência do veículo.', 'ACTIVE', 100, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Não confundir com o serviço independente de cadastro de motor.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000011', 'CYLINDER_CHANGE', 'Alteração de cilindrada', 'Motor e potência', 'Alteração de cilindrada.', 'ACTIVE', 110, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Não confundir com o serviço independente de cadastro de motor.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000012', 'BODY_CHANGE', 'Alteração de carroceria', 'Carroceria e chassi', 'Alteração de carroceria.', 'ACTIVE', 120, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Exigências documentais dependem da alteração.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000013', 'MOTORHOME_CONVERSION', 'Conversão para motorcasa / Motorhome', 'Carroceria e chassi', 'Conversão para motorcasa ou Motorhome.', 'ACTIVE', 130, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Análise técnica e documental obrigatória.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000014', 'CHASSIS_LENGTHENING', 'Alongamento de chassi', 'Carroceria e chassi', 'Alongamento de chassi.', 'ACTIVE', 140, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Análise técnica e documental obrigatória.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000015', 'CHASSIS_SHORTENING', 'Encurtamento de chassi', 'Carroceria e chassi', 'Encurtamento de chassi.', 'ACTIVE', 150, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Análise técnica e documental obrigatória.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000016', 'AXLE_ADDITION', 'Inclusão de eixo', 'Carroceria e chassi', 'Inclusão de eixo.', 'ACTIVE', 160, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Análise técnica e documental obrigatória.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000017', 'PCD_ADAPTATION', 'Adaptação para PCD', 'Acessibilidade e lotação', 'Adaptação para pessoa com deficiência.', 'ACTIVE', 170, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Descreva a adaptação realizada.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000018', 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', 'Instalação de comandos de autoescola', 'Acessibilidade e lotação', 'Instalação de comandos de autoescola.', 'ACTIVE', 180, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Exigências devem ser confirmadas.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000019', 'DRIVING_SCHOOL_CONTROLS_REMOVAL', 'Retirada de comandos de autoescola', 'Acessibilidade e lotação', 'Retirada de comandos de autoescola.', 'ACTIVE', 190, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Exigências devem ser confirmadas.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000020', 'PASSENGER_CAPACITY_CHANGE', 'Alteração da capacidade de passageiros', 'Acessibilidade e lotação', 'Alteração da capacidade de passageiros.', 'ACTIVE', 200, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Exigências devem ser confirmadas.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000021', 'COLOR_CHANGE', 'Mudança de cor', 'Estética', 'Mudança de cor.', 'ACTIVE', 210, '59000000-0000-4000-8000-000000000003', 0, 0, 0, 0, 1, NULL, 'A descrição da alteração é necessária para análise.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000022', 'WRAPPING', 'Envelopamento', 'Estética', 'Envelopamento do veículo.', 'ACTIVE', 220, '59000000-0000-4000-8000-000000000003', 0, 0, 0, 0, 1, NULL, 'A descrição da alteração é necessária para análise.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000023', 'LOAD_DEVICE_CHANGE', 'Instalação ou alteração de dispositivos de carga', 'Dispositivos de carga', 'Instalação ou alteração de dispositivo de carga.', 'ACTIVE', 230, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Análise técnica e documental obrigatória.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000024', 'SPECIES_COLLECTION', 'Alteração para coleção', 'Espécie', 'Alteração da espécie para coleção.', 'ACTIVE', 240, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Exigências devem ser confirmadas.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000025', 'SPECIES_COMPETITION', 'Alteração para competição', 'Espécie', 'Alteração da espécie para competição.', 'ACTIVE', 250, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Exigências devem ser confirmadas.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000026', 'SPECIES_OTHER', 'Outras alterações de espécie', 'Espécie', 'Outra alteração de espécie.', 'ACTIVE', 260, '59000000-0000-4000-8000-000000000003', 1, 1, 1, 1, 1, NULL, 'Descreva a alteração.', 'A_CONFIRMAR'),
('58000000-0000-4000-8000-000000000027', 'OTHER_MODIFICATION', 'Outra modificação — especifique', 'Outros', 'Outra alteração não listada.', 'ACTIVE', 999, '59000000-0000-4000-8000-000000000003', 0, 0, 0, 1, 1, NULL, 'Descreva a alteração realizada.', 'A_CONFIRMAR')
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), status = VALUES(status), display_order = VALUES(display_order), updated_at = UTC_TIMESTAMP();

INSERT INTO `u891593158_doc`.`vehicle_modification_categories` (modification_id, vehicle_category_id)
SELECT vm.id, vc.id
FROM `u891593158_doc`.`vehicle_modifications` vm
JOIN `u891593158_doc`.`vehicle_categories` vc
WHERE vm.code IN ('SUSPENSION_LOWERING', 'SUSPENSION_LIFT', 'SUSPENSION_OTHER')
  AND vc.code IN ('AUTOMOBILE', 'PICKUP')
ON DUPLICATE KEY UPDATE modification_id = VALUES(modification_id);

INSERT INTO `u891593158_doc`.`vehicle_modification_categories` (modification_id, vehicle_category_id)
SELECT vm.id, vc.id
FROM `u891593158_doc`.`vehicle_modifications` vm
JOIN `u891593158_doc`.`vehicle_categories` vc
JOIN (
  SELECT 'COLOR_CHANGE' modification_code, 'AUTOMOBILE' category_code UNION ALL SELECT 'COLOR_CHANGE', 'PICKUP' UNION ALL SELECT 'COLOR_CHANGE', 'MOTORCYCLE' UNION ALL SELECT 'COLOR_CHANGE', 'TRUCK' UNION ALL SELECT 'COLOR_CHANGE', 'BUS'
  UNION ALL SELECT 'WRAPPING', 'AUTOMOBILE' UNION ALL SELECT 'WRAPPING', 'PICKUP' UNION ALL SELECT 'WRAPPING', 'MOTORCYCLE' UNION ALL SELECT 'WRAPPING', 'TRUCK' UNION ALL SELECT 'WRAPPING', 'BUS'
  UNION ALL SELECT 'WHEELS_TIRES', 'AUTOMOBILE' UNION ALL SELECT 'WHEELS_TIRES', 'PICKUP' UNION ALL SELECT 'WHEELS_TIRES', 'MOTORCYCLE' UNION ALL SELECT 'WHEELS_TIRES', 'TRUCK' UNION ALL SELECT 'WHEELS_TIRES', 'BUS'
  UNION ALL SELECT 'SPECIES_COLLECTION', 'AUTOMOBILE' UNION ALL SELECT 'SPECIES_COLLECTION', 'PICKUP' UNION ALL SELECT 'SPECIES_COLLECTION', 'MOTORCYCLE' UNION ALL SELECT 'SPECIES_COLLECTION', 'TRUCK' UNION ALL SELECT 'SPECIES_COLLECTION', 'BUS'
  UNION ALL SELECT 'SPECIES_COMPETITION', 'AUTOMOBILE' UNION ALL SELECT 'SPECIES_COMPETITION', 'PICKUP' UNION ALL SELECT 'SPECIES_COMPETITION', 'MOTORCYCLE' UNION ALL SELECT 'SPECIES_COMPETITION', 'TRUCK' UNION ALL SELECT 'SPECIES_COMPETITION', 'BUS'
  UNION ALL SELECT 'SPECIES_OTHER', 'AUTOMOBILE' UNION ALL SELECT 'SPECIES_OTHER', 'PICKUP' UNION ALL SELECT 'SPECIES_OTHER', 'MOTORCYCLE' UNION ALL SELECT 'SPECIES_OTHER', 'TRUCK' UNION ALL SELECT 'SPECIES_OTHER', 'BUS'
  UNION ALL SELECT 'OTHER_MODIFICATION', 'AUTOMOBILE' UNION ALL SELECT 'OTHER_MODIFICATION', 'PICKUP' UNION ALL SELECT 'OTHER_MODIFICATION', 'MOTORCYCLE' UNION ALL SELECT 'OTHER_MODIFICATION', 'TRUCK' UNION ALL SELECT 'OTHER_MODIFICATION', 'BUS'
  UNION ALL SELECT 'GNV_INSTALLATION', 'AUTOMOBILE' UNION ALL SELECT 'GNV_INSTALLATION', 'PICKUP' UNION ALL SELECT 'GNV_INSTALLATION', 'TRUCK' UNION ALL SELECT 'GNV_INSTALLATION', 'BUS'
  UNION ALL SELECT 'GNV_REMOVAL', 'AUTOMOBILE' UNION ALL SELECT 'GNV_REMOVAL', 'PICKUP' UNION ALL SELECT 'GNV_REMOVAL', 'TRUCK' UNION ALL SELECT 'GNV_REMOVAL', 'BUS'
  UNION ALL SELECT 'FUEL_CHANGE', 'AUTOMOBILE' UNION ALL SELECT 'FUEL_CHANGE', 'PICKUP' UNION ALL SELECT 'FUEL_CHANGE', 'TRUCK' UNION ALL SELECT 'FUEL_CHANGE', 'BUS'
  UNION ALL SELECT 'BODY_CHANGE', 'AUTOMOBILE' UNION ALL SELECT 'BODY_CHANGE', 'PICKUP' UNION ALL SELECT 'BODY_CHANGE', 'TRUCK' UNION ALL SELECT 'BODY_CHANGE', 'BUS'
  UNION ALL SELECT 'MOTORHOME_CONVERSION', 'AUTOMOBILE' UNION ALL SELECT 'MOTORHOME_CONVERSION', 'PICKUP' UNION ALL SELECT 'MOTORHOME_CONVERSION', 'TRUCK' UNION ALL SELECT 'MOTORHOME_CONVERSION', 'BUS'
  UNION ALL SELECT 'CHASSIS_LENGTHENING', 'AUTOMOBILE' UNION ALL SELECT 'CHASSIS_LENGTHENING', 'PICKUP' UNION ALL SELECT 'CHASSIS_LENGTHENING', 'TRUCK' UNION ALL SELECT 'CHASSIS_LENGTHENING', 'BUS'
  UNION ALL SELECT 'CHASSIS_SHORTENING', 'AUTOMOBILE' UNION ALL SELECT 'CHASSIS_SHORTENING', 'PICKUP' UNION ALL SELECT 'CHASSIS_SHORTENING', 'TRUCK' UNION ALL SELECT 'CHASSIS_SHORTENING', 'BUS'
  UNION ALL SELECT 'AXLE_ADDITION', 'PICKUP' UNION ALL SELECT 'AXLE_ADDITION', 'TRUCK' UNION ALL SELECT 'AXLE_ADDITION', 'BUS'
  UNION ALL SELECT 'LOAD_DEVICE_CHANGE', 'MOTORCYCLE' UNION ALL SELECT 'LOAD_DEVICE_CHANGE', 'PICKUP' UNION ALL SELECT 'LOAD_DEVICE_CHANGE', 'TRUCK'
  UNION ALL SELECT 'PCD_ADAPTATION', 'AUTOMOBILE' UNION ALL SELECT 'PCD_ADAPTATION', 'PICKUP'
  UNION ALL SELECT 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', 'AUTOMOBILE' UNION ALL SELECT 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', 'PICKUP'
  UNION ALL SELECT 'DRIVING_SCHOOL_CONTROLS_REMOVAL', 'AUTOMOBILE' UNION ALL SELECT 'DRIVING_SCHOOL_CONTROLS_REMOVAL', 'PICKUP'
  UNION ALL SELECT 'PASSENGER_CAPACITY_CHANGE', 'AUTOMOBILE' UNION ALL SELECT 'PASSENGER_CAPACITY_CHANGE', 'PICKUP' UNION ALL SELECT 'PASSENGER_CAPACITY_CHANGE', 'TRUCK' UNION ALL SELECT 'PASSENGER_CAPACITY_CHANGE', 'BUS'
) matrix ON matrix.modification_code = vm.code AND matrix.category_code = vc.code
ON DUPLICATE KEY UPDATE modification_id = VALUES(modification_id);

INSERT INTO `u891593158_doc`.`service_versions` (id, service_id, version_number, status, change_summary)
SELECT '57000000-0000-4000-8000-000000000001', s.id, 1, 'DRAFT', 'Configuração inicial declarativa da regularização de suspensão.' FROM `u891593158_doc`.`services` s WHERE s.code = 'LOWERED_SUSPENSION' AND NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`service_versions` v WHERE v.service_id = s.id);

INSERT INTO `u891593158_doc`.`service_form_sections` (id, service_version_id, stable_key, label, description, display_order)
SELECT x.id, v.id, x.stable_key, x.label, x.description, x.display_order FROM `u891593158_doc`.`service_versions` v JOIN `u891593158_doc`.`services` s ON s.id = v.service_id JOIN (SELECT '52000000-0000-4000-8000-000000000001' id, 'vehicle' stable_key, 'Dados do veículo' label, 'Informe os dados manualmente nesta fase.' description, 10 display_order UNION ALL SELECT '52000000-0000-4000-8000-000000000002', 'suspension', 'Modificação da suspensão', 'Selecione a alteração e as condições conhecidas.', 20 UNION ALL SELECT '52000000-0000-4000-8000-000000000003', 'wheels', 'Rodas e pneus', 'A regularização de rodas e pneus é uma única modificação comercial.', 30 UNION ALL SELECT '52000000-0000-4000-8000-000000000004', 'additional', 'Outras modificações', 'Adicione modificações distintas quando necessário.', 40) x WHERE s.code = 'LOWERED_SUSPENSION' AND v.version_number = 1 ON DUPLICATE KEY UPDATE label = VALUES(label), description = VALUES(description), display_order = VALUES(display_order);

INSERT INTO `u891593158_doc`.`service_form_fields` (id, service_version_id, section_id, field_key, label, description, field_type, is_required, display_order, visibility_condition, required_condition, data_origin)
SELECT f.id, v.id, sec.id, f.field_key, f.label, f.description, f.field_type, f.is_required, f.display_order, f.visibility_condition, f.required_condition, 'MANUAL' FROM `u891593158_doc`.`service_versions` v JOIN `u891593158_doc`.`services` s ON s.id = v.service_id JOIN (SELECT '53000000-0000-4000-8000-000000000001' id, 'vehicle_target.plate' field_key, 'Placa do veículo' label, 'Aceitamos placa antiga ou Mercosul.' description, 'VEHICLE_PLATE' field_type, 1 is_required, 10 display_order, NULL visibility_condition, NULL required_condition, 'vehicle' stable_key UNION ALL SELECT '53000000-0000-4000-8000-000000000002', 'vehicle_target.category', 'Categoria veicular', 'Casos não homologados seguem para análise manual.', 'SINGLE_SELECT', 1, 20, NULL, NULL, 'vehicle' UNION ALL SELECT '53000000-0000-4000-8000-000000000003', 'vehicle_target.state', 'UF do veículo', NULL, 'SINGLE_SELECT', 1, 30, NULL, NULL, 'vehicle' UNION ALL SELECT '53000000-0000-4000-8000-000000000004', 'vehicle_target.pbt_kg', 'PBT (kg), quando aplicável', 'Informe apenas quando souber.', 'INTEGER', 0, 40, NULL, NULL, 'vehicle' UNION ALL SELECT '53000000-0000-4000-8000-000000000005', 'suspension.change_type', 'Tipo de alteração', NULL, 'SINGLE_SELECT', 1, 50, NULL, NULL, 'suspension' UNION ALL SELECT '53000000-0000-4000-8000-000000000006', 'suspension.type', 'Tipo de suspensão', NULL, 'SINGLE_SELECT', 1, 60, NULL, NULL, 'suspension' UNION ALL SELECT '53000000-0000-4000-8000-000000000007', 'suspension.already_done', 'A modificação já foi realizada?', NULL, 'YES_NO', 1, 70, NULL, NULL, 'suspension' UNION ALL SELECT '53000000-0000-4000-8000-000000000008', 'suspension.prior_authorization', 'Já possui autorização prévia do Detran?', NULL, 'SINGLE_SELECT', 1, 80, NULL, NULL, 'suspension' UNION ALL SELECT '53000000-0000-4000-8000-000000000009', 'suspension.compliance', 'A instalação da suspensão respeita as regras do Detran?', 'Não selecione automaticamente. A resposta é orientativa.', 'SINGLE_SELECT', 1, 90, NULL, NULL, 'suspension' UNION ALL SELECT '53000000-0000-4000-8000-000000000010', 'suspension.clearance_check', 'O veículo possui altura livre mínima de 10 cm entre o solo e o ponto mais baixo da carroceria ou chassi?', 'Aplicável inicialmente a veículos de até 3.500 kg.', 'SINGLE_SELECT', 0, 100, '{"field":"suspension.compliance","operator":"EQUALS","value":"UNKNOWN"}', '{"field":"suspension.compliance","operator":"EQUALS","value":"UNKNOWN"}', 'suspension' UNION ALL SELECT '53000000-0000-4000-8000-000000000011', 'suspension.contact_check', 'As rodas e pneus não encostam durante o funcionamento?', NULL, 'SINGLE_SELECT', 0, 110, '{"field":"suspension.compliance","operator":"EQUALS","value":"UNKNOWN"}', '{"field":"suspension.compliance","operator":"EQUALS","value":"UNKNOWN"}', 'suspension' UNION ALL SELECT '53000000-0000-4000-8000-000000000012', 'wheels.include', 'Também deseja regularizar rodas e pneus?', NULL, 'YES_NO', 1, 120, NULL, NULL, 'wheels' UNION ALL SELECT '53000000-0000-4000-8000-000000000013', 'wheels.compliance', 'A instalação das rodas e pneus respeita as regras do Detran?', 'Não selecione automaticamente.', 'SINGLE_SELECT', 0, 130, '{"field":"wheels.include","operator":"EQUALS","value":"YES"}', '{"field":"wheels.include","operator":"EQUALS","value":"YES"}', 'wheels' UNION ALL SELECT '53000000-0000-4000-8000-000000000014', 'wheels.fender_check', 'Os pneus estão dentro dos limites dos para-lamas?', NULL, 'SINGLE_SELECT', 0, 140, '{"all":[{"field":"wheels.include","operator":"EQUALS","value":"YES"},{"field":"wheels.compliance","operator":"EQUALS","value":"UNKNOWN"}]}', NULL, 'wheels' UNION ALL SELECT '53000000-0000-4000-8000-000000000015', 'modifications.additional', 'Outras modificações', 'Use o catálogo para selecionar opções distintas e descreva cada alteração.', 'REPEATABLE_MODIFICATIONS', 0, 150, NULL, NULL, 'additional') f JOIN `u891593158_doc`.`service_form_sections` sec ON sec.service_version_id = v.id AND sec.stable_key = f.stable_key WHERE s.code = 'LOWERED_SUSPENSION' AND v.version_number = 1 ON DUPLICATE KEY UPDATE label = VALUES(label), description = VALUES(description), field_type = VALUES(field_type), is_required = VALUES(is_required), display_order = VALUES(display_order), visibility_condition = VALUES(visibility_condition), required_condition = VALUES(required_condition);

INSERT INTO `u891593158_doc`.`service_field_options` (id, field_id, option_value, option_label, display_order)
SELECT o.id, f.id, o.option_value, o.option_label, o.display_order FROM `u891593158_doc`.`service_form_fields` f JOIN (SELECT '54000000-0000-4000-8000-000000000001' id, 'vehicle_target.category' field_key, 'AUTOMOBILE' option_value, 'Automóvel' option_label, 10 display_order UNION ALL SELECT '54000000-0000-4000-8000-000000000002', 'vehicle_target.category', 'MOTORCYCLE', 'Motocicleta', 20 UNION ALL SELECT '54000000-0000-4000-000000000003', 'vehicle_target.category', 'TRUCK', 'Caminhão', 30 UNION ALL SELECT '54000000-0000-4000-8000-000000000004', 'vehicle_target.category', 'BUS', 'Ônibus', 40 UNION ALL SELECT '54000000-0000-4000-8000-000000000005', 'vehicle_target.category', 'PICKUP', 'Caminhonete', 50 UNION ALL SELECT '54000000-0000-4000-8000-000000000006', 'suspension.change_type', 'LOWERING', 'Rebaixamento', 10 UNION ALL SELECT '54000000-0000-4000-8000-000000000007', 'suspension.change_type', 'LIFT', 'Elevação / Kit Lift', 20 UNION ALL SELECT '54000000-0000-4000-8000-000000000008', 'suspension.change_type', 'OTHER', 'Outra alteração', 30 UNION ALL SELECT '54000000-0000-4000-8000-000000000009', 'suspension.type', 'FIXED', 'Fixa', 10 UNION ALL SELECT '54000000-0000-4000-8000-000000000010', 'suspension.type', 'COILOVER', 'Rosca', 20 UNION ALL SELECT '54000000-0000-4000-8000-000000000011', 'suspension.type', 'AIR', 'A ar', 30 UNION ALL SELECT '54000000-0000-4000-8000-000000000012', 'suspension.type', 'LIFT_KIT', 'Kit Lift', 40 UNION ALL SELECT '54000000-0000-4000-8000-000000000013', 'suspension.type', 'OTHER', 'Outra', 50 UNION ALL SELECT '54000000-0000-4000-8000-000000000014', 'suspension.type', 'UNKNOWN', 'Não sei', 60 UNION ALL SELECT '54000000-0000-4000-8000-000000000015', 'suspension.prior_authorization', 'YES', 'Sim', 10 UNION ALL SELECT '54000000-0000-4000-8000-000000000016', 'suspension.prior_authorization', 'NO', 'Não', 20 UNION ALL SELECT '54000000-0000-4000-8000-000000000017', 'suspension.prior_authorization', 'UNKNOWN', 'Não sei', 30 UNION ALL SELECT '54000000-0000-4000-8000-000000000018', 'suspension.compliance', 'YES', 'Sim', 10 UNION ALL SELECT '54000000-0000-4000-8000-000000000019', 'suspension.compliance', 'NO', 'Não', 20 UNION ALL SELECT '54000000-0000-4000-8000-000000000020', 'suspension.compliance', 'UNKNOWN', 'Não sei', 30 UNION ALL SELECT '54000000-0000-4000-8000-000000000021', 'suspension.clearance_check', 'YES', 'Sim', 10 UNION ALL SELECT '54000000-0000-4000-8000-000000000022', 'suspension.clearance_check', 'NO', 'Não', 20 UNION ALL SELECT '54000000-0000-4000-8000-000000000023', 'suspension.clearance_check', 'UNKNOWN', 'Não sei', 30 UNION ALL SELECT '54000000-0000-4000-8000-000000000024', 'suspension.contact_check', 'YES', 'Sim', 10 UNION ALL SELECT '54000000-0000-4000-8000-000000000025', 'suspension.contact_check', 'NO', 'Não', 20 UNION ALL SELECT '54000000-0000-4000-8000-000000000026', 'suspension.contact_check', 'UNKNOWN', 'Não sei', 30 UNION ALL SELECT '54000000-0000-4000-8000-000000000027', 'wheels.compliance', 'YES', 'Sim', 10 UNION ALL SELECT '54000000-0000-4000-8000-000000000028', 'wheels.compliance', 'NO', 'Não', 20 UNION ALL SELECT '54000000-0000-4000-8000-000000000029', 'wheels.compliance', 'UNKNOWN', 'Não sei', 30 UNION ALL SELECT '54000000-0000-4000-8000-000000000030', 'wheels.fender_check', 'YES', 'Sim', 10 UNION ALL SELECT '54000000-0000-4000-8000-000000000031', 'wheels.fender_check', 'NO', 'Não', 20 UNION ALL SELECT '54000000-0000-4000-8000-000000000032', 'wheels.fender_check', 'UNKNOWN', 'Não sei', 30) o ON o.field_key = f.field_key WHERE f.service_version_id = (SELECT sv.id FROM `u891593158_doc`.`service_versions` sv JOIN `u891593158_doc`.`services` ss ON ss.id = sv.service_id WHERE ss.code = 'LOWERED_SUSPENSION' ORDER BY sv.version_number DESC LIMIT 1) ON DUPLICATE KEY UPDATE option_label = VALUES(option_label), display_order = VALUES(display_order);

INSERT INTO `u891593158_doc`.`service_billing_items` (id, service_version_id, billing_item_id, billing_mode, quantity_expression, display_order, condition_expression)
SELECT x.id, v.id, bi.id, x.billing_mode, x.quantity_expression, x.display_order, x.condition_expression FROM `u891593158_doc`.`service_versions` v JOIN `u891593158_doc`.`services` s ON s.id = v.service_id JOIN (SELECT '56000000-0000-4000-8000-000000000001' id, 'TRANSFER_FEE' code, 'REQUIRED' billing_mode, NULL quantity_expression, 10 display_order, NULL condition_expression UNION ALL SELECT '56000000-0000-4000-8000-000000000002', 'SERVICE_FEE', 'REQUIRED', NULL, 20, NULL UNION ALL SELECT '56000000-0000-4000-8000-000000000003', 'SUSPENSION_REGULARIZATION', 'REQUIRED', NULL, 30, NULL UNION ALL SELECT '56000000-0000-4000-8000-000000000005', 'WHEELS_TIRES_REGULARIZATION', 'CONDITIONAL', NULL, 50, '{"field":"wheels.include","operator":"EQUALS","value":"YES"}' UNION ALL SELECT '56000000-0000-4000-8000-000000000006', 'ADDITIONAL_MODIFICATION', 'CONDITIONAL', '{"field":"modifications.additional","operator":"COUNT_FILLED"}', 60, '{"field":"modifications.additional","operator":"COUNT_FILLED"}') x JOIN `u891593158_doc`.`billing_items` bi ON bi.code = x.code WHERE s.code = 'LOWERED_SUSPENSION' AND v.version_number = 1 ON DUPLICATE KEY UPDATE billing_mode = VALUES(billing_mode), quantity_expression = VALUES(quantity_expression), display_order = VALUES(display_order), condition_expression = VALUES(condition_expression);

INSERT INTO `u891593158_doc`.`technical_rules` (id, service_id, service_version_id, name, description, conditions, expected_result, status, priority, version)
SELECT r.id, s.id, v.id, r.name, r.description, r.conditions, r.expected_result, 'DRAFT', r.priority, 1 FROM `u891593158_doc`.`services` s JOIN `u891593158_doc`.`service_versions` v ON v.service_id = s.id JOIN (SELECT '5A000000-0000-4000-8000-000000000001' id, 'Suspensão não conforme' name, 'A resposta negativa exige análise manual e não representa autorização.' description, '{"field":"suspension.compliance","operator":"EQUALS","value":"NO"}' conditions, 'MANUAL_REVIEW' expected_result, 10 priority UNION ALL SELECT '5A000000-0000-4000-8000-000000000002', 'Suspensão sem confirmação', 'Respostas desconhecidas ou incompatíveis exigem análise manual.', '{"any":[{"field":"suspension.compliance","operator":"EQUALS","value":"UNKNOWN"},{"field":"suspension.clearance_check","operator":"IN_LIST","values":["NO","UNKNOWN"]},{"field":"suspension.contact_check","operator":"IN_LIST","values":["NO","UNKNOWN"]}]}', 'MANUAL_REVIEW', 20 UNION ALL SELECT '5A000000-0000-4000-8000-000000000003', 'Rodas e pneus não conformes', 'A resposta negativa exige análise manual.', '{"field":"wheels.compliance","operator":"EQUALS","value":"NO"}', 'MANUAL_REVIEW', 30 UNION ALL SELECT '5A000000-0000-4000-8000-000000000004', 'Categoria sem regra específica', 'Motocicletas, veículos pesados e categorias não homologadas seguem para análise manual.', '{"field":"vehicle_target.category","operator":"IN_LIST","values":["MOTORCYCLE","TRUCK","BUS"]}', 'MANUAL_REVIEW', 40) r ON s.code = 'LOWERED_SUSPENSION' AND v.version_number = 1 WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`technical_rules` existing WHERE existing.id = r.id);

INSERT INTO `u891593158_doc`.`service_messages` (id, service_version_id, message_key, severity, content, display_order)
SELECT m.id, v.id, m.message_key, m.severity, m.content, m.display_order FROM `u891593158_doc`.`services` s JOIN `u891593158_doc`.`service_versions` v ON v.service_id = s.id JOIN (SELECT '5B000000-0000-4000-8000-000000000001' id, 'EXTERNAL_COSTS_NOTE' message_key, 'INFO' severity, 'Os valores de inspeções, certificados e vistorias eventualmente exigidos não estão inclusos neste orçamento e serão cobrados diretamente pelas empresas responsáveis.' content, 10 display_order) m ON s.code = 'LOWERED_SUSPENSION' AND v.version_number = 1 ON DUPLICATE KEY UPDATE content = VALUES(content), severity = VALUES(severity), display_order = VALUES(display_order);

-- Regras positivas e checklist complementar. Mantém a avaliação declarativa no banco.
INSERT INTO `u891593158_doc`.`service_form_fields` (id, service_version_id, section_id, field_key, label, description, field_type, is_required, display_order, visibility_condition, required_condition, data_origin)
SELECT x.id, v.id, sec.id, x.field_key, x.label, x.description, x.field_type, x.is_required, x.display_order, x.visibility_condition, x.required_condition, 'MANUAL'
FROM `u891593158_doc`.`service_versions` v JOIN `u891593158_doc`.`services` s ON s.id = v.service_id JOIN `u891593158_doc`.`service_form_sections` sec ON sec.service_version_id = v.id AND sec.stable_key = 'wheels'
JOIN (SELECT '53000000-0000-4000-8000-000000000016' id, 'wheels.contact_check' field_key, 'Os pneus não encostam na carroceria, suspensão ou outros componentes?' label, NULL description, 'SINGLE_SELECT' field_type, 0 is_required, 145 display_order, '{"all":[{"field":"wheels.include","operator":"EQUALS","value":"YES"},{"field":"wheels.compliance","operator":"EQUALS","value":"UNKNOWN"}]}' visibility_condition, '{"all":[{"field":"wheels.include","operator":"EQUALS","value":"YES"},{"field":"wheels.compliance","operator":"EQUALS","value":"UNKNOWN"}]}' required_condition UNION ALL SELECT '53000000-0000-4000-8000-000000000017', 'wheels.diameter_check', 'O diâmetro externo respeita a tolerância aplicável ao veículo?' label, NULL, 'SINGLE_SELECT', 0, 150, '{"all":[{"field":"wheels.include","operator":"EQUALS","value":"YES"},{"field":"wheels.compliance","operator":"EQUALS","value":"UNKNOWN"}]}', '{"all":[{"field":"wheels.include","operator":"EQUALS","value":"YES"},{"field":"wheels.compliance","operator":"EQUALS","value":"UNKNOWN"}]}') x
ON s.code = 'LOWERED_SUSPENSION' AND v.version_number = 1
ON DUPLICATE KEY UPDATE label = VALUES(label), description = VALUES(description), field_type = VALUES(field_type), is_required = VALUES(is_required), display_order = VALUES(display_order), visibility_condition = VALUES(visibility_condition), required_condition = VALUES(required_condition);

INSERT INTO `u891593158_doc`.`service_field_options` (id, field_id, option_value, option_label, display_order)
SELECT o.id, f.id, o.option_value, o.option_label, o.display_order FROM `u891593158_doc`.`service_form_fields` f JOIN (SELECT '54000000-0000-4000-8000-000000000033' id, 'wheels.contact_check' field_key, 'YES' option_value, 'Sim' option_label, 10 display_order UNION ALL SELECT '54000000-0000-4000-8000-000000000034', 'wheels.contact_check', 'NO', 'Não', 20 UNION ALL SELECT '54000000-0000-4000-8000-000000000035', 'wheels.contact_check', 'UNKNOWN', 'Não sei', 30 UNION ALL SELECT '54000000-0000-4000-8000-000000000036', 'wheels.diameter_check', 'YES', 'Sim', 10 UNION ALL SELECT '54000000-0000-4000-8000-000000000037', 'wheels.diameter_check', 'NO', 'Não', 20 UNION ALL SELECT '54000000-0000-4000-8000-000000000038', 'wheels.diameter_check', 'UNKNOWN', 'Não sei', 30) o ON o.field_key = f.field_key WHERE f.service_version_id = (SELECT v.id FROM `u891593158_doc`.`service_versions` v JOIN `u891593158_doc`.`services` s ON s.id = v.service_id WHERE s.code = 'LOWERED_SUSPENSION' ORDER BY v.version_number DESC LIMIT 1) ON DUPLICATE KEY UPDATE option_label = VALUES(option_label), display_order = VALUES(display_order);

UPDATE `u891593158_doc`.`service_form_fields` f JOIN `u891593158_doc`.`service_versions` v ON v.id = f.service_version_id JOIN `u891593158_doc`.`services` s ON s.id = v.service_id
SET f.is_required = 1,
    f.required_condition = CASE
      WHEN f.field_key = 'wheels.fender_check' THEN '{"all":[{"field":"wheels.include","operator":"EQUALS","value":"YES"},{"field":"wheels.compliance","operator":"EQUALS","value":"UNKNOWN"}]}'
      ELSE f.required_condition
    END
WHERE s.code = 'LOWERED_SUSPENSION' AND v.version_number = 1
  AND f.field_key IN ('suspension.clearance_check', 'suspension.contact_check', 'wheels.compliance', 'wheels.fender_check', 'wheels.contact_check', 'wheels.diameter_check');

UPDATE `u891593158_doc`.`technical_rules`
SET conditions = '{"all":[{"field":"suspension.compliance","operator":"EQUALS","value":"UNKNOWN"},{"any":[{"field":"suspension.clearance_check","operator":"IN_LIST","values":["NO","UNKNOWN"]},{"field":"suspension.contact_check","operator":"IN_LIST","values":["NO","UNKNOWN"]},{"field":"wheels.fender_check","operator":"IN_LIST","values":["NO","UNKNOWN"]},{"field":"wheels.contact_check","operator":"IN_LIST","values":["NO","UNKNOWN"]},{"field":"wheels.diameter_check","operator":"IN_LIST","values":["NO","UNKNOWN"]}]}]}'
WHERE id = '5A000000-0000-4000-8000-000000000002';

INSERT INTO `u891593158_doc`.`technical_rules` (id, service_id, service_version_id, name, description, conditions, expected_result, status, priority, version)
SELECT r.id, s.id, v.id, r.name, r.description, r.conditions, r.expected_result, 'DRAFT', r.priority, 1
FROM `u891593158_doc`.`services` s JOIN `u891593158_doc`.`service_versions` v ON v.service_id = s.id
JOIN (SELECT '5A000000-0000-4000-8000-000000000005' id, 'Suspensão compatível' name, 'As respostas informadas são compatíveis com a análise preliminar.' description, '{"all":[{"field":"vehicle_target.category","operator":"IN_LIST","values":["AUTOMOBILE","PICKUP"]},{"field":"suspension.compliance","operator":"EQUALS","value":"YES"},{"any":[{"field":"wheels.include","operator":"EQUALS","value":"NO"},{"field":"wheels.compliance","operator":"EQUALS","value":"YES"}]}]}' conditions, 'VIABLE' expected_result, 100 priority UNION ALL SELECT '5A000000-0000-4000-8000-000000000006', 'Checklist compatível', 'O checklist informado permite um orçamento preliminar condicionado à conferência documental.', '{"all":[{"field":"vehicle_target.category","operator":"IN_LIST","values":["AUTOMOBILE","PICKUP"]},{"field":"suspension.compliance","operator":"EQUALS","value":"UNKNOWN"},{"field":"suspension.clearance_check","operator":"EQUALS","value":"YES"},{"field":"suspension.contact_check","operator":"EQUALS","value":"YES"},{"any":[{"field":"wheels.include","operator":"EQUALS","value":"NO"},{"all":[{"field":"wheels.compliance","operator":"EQUALS","value":"UNKNOWN"},{"field":"wheels.fender_check","operator":"EQUALS","value":"YES"},{"field":"wheels.contact_check","operator":"EQUALS","value":"YES"},{"field":"wheels.diameter_check","operator":"EQUALS","value":"YES"}]}]}]}' conditions, 'VIABLE_WITH_REQUIREMENTS' expected_result, 110 priority) r
ON s.code = 'LOWERED_SUSPENSION' AND v.version_number = 1
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`technical_rules` existing WHERE existing.id = r.id);

INSERT INTO `u891593158_doc`.`technical_rules` (id, service_id, service_version_id, name, description, conditions, expected_result, status, priority, version)
SELECT '5A000000-0000-4000-8000-000000000007', s.id, v.id, 'Categoria sem configuração', 'Categorias fora do escopo inicial seguem para análise manual.', '{"field":"vehicle_target.category","operator":"NOT_IN_LIST","values":["AUTOMOBILE","PICKUP"]}', 'MANUAL_REVIEW', 'DRAFT', 45, 1
FROM `u891593158_doc`.`services` s JOIN `u891593158_doc`.`service_versions` v ON v.service_id = s.id
WHERE s.code = 'LOWERED_SUSPENSION' AND v.version_number = 1
  AND NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`technical_rules` existing WHERE existing.id = '5A000000-0000-4000-8000-000000000007');

-- Registra somente depois de todas as tabelas, campos, opções, regras e seeds esperados.
INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '010_suspension_modification_catalog.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '010_suspension_modification_catalog.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('vehicle_modifications', 'vehicle_modification_categories', 'vehicle_modification_ufs', 'vehicle_modification_documents', 'vehicle_modification_messages')) = 5
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`services` WHERE code = 'LOWERED_SUSPENSION' AND name = 'Regularização de suspensão') = 1
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`vehicle_modifications`) >= 27
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_form_fields` f JOIN `u891593158_doc`.`service_versions` v ON v.id = f.service_version_id JOIN `u891593158_doc`.`services` s ON s.id = v.service_id WHERE s.code = 'LOWERED_SUSPENSION' AND f.field_key IN ('wheels.contact_check', 'wheels.diameter_check', 'modifications.additional')) = 3
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`technical_rules` WHERE id IN ('5A000000-0000-4000-8000-000000000005', '5A000000-0000-4000-8000-000000000006', '5A000000-0000-4000-8000-000000000007')) = 3;


-- Doc Motor Fase 3.14: semântica dos formulários e regra declarativa de UF.
-- Migration incremental, não destrutiva e destinada à importação manual.

UPDATE `u891593158_doc`.`service_form_fields` f
JOIN `u891593158_doc`.`service_versions` v ON v.id = f.service_version_id
JOIN `u891593158_doc`.`services` s ON s.id = v.service_id
SET f.label = CASE f.field_key
  WHEN 'suspension.contact_check' THEN 'Durante o funcionamento da suspensão, as rodas ou pneus encostam em alguma parte do veículo?'
  WHEN 'wheels.contact_check' THEN 'Os pneus encostam na carroceria, suspensão ou em outros componentes do veículo?'
  WHEN 'suspension.clearance_check' THEN 'O veículo possui a altura mínima exigida?'
  WHEN 'wheels.fender_check' THEN 'Os pneus estão dentro dos limites dos para-lamas?'
  WHEN 'wheels.diameter_check' THEN 'O diâmetro externo respeita a tolerância aplicável ao veículo?'
END,
f.updated_at = UTC_TIMESTAMP()
WHERE s.code = 'LOWERED_SUSPENSION'
  AND v.version_number = 1
  AND f.field_key IN ('suspension.contact_check', 'wheels.contact_check', 'suspension.clearance_check', 'wheels.fender_check', 'wheels.diameter_check');

UPDATE `u891593158_doc`.`service_field_options` o
JOIN `u891593158_doc`.`service_form_fields` f ON f.id = o.field_id
JOIN `u891593158_doc`.`service_versions` v ON v.id = f.service_version_id
JOIN `u891593158_doc`.`services` s ON s.id = v.service_id
SET o.option_label = CASE CONCAT(f.field_key, ':', o.option_value)
  WHEN 'suspension.contact_check:YES' THEN 'Sim, existe contato.'
  WHEN 'suspension.contact_check:NO' THEN 'Não, não existe contato.'
  WHEN 'suspension.contact_check:UNKNOWN' THEN 'Não sei informar.'
  WHEN 'wheels.contact_check:YES' THEN 'Sim, os pneus encostam.'
  WHEN 'wheels.contact_check:NO' THEN 'Não, os pneus não encostam.'
  WHEN 'wheels.contact_check:UNKNOWN' THEN 'Não sei informar.'
  WHEN 'suspension.clearance_check:YES' THEN 'Sim, possui a altura mínima exigida.'
  WHEN 'suspension.clearance_check:NO' THEN 'Não, está abaixo da altura mínima exigida.'
  WHEN 'suspension.clearance_check:UNKNOWN' THEN 'Não sei informar.'
  WHEN 'wheels.fender_check:YES' THEN 'Sim, os pneus estão dentro dos limites.'
  WHEN 'wheels.fender_check:NO' THEN 'Não, os pneus ultrapassam os limites.'
  WHEN 'wheels.fender_check:UNKNOWN' THEN 'Não sei informar.'
  WHEN 'wheels.diameter_check:YES' THEN 'Sim, respeita a tolerância aplicável.'
  WHEN 'wheels.diameter_check:NO' THEN 'Não, está fora da tolerância aplicável.'
  WHEN 'wheels.diameter_check:UNKNOWN' THEN 'Não sei informar.'
  ELSE o.option_label
END
WHERE s.code = 'LOWERED_SUSPENSION' AND v.version_number = 1
  AND f.field_key IN ('suspension.contact_check', 'wheels.contact_check', 'suspension.clearance_check', 'wheels.fender_check', 'wheels.diameter_check');

INSERT INTO `u891593158_doc`.`technical_rules` (id, service_id, service_version_id, name, description, conditions, expected_result, status, priority, version)
SELECT '5A000000-0000-4000-8000-000000000008', s.id, v.id,
  'Veículo fora de São Paulo',
  'Veículos registrados fora de São Paulo exigem análise manual; não há viabilidade automática nesta configuração.',
  '{"field":"vehicle_target.state","operator":"EQUALS","value":"OTHER_STATE"}',
  'MANUAL_REVIEW', 'DRAFT', 1, 1
FROM `u891593158_doc`.`services` s JOIN `u891593158_doc`.`service_versions` v ON v.service_id = s.id
WHERE s.code = 'LOWERED_SUSPENSION' AND v.version_number = 1
  AND NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`technical_rules` r WHERE r.id = '5A000000-0000-4000-8000-000000000008');

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '011_suspension_form_usability.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '011_suspension_form_usability.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_form_fields` f JOIN `u891593158_doc`.`service_versions` v ON v.id = f.service_version_id JOIN `u891593158_doc`.`services` s ON s.id = v.service_id WHERE s.code = 'LOWERED_SUSPENSION' AND f.field_key IN ('suspension.contact_check', 'wheels.contact_check', 'suspension.clearance_check', 'wheels.fender_check', 'wheels.diameter_check')) = 5
  AND EXISTS (SELECT 1 FROM `u891593158_doc`.`technical_rules` WHERE id = '5A000000-0000-4000-8000-000000000008');


-- Doc Motor Fase 3.14: corrige a semântica declarativa dos checklists de contato.
-- A Migration 011 alterou os textos para perguntas diretas; esta migration ajusta
-- somente as condições das regras existentes, sem alterar a Migration 011.

UPDATE `u891593158_doc`.`technical_rules`
SET conditions = '{"any":[{"field":"suspension.clearance_check","operator":"IN_LIST","values":["NO","UNKNOWN"]},{"field":"suspension.contact_check","operator":"IN_LIST","values":["YES","UNKNOWN"]},{"field":"wheels.fender_check","operator":"IN_LIST","values":["NO","UNKNOWN"]},{"field":"wheels.contact_check","operator":"IN_LIST","values":["YES","UNKNOWN"]},{"field":"wheels.diameter_check","operator":"IN_LIST","values":["NO","UNKNOWN"]}]}',
    description = 'Contato confirmado, medida fora do requisito ou resposta desconhecida exige análise manual.'
WHERE id = '5A000000-0000-4000-8000-000000000002'
  AND service_version_id = '57000000-0000-4000-8000-000000000001';

UPDATE `u891593158_doc`.`technical_rules`
SET conditions = '{"all":[{"field":"vehicle_target.category","operator":"IN_LIST","values":["AUTOMOBILE","PICKUP"]},{"field":"suspension.compliance","operator":"EQUALS","value":"UNKNOWN"},{"field":"suspension.clearance_check","operator":"EQUALS","value":"YES"},{"field":"suspension.contact_check","operator":"EQUALS","value":"NO"},{"any":[{"field":"wheels.include","operator":"EQUALS","value":"NO"},{"all":[{"field":"wheels.compliance","operator":"EQUALS","value":"UNKNOWN"},{"field":"wheels.fender_check","operator":"EQUALS","value":"YES"},{"field":"wheels.contact_check","operator":"EQUALS","value":"NO"},{"field":"wheels.diameter_check","operator":"EQUALS","value":"YES"}]}]}]}',
    description = 'Checklist compatível: ausência de contato e respostas favoráveis permitem análise preliminar condicionada.'
WHERE id = '5A000000-0000-4000-8000-000000000006'
  AND service_version_id = '57000000-0000-4000-8000-000000000001';

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '012_suspension_checklist_semantics.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '012_suspension_checklist_semantics.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`technical_rules` WHERE service_version_id = '57000000-0000-4000-8000-000000000001' AND id IN ('5A000000-0000-4000-8000-000000000002', '5A000000-0000-4000-8000-000000000006') AND JSON_VALID(conditions) = 1) = 2;


-- Doc Motor Fase 4.1: integração Simples API e cache técnico veicular.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

ALTER TABLE `u891593158_doc`.`application_settings`
  ADD COLUMN IF NOT EXISTS simples_api_enabled TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS simples_cache_found_ttl_seconds INT UNSIGNED NOT NULL DEFAULT 2592000,
  ADD COLUMN IF NOT EXISTS simples_cache_negative_ttl_seconds INT UNSIGNED NOT NULL DEFAULT 86400,
  ADD COLUMN IF NOT EXISTS simples_rate_limit_user_daily INT UNSIGNED NOT NULL DEFAULT 20,
  ADD COLUMN IF NOT EXISTS simples_rate_limit_partner_daily INT UNSIGNED NOT NULL DEFAULT 50,
  ADD COLUMN IF NOT EXISTS simples_rate_limit_app_daily INT UNSIGNED NOT NULL DEFAULT 100;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`vehicle_lookup_cache` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  normalized_plate CHAR(7) NOT NULL,
  provider VARCHAR(40) NOT NULL,
  lookup_type VARCHAR(40) NOT NULL,
  status VARCHAR(24) NOT NULL,
  normalized_data JSON NULL,
  provenance JSON NULL,
  external_request_id VARCHAR(120) NULL,
  normalizer_version VARCHAR(40) NOT NULL,
  queried_at DATETIME NULL,
  expires_at DATETIME NULL,
  last_error_code VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_vehicle_lookup_cache (normalized_plate, provider, lookup_type),
  KEY idx_vehicle_lookup_cache_expiry (status, expires_at),
  KEY idx_vehicle_lookup_cache_provider_date (provider, queried_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '014_simples_api_vehicle_lookup_cache.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '014_simples_api_vehicle_lookup_cache.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'vehicle_lookup_cache') = 1
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings' AND column_name IN ('simples_api_enabled', 'simples_cache_found_ttl_seconds', 'simples_cache_negative_ttl_seconds', 'simples_rate_limit_user_daily', 'simples_rate_limit_partner_daily', 'simples_rate_limit_app_daily')) = 6;


-- Doc Motor Fase 4.2: credenciais de integrações criptografadas.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`integration_credentials` (
  integration_code VARCHAR(80) NOT NULL PRIMARY KEY,
  encrypted_secret TEXT NOT NULL,
  iv VARCHAR(32) NOT NULL,
  auth_tag VARCHAR(32) NOT NULL,
  encryption_version VARCHAR(32) NOT NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_integration_credentials_updated_by (updated_by),
  CONSTRAINT fk_integration_credentials_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_integration_credentials_updated_by FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '015_integration_credentials.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '015_integration_credentials.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'integration_credentials') = 1;


-- Doc Motor Fase 6.2: orçamentos persistentes.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

ALTER TABLE `u891593158_doc`.`application_settings`
  ADD COLUMN IF NOT EXISTS budget_validity_days INT UNSIGNED NOT NULL DEFAULT 7,
  ADD COLUMN IF NOT EXISTS public_budget_enabled TINYINT(1) NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`budget_sequences` (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  next_number BIGINT UNSIGNED NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`budget_sequences` (id, next_number)
VALUES (1, 1)
ON DUPLICATE KEY UPDATE id = id;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`budgets` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  commercial_number VARCHAR(32) NOT NULL,
  public_token_hash CHAR(64) NOT NULL,
  service_id CHAR(36) NOT NULL,
  service_version_id CHAR(36) NOT NULL,
  service_code VARCHAR(60) NOT NULL,
  service_name VARCHAR(180) NOT NULL,
  source VARCHAR(24) NOT NULL DEFAULT 'PUBLIC',
  client_user_id CHAR(36) NULL,
  partner_company_id CHAR(36) NULL,
  partner_user_id CHAR(36) NULL,
  issued_at DATETIME NOT NULL,
  valid_until DATETIME NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'AVAILABLE',
  technical_status VARCHAR(40) NOT NULL,
  vehicle_plate VARCHAR(16) NULL,
  input_snapshot JSON NOT NULL,
  result_snapshot JSON NOT NULL,
  pricing_snapshot JSON NOT NULL,
  commission_snapshot JSON NULL,
  documents_snapshot JSON NULL,
  observations TEXT NULL,
  total_cents BIGINT NULL,
  rules_version VARCHAR(80) NULL,
  revised_from_id CHAR(36) NULL,
  cancelled_at DATETIME NULL,
  accepted_at DATETIME NULL,
  converted_at DATETIME NULL,
  revoked_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_budgets_commercial_number (commercial_number),
  UNIQUE KEY uq_budgets_public_token_hash (public_token_hash),
  KEY idx_budgets_status_valid_until (status, valid_until),
  KEY idx_budgets_client_created (client_user_id, created_at),
  KEY idx_budgets_partner_company_created (partner_company_id, created_at),
  KEY idx_budgets_partner_user_created (partner_user_id, created_at),
  KEY idx_budgets_service_created (service_code, created_at),
  CONSTRAINT fk_budgets_service FOREIGN KEY (service_id) REFERENCES `u891593158_doc`.`services`(id),
  CONSTRAINT fk_budgets_service_version FOREIGN KEY (service_version_id) REFERENCES `u891593158_doc`.`service_versions`(id),
  CONSTRAINT fk_budgets_client_user FOREIGN KEY (client_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_budgets_partner_company FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE SET NULL,
  CONSTRAINT fk_budgets_partner_user FOREIGN KEY (partner_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_budgets_revised_from FOREIGN KEY (revised_from_id) REFERENCES `u891593158_doc`.`budgets`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`budget_public_tokens` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  budget_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at DATETIME NULL,
  UNIQUE KEY uq_budget_public_tokens_hash (token_hash),
  KEY idx_budget_public_tokens_budget (budget_id, revoked_at, created_at),
  CONSTRAINT fk_budget_public_tokens_budget FOREIGN KEY (budget_id) REFERENCES `u891593158_doc`.`budgets`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '016_persistent_budgets.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '016_persistent_budgets.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('budget_sequences', 'budgets', 'budget_public_tokens')) = 3
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings' AND column_name IN ('budget_validity_days', 'public_budget_enabled')) = 2;


-- Doc Motor Fase 7: pedidos, pagamentos e eventos financeiros.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

ALTER TABLE `u891593158_doc`.`application_settings`
  ADD COLUMN IF NOT EXISTS mercado_pago_enabled TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS mercado_pago_environment VARCHAR(16) NOT NULL DEFAULT 'TEST',
  ADD COLUMN IF NOT EXISTS mercado_pago_public_key_test VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS mercado_pago_public_key_production VARCHAR(255) NULL,
  ADD COLUMN IF NOT EXISTS mercado_pago_methods_json JSON NULL;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`order_sequences` (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  next_number BIGINT UNSIGNED NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`order_sequences` (id, next_number) VALUES (1, 1)
ON DUPLICATE KEY UPDATE id = id;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_orders` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  commercial_number VARCHAR(32) NOT NULL,
  budget_id CHAR(36) NOT NULL,
  client_user_id CHAR(36) NULL,
  partner_company_id CHAR(36) NULL,
  partner_user_id CHAR(36) NULL,
  service_code VARCHAR(60) NOT NULL,
  service_name VARCHAR(180) NOT NULL,
  vehicle_plate VARCHAR(16) NULL,
  technical_snapshot JSON NOT NULL,
  pricing_snapshot JSON NOT NULL,
  commission_snapshot JSON NULL,
  total_cents BIGINT NOT NULL,
  operational_status VARCHAR(32) NOT NULL DEFAULT 'AWAITING_PAYMENT',
  financial_status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  terms_version VARCHAR(40) NOT NULL DEFAULT '2026-11-30',
  accepted_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_service_orders_number (commercial_number),
  UNIQUE KEY uq_service_orders_budget (budget_id),
  KEY idx_service_orders_client_created (client_user_id, created_at),
  KEY idx_service_orders_partner_created (partner_company_id, created_at),
  KEY idx_service_orders_status (financial_status, operational_status),
  CONSTRAINT fk_service_orders_budget FOREIGN KEY (budget_id) REFERENCES `u891593158_doc`.`budgets`(id),
  CONSTRAINT fk_service_orders_client FOREIGN KEY (client_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_service_orders_partner_company FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE SET NULL,
  CONSTRAINT fk_service_orders_partner_user FOREIGN KEY (partner_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`order_events` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  actor_user_id CHAR(36) NULL,
  metadata JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_order_events_order_created (order_id, created_at),
  CONSTRAINT fk_order_events_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_events_actor FOREIGN KEY (actor_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`order_payments` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  provider VARCHAR(32) NOT NULL DEFAULT 'MERCADO_PAGO',
  environment VARCHAR(16) NOT NULL DEFAULT 'TEST',
  method VARCHAR(20) NOT NULL,
  idempotency_key VARCHAR(180) NOT NULL,
  external_order_id VARCHAR(120) NULL,
  external_payment_id VARCHAR(120) NULL,
  amount_cents BIGINT NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'BRL',
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  status_detail VARCHAR(80) NULL,
  pix_qr_code TEXT NULL,
  pix_qr_code_base64 MEDIUMTEXT NULL,
  expires_at DATETIME NULL,
  provider_snapshot JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_order_payments_idempotency (provider, environment, idempotency_key),
  KEY idx_order_payments_order_created (order_id, created_at),
  KEY idx_order_payments_external (provider, external_order_id, external_payment_id),
  CONSTRAINT fk_order_payments_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`payment_events` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  provider VARCHAR(32) NOT NULL DEFAULT 'MERCADO_PAGO',
  environment VARCHAR(16) NOT NULL DEFAULT 'TEST',
  external_event_id VARCHAR(180) NOT NULL,
  external_order_id VARCHAR(120) NULL,
  order_id CHAR(36) NULL,
  event_type VARCHAR(64) NOT NULL,
  status VARCHAR(32) NULL,
  status_detail VARCHAR(80) NULL,
  payload_snapshot JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_payment_events_external (provider, environment, external_event_id),
  KEY idx_payment_events_order_created (order_id, created_at),
  CONSTRAINT fk_payment_events_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '017_orders_payments.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '017_orders_payments.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('order_sequences', 'service_orders', 'order_events', 'order_payments', 'payment_events')) = 5
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'application_settings' AND column_name IN ('mercado_pago_enabled', 'mercado_pago_environment', 'mercado_pago_public_key_test', 'mercado_pago_public_key_production', 'mercado_pago_methods_json')) = 5;


-- Fase 0.10.0: versionamento jurídico e evidência do aceite contratual.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`legal_documents` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  document_type VARCHAR(32) NOT NULL,
  version VARCHAR(40) NOT NULL,
  title VARCHAR(180) NOT NULL,
  content LONGTEXT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
  published_at DATETIME NULL,
  created_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_legal_documents_type_version (document_type, version),
  KEY idx_legal_documents_publication (document_type, status, published_at),
  CONSTRAINT fk_legal_documents_creator FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `u891593158_doc`.`service_orders`
  ADD COLUMN IF NOT EXISTS terms_snapshot LONGTEXT NULL,
  ADD COLUMN IF NOT EXISTS privacy_version VARCHAR(40) NULL,
  ADD COLUMN IF NOT EXISTS privacy_snapshot LONGTEXT NULL;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '018_legal_documents_and_acceptance.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '018_legal_documents_and_acceptance.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'legal_documents') = 1
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_orders' AND column_name IN ('terms_snapshot', 'privacy_version', 'privacy_snapshot')) = 3;


-- Fase 0.10.0: documentos privados, checklist do pedido e estados operacionais.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

ALTER TABLE `u891593158_doc`.`service_orders` ADD COLUMN IF NOT EXISTS documents_snapshot JSON NULL;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_order_documents` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  document_code VARCHAR(80) NOT NULL,
  document_name VARCHAR(180) NOT NULL,
  content_type VARCHAR(80) NOT NULL,
  storage_key VARCHAR(255) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  sha256 CHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'RECEIVED',
  rejection_reason VARCHAR(500) NULL,
  uploaded_by CHAR(36) NOT NULL,
  reviewed_by CHAR(36) NULL,
  requested_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  due_at DATETIME NULL,
  uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_order_documents_order_status (order_id, status),
  KEY idx_order_documents_due (due_at, status),
  CONSTRAINT fk_order_documents_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_documents_uploader FOREIGN KEY (uploaded_by) REFERENCES `u891593158_doc`.`users`(id),
  CONSTRAINT fk_order_documents_reviewer FOREIGN KEY (reviewed_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_order_document_events` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  document_id CHAR(36) NOT NULL,
  order_id CHAR(36) NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  actor_user_id CHAR(36) NULL,
  metadata JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_order_document_events_document_created (document_id, created_at),
  CONSTRAINT fk_order_document_events_document FOREIGN KEY (document_id) REFERENCES `u891593158_doc`.`service_order_documents`(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_document_events_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_document_events_actor FOREIGN KEY (actor_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '019_operational_documents.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '019_operational_documents.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('service_order_documents', 'service_order_document_events')) = 2
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_orders' AND column_name = 'documents_snapshot') = 1;


-- Fase 0.10.0: carteira, ledger imutável e solicitações de saque manuais.
-- Importação manual pelo phpMyAdmin. Não contém DROP/TRUNCATE e não é executada no startup.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`partner_wallets` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  partner_company_id CHAR(36) NOT NULL,
  available_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  reserved_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_partner_wallet_company (partner_company_id),
  CONSTRAINT fk_partner_wallet_company FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`wallet_ledger` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  partner_company_id CHAR(36) NULL,
  beneficiary_user_id CHAR(36) NULL,
  order_id CHAR(36) NULL,
  entry_type VARCHAR(40) NOT NULL,
  amount_cents BIGINT NOT NULL,
  idempotency_key VARCHAR(180) NOT NULL,
  description VARCHAR(255) NOT NULL,
  created_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_wallet_ledger_idempotency (idempotency_key),
  KEY idx_wallet_ledger_company_created (partner_company_id, created_at),
  KEY idx_wallet_ledger_beneficiary_created (beneficiary_user_id, created_at),
  CONSTRAINT fk_wallet_ledger_company FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_wallet_ledger_beneficiary FOREIGN KEY (beneficiary_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_wallet_ledger_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE SET NULL,
  CONSTRAINT fk_wallet_ledger_actor FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`withdrawal_requests` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  partner_company_id CHAR(36) NULL,
  beneficiary_user_id CHAR(36) NULL,
  amount_cents BIGINT UNSIGNED NOT NULL,
  pix_key VARCHAR(180) NOT NULL,
  beneficiary_name VARCHAR(180) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'REQUESTED',
  reviewed_by CHAR(36) NULL,
  reviewed_at DATETIME NULL,
  paid_at DATETIME NULL,
  proof_storage_key VARCHAR(255) NULL,
  rejection_reason VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_withdrawal_company_status (partner_company_id, status),
  KEY idx_withdrawal_beneficiary_status (beneficiary_user_id, status),
  CONSTRAINT fk_withdrawal_company FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_withdrawal_beneficiary FOREIGN KEY (beneficiary_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_withdrawal_reviewer FOREIGN KEY (reviewed_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '020_partner_wallet.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '020_partner_wallet.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('partner_wallets', 'wallet_ledger', 'withdrawal_requests')) = 3;


-- Fase 0.10.1-A: alinha o número comercial do pedido ao orçamento de origem.
-- Importação manual pelo phpMyAdmin. Não executar no startup.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_order_number_migrations` (
  migration_name VARCHAR(120) NOT NULL,
  service_order_id CHAR(36) NOT NULL,
  old_commercial_number VARCHAR(32) NOT NULL,
  new_commercial_number VARCHAR(32) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (migration_name, service_order_id),
  UNIQUE KEY uq_service_order_number_migration_new (migration_name, new_commercial_number),
  CONSTRAINT fk_service_order_number_migration_order FOREIGN KEY (service_order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

START TRANSACTION;

INSERT INTO `u891593158_doc`.`service_order_number_migrations` (migration_name, service_order_id, old_commercial_number, new_commercial_number)
SELECT '021_budget_order_number_alignment.sql', o.id, o.commercial_number, REPLACE(b.commercial_number, 'DM-', 'OS-')
FROM `u891593158_doc`.`service_orders` o JOIN `u891593158_doc`.`budgets` b ON b.id = o.budget_id
WHERE o.commercial_number <> REPLACE(b.commercial_number, 'DM-', 'OS-')
  AND NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`service_order_number_migrations` m WHERE m.migration_name = '021_budget_order_number_alignment.sql' AND m.service_order_id = o.id);

-- A etapa temporária evita colisões na chave única durante a troca dos números.
UPDATE `u891593158_doc`.`service_orders` o JOIN `u891593158_doc`.`service_order_number_migrations` m ON m.service_order_id = o.id
SET o.commercial_number = CONCAT('T', LEFT(REPLACE(o.id, '-', ''), 31))
WHERE m.migration_name = '021_budget_order_alignment.sql'
   OR m.migration_name = '021_budget_order_number_alignment.sql';

UPDATE `u891593158_doc`.`service_orders` o JOIN `u891593158_doc`.`service_order_number_migrations` m ON m.service_order_id = o.id
SET o.commercial_number = m.new_commercial_number
WHERE m.migration_name = '021_budget_order_number_alignment.sql';

COMMIT;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '021_budget_order_number_alignment.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '021_budget_order_number_alignment.sql');


-- Doc Motor Fase 0.10.4-C: códigos e atribuições de indicação.
-- Importação manual pelo phpMyAdmin. Não executar no startup.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`partner_referrals` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  partner_company_id CHAR(36) NOT NULL,
  referral_code VARCHAR(16) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  disabled_at DATETIME NULL,
  UNIQUE KEY uq_partner_referral_company (partner_company_id),
  UNIQUE KEY uq_partner_referral_code (referral_code),
  CONSTRAINT fk_partner_referral_company FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`referral_attributions` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  visitor_hash CHAR(64) NOT NULL,
  client_user_id CHAR(36) NULL,
  partner_company_id CHAR(36) NOT NULL,
  referral_code VARCHAR(16) NOT NULL,
  first_indication_at DATETIME NOT NULL,
  last_indication_at DATETIME NOT NULL,
  protected_until DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_referral_attribution_visitor (visitor_hash),
  KEY idx_referral_attribution_client (client_user_id, protected_until),
  KEY idx_referral_attribution_partner (partner_company_id, last_indication_at),
  CONSTRAINT fk_referral_attribution_client FOREIGN KEY (client_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_referral_attribution_partner FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`referral_events` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  visitor_hash CHAR(64) NOT NULL,
  client_user_id CHAR(36) NULL,
  partner_company_id CHAR(36) NULL,
  referral_code VARCHAR(16) NULL,
  event_type VARCHAR(32) NOT NULL,
  accepted TINYINT(1) NOT NULL DEFAULT 0,
  protected_until DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_referral_events_partner_created (partner_company_id, created_at),
  KEY idx_referral_events_visitor_created (visitor_hash, created_at),
  CONSTRAINT fk_referral_event_client FOREIGN KEY (client_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_referral_event_partner FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '023_partner_referrals.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '023_partner_referrals.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('partner_referrals', 'referral_attributions', 'referral_events')) = 3;


-- Doc Motor: separa saldos e extratos por ambiente financeiro.
-- Importação manual pelo phpMyAdmin. Não executar no startup.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`partner_wallet_balances` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  partner_company_id CHAR(36) NULL,
  beneficiary_user_id CHAR(36) NULL,
  financial_environment VARCHAR(16) NOT NULL DEFAULT 'TEST',
  available_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  reserved_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_partner_wallet_balance_environment (partner_company_id, financial_environment),
  UNIQUE KEY uq_wallet_balance_beneficiary_environment (beneficiary_user_id, financial_environment),
  CONSTRAINT fk_partner_wallet_balance_company FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`partner_wallet_balances` (id, partner_company_id, financial_environment, available_cents, reserved_cents)
SELECT id, partner_company_id, 'TEST', available_cents, reserved_cents FROM `u891593158_doc`.`partner_wallets`
ON DUPLICATE KEY UPDATE partner_company_id = VALUES(partner_company_id);

ALTER TABLE `u891593158_doc`.`wallet_ledger` ADD COLUMN IF NOT EXISTS financial_environment VARCHAR(16) NOT NULL DEFAULT 'TEST';
ALTER TABLE `u891593158_doc`.`withdrawal_requests` ADD COLUMN IF NOT EXISTS financial_environment VARCHAR(16) NOT NULL DEFAULT 'TEST';

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '024_partner_wallet_environments.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '024_partner_wallet_environments.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'partner_wallet_balances') = 1
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name IN ('wallet_ledger', 'withdrawal_requests') AND column_name = 'financial_environment') = 2;


-- Migration 025: catálogo interno de consultas e emissão de CRLV-e.
-- Importação manual pelo phpMyAdmin. Não executar no startup.

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`consultation_catalog` (
  code VARCHAR(120) NOT NULL PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  input_types_json JSON NOT NULL,
  required_inputs_json JSON NOT NULL,
  source_cost_cents INT UNSIGNED NULL,
  source_price_type VARCHAR(32) NULL,
  source_has_variants TINYINT(1) NOT NULL DEFAULT 0,
  requires_privacy_review TINYINT(1) NOT NULL DEFAULT 0,
  price_confirmation_required TINYINT(1) NOT NULL DEFAULT 0,
  client_price_cents INT UNSIGNED NULL,
  price_mode VARCHAR(16) NOT NULL DEFAULT 'QUOTE',
  partner_discount_percent DECIMAL(5,2) NOT NULL DEFAULT 30.00,
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
  is_crlv TINYINT(1) NOT NULL DEFAULT 0,
  display_order INT NOT NULL DEFAULT 0,
  highlighted TINYINT(1) NOT NULL DEFAULT 0,
  privacy_reviewed TINYINT(1) NOT NULL DEFAULT 0,
  privacy_reviewed_by CHAR(36) NULL,
  privacy_reviewed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_consultation_catalog_public (status, display_order),
  KEY idx_consultation_catalog_category (category, status),
  CONSTRAINT fk_consultation_catalog_privacy_user FOREIGN KEY (privacy_reviewed_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`consultation_uf_prices` (
  service_code VARCHAR(120) NOT NULL,
  uf CHAR(2) NOT NULL,
  uf_name VARCHAR(80) NOT NULL,
  client_price_cents INT UNSIGNED NULL,
  price_mode VARCHAR(16) NOT NULL DEFAULT 'QUOTE',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (service_code, uf),
  CONSTRAINT fk_consultation_uf_service FOREIGN KEY (service_code) REFERENCES `u891593158_doc`.`consultation_catalog`(code) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`consultation_catalog` (code, title, description, category, input_types_json, required_inputs_json, source_cost_cents, source_price_type, source_has_variants, requires_privacy_review, price_confirmation_required, client_price_cents, price_mode, partner_discount_percent, status, is_crlv, display_order, highlighted)
VALUES
('VEICULAR_SIMPLES_INPUT_PLACA', 'Veicular Simples (Input Placa)', 'Cadastro do veículo pela placa: marca/modelo, ano, cor, município e UF. Com fallback, inclui chassi, motor e nome e CPF ou CNPJ do proprietário, quando disponíveis.', 'Veicular', '["PLACA"]', '["PLACA"]', 2, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 1, 1),
('VEICULAR_SIMPLES_INPUT_RENAVAM', 'Veicular Simples (Input Renavam)', 'Cadastro do veiculo pelo RENAVAM: placa, chassi, motor, marca/modelo, ano, cor, municipio e UF, conforme o registro.', 'Veicular', '["RENAVAM"]', '["RENAVAM"]', 2, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 2, 0),
('VEICULAR_SIMPLES_INPUT_CHASSI', 'Veicular Simples (Input Chassi)', 'Cadastro do veiculo pelo chassi: placa, RENAVAM, motor, marca/modelo, ano, cor, municipio e UF, conforme o registro.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 2, 'FIXO', 0, 1, 0, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 3, 0),
('FIPE_INPUT_PLACA', 'Fipe Input Placa', 'Estima o valor de mercado do veiculo com base na tabela de referencia e nas caracteristicas dele.', 'Veicular', '["PLACA"]', '["PLACA"]', 3, 'A_PARTIR_DE', 1, 0, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 4, 0),
('FIPE_INPUT_CHASSI', 'Fipe Input Chassi', 'Estima o valor de mercado do veiculo com base na tabela de referencia e nas caracteristicas dele.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 75, 'FIXO', 0, 0, 0, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 5, 0),
('ANALISE_DE_RISCO_VEICULAR', 'Análise de Risco Veicular', 'Analise de risco do veiculo que cruza varias bases e devolve os pontos de atencao consolidados.', 'Veicular', '["PLACA"]', '["PLACA"]', 745, 'FIXO', 0, 0, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 6, 0),
('INDICIO_DE_RISCO', 'Indício de Risco', 'Aponta sinais de risco associados ao veiculo antes de fechar negocio, reunindo alertas de varias bases.', 'Veicular', '["PLACA"]', '["PLACA"]', 173, 'FIXO', 0, 0, 0, 12000, 'FIXED', 30.00, 'PUBLISHED', 0, 7, 0),
('CONSULTA_DE_PROCEDENCIA', 'Consulta de Procedência', 'Verifica se o veiculo ja atuou como taxi ou aplicativo e se tem registro de batida nas bases disponiveis.', 'Veicular', '["PLACA"]', '["PLACA"]', 230, 'FIXO', 0, 0, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 8, 0),
('CODIGO_DE_SEGURANCA_CRV', 'Código de Segurança CRV', 'Devolve o codigo de seguranca do CRV, necessario para emitir o ATPV eletronico e concluir a transferencia.', 'Veicular', '["PLACA"]', '["PLACA"]', 690, 'FIXO', 0, 1, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 9, 0),
('ESTADUAL_INPUT_PLACA', 'Estadual (Input Placa)', 'Mostra o cadastro do veículo no estado de registro, com o proprietário (nome e CPF ou CNPJ) e as restrições registradas, conforme a base.', 'Veicular', '["PLACA"]', '["PLACA"]', 92, 'A_PARTIR_DE', 1, 1, 1, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 10, 0),
('ESTADUAL_INPUT_CHASSI', 'Estadual (Input Chassi)', 'Mostra o cadastro do veiculo no DETRAN do estado de registro, com debitos de IPVA e licenciamento, multas e restricoes estaduais.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 178, 'FIXO', 0, 1, 0, 12000, 'FIXED', 30.00, 'PUBLISHED', 0, 11, 0),
('VEICULAR_COMPLETA', 'Veicular Completa', 'Consulta integrada que reune CSV, RENAINF, RENAJUD, recall, BIN e proprietario numa pesquisa unica.', 'Veicular', '["PLACA"]', '["PLACA"]', 173, 'FIXO', 0, 1, 0, 12000, 'FIXED', 30.00, 'PUBLISHED', 0, 12, 0),
('CRLV_E', 'CRLV-e', 'Emite o CRLV eletronico do veiculo, o documento digital oficial do DETRAN do estado, valido para circulacao.', 'Veicular', '["PLACA"]', '["PLACA"]', 460, 'A_PARTIR_DE', 1, 1, 1, NULL, 'QUOTE', 30.00, 'PUBLISHED', 1, 13, 0),
('CRONOTACOGRAFO_AFERICAO', 'Cronotacógrafo (aferição)', 'Consulta a afericao do cronotacografo do veiculo, obrigatoria para transporte de carga e passageiros.', 'Veicular', '["PLACA"]', '["PLACA"]', 230, 'FIXO', 0, 0, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 14, 0),
('DEBITOS', 'Débitos', 'Escolha a consulta nacional por placa ou uma base estadual. Os campos exigidos e os dados disponíveis variam conforme a opção.', 'Veicular', '["PLACA"]', '["PLACA"]', 43, 'A_PARTIR_DE', 1, 0, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 15, 0),
('CONSULTA_COMUNICADO_DE_VENDA', 'Consulta Comunicado de Venda', 'Informa se existe comunicado de venda registrado no DETRAN, que e o que tira do antigo dono a responsabilidade sobre multas.', 'Veicular', '["PLACA"]', '["PLACA"]', 255, 'A_PARTIR_DE', 1, 0, 1, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 16, 0),
('DPVAT_INPUT_PLACA', 'DPVAT Input Placa', 'Consulta a situacao do DPVAT do veiculo e a existencia de indenizacao vinculada a ele.', 'Veicular', '["PLACA"]', '["PLACA"]', 144, 'FIXO', 0, 0, 0, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 17, 0),
('DPVAT_INPUT_CHASSI', 'DPVAT Input Chassi', 'Consulta a situacao do DPVAT do veiculo e a existencia de indenizacao vinculada a ele.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 144, 'FIXO', 0, 0, 0, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 18, 0),
('GRAVAME_INPUT_PLACA', 'Gravame Input Placa', 'Informa se o veiculo tem alienacao fiduciaria ou outra restricao financeira, com a instituicao credora e a situacao do contrato.', 'Veicular', '["PLACA"]', '["PLACA"]', 379, 'FIXO', 0, 0, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 19, 0),
('GRAVAME_INPUT_CHASSI', 'Gravame Input Chassi', 'Informa se o veiculo tem alienacao fiduciaria ou outra restricao financeira, com a instituicao credora e a situacao do contrato.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 99, 'FIXO', 0, 0, 0, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 20, 0),
('HISTORICO_DE_ACIDENTES', 'Histórico de Acidentes', 'Reune os registros de acidente associados ao veiculo encontrados nas bases consultadas.', 'Veicular', '["PLACA"]', '["PLACA"]', 110, 'FIXO', 0, 0, 0, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 21, 0),
('HISTORICO_DE_PROPRIETARIOS_SIMPLES', 'Histórico de Proprietários Simples', 'Mostra o historico da placa e os registros vinculados a ela ao longo do tempo.', 'Veicular', '["PLACA"]', '["PLACA"]', 24, 'FIXO', 0, 1, 0, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 22, 0),
('HISTORICO_DE_PROPRIETARIOS_COMPLETA', 'Histórico de Proprietários Completa', 'Lista os proprietarios anteriores do veiculo e as transferencias registradas, com as datas de cada troca. As opcoes consultam bases diferentes e mostram o preco antes da escolha.', 'Veicular', '["PLACA"]', '["PLACA"]', 345, 'A_PARTIR_DE', 1, 1, 1, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 23, 0),
('HISTORICO_DE_KM_INPUT_PLACA', 'Histórico de Km Input Placa', 'Mostra a quilometragem registrada ao longo do tempo. E o que denuncia hodometro adulterado antes da compra.', 'Veicular', '["PLACA"]', '["PLACA"]', 627, 'FIXO', 0, 0, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 24, 0),
('HISTORICO_DE_KM_INPUT_CHASSI', 'Histórico de Km Input Chassi', 'Mostra a quilometragem registrada ao longo do tempo. E o que denuncia hodometro adulterado antes da compra.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 58, 'FIXO', 0, 0, 0, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 25, 0),
('HISTORICO_ROUBO_E_FURTO_INPUT_PLACA', 'Histórico Roubo e Furto Input Placa', 'Consulta o historico de roubo e furto pela placa, com ocorrencias e restricoes quando encontradas. As opcoes mudam a base e a profundidade do retorno, com o preco visivel antes da escolha.', 'Veicular', '["PLACA"]', '["PLACA"]', 99, 'A_PARTIR_DE', 1, 0, 1, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 26, 0),
('HISTORICO_ROUBO_E_FURTO_INPUT_CHASSI', 'Histórico Roubo e Furto Input Chassi', 'Consulta o historico de roubo e furto a partir do chassi, para quando a placa nao esta disponivel.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 89, 'FIXO', 0, 0, 0, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 27, 0),
('INDICADOR_ROUBO_E_FURTO', 'Indicador Roubo e Furto', 'Aponta se a placa tem indicio de roubo ou furto, com a data da ultima atualizacao da base quando ela informa. E uma verificacao objetiva, separada das consultas de historico detalhado.', 'Veicular', '["PLACA"]', '["PLACA"]', 4, 'A_PARTIR_DE', 1, 0, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 28, 0),
('INDICIO_DE_SINISTRO_INPUT_PLACA', 'Indício de Sinistro Input Placa', 'Aponta indicios de que o veiculo passou por sinistro, perda parcial ou indenizacao registrada por seguradora.', 'Veicular', '["PLACA"]', '["PLACA"]', 236, 'FIXO', 0, 0, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 29, 0),
('INDICIO_DE_SINISTRO_INPUT_CHASSI', 'Indício de Sinistro Input Chassi', 'Aponta indicios de que o veiculo passou por sinistro, perda parcial ou indenizacao registrada por seguradora.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 64, 'FIXO', 0, 0, 0, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 30, 0),
('LEILAO_INPUT_PLACA', 'Leilão Input Placa', 'Informa se o veiculo tem passagem por leilao, com o tipo de leilao e o registro encontrado. E o alerta que mais derruba valor de revenda.', 'Veicular', '["PLACA"]', '["PLACA"]', 173, 'A_PARTIR_DE', 1, 0, 1, 12000, 'FIXED', 30.00, 'PUBLISHED', 0, 31, 0),
('LEILAO_INPUT_CHASSI', 'Leilão Input Chassi', 'Informa se o veiculo tem passagem por leilao, com o tipo de leilao e o registro encontrado. E o alerta que mais derruba valor de revenda.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 552, 'FIXO', 0, 0, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 32, 0),
('INDICADOR_LEILAO', 'Indicador Leilão', 'Informa o indicador de leilão pela placa: Consta leilão no veículo ou Nada consta leilão.', 'Veicular', '["PLACA"]', '["PLACA"]', 10, 'FIXO', 0, 0, 0, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 33, 0),
('DADOS_DO_PROPRIETARIO', 'Dados do Proprietário', 'Identifica o proprietario atual registrado no DETRAN, com o tipo de documento e a situacao da propriedade.', 'Veicular', '["PLACA"]', '["PLACA"]', 149, 'A_PARTIR_DE', 1, 1, 1, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 34, 0),
('RECALL_INPUT_PLACA', 'Recall Input Placa', 'Aponta campanhas de recall abertas ou ja concluidas para o veiculo, com o motivo da convocacao do fabricante.', 'Veicular', '["PLACA"]', '["PLACA"]', 41, 'FIXO', 0, 0, 0, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 35, 0),
('RECALL_INPUT_CHASSI', 'Recall Input Chassi', 'Aponta campanhas de recall abertas ou ja concluidas para o veiculo, com o motivo da convocacao do fabricante.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 627, 'FIXO', 0, 0, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 36, 0),
('REMARKETING', 'Remarketing', 'Reune os dados que o mercado de revenda usa para avaliar o veiculo, juntando ficha tecnica e historico num retorno so.', 'Veicular', '["PLACA"]', '["PLACA"]', 518, 'A_PARTIR_DE', 1, 0, 1, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 37, 0),
('RENAINF_INFRACOES', 'Renainf (Infrações)', 'Traz as infracoes de transito registradas no RENAINF, com data, local, orgao autuador e valor do debito.', 'Veicular', '["PLACA"]', '["PLACA"]', 297, 'FIXO', 0, 0, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 38, 0),
('RENAJUD', 'Renajud', 'Informa restricoes judiciais lancadas no RENAJUD, como bloqueio de circulacao ou de transferencia determinado pela Justica. As opcoes mudam a base consultada e o tanto de detalhe que volta.', 'Veicular', '["PLACA"]', '["PLACA"]', 235, 'A_PARTIR_DE', 1, 0, 1, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 39, 0),
('VEICULOS_POR_CNPJ', 'Veículos por CNPJ', 'Lista os veiculos registrados no CNPJ, com placa e identificacao de cada um. As opcoes consultam bases diferentes e mostram o preco antes da escolha.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 10, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 40, 0),
('VEICULOS_POR_CPF', 'Veículos por CPF', 'Lista os veiculos registrados no CPF, com placa e identificacao de cada um. As opcoes consultam bases diferentes e mostram o preco antes da escolha.', 'Pessoa Física', '["CPF"]', '["CPF"]', 10, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 41, 0),
('BASE_NACIONAL_INPUT_PLACA', 'Base Nacional Input Placa', 'Retorna o cadastro nacional do veiculo com identificacao completa, situacao de circulacao e as restricoes registradas em ambito federal.', 'Veicular', '["PLACA"]', '["PLACA"]', 113, 'A_PARTIR_DE', 1, 1, 1, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 42, 0),
('RENAVAM_INPUT_PLACA', 'RENAVAM Input Placa', 'Retorna os dados cadastrais do veiculo pela placa, incluindo o RENAVAM quando informado pela base.', 'Veicular', '["PLACA"]', '["PLACA"]', 20, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 43, 0),
('HISTORICO_FIPE_INPUT_PLACA', 'Histórico FIPE Input Placa', 'Consulta a FIPE atual e o histórico mensal pela placa, com modelo, ano e combustível. Dados veiculares são incluídos quando disponíveis; sua ausência é informada no resultado.', 'Veicular', '["PLACA"]', '["PLACA"]', 22, 'FIXO', 0, 0, 0, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 44, 0),
('DECODIFICADOR_E_PRECIFICADOR_INPUT_PLACA', 'Decodificador e Precificador Input Placa', 'Decodifica o veiculo a partir da placa ou do chassi e devolve a ficha tecnica com marca, modelo, versao, ano e motorizacao.', 'Veicular', '["PLACA"]', '["PLACA"]', 418, 'FIXO', 0, 0, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 45, 0),
('DECODIFICADOR_INPUT_CHASSI', 'Decodificador Input Chassi', 'Decodifica o veiculo a partir da placa ou do chassi e devolve a ficha tecnica com marca, modelo, versao, ano e motorizacao.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 76, 'A_PARTIR_DE', 1, 0, 1, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 46, 0),
('VEICULO_0KM_INPUT_CHASSI', 'Veículo 0km Input Chassi', 'Traz os dados de fabrica do veiculo zero quilometro a partir do chassi, antes de ele ter placa.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 920, 'FIXO', 0, 0, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 47, 0),
('REMARKETING_INPUT_CHASSI', 'Remarketing Input Chassi', 'Reune os dados que o mercado de revenda usa para avaliar o veiculo, juntando ficha tecnica e historico num retorno so.', 'Veicular', '["CHASSI"]', '["CHASSI"]', 518, 'FIXO', 0, 0, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 48, 0),
('LOJISTA_TOTAL', 'Lojista Total', 'Laudo de revenda pela placa numa cobranca so: ficha com proprietario e restricoes, debitos, RENAJUD, roubo e furto, leilao, gravame, recall, procedencia, sinistro, FIPE, e Receita e processos do dono.', 'Veicular', '["PLACA"]', '["PLACA"]', 1543, 'FIXO', 0, 1, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 49, 0),
('VEICULAR_SIMPLES_INPUT_MOTOR', 'Consulta por Motor', 'Dados veiculares completos a partir do número do motor.', 'Veicular', '["MOTOR"]', '["MOTOR"]', 2, 'FIXO', 0, 1, 0, 7990, 'FIXED', 30.00, 'PUBLISHED', 0, 50, 0),
('LOCALIZACAO_POR_CPF', 'Localização por CPF', 'Localiza a pessoa pelo CPF e devolve enderecos, telefones e demais dados de contato encontrados nas bases.', 'Pessoa Física', '["CPF"]', '["CPF"]', 15, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 51, 0),
('DADOS_CADASTRAIS_POR_CPF', 'Dados Cadastrais por CPF', 'Retorna os dados cadastrais da pessoa fisica conferidos em fontes oficiais.', 'Pessoa Física', '["CPF"]', '["CPF"]', 16, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 52, 0),
('CNH_POR_CPF', 'CNH por CPF', 'Traz os dados da habilitacao do condutor a partir do CPF ou do numero da CNH, com categoria, validade e situacao do documento.', 'Pessoa Física', '["CPF"]', '["CPF"]', 65, 'A_PARTIR_DE', 1, 1, 1, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 53, 0),
('CNH_PELO_NO_DA_CNH', 'CNH pelo Nº da CNH', 'Traz os dados da habilitacao do condutor a partir do CPF ou do numero da CNH, com categoria, validade e situacao do documento.', 'Pessoa Física', '["CNH"]', '["CNH"]', 207, 'A_PARTIR_DE', 1, 1, 1, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 54, 0),
('RESTRITIVO_SCORE_POR_CPF', 'Restritivo + Score por CPF', 'Consulta as restricoes financeiras da pessoa: negativacoes, pendencias e apontamentos que impedem uma venda a prazo.', 'Pessoa Física', '["CPF"]', '["CPF"]', 115, 'A_PARTIR_DE', 1, 1, 1, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 55, 0),
('PROTESTO_NACIONAL_POR_CPF', 'Protesto Nacional por CPF', 'Verifica titulos protestados em nome da pessoa nos cartorios de protesto.', 'Pessoa Física', '["CPF"]', '["CPF"]', 207, 'FIXO', 0, 1, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 56, 0),
('SCPC_POR_CPF', 'SCPC por CPF', 'Consulta a pessoa nas bases de protecao ao credito e devolve as pendencias registradas.', 'Pessoa Física', '["CPF"]', '["CPF"]', 176, 'FIXO', 0, 1, 0, 12000, 'FIXED', 30.00, 'PUBLISHED', 0, 57, 0),
('DIVIDA_ATIVA_POR_CPF', 'Dívida Ativa por CPF', 'Verifica se o CPF tem debitos inscritos em divida ativa da Uniao, do estado ou do municipio.', 'Pessoa Física', '["CPF"]', '["CPF"]', 76, 'A_PARTIR_DE', 1, 1, 1, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 58, 0),
('PROCESSOS_POR_CPF', 'Processos por CPF', 'Lista processos judiciais e antecedentes vinculados ao CPF nos tribunais consultados.', 'Pessoa Física', '["CPF"]', '["CPF"]', 32, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 59, 0),
('TELEFONES_POR_CPF', 'Telefones por CPF', 'Devolve os telefones vinculados ao CPF encontrados nas bases de contato.', 'Pessoa Física', '["CPF"]', '["CPF"]', 24, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 60, 0),
('E_MAILS_POR_CPF', 'E-mails por CPF', 'Devolve os e-mails vinculados ao CPF encontrados nas bases de contato.', 'Pessoa Física', '["CPF"]', '["CPF"]', 24, 'FIXO', 0, 1, 0, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 61, 0),
('ENDERECOS_POR_CPF', 'Endereços por CPF', 'Lista os enderecos vinculados ao CPF, incluindo os anteriores quando disponiveis.', 'Pessoa Física', '["CPF"]', '["CPF"]', 24, 'FIXO', 0, 1, 0, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 62, 0),
('INFORMACOES_FINANCEIRAS_POR_CPF', 'Informações Financeiras por CPF', 'Traz os indicadores financeiros da pessoa usados em analise de credito e capacidade de pagamento.', 'Pessoa Física', '["CPF"]', '["CPF"]', 24, 'FIXO', 0, 1, 0, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 63, 0),
('KYC_POR_CPF', 'KYC por CPF', 'Verificacao de identidade para prevencao a fraude, com os indicadores usados em analise de risco.', 'Pessoa Física', '["CPF"]', '["CPF"]', 24, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 64, 0),
('BENEFICIOS_SOCIAIS_POR_CPF', 'Benefícios Sociais por CPF', 'Informa beneficios sociais e programas de assistencia recebidos pelo CPF.', 'Pessoa Física', '["CPF"]', '["CPF"]', 24, 'FIXO', 0, 1, 0, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 65, 0),
('PESSOAS_RELACIONADAS_POR_CPF', 'Pessoas Relacionadas por CPF', 'Mostra as pessoas relacionadas ao CPF, como parentes e contatos que aparecem nas mesmas bases.', 'Pessoa Física', '["CPF"]', '["CPF"]', 314, 'FIXO', 0, 1, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 66, 0),
('EMPRESAS_POR_CPF', 'Empresas por CPF', 'Lista as empresas em que o CPF aparece como socio ou administrador.', 'Pessoa Física', '["CPF"]', '["CPF"]', 115, 'FIXO', 0, 1, 0, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 67, 0),
('ENDIVIDAMENTO_BANCARIO_POR_CPF', 'Endividamento Bancário por CPF', 'Mostra o endividamento bancario da pessoa a partir das operacoes de credito registradas.', 'Pessoa Física', '["CPF"]', '["CPF"]', 810, 'FIXO', 0, 1, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 68, 0),
('RELATORIO_BASICO_POR_CPF', 'Relatório Básico por CPF', 'Monta um relatorio consolidado da pessoa fisica, juntando cadastro e restricoes numa leitura unica.', 'Pessoa Física', '["CPF"]', '["CPF"]', 518, 'FIXO', 0, 1, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 69, 0),
('DPVAT_POR_CPF', 'DPVAT por CPF', 'Verifica indenizacoes de DPVAT vinculadas ao CPF.', 'Pessoa Física', '["CPF"]', '["CPF"]', 144, 'FIXO', 0, 1, 0, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 70, 0),
('IMOVEIS_RURAIS_POR_CPF', 'Imóveis Rurais por CPF', 'Lista os codigos dos imoveis rurais vinculados ao CPF consultado.', 'Imóvel Rural', '["CPF"]', '["CPF"]', 193, 'FIXO', 0, 1, 0, 12000, 'FIXED', 30.00, 'PUBLISHED', 0, 71, 0),
('CNH_ESTADUAL_PRONTUARIO_DO_DETRAN', 'CNH Estadual (prontuário do DETRAN)', 'Abre o prontuario do condutor no DETRAN do estado: pontuacao acumulada, infracoes computadas e situacao da habilitacao. E o dado que a CNH nacional nao devolve.', 'Pessoa Física', '["CPF","CNH"]', '["CPF","CNH"]', 58, 'A_PARTIR_DE', 1, 1, 1, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 72, 0),
('DADOS_CADASTRAIS_POR_CNPJ', 'Dados Cadastrais por CNPJ', 'Retorna os dados cadastrais da empresa conferidos em fontes oficiais.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 12, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 73, 0),
('LOCALIZACAO_POR_CNPJ', 'Localização por CNPJ', 'Localiza a empresa pelo CNPJ e devolve enderecos, telefones e dados de contato encontrados.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 15, 'FIXO', 0, 1, 0, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 74, 0),
('RESTRITIVO_POR_CNPJ', 'Restritivo por CNPJ', 'Consulta as restricoes financeiras da empresa: negativacoes, pendencias e apontamentos de credito.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 454, 'FIXO', 0, 1, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 75, 0),
('PROTESTO_NACIONAL_POR_CNPJ', 'Protesto Nacional por CNPJ', 'Verifica titulos protestados em nome da empresa nos cartorios de protesto.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 207, 'FIXO', 0, 1, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 76, 0),
('DIVIDA_ATIVA_POR_CNPJ', 'Dívida Ativa por CNPJ', 'Verifica se o CNPJ tem debitos inscritos em divida ativa da Uniao, do estado ou do municipio.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 76, 'A_PARTIR_DE', 1, 1, 1, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 77, 0),
('PROCESSOS_POR_CNPJ', 'Processos por CNPJ', 'Lista processos judiciais vinculados ao CNPJ nos tribunais consultados.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 32, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 78, 0),
('KYC_POR_CNPJ', 'KYC por CNPJ', 'Verificacao de identidade da empresa para prevencao a fraude, com os indicadores de risco.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 24, 'A_PARTIR_DE', 1, 1, 1, 2000, 'FIXED', 30.00, 'PUBLISHED', 0, 79, 0),
('QUADRO_SOCIETARIO_POR_CNPJ', 'Quadro Societário por CNPJ', 'Lista socios e administradores da empresa, com qualificacao e participacao quando informadas.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 101, 'FIXO', 0, 1, 0, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 80, 0),
('REGISTRO_NA_JUNTA_COMERCIAL_POR_CNPJ', 'Registro na Junta Comercial por CNPJ', 'Consulta o registro oficial completo do CNPJ, incluindo dados cadastrais, endereco e quadro societario quando informados.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 136, 'FIXO', 0, 1, 0, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 81, 0),
('RELATORIO_BASICO_POR_CNPJ', 'Relatório Básico por CNPJ', 'Relatorio consolidado da empresa, juntando cadastro e restricoes numa leitura unica.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 375, 'FIXO', 0, 1, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 82, 0),
('ENDIVIDAMENTO_BANCARIO_POR_CNPJ', 'Endividamento Bancário por CNPJ', 'Mostra o endividamento bancario da empresa a partir das operacoes de credito registradas.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 810, 'FIXO', 0, 1, 0, 16000, 'FIXED', 30.00, 'PUBLISHED', 0, 83, 0),
('DPVAT_POR_CNPJ', 'DPVAT por CNPJ', 'Verifica indenizacoes de DPVAT vinculadas ao CNPJ.', 'Pessoa Jurídica', '["CNPJ"]', '["CNPJ"]', 144, 'FIXO', 0, 1, 0, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 84, 0),
('IMOVEIS_RURAIS_POR_CNPJ', 'Imóveis Rurais por CNPJ', 'Lista os codigos dos imoveis rurais vinculados ao CNPJ consultado.', 'Imóvel Rural', '["CNPJ"]', '["CNPJ"]', 193, 'FIXO', 0, 1, 0, 12000, 'FIXED', 30.00, 'PUBLISHED', 0, 85, 0),
('LOCALIZE_POR_TELEFONE', 'Localize por Telefone', 'Encontra a pessoa a partir do telefone ou do e-mail, devolvendo os dados vinculados aquele contato.', 'Contato', '["TELEFONE"]', '["TELEFONE"]', 104, 'A_PARTIR_DE', 1, 1, 1, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 86, 0),
('LOCALIZE_POR_E_MAIL', 'Localize por E-mail', 'Encontra a pessoa a partir do telefone ou do e-mail, devolvendo os dados vinculados aquele contato.', 'Contato', '["EMAIL"]', '["EMAIL"]', 104, 'FIXO', 0, 1, 0, 7900, 'FIXED', 30.00, 'PUBLISHED', 0, 87, 0),
('CCIR_POR_CODIGO_DO_IMOVEL_RURAL', 'CCIR por Código do Imóvel Rural', 'Retorna os dados cadastrais do imovel rural e do certificado de cadastro correspondente.', 'Imóvel Rural', '["CODIGO_IMOVEL_RURAL"]', '["CODIGO_IMOVEL_RURAL"]', 193, 'FIXO', 0, 1, 0, 12000, 'FIXED', 30.00, 'PUBLISHED', 0, 88, 0),
('NOTA_FISCAL_ELETRONICA_POR_CHAVE', 'Nota Fiscal Eletrônica por Chave', 'Retorna os dados completos da nota fiscal eletronica, incluindo partes, itens, totais, transporte e eventos.', 'Documento Fiscal', '["CHAVE_NFE"]', '["CHAVE_NFE"]', 76, 'FIXO', 0, 1, 0, 4900, 'FIXED', 30.00, 'PUBLISHED', 0, 89, 0)
ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), category = VALUES(category), input_types_json = VALUES(input_types_json), source_cost_cents = VALUES(source_cost_cents), source_price_type = VALUES(source_price_type), source_has_variants = VALUES(source_has_variants), requires_privacy_review = VALUES(requires_privacy_review), price_confirmation_required = VALUES(price_confirmation_required), is_crlv = VALUES(is_crlv), display_order = VALUES(display_order), highlighted = VALUES(highlighted);

INSERT INTO `u891593158_doc`.`consultation_uf_prices` (service_code, uf, uf_name, client_price_cents, price_mode)
VALUES
('CRLV_E', 'AC', 'Acre', 9990, 'FIXED'),
('CRLV_E', 'AL', 'Alagoas', 14990, 'FIXED'),
('CRLV_E', 'AM', 'Amazonas', NULL, 'QUOTE'),
('CRLV_E', 'AP', 'Amapá', 9990, 'FIXED'),
('CRLV_E', 'BA', 'Bahia', 19900, 'FIXED'),
('CRLV_E', 'CE', 'Ceará', 19900, 'FIXED'),
('CRLV_E', 'DF', 'Distrito Federal', NULL, 'QUOTE'),
('CRLV_E', 'ES', 'Espírito Santo', NULL, 'QUOTE'),
('CRLV_E', 'GO', 'Goiás', 9990, 'FIXED'),
('CRLV_E', 'MA', 'Maranhão', 9990, 'FIXED'),
('CRLV_E', 'MG', 'Minas Gerais', 9990, 'FIXED'),
('CRLV_E', 'MS', 'Mato Grosso do Sul', 19900, 'FIXED'),
('CRLV_E', 'MT', 'Mato Grosso', 9990, 'FIXED'),
('CRLV_E', 'PA', 'Pará', 9990, 'FIXED'),
('CRLV_E', 'PB', 'Paraíba', NULL, 'QUOTE'),
('CRLV_E', 'PE', 'Pernambuco', 19990, 'FIXED'),
('CRLV_E', 'PI', 'Piauí', NULL, 'QUOTE'),
('CRLV_E', 'PR', 'Paraná', 9990, 'FIXED'),
('CRLV_E', 'RJ', 'Rio de Janeiro', 9990, 'FIXED'),
('CRLV_E', 'RN', 'Rio Grande do Norte', NULL, 'QUOTE'),
('CRLV_E', 'RO', 'Rondônia', 9990, 'FIXED'),
('CRLV_E', 'RR', 'Roraima', NULL, 'QUOTE'),
('CRLV_E', 'RS', 'Rio Grande do Sul', NULL, 'QUOTE'),
('CRLV_E', 'SC', 'Santa Catarina', NULL, 'QUOTE'),
('CRLV_E', 'SE', 'Sergipe', NULL, 'QUOTE'),
('CRLV_E', 'SP', 'São Paulo', 9990, 'FIXED'),
('CRLV_E', 'TO', 'Tocantins', 9990, 'FIXED')
ON DUPLICATE KEY UPDATE uf_name = VALUES(uf_name);

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '025_consultation_catalog.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '025_consultation_catalog.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('consultation_catalog', 'consultation_uf_prices')) = 2
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`consultation_catalog`) = 89
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`consultation_uf_prices`) = 27;


-- Migration 026: homologação declarativa individual do Grupo A em São Paulo.
-- Atualiza somente COLOR_CHANGE, WRAPPING e WHEELS_TIRES já existentes.
-- Importação manual pelo phpMyAdmin. Não executar no startup.

UPDATE `u891593158_doc`.`vehicle_modifications`
SET requires_prior_authorization = 1,
    requires_csv = 0,
    requires_ecv = 1,
    requires_manual_review = 0,
    legal_status = 'CONFIRMED',
    official_reference_url = CASE
      WHEN code IN ('COLOR_CHANGE', 'WRAPPING') AND (official_reference_url IS NULL OR official_reference_url = '') THEN 'https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-contran/resolucoes/Resolucao9162022.pdf'
      WHEN code = 'WHEELS_TIRES' AND (official_reference_url IS NULL OR official_reference_url = '') THEN 'https://poupatempo.sp.gov.br/carta/164A8FA3-1786-4544-981D-30E0C543EAF4'
      ELSE official_reference_url
    END,
    updated_at = UTC_TIMESTAMP()
WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES')
  AND status = 'ACTIVE'
  AND legal_status = 'A_CONFIRMAR';

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '026_group_a_modifications_homologation.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '026_group_a_modifications_homologation.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`vehicle_modifications` WHERE code IN ('COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES') AND status = 'ACTIVE' AND legal_status = 'CONFIRMED' AND requires_manual_review = 0 AND requires_prior_authorization = 1 AND requires_csv = 0 AND requires_ecv = 1) = 3;

-- Migration 028: central operacional e gestão documental.
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_order_document_requests` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  document_code VARCHAR(80) NOT NULL,
  document_name VARCHAR(180) NOT NULL,
  description VARCHAR(1000) NULL,
  requirement_type VARCHAR(24) NOT NULL DEFAULT 'REQUIRED',
  purpose VARCHAR(32) NOT NULL DEFAULT 'FOR_REVIEW',
  requested_by CHAR(36) NULL,
  recipient_user_id CHAR(36) NULL,
  due_at DATETIME NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  requires_signature TINYINT(1) NOT NULL DEFAULT 0,
  return_document_id CHAR(36) NULL,
  idempotency_key VARCHAR(180) NULL,
  notification_sent_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_document_requests_order_status (order_id, status),
  KEY idx_document_requests_recipient_status (recipient_user_id, status),
  UNIQUE KEY uq_document_request_idempotency (order_id, idempotency_key),
  CONSTRAINT fk_document_request_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE,
  CONSTRAINT fk_document_request_requester FOREIGN KEY (requested_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_document_request_recipient FOREIGN KEY (recipient_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `u891593158_doc`.`service_order_documents`
  ADD COLUMN IF NOT EXISTS direction VARCHAR(24) NOT NULL DEFAULT 'CLIENT_TO_TEAM',
  ADD COLUMN IF NOT EXISTS purpose VARCHAR(32) NOT NULL DEFAULT 'FOR_REVIEW',
  ADD COLUMN IF NOT EXISTS description VARCHAR(1000) NULL,
  ADD COLUMN IF NOT EXISTS request_id CHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS parent_document_id CHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS recipient_user_id CHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS requires_signature TINYINT(1) NOT NULL DEFAULT 0,
  ADD INDEX IF NOT EXISTS idx_order_documents_request (request_id),
  ADD INDEX IF NOT EXISTS idx_order_documents_recipient (recipient_user_id, status);

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_order_operational_data` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  data_json JSON NOT NULL,
  source_metadata_json JSON NULL,
  human_review_status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_operational_data_order (order_id),
  CONSTRAINT fk_operational_data_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE,
  CONSTRAINT fk_operational_data_editor FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '028_operational_document_center.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '028_operational_document_center.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('service_order_document_requests', 'service_order_documents', 'service_order_operational_data')) = 3
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_documents' AND column_name IN ('direction', 'purpose', 'description', 'request_id', 'parent_document_id', 'recipient_user_id', 'requires_signature')) = 7
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_document_requests' AND column_name = 'notification_sent_at') = 1
  AND (SELECT COUNT(DISTINCT index_name) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_document_requests' AND index_name = 'uq_document_request_idempotency') > 0;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`document_templates` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  code VARCHAR(80) NOT NULL,
  name VARCHAR(180) NOT NULL,
  document_type VARCHAR(40) NOT NULL,
  service_codes_json JSON NOT NULL,
  uf_code CHAR(2) NULL,
  content_text MEDIUMTEXT NOT NULL,
  base_file_storage_key VARCHAR(255) NULL,
  variables_json JSON NOT NULL,
  required_fields_json JSON NOT NULL,
  version_no INT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
  created_by CHAR(36) NULL,
  published_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_document_template_version (code, version_no),
  KEY idx_document_templates_status (code, status),
  CONSTRAINT fk_document_template_creator FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`document_representatives` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  full_name VARCHAR(180) NOT NULL,
  cpf VARCHAR(14) NULL,
  rg VARCHAR(30) NULL,
  address VARCHAR(255) NULL,
  profession VARCHAR(120) NULL,
  marital_status VARCHAR(80) NULL,
  nationality VARCHAR(80) NULL,
  issuing_authority VARCHAR(80) NULL,
  issuing_uf CHAR(2) NULL,
  cep VARCHAR(9) NULL,
  street VARCHAR(180) NULL,
  address_number VARCHAR(20) NULL,
  complement VARCHAR(120) NULL,
  neighborhood VARCHAR(120) NULL,
  municipality VARCHAR(120) NULL,
  address_uf CHAR(2) NULL,
  email VARCHAR(180) NULL,
  phone VARCHAR(30) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_document_representative_creator FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`document_generation_records` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  template_id CHAR(36) NOT NULL,
  template_code VARCHAR(80) NOT NULL,
  template_version INT NOT NULL,
  values_json JSON NOT NULL,
  document_id CHAR(36) NOT NULL,
  file_sha256 CHAR(64) NOT NULL,
  created_by CHAR(36) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_document_generation_order (order_id, created_at),
  CONSTRAINT fk_document_generation_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_document_generation_template FOREIGN KEY (template_id) REFERENCES `u891593158_doc`.`document_templates`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_document_generation_document FOREIGN KEY (document_id) REFERENCES `u891593158_doc`.`service_order_documents`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_document_generation_creator FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`operational_workflow_steps` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  service_code VARCHAR(80) NOT NULL,
  step_code VARCHAR(80) NOT NULL,
  name VARCHAR(180) NOT NULL,
  description VARCHAR(1000) NULL,
  sequence_no INT NOT NULL DEFAULT 1,
  condition_json JSON NOT NULL,
  required_document_codes_json JSON NOT NULL,
  responsible_role VARCHAR(32) NOT NULL DEFAULT 'ADMINISTRATOR',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_workflow_step (service_code, step_code),
  KEY idx_workflow_step_active (service_code, is_active, sequence_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`service_order_tasks` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  step_id CHAR(36) NULL,
  task_code VARCHAR(100) NOT NULL,
  task_type VARCHAR(40) NOT NULL,
  title VARCHAR(180) NOT NULL,
  description VARCHAR(1000) NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'OPEN',
  priority VARCHAR(16) NOT NULL DEFAULT 'NORMAL',
  assigned_user_id CHAR(36) NULL,
  due_at DATETIME NULL,
  metadata_json JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_service_order_task (order_id, task_code),
  KEY idx_service_order_tasks_queue (status, priority, due_at),
  CONSTRAINT fk_service_order_task_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE CASCADE,
  CONSTRAINT fk_service_order_task_step FOREIGN KEY (step_id) REFERENCES `u891593158_doc`.`operational_workflow_steps`(id) ON DELETE SET NULL,
  CONSTRAINT fk_service_order_task_assignee FOREIGN KEY (assigned_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`user_notifications` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  order_id CHAR(36) NULL,
  event_key VARCHAR(120) NOT NULL,
  title VARCHAR(180) NOT NULL,
  body VARCHAR(1000) NOT NULL,
  read_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_notification_event (user_id, event_key),
  KEY idx_user_notifications_unread (user_id, read_at, created_at),
  CONSTRAINT fk_user_notification_user FOREIGN KEY (user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_notification_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`operational_workflow_steps` (id, service_code, step_code, name, description, sequence_no, condition_json, required_document_codes_json, responsible_role) VALUES
('03000000-0000-4000-8000-000000000001', 'ENGINE_REGISTRATION', 'DOCUMENT_REVIEW', 'Conferir documentos', 'Conferir os documentos recebidos antes do protocolo.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000002', 'ENGINE_REGISTRATION', 'LEGAL_DECLARATION', 'Preparar declaração', 'Conferir declaração de procedência lícita quando aplicável.', 2, '{"all":[{"field":"engine.has_invoice","operator":"EQUALS","value":"NO"}]}', '["LEGAL_DECLARATION"]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000011', 'ENGINE_NO_INVOICE', 'DOCUMENT_REVIEW', 'Conferir documentos', 'Conferir os documentos recebidos antes do protocolo sem nota fiscal.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000012', 'ENGINE_NO_INVOICE', 'LEGAL_DECLARATION', 'Preparar declaração', 'Conferir declaração de procedência lícita do motor sem nota fiscal.', 2, '{}', '["LEGAL_DECLARATION"]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000003', 'LOWERED_SUSPENSION', 'TECHNICAL_REVIEW', 'Revisar requisitos técnicos', 'Conferir dados técnicos e documentação da suspensão.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000004', 'SUSPENSION_V1', 'TECHNICAL_REVIEW', 'Revisar requisitos técnicos', 'Conferir dados técnicos e documentação da suspensão.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000005', 'OTHER_MODIFICATIONS', 'MODIFICATION_REVIEW', 'Revisar modificação', 'Conferir compatibilidade técnica e documentos da modificação.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000006', 'MODIFICATIONS_V1', 'MODIFICATION_REVIEW', 'Revisar modificação', 'Conferir compatibilidade técnica e documentos da modificação.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000007', 'MOTOR_V1', 'MOTOR_REVIEW', 'Revisar cadastro de motor', 'Conferir motor instalado e documentação relacionada.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000008', 'GNV_INSTALLATION', 'AUTHORIZATION', 'Acompanhar autorização', 'Acompanhar a autorização operacional quando aplicável.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000009', 'COLOR_CHANGE', 'AUTHORIZATION', 'Acompanhar autorização', 'Acompanhar a autorização operacional quando aplicável.', 1, '{}', '[]', 'ADMINISTRATOR'),
('03000000-0000-4000-8000-000000000010', 'WHEELS_TIRES', 'TECHNICAL_REVIEW', 'Revisar rodas e pneus', 'Conferir medidas, contato e limites aplicáveis.', 1, '{}', '[]', 'ADMINISTRATOR')
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '030_operational_automation.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '030_operational_automation.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('operational_workflow_steps', 'service_order_tasks', 'user_notifications')) = 3
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_order_tasks' AND column_name IN ('order_id','task_code','task_type','status','priority','metadata_json')) = 6
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`operational_workflow_steps` ws WHERE ws.id LIKE '03000000-%') = 12;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`document_recognition_profiles` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  profile_key VARCHAR(80) NOT NULL,
  name VARCHAR(180) NOT NULL,
  description VARCHAR(500) NULL,
  document_type VARCHAR(40) NOT NULL,
  version_no INT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
  compatibility_json JSON NOT NULL,
  regions_json JSON NOT NULL,
  strategy_json JSON NOT NULL,
  technical_params_json JSON NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  published_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_document_recognition_profile_version (profile_key, version_no),
  KEY idx_document_recognition_profile_status (document_type, status),
  CONSTRAINT fk_document_recognition_profile_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_document_recognition_profile_updated_by FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 0.12.0: representantes comerciais e extensão da carteira existente.
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`representative_profiles` (
  user_id CHAR(36) NOT NULL PRIMARY KEY,
  cpf_cnpj VARCHAR(18) NULL, city VARCHAR(120) NULL, state CHAR(2) NULL,
  referral_code VARCHAR(32) NOT NULL, public_referral_number INT UNSIGNED NULL, commission_amount_cents BIGINT NOT NULL DEFAULT 7500,
  commission_enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_representative_referral_code (referral_code),
  CONSTRAINT fk_representative_profile_user FOREIGN KEY (user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE UNIQUE INDEX IF NOT EXISTS uq_representative_public_referral_number
  ON `u891593158_doc`.`representative_profiles` (public_referral_number);
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`representative_referral_sequences` (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  next_number INT UNSIGNED NOT NULL DEFAULT 1001,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `u891593158_doc`.`representative_referral_sequences` (id, next_number)
VALUES (1, 1001)
ON DUPLICATE KEY UPDATE id = id;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`representative_partner_links` (
  id CHAR(36) NOT NULL PRIMARY KEY, representative_user_id CHAR(36) NOT NULL, partner_company_id CHAR(36) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE', source VARCHAR(32) NOT NULL DEFAULT 'ADMIN', assigned_by CHAR(36) NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, ended_at DATETIME NULL,
  active_partner_company_id VARCHAR(36) AS (CASE WHEN status = 'ACTIVE' THEN RTRIM(partner_company_id) ELSE NULL END) PERSISTENT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_representative_link_rep_status (representative_user_id, status), KEY idx_representative_link_partner_status (partner_company_id, status), UNIQUE KEY uq_representative_active_partner (active_partner_company_id),
  CONSTRAINT fk_representative_link_user FOREIGN KEY (representative_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_representative_link_partner FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_representative_link_actor FOREIGN KEY (assigned_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`representative_service_commissions` (
  representative_user_id CHAR(36) NOT NULL, service_code VARCHAR(80) NOT NULL, amount_cents BIGINT NOT NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1, updated_by CHAR(36) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (representative_user_id, service_code),
  CONSTRAINT fk_representative_service_user FOREIGN KEY (representative_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE CASCADE,
  CONSTRAINT fk_representative_service_actor FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
ALTER TABLE `u891593158_doc`.`wallet_ledger` ADD COLUMN IF NOT EXISTS beneficiary_user_id CHAR(36) NULL;
ALTER TABLE `u891593158_doc`.`wallet_ledger` MODIFY partner_company_id CHAR(36) NULL;
ALTER TABLE `u891593158_doc`.`partner_wallet_balances` ADD COLUMN IF NOT EXISTS beneficiary_user_id CHAR(36) NULL;
ALTER TABLE `u891593158_doc`.`withdrawal_requests` ADD COLUMN IF NOT EXISTS beneficiary_user_id CHAR(36) NULL;
ALTER TABLE `u891593158_doc`.`withdrawal_requests` MODIFY partner_company_id CHAR(36) NULL;

-- 0.13.0: contratação pelo parceiro, pagamento por link e honorária externa.
ALTER TABLE `u891593158_doc`.`service_orders`
  ADD COLUMN IF NOT EXISTS contracting_mode VARCHAR(40) NOT NULL DEFAULT 'CLIENT_CHECKOUT',
  ADD COLUMN IF NOT EXISTS customer_snapshot JSON NULL,
  ADD COLUMN IF NOT EXISTS financial_snapshot JSON NULL,
  ADD COLUMN IF NOT EXISTS partner_remuneration_status VARCHAR(32) NOT NULL DEFAULT 'NOT_APPLICABLE',
  ADD COLUMN IF NOT EXISTS representative_commission_status VARCHAR(32) NOT NULL DEFAULT 'NOT_APPLICABLE';
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`order_payment_links` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  created_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_order_payment_link_token (token_hash),
  KEY idx_order_payment_link_order (order_id, revoked_at, expires_at),
  CONSTRAINT fk_order_payment_link_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_order_payment_link_creator FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`order_external_settlements` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  partner_company_id CHAR(36) NULL,
  amount_cents BIGINT UNSIGNED NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'EXTERNAL_SETTLED',
  source VARCHAR(40) NOT NULL DEFAULT 'PARTNER_DECLARATION',
  declared_by CHAR(36) NULL,
  idempotency_key VARCHAR(180) NOT NULL,
  declared_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_order_external_settlement_order (order_id),
  UNIQUE KEY uq_order_external_settlement_idempotency (idempotency_key),
  KEY idx_order_external_settlement_partner (partner_company_id, declared_at),
  CONSTRAINT fk_order_external_settlement_order FOREIGN KEY (order_id) REFERENCES `u891593158_doc`.`service_orders`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_order_external_settlement_partner FOREIGN KEY (partner_company_id) REFERENCES `u891593158_doc`.`partner_companies`(id) ON DELETE SET NULL,
  CONSTRAINT fk_order_external_settlement_declarer FOREIGN KEY (declared_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 0.13.0: retomada idempotente de estruturas parcialmente instaladas.
ALTER TABLE `u891593158_doc`.`order_payment_links`
  ADD COLUMN IF NOT EXISTS order_id CHAR(36) NOT NULL,
  ADD COLUMN IF NOT EXISTS token_hash CHAR(64) NOT NULL,
  ADD COLUMN IF NOT EXISTS expires_at DATETIME NOT NULL,
  ADD COLUMN IF NOT EXISTS revoked_at DATETIME NULL,
  ADD COLUMN IF NOT EXISTS created_by CHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_payment_link_token ON `u891593158_doc`.`order_payment_links` (token_hash);
CREATE INDEX IF NOT EXISTS idx_order_payment_link_order ON `u891593158_doc`.`order_payment_links` (order_id, revoked_at, expires_at);

ALTER TABLE `u891593158_doc`.`order_external_settlements`
  ADD COLUMN IF NOT EXISTS order_id CHAR(36) NOT NULL,
  ADD COLUMN IF NOT EXISTS partner_company_id CHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS amount_cents BIGINT UNSIGNED NOT NULL,
  ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'EXTERNAL_SETTLED',
  ADD COLUMN IF NOT EXISTS source VARCHAR(40) NOT NULL DEFAULT 'PARTNER_DECLARATION',
  ADD COLUMN IF NOT EXISTS declared_by CHAR(36) NULL,
  ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(180) NOT NULL,
  ADD COLUMN IF NOT EXISTS declared_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_external_settlement_order ON `u891593158_doc`.`order_external_settlements` (order_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_external_settlement_idempotency ON `u891593158_doc`.`order_external_settlements` (idempotency_key);
CREATE INDEX IF NOT EXISTS idx_order_external_settlement_partner ON `u891593158_doc`.`order_external_settlements` (partner_company_id, declared_at);

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '034_partner_order_checkout.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '034_partner_order_checkout.sql')
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'service_orders' AND column_name IN ('contracting_mode', 'customer_snapshot', 'financial_snapshot', 'partner_remuneration_status', 'representative_commission_status')) = 5
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('order_payment_links', 'order_external_settlements')) = 2
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND ((table_name = 'service_orders' AND column_name IN ('contracting_mode', 'customer_snapshot', 'financial_snapshot', 'partner_remuneration_status', 'representative_commission_status')) OR (table_name = 'order_payment_links' AND column_name IN ('id', 'order_id', 'token_hash', 'expires_at', 'revoked_at', 'created_by', 'created_at')) OR (table_name = 'order_external_settlements' AND column_name IN ('id', 'order_id', 'partner_company_id', 'amount_cents', 'status', 'source', 'declared_by', 'idempotency_key', 'declared_at', 'created_at')))) = 22
  AND (SELECT COUNT(*) FROM (SELECT expected.table_name, expected.column_name, expected.expected_type, expected.type_family, expected.expected_nullable, expected.expected_default FROM (SELECT 'service_orders' AS table_name, 'contracting_mode' AS column_name, 'varchar(40)' AS expected_type, 'VARCHAR' AS type_family, 'NO' AS expected_nullable, 'CLIENT_CHECKOUT' AS expected_default UNION ALL SELECT 'service_orders', 'customer_snapshot', 'longtext', 'JSON', 'YES', NULL UNION ALL SELECT 'service_orders', 'financial_snapshot', 'longtext', 'JSON', 'YES', NULL UNION ALL SELECT 'service_orders', 'partner_remuneration_status', 'varchar(32)', 'VARCHAR', 'NO', 'NOT_APPLICABLE' UNION ALL SELECT 'service_orders', 'representative_commission_status', 'varchar(32)', 'VARCHAR', 'NO', 'NOT_APPLICABLE' UNION ALL SELECT 'order_payment_links', 'id', 'char(36)', 'CHAR', 'NO', NULL UNION ALL SELECT 'order_payment_links', 'order_id', 'char(36)', 'CHAR', 'NO', NULL UNION ALL SELECT 'order_payment_links', 'token_hash', 'char(64)', 'CHAR', 'NO', NULL UNION ALL SELECT 'order_payment_links', 'expires_at', 'datetime', 'DATETIME', 'NO', NULL UNION ALL SELECT 'order_payment_links', 'revoked_at', 'datetime', 'DATETIME', 'YES', NULL UNION ALL SELECT 'order_payment_links', 'created_by', 'char(36)', 'CHAR', 'YES', NULL UNION ALL SELECT 'order_payment_links', 'created_at', 'datetime', 'DATETIME', 'NO', 'CURRENT_TIMESTAMP' UNION ALL SELECT 'order_external_settlements', 'id', 'char(36)', 'CHAR', 'NO', NULL UNION ALL SELECT 'order_external_settlements', 'order_id', 'char(36)', 'CHAR', 'NO', NULL UNION ALL SELECT 'order_external_settlements', 'partner_company_id', 'char(36)', 'CHAR', 'YES', NULL UNION ALL SELECT 'order_external_settlements', 'amount_cents', 'bigint unsigned', 'BIGINT_UNSIGNED', 'NO', NULL UNION ALL SELECT 'order_external_settlements', 'status', 'varchar(32)', 'VARCHAR', 'NO', 'EXTERNAL_SETTLED' UNION ALL SELECT 'order_external_settlements', 'source', 'varchar(40)', 'VARCHAR', 'NO', 'PARTNER_DECLARATION' UNION ALL SELECT 'order_external_settlements', 'declared_by', 'char(36)', 'CHAR', 'YES', NULL UNION ALL SELECT 'order_external_settlements', 'idempotency_key', 'varchar(180)', 'VARCHAR', 'NO', NULL UNION ALL SELECT 'order_external_settlements', 'declared_at', 'datetime', 'DATETIME', 'NO', 'CURRENT_TIMESTAMP' UNION ALL SELECT 'order_external_settlements', 'created_at', 'datetime', 'DATETIME', 'NO', 'CURRENT_TIMESTAMP') expected JOIN information_schema.columns actual ON actual.table_schema = 'u891593158_doc' AND actual.table_name = expected.table_name AND actual.column_name = expected.column_name WHERE ((expected.type_family = 'JSON' AND LOWER(actual.column_type) IN ('longtext', 'json')) OR (expected.type_family = 'BIGINT_UNSIGNED' AND LOWER(actual.column_type) LIKE 'bigint%unsigned') OR (expected.type_family NOT IN ('JSON', 'BIGINT_UNSIGNED') AND LOWER(actual.column_type) = expected.expected_type)) AND actual.is_nullable = expected.expected_nullable AND ((expected.expected_default IS NULL AND (actual.column_default IS NULL OR UPPER(TRIM(actual.column_default)) = 'NULL')) OR (expected.expected_default = 'CURRENT_TIMESTAMP' AND REPLACE(REPLACE(REPLACE(REPLACE(UPPER(TRIM(COALESCE(actual.column_default, ''))), CHAR(39), ''), CHAR(34), ''), CHAR(96), ''), '()', '') = 'CURRENT_TIMESTAMP') OR (expected.expected_default IS NOT NULL AND expected.expected_default <> 'CURRENT_TIMESTAMP' AND REPLACE(REPLACE(REPLACE(REPLACE(UPPER(TRIM(COALESCE(actual.column_default, ''))), CHAR(39), ''), CHAR(34), ''), CHAR(96), ''), '()', '') = UPPER(expected.expected_default)))) valid_columns) = 22
  AND (SELECT COUNT(*) FROM (SELECT s.table_name, s.index_name, MAX(s.non_unique) AS non_unique, GROUP_CONCAT(s.column_name ORDER BY s.seq_in_index SEPARATOR ',') AS index_columns FROM information_schema.statistics s WHERE s.table_schema = 'u891593158_doc' GROUP BY s.table_name, s.index_name) indexes WHERE indexes.non_unique = 0 AND ((indexes.table_name = 'order_payment_links' AND indexes.index_name = 'uq_order_payment_link_token' AND indexes.index_columns = 'token_hash') OR (indexes.table_name = 'order_external_settlements' AND indexes.index_name = 'uq_order_external_settlement_order' AND indexes.index_columns = 'order_id') OR (indexes.table_name = 'order_external_settlements' AND indexes.index_name = 'uq_order_external_settlement_idempotency' AND indexes.index_columns = 'idempotency_key'))) = 3
  AND (SELECT COUNT(*) FROM information_schema.key_column_usage kcu JOIN information_schema.referential_constraints rc ON rc.constraint_schema = kcu.constraint_schema AND rc.constraint_name = kcu.constraint_name AND rc.table_name = kcu.table_name WHERE kcu.constraint_schema = 'u891593158_doc' AND ((kcu.table_name = 'order_payment_links' AND kcu.constraint_name = 'fk_order_payment_link_order' AND kcu.column_name = 'order_id' AND kcu.referenced_table_name = 'service_orders' AND kcu.referenced_column_name = 'id' AND rc.delete_rule = 'RESTRICT') OR (kcu.table_name = 'order_payment_links' AND kcu.constraint_name = 'fk_order_payment_link_creator' AND kcu.column_name = 'created_by' AND kcu.referenced_table_name = 'users' AND kcu.referenced_column_name = 'id' AND rc.delete_rule = 'SET NULL') OR (kcu.table_name = 'order_external_settlements' AND kcu.constraint_name = 'fk_order_external_settlement_order' AND kcu.column_name = 'order_id' AND kcu.referenced_table_name = 'service_orders' AND kcu.referenced_column_name = 'id' AND rc.delete_rule = 'RESTRICT') OR (kcu.table_name = 'order_external_settlements' AND kcu.constraint_name = 'fk_order_external_settlement_partner' AND kcu.column_name = 'partner_company_id' AND kcu.referenced_table_name = 'partner_companies' AND kcu.referenced_column_name = 'id' AND rc.delete_rule = 'SET NULL') OR (kcu.table_name = 'order_external_settlements' AND kcu.constraint_name = 'fk_order_external_settlement_declarer' AND kcu.column_name = 'declared_by' AND kcu.referenced_table_name = 'users' AND kcu.referenced_column_name = 'id' AND rc.delete_rule = 'SET NULL'))) = 5

-- 0.16.0: configuração de marca versionada por instalação.
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`brand_configurations` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  version_no INT UNSIGNED NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
  config_json JSON NOT NULL,
  created_by CHAR(36) NULL,
  published_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  published_at DATETIME NULL,
  UNIQUE KEY uq_brand_config_version (version_no),
  KEY idx_brand_config_status (status, version_no),
  CONSTRAINT fk_brand_config_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_brand_config_published_by FOREIGN KEY (published_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '035_brand_configurations.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '035_brand_configurations.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations') = 1
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations') = 9
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND ((column_name = 'id' AND LOWER(column_type) = 'char(36)' AND is_nullable = 'NO' AND column_default IS NULL) OR (column_name = 'version_no' AND LOWER(column_type) LIKE 'int%unsigned' AND is_nullable = 'NO' AND column_default IS NULL) OR (column_name = 'status' AND LOWER(column_type) = 'varchar(16)' AND is_nullable = 'NO' AND REPLACE(REPLACE(REPLACE(UPPER(TRIM(COALESCE(column_default, ''))), CHAR(39), ''), CHAR(34), ''), CHAR(96), '') = 'DRAFT') OR (column_name = 'config_json' AND LOWER(column_type) IN ('json', 'longtext') AND is_nullable = 'NO' AND column_default IS NULL) OR (column_name IN ('created_by', 'published_by') AND LOWER(column_type) = 'char(36)' AND is_nullable = 'YES' AND (column_default IS NULL OR UPPER(TRIM(column_default)) = 'NULL')) OR (column_name = 'created_at' AND LOWER(column_type) = 'datetime' AND is_nullable = 'NO' AND REPLACE(REPLACE(REPLACE(REPLACE(UPPER(TRIM(COALESCE(column_default, ''))), CHAR(39), ''), CHAR(34), ''), CHAR(96), ''), '()', '') = 'CURRENT_TIMESTAMP') OR (column_name = 'updated_at' AND LOWER(column_type) = 'datetime' AND is_nullable = 'NO' AND REPLACE(REPLACE(REPLACE(REPLACE(UPPER(TRIM(COALESCE(column_default, ''))), CHAR(39), ''), CHAR(34), ''), CHAR(96), ''), '()', '') = 'CURRENT_TIMESTAMP' AND REPLACE(LOWER(COALESCE(extra, '')), '()', '') = 'on update current_timestamp') OR (column_name = 'published_at' AND LOWER(column_type) = 'datetime' AND is_nullable = 'YES' AND (column_default IS NULL OR UPPER(TRIM(column_default)) = 'NULL')))) = 9
  AND (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND index_name = 'PRIMARY') = 1
  AND (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND index_name = 'PRIMARY' AND non_unique = 0 AND seq_in_index = 1 AND column_name = 'id') = 1
  AND (SELECT COUNT(DISTINCT index_name) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND index_name IN ('uq_brand_config_version','idx_brand_config_status')) = 2
  AND (SELECT COUNT(*) FROM (SELECT index_name, MAX(non_unique) AS non_unique, GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') AS columns_list FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations' AND index_name IN ('uq_brand_config_version','idx_brand_config_status') GROUP BY index_name) indexes WHERE (index_name = 'uq_brand_config_version' AND non_unique = 0 AND columns_list = 'version_no') OR (index_name = 'idx_brand_config_status' AND non_unique = 1 AND columns_list = 'status,version_no')) = 2
  AND (SELECT engine FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations') = 'InnoDB'
  AND (SELECT table_collation FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'brand_configurations') = 'utf8mb4_unicode_ci'
  AND (SELECT COUNT(*) FROM information_schema.key_column_usage k JOIN information_schema.referential_constraints r ON r.constraint_schema = k.constraint_schema AND r.constraint_name = k.constraint_name AND r.table_name = k.table_name WHERE k.constraint_schema = 'u891593158_doc' AND k.table_name = 'brand_configurations' AND ((k.constraint_name = 'fk_brand_config_created_by' AND k.column_name = 'created_by' AND k.referenced_table_name = 'users' AND k.referenced_column_name = 'id' AND r.delete_rule = 'SET NULL') OR (k.constraint_name = 'fk_brand_config_published_by' AND k.column_name = 'published_by' AND k.referenced_table_name = 'users' AND k.referenced_column_name = 'id' AND r.delete_rule = 'SET NULL'))) = 2;

-- 036 já fica registrada em instalações novas: o item Mercosul não é semeado
-- e nenhum vínculo operacional é criado. Bancos existentes usam a atualização manual 036.
INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '036_remove_mercosul_plate_authorization.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '036_remove_mercosul_plate_authorization.sql')
  AND NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`billing_items` WHERE code = 'MERCOSUR_PLATE_AUTHORIZATION');

-- Migration 037: identificador curto persistente para indicações de representantes.
ALTER TABLE `u891593158_doc`.`representative_profiles`
  ADD COLUMN IF NOT EXISTS public_referral_number INT UNSIGNED NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_representative_public_referral_number
  ON `u891593158_doc`.`representative_profiles` (public_referral_number);
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`representative_referral_sequences` (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  next_number INT UNSIGNED NOT NULL DEFAULT 1001,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `u891593158_doc`.`representative_referral_sequences` (id, next_number)
VALUES (1, 1001)
ON DUPLICATE KEY UPDATE id = id;
START TRANSACTION;
UPDATE `u891593158_doc`.`representative_referral_sequences`
SET next_number = GREATEST(next_number, COALESCE((SELECT MAX(public_referral_number) + 1 FROM `u891593158_doc`.`representative_profiles`), 1001)), updated_at = UTC_TIMESTAMP()
WHERE id = 1;
SET @representative_short_referral_start = (SELECT next_number FROM `u891593158_doc`.`representative_referral_sequences` WHERE id = 1 FOR UPDATE);
DROP TEMPORARY TABLE IF EXISTS representative_referral_backfill;
CREATE TEMPORARY TABLE representative_referral_backfill (user_id CHAR(36) NOT NULL PRIMARY KEY, public_referral_number INT UNSIGNED NOT NULL UNIQUE) ENGINE=InnoDB;
INSERT INTO representative_referral_backfill (user_id, public_referral_number)
SELECT user_id, @representative_short_referral_start + ROW_NUMBER() OVER (ORDER BY created_at, user_id) - 1
FROM `u891593158_doc`.`representative_profiles` WHERE public_referral_number IS NULL;
UPDATE `u891593158_doc`.`representative_profiles` p JOIN representative_referral_backfill b ON b.user_id = p.user_id
SET p.public_referral_number = b.public_referral_number WHERE p.public_referral_number IS NULL;
UPDATE `u891593158_doc`.`representative_referral_sequences`
SET next_number = next_number + (SELECT COUNT(*) FROM representative_referral_backfill), updated_at = UTC_TIMESTAMP()
WHERE id = 1;
COMMIT;
DROP TEMPORARY TABLE IF EXISTS representative_referral_backfill;
INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '037_representative_short_referrals.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '037_representative_short_referrals.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`representative_profiles` WHERE public_referral_number IS NULL) = 0;

-- Migration 038 — notificações
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`notification_settings` (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  automatic_channels JSON NOT NULL,
  updated_by CHAR(36) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_notification_settings_user FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`notification_preferences` (
  user_id CHAR(36) NOT NULL,
  category ENUM('ACCOUNT','ORDERS','DOCUMENTS','FINANCE','REFERRALS','PROMOTIONS') NOT NULL,
  email_enabled TINYINT(1) NOT NULL,
  push_enabled TINYINT(1) NOT NULL,
  internal_enabled TINYINT(1) NOT NULL DEFAULT 1,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id, category),
  CONSTRAINT fk_notification_preferences_user FOREIGN KEY (user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`notification_subscriptions` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  endpoint_hash CHAR(64) NOT NULL,
  user_id CHAR(36) NOT NULL,
  session_id CHAR(36) NOT NULL,
  endpoint VARCHAR(2048) NOT NULL,
  p256dh VARCHAR(100) NOT NULL,
  auth_secret VARCHAR(32) NOT NULL,
  expires_at DATETIME NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_notification_push_endpoint (endpoint_hash),
  KEY idx_notification_push_user (user_id, expires_at),
  KEY idx_notification_push_session (session_id),
  CONSTRAINT fk_notification_push_user FOREIGN KEY (user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE CASCADE,
  CONSTRAINT fk_notification_push_session FOREIGN KEY (session_id) REFERENCES `u891593158_doc`.`sessions`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`notification_templates` (
  event_type VARCHAR(64) NOT NULL PRIMARY KEY,
  subject VARCHAR(180) NOT NULL,
  message VARCHAR(3000) NOT NULL,
  updated_by CHAR(36) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_notification_template_user FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`notification_campaigns` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  idempotency_key CHAR(64) NOT NULL,
  author_id CHAR(36) NULL,
  audience VARCHAR(24) NOT NULL,
  selection JSON NOT NULL,
  channels JSON NOT NULL,
  category ENUM('ACCOUNT','ORDERS','DOCUMENTS','FINANCE','REFERRALS','PROMOTIONS') NOT NULL,
  title VARCHAR(140) NOT NULL,
  message VARCHAR(1500) NOT NULL,
  destination VARCHAR(300) NOT NULL,
  test_only TINYINT(1) NOT NULL DEFAULT 0,
  cursor_user_id CHAR(36) NULL,
  expanded_at DATETIME NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_notification_campaign_request (idempotency_key),
  KEY idx_notification_campaign_history (created_at, id),
  KEY idx_notification_campaign_pending (expanded_at, created_at),
  CONSTRAINT fk_notification_campaign_author FOREIGN KEY (author_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`notification_events` (
  event_key VARCHAR(125) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_notification_events_retention (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`notifications` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  event_key VARCHAR(125) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  category ENUM('ACCOUNT','ORDERS','DOCUMENTS','FINANCE','REFERRALS','PROMOTIONS') NOT NULL,
  title VARCHAR(140) NOT NULL,
  message VARCHAR(1500) NOT NULL,
  service_name VARCHAR(180) NULL,
  display_status VARCHAR(80) NULL,
  destination VARCHAR(300) NOT NULL,
  scope_kind VARCHAR(24) NULL,
  scope_id CHAR(36) NULL,
  campaign_id CHAR(36) NULL,
  internal_visible TINYINT(1) NOT NULL DEFAULT 0,
  test_only TINYINT(1) NOT NULL DEFAULT 0,
  financial_environment ENUM('TEST','PRODUCTION') NULL,
  read_at DATETIME NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_notifications_event_user (event_key, user_id),
  KEY idx_notifications_user_history (user_id, internal_visible, created_at, id),
  KEY idx_notifications_user_unread (user_id, internal_visible, read_at),
  KEY idx_notifications_retention (created_at),
  KEY idx_notifications_campaign_history (campaign_id),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_campaign FOREIGN KEY (campaign_id) REFERENCES `u891593158_doc`.`notification_campaigns`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`notification_deliveries` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  notification_id CHAR(36) NOT NULL,
  channel ENUM('INTERNAL','EMAIL','PUSH') NOT NULL,
  device_key CHAR(36) NOT NULL DEFAULT '',
  status ENUM('QUEUED','CLAIMED','SENDING','AVAILABLE','ACCEPTED','SIMULATED','FAILED','SKIPPED','UNKNOWN') NOT NULL DEFAULT 'QUEUED',
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  next_attempt_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  lease_token CHAR(36) NULL,
  lease_until DATETIME NULL,
  error_code VARCHAR(64) NULL,
  finished_at DATETIME NULL,
  UNIQUE KEY uq_notification_delivery_target (notification_id, channel, device_key),
  KEY idx_notification_delivery_queue (status, next_attempt_at, id),
  KEY idx_notification_delivery_lease (status, lease_until),
  CONSTRAINT fk_notification_delivery_notification FOREIGN KEY (notification_id) REFERENCES `u891593158_doc`.`notifications`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`notification_attempts` (
  delivery_id CHAR(36) NOT NULL,
  attempt_no TINYINT UNSIGNED NOT NULL,
  outcome VARCHAR(24) NOT NULL,
  error_code VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (delivery_id, attempt_no),
  CONSTRAINT fk_notification_attempt_delivery FOREIGN KEY (delivery_id) REFERENCES `u891593158_doc`.`notification_deliveries`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`notification_settings` (id, started_at, automatic_channels)
SELECT 1, UTC_TIMESTAMP(3), JSON_OBJECT()
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`notification_settings` WHERE id = 1);

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '038_notifications.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '038_notifications.sql')
AND NOT EXISTS (
SELECT e.table_name FROM (
SELECT 'notification_settings' AS table_name
UNION ALL
SELECT 'notification_preferences'
UNION ALL
SELECT 'notification_subscriptions'
UNION ALL
SELECT 'notification_templates'
UNION ALL
SELECT 'notification_campaigns'
UNION ALL
SELECT 'notification_events'
UNION ALL
SELECT 'notifications'
UNION ALL
SELECT 'notification_deliveries'
UNION ALL
SELECT 'notification_attempts'
) e LEFT JOIN information_schema.tables t
  ON t.table_schema = 'u891593158_doc' AND t.table_name=e.table_name
  WHERE t.table_name IS NULL OR t.engine<>'InnoDB' OR t.table_collation<>'utf8mb4_unicode_ci'
)
AND NOT EXISTS (
SELECT e.table_name,e.column_name FROM (
SELECT 'notification_settings' AS table_name, 'id' AS column_name, 'tinyint unsigned' AS type, 'NO' AS nullable, '' AS expected_default, '0' AS has_default, '0' AS auto_update, '0' AS ascii_binary
UNION ALL
SELECT 'notification_settings', 'started_at', 'datetime(3)', 'NO', 'current_timestamp(3)', '1', '0', '0'
UNION ALL
SELECT 'notification_settings', 'automatic_channels', 'json', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_settings', 'updated_by', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_settings', 'updated_at', 'datetime', 'NO', 'current_timestamp', '1', '1', '0'
UNION ALL
SELECT 'notification_preferences', 'user_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'category', 'enum(''account'',''orders'',''documents'',''finance'',''referrals'',''promotions'')', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'email_enabled', 'tinyint(1)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'push_enabled', 'tinyint(1)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'internal_enabled', 'tinyint(1)', 'NO', '1', '1', '0', '0'
UNION ALL
SELECT 'notification_preferences', 'updated_at', 'datetime(3)', 'NO', 'current_timestamp(3)', '1', '1', '0'
UNION ALL
SELECT 'notification_subscriptions', 'id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'endpoint_hash', 'char(64)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'user_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'session_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'endpoint', 'varchar(2048)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'p256dh', 'varchar(100)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'auth_secret', 'varchar(32)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'expires_at', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_subscriptions', 'updated_at', 'datetime', 'NO', 'current_timestamp', '1', '1', '0'
UNION ALL
SELECT 'notification_templates', 'event_type', 'varchar(64)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_templates', 'subject', 'varchar(180)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_templates', 'message', 'varchar(3000)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_templates', 'updated_by', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_templates', 'updated_at', 'datetime', 'NO', 'current_timestamp', '1', '1', '0'
UNION ALL
SELECT 'notification_campaigns', 'id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'idempotency_key', 'char(64)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'author_id', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'audience', 'varchar(24)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'selection', 'json', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'channels', 'json', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'category', 'enum(''account'',''orders'',''documents'',''finance'',''referrals'',''promotions'')', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'title', 'varchar(140)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'message', 'varchar(1500)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'destination', 'varchar(300)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'test_only', 'tinyint(1)', 'NO', '0', '1', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'cursor_user_id', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'expanded_at', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_campaigns', 'created_at', 'datetime(3)', 'NO', 'current_timestamp(3)', '1', '0', '0'
UNION ALL
SELECT 'notification_events', 'event_key', 'varchar(125)', 'NO', '', '0', '0', '1'
UNION ALL
SELECT 'notification_events', 'created_at', 'datetime', 'NO', 'current_timestamp', '1', '0', '0'
UNION ALL
SELECT 'notifications', 'id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'user_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'event_key', 'varchar(125)', 'NO', '', '0', '0', '1'
UNION ALL
SELECT 'notifications', 'event_type', 'varchar(64)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'category', 'enum(''account'',''orders'',''documents'',''finance'',''referrals'',''promotions'')', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'title', 'varchar(140)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'message', 'varchar(1500)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'service_name', 'varchar(180)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'display_status', 'varchar(80)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'destination', 'varchar(300)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'scope_kind', 'varchar(24)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'scope_id', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'campaign_id', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'internal_visible', 'tinyint(1)', 'NO', '0', '1', '0', '0'
UNION ALL
SELECT 'notifications', 'test_only', 'tinyint(1)', 'NO', '0', '1', '0', '0'
UNION ALL
SELECT 'notifications', 'financial_environment', 'enum(''test'',''production'')', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'read_at', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notifications', 'created_at', 'datetime(3)', 'NO', 'current_timestamp(3)', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'notification_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'channel', 'enum(''internal'',''email'',''push'')', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'device_key', 'char(36)', 'NO', '', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'status', 'enum(''queued'',''claimed'',''sending'',''available'',''accepted'',''simulated'',''failed'',''skipped'',''unknown'')', 'NO', 'queued', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'attempts', 'tinyint unsigned', 'NO', '0', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'next_attempt_at', 'datetime', 'NO', 'current_timestamp', '1', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'lease_token', 'char(36)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'lease_until', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'error_code', 'varchar(64)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_deliveries', 'finished_at', 'datetime', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'delivery_id', 'char(36)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'attempt_no', 'tinyint unsigned', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'outcome', 'varchar(24)', 'NO', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'error_code', 'varchar(64)', 'YES', '', '0', '0', '0'
UNION ALL
SELECT 'notification_attempts', 'created_at', 'datetime', 'NO', 'current_timestamp', '1', '0', '0'
) e LEFT JOIN information_schema.columns c
  ON c.table_schema = 'u891593158_doc' AND c.table_name=e.table_name AND c.column_name=e.column_name
  WHERE c.column_name IS NULL OR c.is_nullable<>e.nullable
    OR NOT (REPLACE(REPLACE(REPLACE(LOWER(c.column_type),'tinyint(3)','tinyint'),'tinyint(4)','tinyint'),'tinyint(1)','tinyint')=REPLACE(e.type,'tinyint(1)','tinyint') OR (e.type='json' AND c.data_type IN ('json','longtext')))
    OR (e.has_default='1' AND LOWER(REPLACE(REPLACE(TRIM(BOTH CHAR(39) FROM COALESCE(c.column_default,'')),'()',''),'(3)',''))<>REPLACE(REPLACE(e.expected_default,'()',''),'(3)',''))
    OR (e.has_default='0' AND c.column_default IS NOT NULL AND UPPER(c.column_default)<>'NULL')
    OR (e.auto_update='1' AND LOWER(c.extra) NOT LIKE '%on update current_timestamp%')
    OR (e.ascii_binary='1' AND c.collation_name<>'ascii_bin')
)
AND NOT EXISTS (
SELECT e.table_name,e.index_name FROM (
SELECT 'notification_settings' AS table_name, 'PRIMARY' AS index_name, 'id' AS columns_in_index, '0' AS non_unique
UNION ALL
SELECT 'notification_preferences', 'PRIMARY', 'user_id,category', '0'
UNION ALL
SELECT 'notification_subscriptions', 'PRIMARY', 'id', '0'
UNION ALL
SELECT 'notification_subscriptions', 'uq_notification_push_endpoint', 'endpoint_hash', '0'
UNION ALL
SELECT 'notification_subscriptions', 'idx_notification_push_user', 'user_id,expires_at', '1'
UNION ALL
SELECT 'notification_subscriptions', 'idx_notification_push_session', 'session_id', '1'
UNION ALL
SELECT 'notification_templates', 'PRIMARY', 'event_type', '0'
UNION ALL
SELECT 'notification_campaigns', 'PRIMARY', 'id', '0'
UNION ALL
SELECT 'notification_campaigns', 'uq_notification_campaign_request', 'idempotency_key', '0'
UNION ALL
SELECT 'notification_campaigns', 'idx_notification_campaign_history', 'created_at,id', '1'
UNION ALL
SELECT 'notification_campaigns', 'idx_notification_campaign_pending', 'expanded_at,created_at', '1'
UNION ALL
SELECT 'notification_events', 'PRIMARY', 'event_key', '0'
UNION ALL
SELECT 'notification_events', 'idx_notification_events_retention', 'created_at', '1'
UNION ALL
SELECT 'notifications', 'PRIMARY', 'id', '0'
UNION ALL
SELECT 'notifications', 'uq_notifications_event_user', 'event_key,user_id', '0'
UNION ALL
SELECT 'notifications', 'idx_notifications_user_history', 'user_id,internal_visible,created_at,id', '1'
UNION ALL
SELECT 'notifications', 'idx_notifications_user_unread', 'user_id,internal_visible,read_at', '1'
UNION ALL
SELECT 'notifications', 'idx_notifications_retention', 'created_at', '1'
UNION ALL
SELECT 'notifications', 'idx_notifications_campaign_history', 'campaign_id', '1'
UNION ALL
SELECT 'notification_deliveries', 'PRIMARY', 'id', '0'
UNION ALL
SELECT 'notification_deliveries', 'uq_notification_delivery_target', 'notification_id,channel,device_key', '0'
UNION ALL
SELECT 'notification_deliveries', 'idx_notification_delivery_queue', 'status,next_attempt_at,id', '1'
UNION ALL
SELECT 'notification_deliveries', 'idx_notification_delivery_lease', 'status,lease_until', '1'
UNION ALL
SELECT 'notification_attempts', 'PRIMARY', 'delivery_id,attempt_no', '0'
) e LEFT JOIN
  (SELECT table_name,index_name,non_unique,GROUP_CONCAT(column_name ORDER BY seq_in_index SEPARATOR ',') AS columns_in_index
   FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name IN ('notification_settings','notification_preferences','notification_subscriptions','notification_templates','notification_campaigns','notification_events','notifications','notification_deliveries','notification_attempts')
   GROUP BY table_name,index_name,non_unique) i
  ON i.table_name=e.table_name AND i.index_name=e.index_name
  WHERE i.index_name IS NULL OR i.non_unique<>e.non_unique OR i.columns_in_index<>e.columns_in_index
)
AND NOT EXISTS (
SELECT e.table_name,e.constraint_name FROM (
SELECT 'notification_settings' AS table_name, 'fk_notification_settings_user' AS constraint_name, 'updated_by' AS column_name, 'users' AS referenced_table_name, 'id' AS referenced_column_name, 'SET NULL' AS delete_rule
UNION ALL
SELECT 'notification_preferences', 'fk_notification_preferences_user', 'user_id', 'users', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_subscriptions', 'fk_notification_push_user', 'user_id', 'users', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_subscriptions', 'fk_notification_push_session', 'session_id', 'sessions', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_templates', 'fk_notification_template_user', 'updated_by', 'users', 'id', 'SET NULL'
UNION ALL
SELECT 'notification_campaigns', 'fk_notification_campaign_author', 'author_id', 'users', 'id', 'SET NULL'
UNION ALL
SELECT 'notifications', 'fk_notifications_user', 'user_id', 'users', 'id', 'CASCADE'
UNION ALL
SELECT 'notifications', 'fk_notifications_campaign', 'campaign_id', 'notification_campaigns', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_deliveries', 'fk_notification_delivery_notification', 'notification_id', 'notifications', 'id', 'CASCADE'
UNION ALL
SELECT 'notification_attempts', 'fk_notification_attempt_delivery', 'delivery_id', 'notification_deliveries', 'id', 'CASCADE'
) e LEFT JOIN information_schema.key_column_usage k
  ON k.table_schema = 'u891593158_doc' AND k.table_name=e.table_name AND k.constraint_name=e.constraint_name AND k.ordinal_position=1
  LEFT JOIN information_schema.referential_constraints r
  ON r.constraint_schema=DATABASE() AND r.table_name=k.table_name AND r.constraint_name=k.constraint_name
  WHERE k.column_name IS NULL OR k.column_name<>e.column_name OR k.referenced_table_schema<>DATABASE()
    OR k.referenced_table_name<>e.referenced_table_name OR k.referenced_column_name<>e.referenced_column_name OR r.delete_rule<>e.delete_rule
    OR (SELECT COUNT(*) FROM information_schema.key_column_usage x WHERE x.table_schema = 'u891593158_doc' AND x.table_name=e.table_name AND x.constraint_name=e.constraint_name)<>1
)
AND (SELECT COUNT(*) FROM `u891593158_doc`.`notification_settings` WHERE id=1 AND started_at IS NOT NULL AND JSON_VALID(automatic_channels))=1;


-- Migration 039 — indicação direta de clientes
-- Migration 039 — atribuição direta de clientes a representantes.
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`representative_client_referrals` (
  id CHAR(36) NOT NULL PRIMARY KEY,
  representative_user_id CHAR(36) NOT NULL,
  client_user_id CHAR(36) NULL,
  visitor_hash CHAR(64) NULL,
  referral_code VARCHAR(32) NOT NULL,
  source VARCHAR(32) NOT NULL DEFAULT 'DIRECT_LINK',
  first_indication_at DATETIME NOT NULL,
  last_indication_at DATETIME NOT NULL,
  protected_until DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_rep_direct_client (client_user_id),
  UNIQUE KEY uq_rep_direct_visitor (visitor_hash),
  KEY idx_rep_direct_representative (representative_user_id, last_indication_at),
  KEY idx_rep_direct_code (referral_code),
  CONSTRAINT fk_rep_direct_representative FOREIGN KEY (representative_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE RESTRICT,
  CONSTRAINT fk_rep_direct_client FOREIGN KEY (client_user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '039_representative_direct_referrals.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '039_representative_direct_referrals.sql');


-- Migration 040 — mídias de divulgação
-- Migration 040 — catálogo privado de mídias de divulgação.
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`marketing_media` (
  id CHAR(36) NOT NULL PRIMARY KEY, title VARCHAR(180) NOT NULL, description VARCHAR(1000) NOT NULL DEFAULT '', category VARCHAR(80) NOT NULL DEFAULT 'GERAL', format VARCHAR(40) NOT NULL DEFAULT 'ARTE',
  audience ENUM('PARTNERS','REPRESENTATIVES','BOTH') NOT NULL DEFAULT 'BOTH', include_qr TINYINT(1) NOT NULL DEFAULT 0, qr_destination ENUM('GENERAL','CLIENT','PARTNER') NOT NULL DEFAULT 'GENERAL',
  original_path VARCHAR(500) NOT NULL, thumbnail_path VARCHAR(500) NOT NULL, mime_type VARCHAR(40) NOT NULL, width INT UNSIGNED NOT NULL, height INT UNSIGNED NOT NULL, qr_code JSON NULL,
  status ENUM('DRAFT','PUBLISHED','INACTIVE') NOT NULL DEFAULT 'DRAFT', sort_order INT UNSIGNED NOT NULL DEFAULT 0, created_by CHAR(36) NULL, published_by CHAR(36) NULL, published_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_marketing_media_listing (status, audience, sort_order, created_at),
  CONSTRAINT fk_marketing_media_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_marketing_media_published_by FOREIGN KEY (published_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '040_marketing_media.sql' WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '040_marketing_media.sql')
  AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name = 'marketing_media' AND engine = 'InnoDB' AND table_collation = 'utf8mb4_unicode_ci');


-- Migration 041 — autenticação Google
-- Existing password hashes and unique CPF/email indexes remain in place.
ALTER TABLE `u891593158_doc`.`users` MODIFY COLUMN password_hash VARCHAR(255) NULL;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`google_identities` (
  user_id CHAR(36) NOT NULL PRIMARY KEY,
  google_sub VARBINARY(255) NOT NULL,
  linked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_google_sub (google_sub),
  CONSTRAINT fk_google_user FOREIGN KEY (user_id) REFERENCES `u891593158_doc`.`users`(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`google_auth_challenges` (
  challenge_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  expires_at DATETIME NOT NULL,
  KEY idx_google_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '041_google_auth.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name='041_google_auth.sql')
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name='users'
    AND ((column_name='password_hash' AND column_type='varchar(255)') OR (column_name='cpf' AND column_type='varchar(14)') OR (column_name='whatsapp' AND column_type='varchar(30)'))
    AND is_nullable='YES')=3
  AND (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name='users' AND index_name='uq_users_cpf')=1
  AND EXISTS (SELECT 1 FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name='users' AND index_name='uq_users_cpf' AND column_name='cpf' AND non_unique=0 AND sub_part IS NULL)
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('google_identities','google_auth_challenges') AND engine='InnoDB' AND table_collation='utf8mb4_unicode_ci')=2
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name IN ('google_identities','google_auth_challenges'))=5
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND is_nullable='NO'
    AND ((table_name='google_identities' AND ((column_name='user_id' AND column_type='char(36)' AND collation_name='utf8mb4_unicode_ci')
      OR (column_name='google_sub' AND column_type='varbinary(255)')
      OR (column_name='linked_at' AND column_type='datetime' AND LOWER(column_default) IN ('current_timestamp','current_timestamp()'))))
    OR (table_name='google_auth_challenges' AND ((column_name='challenge_hash' AND column_type='char(64)' AND collation_name='ascii_bin')
      OR (column_name='expires_at' AND column_type='datetime')))))=5
  AND (SELECT COUNT(*) FROM (
    SELECT table_name,index_name,non_unique,GROUP_CONCAT(column_name ORDER BY seq_in_index) AS cols
    FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name IN ('google_identities','google_auth_challenges')
    GROUP BY table_name,index_name,non_unique HAVING COUNT(sub_part)=0
  ) indexes_041 WHERE
    (table_name='google_identities' AND non_unique=0 AND ((index_name='PRIMARY' AND cols='user_id') OR (index_name='uq_google_sub' AND cols='google_sub')))
    OR (table_name='google_auth_challenges' AND ((index_name='PRIMARY' AND cols='challenge_hash' AND non_unique=0) OR (index_name='idx_google_expiry' AND cols='expires_at' AND non_unique=1))))=4
  AND EXISTS (SELECT 1 FROM information_schema.key_column_usage k JOIN information_schema.referential_constraints r
    ON r.constraint_schema=k.constraint_schema AND r.constraint_name=k.constraint_name AND r.table_name=k.table_name
    WHERE k.table_schema = 'u891593158_doc' AND k.table_name='google_identities' AND k.column_name='user_id' AND k.referenced_table_schema = 'u891593158_doc'
    AND k.referenced_table_name='users' AND k.referenced_column_name='id' AND r.delete_rule='CASCADE');


-- Migration 042 — guia veicular
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`knowledge_versions` (
  entry_id VARCHAR(96) NOT NULL,
  revision INT UNSIGNED NOT NULL,
  operation VARCHAR(16) NOT NULL,
  body LONGTEXT NOT NULL,
  editor_id CHAR(36) NOT NULL,
  recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  views BIGINT UNSIGNED NOT NULL DEFAULT 0,
  clicks BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (entry_id, revision),
  KEY idx_knowledge_public (operation, entry_id, revision)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '042_knowledge.sql' WHERE (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name='knowledge_versions' AND engine='InnoDB' AND table_collation='utf8mb4_unicode_ci')=1
AND (SELECT GROUP_CONCAT(CONCAT(column_name,':',data_type,':',is_nullable) ORDER BY ordinal_position) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name='knowledge_versions')='entry_id:varchar:NO,revision:int:NO,operation:varchar:NO,body:longtext:NO,editor_id:char:NO,recorded_at:datetime:NO,views:bigint:NO,clicks:bigint:NO'
AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name='knowledge_versions' AND index_name='PRIMARY' AND non_unique=0)='entry_id,revision'
AND (SELECT GROUP_CONCAT(column_name ORDER BY seq_in_index) FROM information_schema.statistics WHERE table_schema = 'u891593158_doc' AND table_name='knowledge_versions' AND index_name='idx_knowledge_public')='operation,entry_id,revision'
AND NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name='042_knowledge.sql');


-- Migration 043 — transferência de veículo
-- Migration 043: transferência de veículo e comunicação de venda.
-- Apenas dados declarativos; não altera pedidos, pagamentos ou snapshots históricos.

INSERT INTO `u891593158_doc`.`services` (id, code, name, slug, short_description, detailed_description, category, service_type, availability_mode, is_active, available_to_client, available_to_partner, display_order, general_guidance)
VALUES ('43000000-0000-4000-8000-000000000001', 'VEHICLE_TRANSFER', 'Transferência de veículo', 'transferencia-de-veiculo', 'Comunicação de venda e orientação inicial para transferência digital em São Paulo.', 'O honorário inicial corresponde à comunicação de venda. Taxas públicas, débitos, vistorias e demais etapas da transferência completa são tratados separadamente, mediante orçamento e aceite.', 'Documentação veicular', 'MAIN', 'CONFIGURED', 1, 1, 1, 70, 'Disponibilidade inicial para veículos registrados em São Paulo; não representa promessa de conclusão ou aprovação oficial.')
ON DUPLICATE KEY UPDATE name = VALUES(name), slug = VALUES(slug), short_description = VALUES(short_description), detailed_description = VALUES(detailed_description), category = VALUES(category), service_type = VALUES(service_type), availability_mode = VALUES(availability_mode), is_active = VALUES(is_active), available_to_client = VALUES(available_to_client), available_to_partner = VALUES(available_to_partner), display_order = VALUES(display_order), general_guidance = VALUES(general_guidance), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`service_ufs` (service_id, uf, is_available)
SELECT s.id, 'SP', 1 FROM `u891593158_doc`.`services` s WHERE s.code = 'VEHICLE_TRANSFER'
ON DUPLICATE KEY UPDATE is_available = VALUES(is_available);

INSERT INTO `u891593158_doc`.`service_versions` (id, service_id, version_number, status, change_summary, published_at)
SELECT '43000000-0000-4000-8000-000000000002', s.id, 1, 'PUBLISHED', 'Serviço inicial de comunicação de venda e orientação para transferência digital em SP.', CURRENT_TIMESTAMP
FROM `u891593158_doc`.`services` s WHERE s.code = 'VEHICLE_TRANSFER'
ON DUPLICATE KEY UPDATE status = VALUES(status), change_summary = VALUES(change_summary), published_at = COALESCE(`u891593158_doc`.`service_versions`.published_at, VALUES(published_at)), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`service_form_sections` (id, service_version_id, stable_key, label, description, display_order)
VALUES
('43000000-0000-4000-8000-000000000010', '43000000-0000-4000-8000-000000000002', 'transfer', 'Comunicação de venda', 'Informe a posição na operação e os dados necessários para a análise inicial.', 10),
('43000000-0000-4000-8000-000000000011', '43000000-0000-4000-8000-000000000002', 'vehicle', 'Dados do veículo', 'A disponibilidade inicial é para veículos registrados em São Paulo.', 20)
ON DUPLICATE KEY UPDATE label = VALUES(label), description = VALUES(description), display_order = VALUES(display_order), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`service_form_fields` (id, service_version_id, section_id, field_key, label, description, field_type, is_required, display_order, visibility_condition, required_condition, data_origin)
VALUES
('43000000-0000-4000-8000-000000000020', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000010', 'transfer.person_role', 'Você é comprador ou vendedor?', 'A comunicação de venda será analisada conforme a posição informada.', 'SINGLE_SELECT', 1, 10, NULL, NULL, 'MANUAL'),
('43000000-0000-4000-8000-000000000021', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000010', 'transfer.govbr_level', 'Você possui acesso à conta Gov.br nível prata ou ouro?', 'Acesse o canal oficial com sua própria conta. Nunca informe senha ou código de autenticação.', 'SINGLE_SELECT', 1, 20, NULL, NULL, 'MANUAL'),
('43000000-0000-4000-8000-000000000022', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000011', 'vehicle_target.plate', 'Placa do veículo', 'Aceitamos placa antiga ou padrão Mercosul.', 'VEHICLE_PLATE', 1, 30, NULL, NULL, 'MANUAL'),
('43000000-0000-4000-8000-000000000023', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000011', 'vehicle_target.renavam', 'RENAVAM', 'Informe o número conforme o documento do veículo.', 'TEXT', 1, 40, NULL, NULL, 'MANUAL'),
('43000000-0000-4000-8000-000000000024', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000011', 'transfer.vehicle_uf', 'UF de registro do veículo', 'Disponibilidade inicial somente para São Paulo.', 'SINGLE_SELECT', 1, 50, NULL, NULL, 'MANUAL'),
('43000000-0000-4000-8000-000000000025', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000011', 'transfer.document_type', 'Tipo de documento de venda', 'Selecione o documento disponível para a operação.', 'SINGLE_SELECT', 1, 60, NULL, NULL, 'MANUAL'),
('43000000-0000-4000-8000-000000000026', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000010', 'transfer.debt_consultation', 'Desejo consultar os débitos do veículo', 'A consulta é manual e não gera cobrança automática. Eventual etapa complementar dependerá de orçamento e aceite.', 'CHECKBOX', 0, 70, NULL, NULL, 'MANUAL')
ON DUPLICATE KEY UPDATE label = VALUES(label), description = VALUES(description), field_type = VALUES(field_type), is_required = VALUES(is_required), display_order = VALUES(display_order), visibility_condition = VALUES(visibility_condition), required_condition = VALUES(required_condition), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`service_field_options` (id, field_id, option_value, option_label, display_order)
VALUES
('43000000-0000-4000-8000-000000000030', '43000000-0000-4000-8000-000000000020', 'BUYER', 'Comprador', 10),
('43000000-0000-4000-8000-000000000031', '43000000-0000-4000-8000-000000000020', 'SELLER', 'Vendedor', 20),
('43000000-0000-4000-8000-000000000032', '43000000-0000-4000-8000-000000000021', 'SILVER_OR_GOLD', 'Sim', 10),
('43000000-0000-4000-8000-000000000033', '43000000-0000-4000-8000-000000000021', 'NO', 'Não', 20),
('43000000-0000-4000-8000-000000000034', '43000000-0000-4000-8000-000000000021', 'UNKNOWN', 'Não sei', 30),
('43000000-0000-4000-8000-000000000035', '43000000-0000-4000-8000-000000000024', 'SP', 'São Paulo', 10),
('43000000-0000-4000-8000-000000000036', '43000000-0000-4000-8000-000000000025', 'ATPV_E_DIGITAL', 'ATPV-e digital', 10),
('43000000-0000-4000-8000-000000000037', '43000000-0000-4000-8000-000000000025', 'CRV_PAPER', 'Recibo/CRV em papel', 20),
('43000000-0000-4000-8000-000000000038', '43000000-0000-4000-8000-000000000025', 'UNKNOWN', 'Ainda não sei', 30)
ON DUPLICATE KEY UPDATE option_label = VALUES(option_label), display_order = VALUES(display_order);

INSERT INTO `u891593158_doc`.`billing_items` (id, code, name, description, financial_category, default_amount_cents, status, charge_nature, amount_status, payment_mode, is_public_fee)
VALUES ('43000000-0000-4000-8000-000000000040', 'VEHICLE_TRANSFER_SERVICE_FEE', 'Honorário — comunicação de venda', 'Honorário inicial pela comunicação de venda; não corresponde à transferência completa.', 'HONORARY', 7000, 'PUBLISHED', 'HONORARY', 'FIXED', 'DOC_MOTOR', 0)
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), financial_category = VALUES(financial_category), default_amount_cents = VALUES(default_amount_cents), status = VALUES(status), charge_nature = VALUES(charge_nature), amount_status = VALUES(amount_status), payment_mode = VALUES(payment_mode), is_public_fee = VALUES(is_public_fee), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`service_billing_items` (id, service_version_id, billing_item_id, billing_mode, quantity, amount_override_cents, visible_to_partner, visible_to_client, include_in_total, display_order)
VALUES ('43000000-0000-4000-0000-000000000041', '43000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000040', 'REQUIRED', 1, NULL, 1, 1, 1, 10)
ON DUPLICATE KEY UPDATE billing_mode = VALUES(billing_mode), quantity = VALUES(quantity), amount_override_cents = VALUES(amount_override_cents), visible_to_partner = VALUES(visible_to_partner), visible_to_client = VALUES(visible_to_client), include_in_total = VALUES(include_in_total), display_order = VALUES(display_order), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`technical_rules` (id, service_id, service_version_id, name, description, conditions, technical_limits, expected_result, reference_text, status, priority, version)
VALUES
('43000000-0000-4000-8000-000000000050', '43000000-0000-4000-8000-000000000001', '43000000-0000-4000-8000-000000000002', 'Veículo fora do escopo inicial', 'A disponibilidade inicial é exclusiva para veículos registrados em São Paulo.', '{"field":"transfer.vehicle_uf","operator":"NOT_EQUALS","value":"SP"}', '{}', 'OUT_OF_CRITERIA', 'Procedimento oficial do Detran-SP; confirmar o caso concreto.', 'PUBLISHED', 10, 1),
('43000000-0000-4000-8000-000000000051', '43000000-0000-4000-8000-000000000001', '43000000-0000-4000-8000-000000000002', 'Acesso Gov.br não disponível', 'O fluxo exige acesso a conta Gov.br prata ou ouro.', '{"any":[{"field":"transfer.govbr_level","operator":"EQUALS","value":"NO"},{"field":"transfer.govbr_level","operator":"EQUALS","value":"UNKNOWN"}]}', '{}', 'OUT_OF_CRITERIA', 'Não compartilhe senha ou código de autenticação.', 'PUBLISHED', 20, 1),
('43000000-0000-4000-8000-000000000052', '43000000-0000-4000-8000-000000000001', '43000000-0000-4000-8000-000000000002', 'Comunicação de venda elegível para análise inicial', 'Dados mínimos compatíveis com o escopo inicial do serviço.', '{"all":[{"field":"transfer.vehicle_uf","operator":"EQUALS","value":"SP"},{"field":"transfer.govbr_level","operator":"EQUALS","value":"SILVER_OR_GOLD"}]}', '{}', 'VIABLE', 'O resultado é orientativo e não representa aprovação oficial.', 'PUBLISHED', 100, 1)
ON DUPLICATE KEY UPDATE description = VALUES(description), conditions = VALUES(conditions), expected_result = VALUES(expected_result), reference_text = VALUES(reference_text), status = VALUES(status), priority = VALUES(priority), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`service_documents` (id, service_version_id, document_code, name, description, requirement_type, condition_expression, display_order)
VALUES
('43000000-0000-4000-8000-000000000060', '43000000-0000-4000-8000-000000000002', 'SALE_DOCUMENT', 'ATPV-e ou recibo de compra e venda', 'Documento de venda correspondente ao procedimento aplicável.', 'REQUIRED', NULL, 10),
('43000000-0000-4000-8000-000000000061', '43000000-0000-4000-8000-000000000002', 'VEHICLE_REGISTRATION', 'CRLV — documento do veículo', 'Documento atual do veículo.', 'REQUIRED', NULL, 20),
('43000000-0000-4000-8000-000000000062', '43000000-0000-4000-8000-000000000002', 'OWNER_IDENTIFICATION', 'Documento de identificação', 'Identificação da parte correspondente ao documento de venda.', 'REQUIRED', NULL, 30),
('43000000-0000-4000-8000-000000000063', '43000000-0000-4000-8000-000000000002', 'POWER_OF_ATTORNEY', 'Procuração eletrônica', 'Será disponibilizada após o pagamento e deverá ser verificada pela equipe.', 'REQUIRED', NULL, 40),
('43000000-0000-4000-8000-000000000064', '43000000-0000-4000-8000-000000000002', 'DEBT_RESULT', 'Resultado da consulta de débitos', 'Documento ou registro operacional quando a consulta manual for solicitada.', 'OPTIONAL', '{"field":"transfer.debt_consultation","operator":"TRUE"}', 50),
('43000000-0000-4000-8000-000000000065', '43000000-0000-4000-8000-000000000002', 'SALE_PROOF', 'Comprovante da comunicação de venda', 'Comprovante final registrado pela equipe.', 'OPTIONAL', NULL, 60)
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), requirement_type = VALUES(requirement_type), condition_expression = VALUES(condition_expression), display_order = VALUES(display_order), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`service_messages` (id, service_version_id, message_key, severity, content, condition_expression, display_order)
VALUES
('43000000-0000-4000-8000-000000000070', '43000000-0000-4000-8000-000000000002', 'COMMUNICATION_OF_SALE_SCOPE', 'INFO', 'O honorário inicial corresponde à comunicação de venda e não à transferência completa do veículo.', NULL, 10),
('43000000-0000-4000-8000-000000000071', '43000000-0000-4000-8000-000000000002', 'EXTERNAL_COSTS_NOTE', 'INFO', 'Taxas públicas, débitos, vistorias e demais etapas não estão incluídos neste honorário inicial e serão tratados separadamente, mediante orçamento e aceite.', NULL, 20),
('43000000-0000-4000-8000-000000000072', '43000000-0000-4000-8000-000000000002', 'GOVBR_GUIDANCE', 'WARNING', 'Para este fluxo, é necessário acesso a uma conta Gov.br nível prata ou ouro. Nunca compartilhe sua senha ou código de autenticação.', '{"any":[{"field":"transfer.govbr_level","operator":"EQUALS","value":"NO"},{"field":"transfer.govbr_level","operator":"EQUALS","value":"UNKNOWN"}]}', 30),
('43000000-0000-4000-8000-000000000073', '43000000-0000-4000-8000-000000000002', 'DEBT_CONSULTATION_NOTE', 'INFO', 'A consulta de débitos solicitada será manual. O resultado e qualquer etapa complementar serão informados para aceite; nenhuma cobrança adicional é automática.', '{"field":"transfer.debt_consultation","operator":"TRUE"}', 40)
ON DUPLICATE KEY UPDATE severity = VALUES(severity), content = VALUES(content), condition_expression = VALUES(condition_expression), display_order = VALUES(display_order), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`operational_workflow_steps` (id, service_code, step_code, name, description, sequence_no, condition_json, required_document_codes_json, responsible_role)
VALUES
('43000000-0000-4000-8000-000000000080', 'VEHICLE_TRANSFER', 'DOCUMENT_REVIEW', 'Analisar documentos da comunicação de venda', 'Conferir o documento de venda, o CRLV e a identificação.', 1, '{}', '["SALE_DOCUMENT","VEHICLE_REGISTRATION","OWNER_IDENTIFICATION"]', 'ADMINISTRATOR'),
('43000000-0000-4000-8000-000000000081', 'VEHICLE_TRANSFER', 'DEBT_REVIEW', 'Consultar débitos do veículo', 'Registrar a consulta manual e eventual orçamento complementar.', 2, '{"field":"transfer.debt_consultation","operator":"TRUE"}', '["DEBT_RESULT"]', 'ADMINISTRATOR'),
('43000000-0000-4000-8000-000000000082', 'VEHICLE_TRANSFER', 'AUTHORIZATION', 'Aguardar procuração eletrônica', 'Liberar a procuração somente após a confirmação real do pagamento e verificar o comprovante recebido.', 3, '{}', '["POWER_OF_ATTORNEY"]', 'ADMINISTRATOR'),
('43000000-0000-4000-8000-000000000083', 'VEHICLE_TRANSFER', 'TECHNICAL_REVIEW', 'Analisar elegibilidade e documentos', 'Conferir o procedimento oficial aplicável antes de iniciar a comunicação de venda.', 4, '{}', '[]', 'ADMINISTRATOR'),
('43000000-0000-4000-8000-000000000084', 'VEHICLE_TRANSFER', 'COMPLETION', 'Confirmar comunicação de venda', 'Registrar o comprovante final. Esta etapa não representa a conclusão da transferência completa.', 5, '{}', '["SALE_PROOF"]', 'ADMINISTRATOR')
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), sequence_no = VALUES(sequence_no), condition_json = VALUES(condition_json), required_document_codes_json = VALUES(required_document_codes_json), responsible_role = VALUES(responsible_role), updated_at = CURRENT_TIMESTAMP;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '043_vehicle_transfer.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '043_vehicle_transfer.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`services` WHERE code = 'VEHICLE_TRANSFER' AND is_active = 1 AND available_to_client = 1 AND available_to_partner = 1) = 1
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_versions` WHERE id = '43000000-0000-4000-8000-000000000002' AND service_id = '43000000-0000-4000-8000-000000000001' AND version_number = 1 AND status = 'PUBLISHED') = 1
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_ufs` WHERE service_id = '43000000-0000-4000-8000-000000000001' AND uf = 'SP' AND is_available = 1) = 1
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_form_fields` WHERE service_version_id = '43000000-0000-4000-8000-000000000002' AND field_key IN ('transfer.person_role','transfer.govbr_level','vehicle_target.plate','vehicle_target.renavam','transfer.vehicle_uf','transfer.document_type','transfer.debt_consultation')) = 7
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_field_options` WHERE field_id IN ('43000000-0000-4000-8000-000000000020','43000000-0000-4000-8000-000000000021','43000000-0000-4000-8000-000000000024','43000000-0000-4000-8000-000000000025')) = 9
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_billing_items` sbi JOIN `u891593158_doc`.`billing_items` bi ON bi.id = sbi.billing_item_id WHERE sbi.service_version_id = '43000000-0000-4000-8000-000000000002' AND bi.code = 'VEHICLE_TRANSFER_SERVICE_FEE' AND bi.default_amount_cents = 7000 AND sbi.include_in_total = 1) = 1
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`technical_rules` WHERE service_version_id = '43000000-0000-4000-8000-000000000002' AND id IN ('43000000-0000-4000-8000-000000000050','43000000-0000-4000-8000-000000000051','43000000-0000-4000-8000-000000000052') AND status = 'PUBLISHED') = 3
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_documents` WHERE service_version_id = '43000000-0000-4000-8000-000000000002' AND document_code IN ('SALE_DOCUMENT','VEHICLE_REGISTRATION','OWNER_IDENTIFICATION','POWER_OF_ATTORNEY')) = 4
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`operational_workflow_steps` WHERE service_code = 'VEHICLE_TRANSFER' AND id LIKE '43000000-%' AND is_active = 1) = 5;


-- Migration 044 — procuração eletrônica da transferência
-- Migration 044: configuração persistente do tutorial de procuração eletrônica da transferência.
-- Não substitui o sistema de procurações dos demais serviços.
CREATE TABLE IF NOT EXISTS `u891593158_doc`.`vehicle_transfer_settings` (
  id CHAR(36) NOT NULL,
  service_code VARCHAR(80) NOT NULL,
  procurator_id CHAR(36) NULL,
  procurator_name VARCHAR(180) NULL,
  procurator_document VARCHAR(32) NULL,
  official_link VARCHAR(1000) NULL,
  validity VARCHAR(180) NULL,
  powers TEXT NULL,
  instructions TEXT NULL,
  created_by CHAR(36) NULL,
  updated_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vehicle_transfer_settings_service (service_code),
  KEY idx_vehicle_transfer_settings_procurator (procurator_id),
  CONSTRAINT fk_vehicle_transfer_settings_procurator FOREIGN KEY (procurator_id) REFERENCES `u891593158_doc`.`document_representatives`(id) ON DELETE SET NULL,
  CONSTRAINT fk_vehicle_transfer_settings_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL,
  CONSTRAINT fk_vehicle_transfer_settings_updated_by FOREIGN KEY (updated_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `u891593158_doc`.`vehicle_transfer_tutorial_steps` (
  id CHAR(36) NOT NULL,
  settings_id CHAR(36) NOT NULL,
  storage_key VARCHAR(255) NOT NULL,
  mime_type VARCHAR(32) NOT NULL,
  width INT UNSIGNED NOT NULL,
  height INT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  description VARCHAR(1000) NULL,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  created_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vehicle_transfer_tutorial_storage (storage_key),
  KEY idx_vehicle_transfer_tutorial_order (settings_id, sort_order, created_at),
  CONSTRAINT fk_vehicle_transfer_tutorial_settings FOREIGN KEY (settings_id) REFERENCES `u891593158_doc`.`vehicle_transfer_settings`(id) ON DELETE CASCADE,
  CONSTRAINT fk_vehicle_transfer_tutorial_created_by FOREIGN KEY (created_by) REFERENCES `u891593158_doc`.`users`(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `u891593158_doc`.`schema_migrations` (name)
SELECT '044_vehicle_transfer_poa.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '044_vehicle_transfer_poa.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'u891593158_doc' AND table_name IN ('vehicle_transfer_settings', 'vehicle_transfer_tutorial_steps') AND engine = 'InnoDB') = 2
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'vehicle_transfer_settings' AND column_name IN ('id','service_code','procurator_id','procurator_name','procurator_document','official_link','validity','powers','instructions','created_by','updated_by','created_at','updated_at')) = 13
  AND (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = 'u891593158_doc' AND table_name = 'vehicle_transfer_tutorial_steps' AND column_name IN ('id','settings_id','storage_key','mime_type','width','height','title','description','sort_order','created_by','created_at','updated_at')) = 12
  AND (SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'vehicle_transfer_settings' AND constraint_type = 'FOREIGN KEY') = 3
  AND (SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'vehicle_transfer_tutorial_steps' AND constraint_type = 'FOREIGN KEY') = 2;


-- Migration 045 — elegibilidade do recibo da transferência
-- Migration 045: regras de elegibilidade e documentos operacionais da transferência.
-- Atualiza somente a configuração publicada; não altera pedidos, pagamentos ou snapshots.
UPDATE `u891593158_doc`.`service_form_fields` f
JOIN `u891593158_doc`.`service_versions` v ON v.id = f.service_version_id AND v.status = 'PUBLISHED'
JOIN `u891593158_doc`.`services` s ON s.id = v.service_id AND s.code = 'VEHICLE_TRANSFER'
SET f.label = 'Qual é o tipo de recibo de transferência do veículo?',
    f.description = 'Essa informação define se o atendimento pode ser contratado.'
WHERE f.field_key = 'transfer.document_type';

UPDATE `u891593158_doc`.`service_field_options` o
JOIN `u891593158_doc`.`service_form_fields` f ON f.id = o.field_id AND f.field_key = 'transfer.document_type'
JOIN `u891593158_doc`.`service_versions` v ON v.id = f.service_version_id AND v.status = 'PUBLISHED'
JOIN `u891593158_doc`.`services` s ON s.id = v.service_id AND s.code = 'VEHICLE_TRANSFER'
SET o.option_label = CASE o.option_value
  WHEN 'CRV_PAPER' THEN 'Recibo verde antigo (CRV em papel)'
  WHEN 'ATPV_E_DIGITAL' THEN 'Recibo digital (ATPV-e)'
  WHEN 'UNKNOWN' THEN 'Não sei informar'
  ELSE o.option_label END
WHERE o.option_value IN ('CRV_PAPER', 'ATPV_E_DIGITAL', 'UNKNOWN');

UPDATE `u891593158_doc`.`service_documents` d
JOIN `u891593158_doc`.`service_versions` v ON v.id = d.service_version_id AND v.status = 'PUBLISHED'
JOIN `u891593158_doc`.`services` s ON s.id = v.service_id AND s.code = 'VEHICLE_TRANSFER'
SET d.requirement_type = 'MANUAL_REVIEW',
    d.condition_expression = NULL,
    d.name = 'ATPV-e operacional',
    d.description = 'Documento produzido e anexado pela equipe administrativa após a contratação.'
WHERE d.document_code = 'SALE_DOCUMENT';

UPDATE `u891593158_doc`.`operational_workflow_steps`
SET required_document_codes_json = JSON_ARRAY('VEHICLE_REGISTRATION', 'OWNER_IDENTIFICATION'),
    description = 'Conferir o CRLV e a identificação. A ATPV-e é produzida e anexada pela equipe administrativa.'
WHERE service_code = 'VEHICLE_TRANSFER' AND step_code = 'DOCUMENT_REVIEW' AND is_active = 1;

UPDATE `u891593158_doc`.`technical_rules` r
JOIN `u891593158_doc`.`service_versions` v ON v.id = r.service_version_id AND v.status = 'PUBLISHED'
JOIN `u891593158_doc`.`services` s ON s.id = v.service_id AND s.code = 'VEHICLE_TRANSFER'
SET r.conditions = '{"all":[{"field":"transfer.vehicle_uf","operator":"EQUALS","value":"SP"},{"field":"transfer.govbr_level","operator":"EQUALS","value":"SILVER_OR_GOLD"},{"field":"transfer.document_type","operator":"EQUALS","value":"ATPV_E_DIGITAL"}]}',
    r.description = 'Dados mínimos compatíveis com a comunicação de venda digital no escopo inicial do serviço.'
WHERE r.name = 'Comunicação de venda elegível para análise inicial';

INSERT INTO `u891593158_doc`.`technical_rules` (id, service_id, service_version_id, name, description, conditions, technical_limits, expected_result, reference_text, status, priority, version)
SELECT '45000000-0000-4000-8000-000000000050', s.id, v.id, 'Recibo verde antigo não aceito', 'O recibo verde antigo (CRV em papel) não está disponível para contratação neste serviço.', '{"field":"transfer.document_type","operator":"EQUALS","value":"CRV_PAPER"}', '{}', 'OUT_OF_CRITERIA', 'Regra comercial da instalação; confirmar o procedimento oficial aplicável.', 'PUBLISHED', 15, 1
FROM `u891593158_doc`.`services` s JOIN `u891593158_doc`.`service_versions` v ON v.service_id = s.id AND v.status = 'PUBLISHED'
WHERE s.code = 'VEHICLE_TRANSFER' AND NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`technical_rules` WHERE id = '45000000-0000-4000-8000-000000000050');

INSERT INTO `u891593158_doc`.`technical_rules` (id, service_id, service_version_id, name, description, conditions, technical_limits, expected_result, reference_text, status, priority, version)
SELECT '45000000-0000-4000-8000-000000000051', s.id, v.id, 'Tipo de recibo não confirmado', 'Confirme o tipo de recibo com o suporte antes de contratar o serviço.', '{"field":"transfer.document_type","operator":"EQUALS","value":"UNKNOWN"}', '{}', 'MANUAL_REVIEW', 'A equipe deve orientar o caso antes de qualquer pagamento.', 'PUBLISHED', 16, 1
FROM `u891593158_doc`.`services` s JOIN `u891593158_doc`.`service_versions` v ON v.service_id = s.id AND v.status = 'PUBLISHED'
WHERE s.code = 'VEHICLE_TRANSFER' AND NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`technical_rules` WHERE id = '45000000-0000-4000-8000-000000000051');

INSERT INTO `u891593158_doc`.`schema_migrations`(name)
SELECT '045_vehicle_transfer_receipt_eligibility.sql'
WHERE NOT EXISTS (SELECT 1 FROM `u891593158_doc`.`schema_migrations` WHERE name = '045_vehicle_transfer_receipt_eligibility.sql')
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`service_form_fields` f JOIN `u891593158_doc`.`service_versions` v ON v.id=f.service_version_id JOIN `u891593158_doc`.`services` s ON s.id=v.service_id WHERE s.code='VEHICLE_TRANSFER' AND v.status='PUBLISHED' AND f.field_key='transfer.document_type' AND f.label='Qual é o tipo de recibo de transferência do veículo?') = 1
  AND (SELECT COUNT(*) FROM `u891593158_doc`.`technical_rules` r JOIN `u891593158_doc`.`service_versions` v ON v.id=r.service_version_id JOIN `u891593158_doc`.`services` s ON s.id=v.service_id WHERE s.code='VEHICLE_TRANSFER' AND v.status='PUBLISHED' AND r.id IN ('45000000-0000-4000-8000-000000000050','45000000-0000-4000-8000-000000000051')) = 2;
