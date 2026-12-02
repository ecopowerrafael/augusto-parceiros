/* global process, console */
import fs from 'node:fs/promises'
import path from 'node:path'

const root = process.cwd()
const catalogPath = path.join(root, 'docs/catalogos/docmotor-catalogo-consultas-v2.json')
const catalog = JSON.parse(await fs.readFile(catalogPath, 'utf8'))
const quote = (value) => value === null || value === undefined ? 'NULL' : `'${String(value).replaceAll('\\', '\\\\').replaceAll("'", "''")}'`
const json = (value) => quote(JSON.stringify(value))
const crlvCode = 'CRLV_E'
const normalized = catalog.consultas.map((item) => ({
  code: item.id.replace(/[^a-zA-Z0-9]+/g, '_').toUpperCase(),
  title: item.nomeOriginal,
  description: item.descricaoOriginal,
  category: item.categoriaOriginal,
  inputTypes: item.tiposEntrada,
  originCost: item.custoOrigemCentavos,
  originPriceType: item.custoOrigemTipo,
  hasVariants: item.variantesNaoCapturadas === true,
  privacyReview: item.revisaoPrivacidadeNecessaria === true,
  priceConfirmation: item.custoOrigemTipo === 'A_PARTIR_DE' || item.precoClienteCentavos === null,
  clientPrice: item.precoClienteCentavos,
  priceMode: item.precoClienteCentavos === null ? 'QUOTE' : 'FIXED',
  status: 'PUBLISHED',
  order: Number(item.ordem),
  highlighted: item.id === 'veicular-simples-input-placa',
  isCrlv: item.nomeOriginal === 'CRLV-e' || item.id.toLowerCase().includes('crlv'),
}))

const serviceRows = normalized.map((item) => `(${quote(item.code)}, ${quote(item.title)}, ${quote(item.description)}, ${quote(item.category)}, ${json(item.inputTypes)}, ${json(item.inputTypes)}, ${item.originCost === null ? 'NULL' : item.originCost}, ${quote(item.originPriceType)}, ${item.hasVariants ? 1 : 0}, ${item.privacyReview ? 1 : 0}, ${item.priceConfirmation ? 1 : 0}, ${item.clientPrice === null ? 'NULL' : item.clientPrice}, ${quote(item.priceMode)}, 30.00, ${quote(item.status)}, ${item.isCrlv ? 1 : 0}, ${item.order}, ${item.highlighted ? 1 : 0})`).join(',\n')
const ufRows = catalog.crlvPorUf.map((item) => `(${quote(crlvCode)}, ${quote(item.uf)}, ${quote(item.nome)}, ${item.precoClienteCentavos === null ? 'NULL' : item.precoClienteCentavos}, ${quote(item.tipoPreco === 'SOB_CONSULTA' ? 'QUOTE' : 'FIXED')})`).join(',\n')

const sql = `-- Migration 025: catálogo interno de consultas e emissão de CRLV-e.
-- Importação manual pelo phpMyAdmin. Não executar no startup.

CREATE TABLE IF NOT EXISTS consultation_catalog (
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
  CONSTRAINT fk_consultation_catalog_privacy_user FOREIGN KEY (privacy_reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS consultation_uf_prices (
  service_code VARCHAR(120) NOT NULL,
  uf CHAR(2) NOT NULL,
  uf_name VARCHAR(80) NOT NULL,
  client_price_cents INT UNSIGNED NULL,
  price_mode VARCHAR(16) NOT NULL DEFAULT 'QUOTE',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (service_code, uf),
  CONSTRAINT fk_consultation_uf_service FOREIGN KEY (service_code) REFERENCES consultation_catalog(code) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO consultation_catalog (code, title, description, category, input_types_json, required_inputs_json, source_cost_cents, source_price_type, source_has_variants, requires_privacy_review, price_confirmation_required, client_price_cents, price_mode, partner_discount_percent, status, is_crlv, display_order, highlighted)
VALUES
${serviceRows}
ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), category = VALUES(category), input_types_json = VALUES(input_types_json), source_cost_cents = VALUES(source_cost_cents), source_price_type = VALUES(source_price_type), source_has_variants = VALUES(source_has_variants), requires_privacy_review = VALUES(requires_privacy_review), price_confirmation_required = VALUES(price_confirmation_required), is_crlv = VALUES(is_crlv), display_order = VALUES(display_order), highlighted = VALUES(highlighted);

INSERT INTO consultation_uf_prices (service_code, uf, uf_name, client_price_cents, price_mode)
VALUES
${ufRows}
ON DUPLICATE KEY UPDATE uf_name = VALUES(uf_name);

INSERT INTO schema_migrations (name)
SELECT '025_consultation_catalog.sql'
WHERE NOT EXISTS (SELECT 1 FROM schema_migrations WHERE name = '025_consultation_catalog.sql')
  AND (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('consultation_catalog', 'consultation_uf_prices')) = 2
  AND (SELECT COUNT(*) FROM consultation_catalog) = 89
  AND (SELECT COUNT(*) FROM consultation_uf_prices) = 27;
`

const precheck = `-- Pré-verificação somente leitura da Migration 025.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_tracking_table_present FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'schema_migrations';
SELECT COUNT(*) AS required_tables_present FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('users', 'schema_migrations');
SELECT COUNT(*) AS consultation_tables_present FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('consultation_catalog', 'consultation_uf_prices');
SELECT COUNT(*) AS catalog_columns_present FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'consultation_catalog' AND column_name IN ('code', 'title', 'description', 'input_types_json', 'required_inputs_json', 'client_price_cents', 'status', 'privacy_reviewed');
SELECT COUNT(*) AS catalog_columns_expected FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'consultation_catalog' AND column_name IN ('code', 'title', 'description', 'input_types_json', 'required_inputs_json', 'source_cost_cents', 'source_price_type', 'source_has_variants', 'requires_privacy_review', 'price_confirmation_required', 'client_price_cents', 'price_mode', 'partner_discount_percent', 'status', 'is_crlv', 'display_order', 'highlighted', 'privacy_reviewed');
SELECT COUNT(*) AS crlv_price_columns_expected FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'consultation_uf_prices' AND column_name IN ('service_code', 'uf', 'uf_name', 'client_price_cents', 'price_mode');`

const verify = `-- Verificação somente leitura da Migration 025.
SELECT VERSION() AS mysql_version;
SELECT COUNT(*) AS migration_025_count FROM schema_migrations WHERE name = '025_consultation_catalog.sql';
SELECT COUNT(*) AS consultation_catalog_count FROM consultation_catalog;
SELECT COUNT(*) AS active_consultation_count FROM consultation_catalog WHERE status = 'PUBLISHED';
SELECT COUNT(*) AS crlv_uf_price_count FROM consultation_uf_prices WHERE service_code = '${crlvCode}';
SELECT COUNT(*) AS consultation_motor_price FROM consultation_catalog WHERE code = 'VEICULAR_SIMPLES_INPUT_MOTOR' AND title = 'Consulta por Motor' AND description = 'Dados veiculares completos a partir do número do motor.' AND category = 'Veicular' AND client_price_cents = 7990 AND price_mode = 'FIXED' AND partner_discount_percent = 30.00 AND JSON_CONTAINS(required_inputs_json, JSON_QUOTE('MOTOR')) = 1;
SELECT COUNT(*) AS default_partner_discount_rows FROM consultation_catalog WHERE partner_discount_percent = 30.00;
SELECT COUNT(*) AS duplicate_consultation_codes FROM (SELECT code FROM consultation_catalog GROUP BY code HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS duplicate_crlv_ufs FROM (SELECT service_code, uf FROM consultation_uf_prices WHERE service_code = '${crlvCode}' GROUP BY service_code, uf HAVING COUNT(*) > 1) duplicates;
SELECT COUNT(*) AS protected_active_rows FROM consultation_catalog WHERE requires_privacy_review = 1 AND status = 'PUBLISHED' AND privacy_reviewed = 0;
SELECT COUNT(*) AS quote_rows_without_consultation_mode FROM consultation_catalog WHERE price_mode = 'QUOTE' AND client_price_cents IS NOT NULL;
SELECT status, COUNT(*) AS rows_by_status FROM consultation_catalog GROUP BY status ORDER BY status;`

await fs.writeFile(path.join(root, 'migrations/025_consultation_catalog.sql'), sql, 'utf8')
await fs.writeFile(path.join(root, 'database/hostinger/025_consultation_catalog_precheck.source.sql'), precheck, 'utf8')
await fs.writeFile(path.join(root, 'database/hostinger/025_consultation_catalog_verify.source.sql'), verify, 'utf8')
console.log(`Migration 025 gerada: ${normalized.length} consultas e ${catalog.crlvPorUf.length} UFs.`)
