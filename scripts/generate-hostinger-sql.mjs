import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'

const defaultDatabaseName = 'u891593158_doc'
const databaseName = process.argv[2] || defaultDatabaseName
const outputDirectory = path.resolve(process.argv[3] || 'database/updates')
if (!/^[A-Za-z0-9_]+$/.test(databaseName)) throw new Error('Nome de banco inválido: use somente letras, números e underscore.')

const root = process.cwd()
const quoteDatabase = `\`${databaseName}\``
const applicationTables = new Set([
  'knowledge_versions',
  'schema_migrations', 'users', 'partner_companies', 'company_members', 'client_profiles', 'sessions', 'password_reset_tokens', 'rate_limit_events', 'audit_logs', 'google_identities', 'google_auth_challenges',
  'notification_settings','notification_preferences','notification_subscriptions','notification_templates','notification_campaigns','notification_events','notifications','notification_deliveries','notification_attempts','marketing_media',
  'brazilian_states', 'vehicle_categories', 'services', 'service_vehicle_categories', 'service_ufs', 'service_relations', 'service_versions', 'service_form_sections', 'service_form_fields', 'service_field_options', 'service_data_sources', 'service_external_queries', 'service_query_mappings', 'price_tables', 'billing_items', 'service_prices', 'service_price_components', 'service_billing_items', 'technical_rules', 'technical_rule_actions', 'technical_rule_services', 'service_documents', 'service_messages', 'commission_settings', 'partner_commission_overrides', 'application_settings', 'vehicle_lookup_cache', 'integration_credentials', 'vehicle_modifications', 'vehicle_modification_categories', 'vehicle_modification_ufs', 'vehicle_modification_documents', 'vehicle_modification_messages', 'budget_sequences', 'budgets', 'budget_public_tokens', 'order_sequences', 'service_orders', 'order_events', 'order_payments', 'payment_events', 'legal_documents', 'service_order_documents', 'service_order_document_events', 'partner_wallets', 'partner_wallet_balances', 'wallet_ledger', 'withdrawal_requests', 'service_order_number_migrations', 'partner_referrals', 'referral_attributions', 'referral_events', 'representative_profiles', 'representative_partner_links', 'representative_service_commissions', 'representative_referral_sequences', 'representative_client_referrals', 'consultation_catalog', 'consultation_uf_prices', 'brand_configurations', 'document_representatives', 'vehicle_transfer_settings', 'vehicle_transfer_tutorial_steps', 'operational_workflow_steps', 'service_order_tasks', 'user_notifications',
])

function qualifyCode(code) {
  const placeholders = []
  const protectBackticks = (match, offset, source) => {
    const name = match.slice(1, -1)
    const token = `__IDENTIFIER_${placeholders.length}__`
    const alreadyQualified = offset > 0 && source[offset - 1] === '.'
    placeholders.push(applicationTables.has(name) && !alreadyQualified ? `${quoteDatabase}.\`${name}\`` : match)
    return token
  }
  let transformed = code.replace(/`[^`]*`/g, protectBackticks)
  const names = [...applicationTables].sort((a, b) => b.length - a.length).join('|')
  transformed = transformed.replace(new RegExp(`(?<![.A-Za-z0-9_])(?:${names})(?![A-Za-z0-9_])`, 'g'), (name) => `${quoteDatabase}.\`${name}\``)
  transformed = transformed.replace(/__IDENTIFIER_(\d+)__/g, (_match, index) => placeholders[Number(index)])
  return transformed.replace(/`?table_schema`?\s*=\s*DATABASE\(\)/gi, `table_schema = '${databaseName}'`)
}

function qualifySql(sql) {
  let result = ''
  let chunk = ''
  let index = 0
  const flush = () => { result += qualifyCode(chunk); chunk = '' }
  while (index < sql.length) {
    const current = sql[index]
    const next = sql[index + 1]
    if (current === "'" || current === '"') {
      flush(); const quote = current; let end = index + 1
      while (end < sql.length) {
        if (sql[end] === '\\') { end += 2; continue }
        if (sql[end] === quote) {
          if (sql[end + 1] === quote) { end += 2; continue }
          end += 1; break
        }
        end += 1
      }
      result += sql.slice(index, end); index = end; continue
    }
    if (current === '-' && next === '-') {
      flush(); const end = sql.indexOf('\n', index); const stop = end === -1 ? sql.length : end
      result += sql.slice(index, stop); index = stop; continue
    }
    if (current === '/' && next === '*') {
      flush(); const end = sql.indexOf('*/', index + 2); const stop = end === -1 ? sql.length : end + 2
      result += sql.slice(index, stop); index = stop; continue
    }
    chunk += current; index += 1
  }
  flush()
  // O placeholder também aparece dentro de literais de information_schema.
  // Nesses casos o valor deve ser o nome simples do banco, nunca `` `banco` ``.
  return result.replaceAll("'__DOCMOTOR_DATABASE__'", `'${databaseName}'`).replaceAll('`__DOCMOTOR_DATABASE__`', quoteDatabase).replaceAll('__DOCMOTOR_DATABASE__', quoteDatabase)
}

function header(description) { return `-- ${description}\n-- Gerado por scripts/generate-hostinger-sql.mjs.\n-- Banco alvo: ${databaseName}.\n-- Importação manual pelo phpMyAdmin; não executar migrations antigas novamente.\n\nUSE ${quoteDatabase};\nSELECT DATABASE() AS selected_database;\n\n` }
async function read(relativePath) { return fs.readFile(path.join(root, relativePath), 'utf8') }
async function write(relativePath, content) {
  if (process.argv.includes('--install-only') && path.basename(relativePath) !== 'install.sql') return
  if (process.argv.includes('--only-041') && !/^(041_|install\.sql)/.test(path.basename(relativePath))) return
  if (process.argv.includes('--only-042') && !path.basename(relativePath).startsWith('042_')) return
  if (process.argv.includes('--only-043') && !path.basename(relativePath).startsWith('043_')) return
  if (process.argv.includes('--only-044') && !path.basename(relativePath).startsWith('044_')) return
  if (process.argv.includes('--only-045') && !path.basename(relativePath).startsWith('045_')) return
  const target = path.isAbsolute(relativePath) ? relativePath : path.join(root, relativePath); await fs.mkdir(path.dirname(target), { recursive: true }); await fs.writeFile(target, content.trimEnd() + '\n', 'utf8') }

const migration005 = await read('migrations/005_application_settings.sql')
const migration007 = await read('migrations/007_engine_rules_and_documents.sql')
const migration008 = await read('migrations/008_motorcycle_visibility_consistency.sql')
const migration009 = await read('migrations/009_simulator_final_visibility.sql')
const migration010 = await read('migrations/010_suspension_modification_catalog.sql')
const migration011 = await read('migrations/011_suspension_form_usability.sql')
const migration012 = await read('migrations/012_suspension_checklist_semantics.sql')
const migration014 = await read('migrations/014_simples_api_vehicle_lookup_cache.sql')
const migration015 = await read('migrations/015_integration_credentials.sql')
const migration016 = await read('migrations/016_persistent_budgets.sql')
const migration017 = await read('migrations/017_orders_payments.sql')
const migration021 = await read('migrations/021_budget_order_number_alignment.sql')
const migration022 = await read('migrations/022_repair_budget_order_numbers.sql')
const migration023 = await read('migrations/023_partner_referrals.sql')
const migration024 = await read('migrations/024_partner_wallet_environments.sql')
const migration025 = await read('migrations/025_consultation_catalog.sql')
const migration026 = await read('migrations/026_group_a_modifications_homologation.sql')
const precheck007 = await read('database/hostinger/007_engine_rules_and_documents_precheck.source.sql')
const verify007 = await read('database/hostinger/007_engine_rules_and_documents_verify.source.sql')
const precheck008 = await read('database/hostinger/008_motorcycle_visibility_consistency_precheck.source.sql')
const verify008 = await read('database/hostinger/008_motorcycle_visibility_consistency_verify.source.sql')
const precheck009 = await read('database/hostinger/009_simulator_final_visibility_precheck.source.sql')
const verify009 = await read('database/hostinger/009_simulator_final_visibility_verify.source.sql')
const precheck010 = await read('database/hostinger/010_suspension_modification_catalog_precheck.source.sql')
const verify010 = await read('database/hostinger/010_suspension_modification_catalog_verify.source.sql')
const precheck011 = await read('database/hostinger/011_suspension_form_usability_precheck.source.sql')
const verify011 = await read('database/hostinger/011_suspension_form_usability_verify.source.sql')
const precheck012 = await read('database/hostinger/012_suspension_checklist_semantics_precheck.source.sql')
const verify012 = await read('database/hostinger/012_suspension_checklist_semantics_verify.source.sql')
const precheck014 = await read('database/hostinger/014_simples_api_vehicle_lookup_cache_precheck.source.sql')
const verify014 = await read('database/hostinger/014_simples_api_vehicle_lookup_cache_verify.source.sql')
const precheck015 = await read('database/hostinger/015_integration_credentials_precheck.source.sql')
const verify015 = await read('database/hostinger/015_integration_credentials_verify.source.sql')
const precheck016 = await read('database/hostinger/016_persistent_budgets_precheck.source.sql')
const verify016 = await read('database/hostinger/016_persistent_budgets_verify.source.sql')
const precheck017 = await read('database/hostinger/017_orders_payments_precheck.source.sql')
const verify017 = await read('database/hostinger/017_orders_payments_verify.source.sql')
const precheck021 = await read('database/hostinger/021_budget_order_number_alignment_precheck.source.sql')
const verify021 = await read('database/hostinger/021_budget_order_number_alignment_verify.source.sql')
const rollback021 = await read('database/hostinger/021_budget_order_number_alignment_rollback.source.sql')
const precheck022 = await read('database/hostinger/022_repair_budget_order_numbers_precheck.source.sql')
const verify022 = await read('database/hostinger/022_repair_budget_order_numbers_verify.source.sql')
const rollback022 = await read('database/hostinger/022_repair_budget_order_numbers_rollback.source.sql')
const precheck023 = await read('database/hostinger/023_partner_referrals_precheck.source.sql')
const verify023 = await read('database/hostinger/023_partner_referrals_verify.source.sql')
const precheck024 = await read('database/hostinger/024_partner_wallet_environments_precheck.source.sql')
const verify024 = await read('database/hostinger/024_partner_wallet_environments_verify.source.sql')
const precheck025 = await read('database/hostinger/025_consultation_catalog_precheck.source.sql')
const verify025 = await read('database/hostinger/025_consultation_catalog_verify.source.sql')
const precheck026 = await read('database/hostinger/026_group_a_modifications_homologation_precheck.source.sql')
const verify026 = await read('database/hostinger/026_group_a_modifications_homologation_verify.source.sql')
const rollback026 = await read('database/hostinger/026_group_a_modifications_homologation_rollback.source.sql')
const precheck035 = await read('database/hostinger/035_brand_configurations_precheck.source.sql')
const migration035 = await read('database/hostinger/035_brand_configurations.source.sql')
const verify035 = await read('database/hostinger/035_brand_configurations_verify.source.sql')
const precheck036 = await read('database/hostinger/036_remove_mercosul_plate_authorization_precheck.source.sql')
const migration036 = await read('database/hostinger/036_remove_mercosul_plate_authorization.source.sql')
const verify036 = await read('database/hostinger/036_remove_mercosul_plate_authorization_verify.source.sql')
const precheck037 = await read('database/hostinger/037_representative_short_referrals_precheck.source.sql')
const migration037 = await read('database/hostinger/037_representative_short_referrals.source.sql')
const verify037 = await read('database/hostinger/037_representative_short_referrals_verify.source.sql')
const migration038 = await read('migrations/038_notifications.sql')
const precheck038 = await read('database/hostinger/038_notifications_precheck.source.sql')
const verify038 = await read('database/hostinger/038_notifications_verify.source.sql')
const migration039 = await read('database/hostinger/039_representative_direct_referrals.source.sql')
const precheck039 = await read('database/hostinger/039_representative_direct_referrals_precheck.source.sql')
const verify039 = await read('database/hostinger/039_representative_direct_referrals_verify.source.sql')
const migration040 = await read('database/hostinger/040_marketing_media.source.sql')
const precheck040 = await read('database/hostinger/040_marketing_media_precheck.source.sql')
const verify040 = await read('database/hostinger/040_marketing_media_verify.source.sql')
const migration041 = await read('migrations/041_google_auth.sql')
const precheck041 = await read('database/hostinger/041_google_auth_precheck.source.sql')
const verify041 = await read('database/hostinger/041_google_auth_verify.source.sql')
const migration043 = await read('migrations/043_vehicle_transfer.sql')
const precheck043 = await read('database/hostinger/043_vehicle_transfer_precheck.source.sql')
const verify043 = await read('database/hostinger/043_vehicle_transfer_verify.source.sql')
const migration044 = await read('migrations/044_vehicle_transfer_poa.sql')
const precheck044 = await read('database/hostinger/044_vehicle_transfer_poa_precheck.source.sql')
const verify044 = await read('database/hostinger/044_vehicle_transfer_poa_verify.source.sql')
const migration045 = await read('migrations/045_vehicle_transfer_receipt_eligibility.sql')
const precheck045 = await read('database/hostinger/045_vehicle_transfer_receipt_eligibility_precheck.source.sql')
const verify045 = await read('database/hostinger/045_vehicle_transfer_receipt_eligibility_verify.source.sql')
const precheck005 = `-- Pré-verificação somente leitura da Migration 005.\n\nSELECT VERSION() AS mysql_version;\nSELECT COUNT(*) AS migration_005_already_registered FROM schema_migrations WHERE name = '005_application_settings.sql';\nSELECT COUNT(*) AS required_base_tables_present FROM information_schema.tables WHERE table_schema = '${databaseName}' AND table_name IN ('users', 'schema_migrations');\nSELECT COUNT(*) AS application_settings_present FROM information_schema.tables WHERE table_schema = '${databaseName}' AND table_name = 'application_settings';`
const verify005 = `-- Verificação posterior somente leitura da Migration 005.\n\nSELECT VERSION() AS mysql_version;\nSELECT COUNT(*) AS migration_005_count FROM schema_migrations WHERE name = '005_application_settings.sql';\nSELECT COUNT(*) AS application_settings_count FROM information_schema.tables WHERE table_schema = '${databaseName}' AND table_name = 'application_settings';\nSELECT id, company_name, timezone FROM application_settings WHERE id = '55000000-0000-4000-8000-000000000001';`

// The consolidated installer contains later operational schemas and curated seeds.
// Preserve it as the source, replacing only this migration's appended section.
const consolidated = (await read('database/install.sql')).split('-- Migration 038 — notificações')[0]
  .replace(/^[\s\S]*?SELECT DATABASE\(\) AS selected_database;\s*/, '')
  .replaceAll('`u891593158_doc`', '`__DOCMOTOR_DATABASE__`')
  .replaceAll("'u891593158_doc'", "'__DOCMOTOR_DATABASE__'")
const installSourceWith037 = `${consolidated.trimEnd()}\n\n-- Migration 038 — notificações\n${migration038}\n\n-- Migration 039 — indicação direta de clientes\n${migration039}\n\n-- Migration 040 — mídias de divulgação\n${migration040}\n\n-- Migration 041 — autenticação Google\n${migration041}\n\n-- Migration 042 — guia veicular\n${await read("migrations/042_knowledge.sql")}\n\n-- Migration 043 — transferência de veículo\n${migration043}\n\n-- Migration 044 — procuração eletrônica da transferência\n${migration044}\n\n-- Migration 045 — elegibilidade do recibo da transferência\n${migration045}`
// Os artefatos 002–004 já foram validados e publicados; não os reescrevemos para evitar
// qualificação cumulativa quando o gerador é executado novamente.
await write(path.join(outputDirectory, '005_application_settings_precheck.sql'), header('Pré-verificação da Migration 005') + qualifySql(precheck005))
await write(path.join(outputDirectory, '005_application_settings.sql'), header('Atualização da Migration 005') + qualifySql(migration005))
await write(path.join(outputDirectory, '005_application_settings_verify.sql'), header('Verificação da Migration 005') + qualifySql(verify005))
// O pacote 006 já foi gerado e validado; não o reescrevemos, pois seus artefatos
// publicados já possuem referências qualificadas e uma segunda qualificação seria cumulativa.
await write(path.join(outputDirectory, '007_engine_rules_and_documents_precheck.sql'), header('Pré-verificação da Migration 007') + qualifySql(precheck007))
await write(path.join(outputDirectory, '007_engine_rules_and_documents.sql'), header('Atualização da Migration 007') + qualifySql(migration007))
await write(path.join(outputDirectory, '007_engine_rules_and_documents_verify.sql'), header('Verificação da Migration 007') + qualifySql(verify007))
await write(path.join(outputDirectory, '008_motorcycle_visibility_consistency_precheck.sql'), header('Pré-verificação da Migration 008') + qualifySql(precheck008))
await write(path.join(outputDirectory, '008_motorcycle_visibility_consistency.sql'), header('Atualização da Migration 008') + qualifySql(migration008))
await write(path.join(outputDirectory, '008_motorcycle_visibility_consistency_verify.sql'), header('Verificação da Migration 008') + qualifySql(verify008))
await write(path.join(outputDirectory, '009_simulator_final_visibility_precheck.sql'), header('Pré-verificação da Migration 009') + qualifySql(precheck009))
await write(path.join(outputDirectory, '009_simulator_final_visibility.sql'), header('Atualização da Migration 009') + qualifySql(migration009))
await write(path.join(outputDirectory, '009_simulator_final_visibility_verify.sql'), header('Verificação da Migration 009') + qualifySql(verify009))
await write(path.join(outputDirectory, '010_suspension_modification_catalog_precheck.sql'), header('Pré-verificação da Migration 010') + qualifySql(precheck010))
await write(path.join(outputDirectory, '010_suspension_modification_catalog.sql'), header('Atualização da Migration 010') + qualifySql(migration010))
await write(path.join(outputDirectory, '010_suspension_modification_catalog_verify.sql'), header('Verificação da Migration 010') + qualifySql(verify010))
await write(path.join(outputDirectory, '011_suspension_form_usability_precheck.sql'), header('Pré-verificação da Migration 011') + qualifySql(precheck011))
await write(path.join(outputDirectory, '011_suspension_form_usability.sql'), header('Atualização da Migration 011') + qualifySql(migration011))
await write(path.join(outputDirectory, '011_suspension_form_usability_verify.sql'), header('Verificação da Migration 011') + qualifySql(verify011))
await write(path.join(outputDirectory, '012_suspension_checklist_semantics_precheck.sql'), header('Pré-verificação da Migration 012') + qualifySql(precheck012))
await write(path.join(outputDirectory, '012_suspension_checklist_semantics.sql'), header('Atualização da Migration 012') + qualifySql(migration012))
await write(path.join(outputDirectory, '012_suspension_checklist_semantics_verify.sql'), header('Verificação da Migration 012') + qualifySql(verify012))
await write(path.join(outputDirectory, '014_simples_api_vehicle_lookup_cache_precheck.sql'), header('Pré-verificação da Migration 014') + qualifySql(precheck014))
await write(path.join(outputDirectory, '014_simples_api_vehicle_lookup_cache.sql'), header('Atualização da Migration 014') + qualifySql(migration014))
await write(path.join(outputDirectory, '014_simples_api_vehicle_lookup_cache_verify.sql'), header('Verificação da Migration 014') + qualifySql(verify014))
await write(path.join(outputDirectory, '015_integration_credentials_precheck.sql'), header('Pré-verificação da Migration 015') + qualifySql(precheck015))
await write(path.join(outputDirectory, '015_integration_credentials.sql'), header('Atualização da Migration 015') + qualifySql(migration015))
await write(path.join(outputDirectory, '015_integration_credentials_verify.sql'), header('Verificação da Migration 015') + qualifySql(verify015))
await write(path.join(outputDirectory, '016_persistent_budgets_precheck.sql'), header('Pré-verificação da Migration 016') + qualifySql(precheck016))
await write(path.join(outputDirectory, '016_persistent_budgets.sql'), header('Atualização da Migration 016') + qualifySql(migration016))
await write(path.join(outputDirectory, '016_persistent_budgets_verify.sql'), header('Verificação da Migration 016') + qualifySql(verify016))
await write(path.join(outputDirectory, '017_orders_payments_precheck.sql'), header('Pré-verificação da Migration 017') + qualifySql(precheck017))
await write(path.join(outputDirectory, '017_orders_payments.sql'), header('Atualização da Migration 017') + qualifySql(migration017))
await write(path.join(outputDirectory, '017_orders_payments_verify.sql'), header('Verificação da Migration 017') + qualifySql(verify017))
await write(path.join(outputDirectory, '021_budget_order_number_alignment_precheck.sql'), header('Pré-verificação da Migration 021') + qualifySql(precheck021))
await write(path.join(outputDirectory, '021_budget_order_number_alignment.sql'), header('Atualização da Migration 021') + qualifySql(migration021))
await write(path.join(outputDirectory, '021_budget_order_number_alignment_verify.sql'), header('Verificação da Migration 021') + qualifySql(verify021))
await write(path.join(outputDirectory, '021_budget_order_number_alignment_rollback.sql'), header('Rollback manual da Migration 021') + qualifySql(rollback021))
await write(path.join(outputDirectory, '022_repair_budget_order_numbers_precheck.sql'), header('Pré-verificação da recuperação 022') + qualifySql(precheck022))
await write(path.join(outputDirectory, '022_repair_budget_order_numbers.sql'), header('Recuperação incremental da Migration 021') + qualifySql(migration022))
await write(path.join(outputDirectory, '022_repair_budget_order_numbers_verify.sql'), header('Verificação da recuperação 022') + qualifySql(verify022))
await write(path.join(outputDirectory, '022_repair_budget_order_numbers_rollback.sql'), header('Rollback da recuperação 022') + qualifySql(rollback022))
await write(path.join(outputDirectory, '023_partner_referrals_precheck.sql'), header('Pré-verificação da Migration 023') + qualifySql(precheck023))
await write(path.join(outputDirectory, '023_partner_referrals.sql'), header('Atualização da Migration 023') + qualifySql(migration023))
await write(path.join(outputDirectory, '023_partner_referrals_verify.sql'), header('Verificação da Migration 023') + qualifySql(verify023))
await write(path.join(outputDirectory, '024_partner_wallet_environments_precheck.sql'), header('Pré-verificação da Migration 024') + qualifySql(precheck024))
await write(path.join(outputDirectory, '024_partner_wallet_environments.sql'), header('Atualização da Migration 024') + qualifySql(migration024))
await write(path.join(outputDirectory, '024_partner_wallet_environments_verify.sql'), header('Verificação da Migration 024') + qualifySql(verify024))
await write(path.join(outputDirectory, '025_consultation_catalog_precheck.sql'), header('Pré-verificação da Migration 025') + qualifySql(precheck025))
await write(path.join(outputDirectory, '025_consultation_catalog.sql'), header('Atualização da Migration 025') + qualifySql(migration025))
await write(path.join(outputDirectory, '025_consultation_catalog_verify.sql'), header('Verificação da Migration 025') + qualifySql(verify025))
await write(path.join(outputDirectory, '026_group_a_modifications_homologation_precheck.sql'), header('Pré-verificação da Migration 026') + qualifySql(precheck026))
await write(path.join(outputDirectory, '026_group_a_modifications_homologation.sql'), header('Atualização da Migration 026') + qualifySql(migration026))
await write(path.join(outputDirectory, '026_group_a_modifications_homologation_verify.sql'), header('Verificação da Migration 026') + qualifySql(verify026))
await write(path.join(outputDirectory, '026_group_a_modifications_homologation_rollback.sql'), header('Rollback manual da Migration 026') + qualifySql(rollback026))
await write(path.join(outputDirectory, '035_brand_configurations_precheck.sql'), header('Pré-verificação da Migration 035') + qualifySql(precheck035))
await write(path.join(outputDirectory, '035_brand_configurations.sql'), header('Atualização da Migration 035') + qualifySql(migration035))
await write(path.join(outputDirectory, '035_brand_configurations_verify.sql'), header('Verificação da Migration 035') + qualifySql(verify035))
await write(path.join(outputDirectory, '036_remove_mercosul_plate_authorization_precheck.sql'), header('Pré-verificação da Migration 036') + qualifySql(precheck036))
await write(path.join(outputDirectory, '036_remove_mercosul_plate_authorization.sql'), header('Atualização da Migration 036') + qualifySql(migration036))
await write(path.join(outputDirectory, '036_remove_mercosul_plate_authorization_verify.sql'), header('Verificação da Migration 036') + qualifySql(verify036))
await write(path.join(outputDirectory, '037_representative_short_referrals_precheck.sql'), header('Pré-verificação da Migration 037') + qualifySql(precheck037))
await write(path.join(outputDirectory, '037_representative_short_referrals.sql'), header('Atualização da Migration 037') + qualifySql(migration037))
await write(path.join(outputDirectory, '037_representative_short_referrals_verify.sql'), header('Verificação da Migration 037') + qualifySql(verify037))
await write(path.join(outputDirectory, '038_notifications_precheck.sql'), header('Pré-verificação da Migration 038') + qualifySql(precheck038))
await write(path.join(outputDirectory, '038_notifications.sql'), header('Atualização da Migration 038') + qualifySql(migration038))
await write(path.join(outputDirectory, '038_notifications_verify.sql'), header('Verificação da Migration 038') + qualifySql(verify038))
await write(path.join(outputDirectory, '039_representative_direct_referrals_precheck.sql'), header('Pré-verificação da Migration 039') + qualifySql(precheck039))
await write(path.join(outputDirectory, '039_representative_direct_referrals.sql'), header('Atualização da Migration 039') + qualifySql(migration039))
await write(path.join(outputDirectory, '039_representative_direct_referrals_verify.sql'), header('Verificação da Migration 039') + qualifySql(verify039))
await write(path.join(outputDirectory, '040_marketing_media_precheck.sql'), header('Pré-verificação da Migration 040') + qualifySql(precheck040))
await write(path.join(outputDirectory, '040_marketing_media.sql'), header('Atualização da Migration 040') + qualifySql(migration040))
await write(path.join(outputDirectory, '040_marketing_media_verify.sql'), header('Verificação da Migration 040') + qualifySql(verify040))
await write(path.join(outputDirectory, '041_google_auth_precheck.sql'), header('Pré-verificação da Migration 041') + qualifySql(precheck041))
await write(path.join(outputDirectory, '041_google_auth.sql'), header('Atualização da Migration 041') + qualifySql(migration041))
await write(path.join(outputDirectory, '041_google_auth_verify.sql'), header('Verificação da Migration 041') + qualifySql(verify041))
if (!process.argv.includes('--only-041')) {
  for (const suffix of ['_precheck', '', '_verify']) {
    const source = suffix ? 'database/hostinger/042_knowledge' + suffix + '.source.sql' : 'migrations/042_knowledge.sql'
    await write(path.join(outputDirectory, '042_knowledge' + suffix + '.sql'), header('Guia veicular 042' + suffix) + qualifySql(await read(source)))
  }
}
if (process.argv.includes('--only-043')) {
  await write(path.join(outputDirectory, '043_vehicle_transfer_precheck.sql'), header('Pré-verificação da Migration 043') + qualifySql(precheck043))
  await write(path.join(outputDirectory, '043_vehicle_transfer.sql'), header('Atualização da Migration 043') + qualifySql(migration043))
  await write(path.join(outputDirectory, '043_vehicle_transfer_verify.sql'), header('Verificação da Migration 043') + qualifySql(verify043))
}
if (process.argv.includes('--only-044')) {
  await write(path.join(outputDirectory, '044_vehicle_transfer_poa_precheck.sql'), header('Pré-verificação da Migration 044') + qualifySql(precheck044))
  await write(path.join(outputDirectory, '044_vehicle_transfer_poa.sql'), header('Atualização da Migration 044') + qualifySql(migration044))
  await write(path.join(outputDirectory, '044_vehicle_transfer_poa_verify.sql'), header('Verificação da Migration 044') + qualifySql(verify044))
}
if (process.argv.includes('--only-045')) {
  await write(path.join(outputDirectory, '045_vehicle_transfer_receipt_eligibility_precheck.sql'), header('Pré-verificação da Migration 045') + qualifySql(precheck045))
  await write(path.join(outputDirectory, '045_vehicle_transfer_receipt_eligibility.sql'), header('Atualização da Migration 045') + qualifySql(migration045))
  await write(path.join(outputDirectory, '045_vehicle_transfer_receipt_eligibility_verify.sql'), header('Verificação da Migration 045') + qualifySql(verify045))
}
if (process.argv.includes('--install-only') || (!process.argv.includes('--only-041') && !process.argv.includes('--only-042') && !process.argv.includes('--only-043') && !process.argv.includes('--only-044'))) {
  if (databaseName === defaultDatabaseName) await write('database/install.sql', header('Instalação completa da estrutura Doc Motor') + qualifySql(installSourceWith037))
  else await write(path.join(outputDirectory, 'install.sql'), header('Instalação completa da estrutura Doc Motor') + qualifySql(installSourceWith037))
}
process.stdout.write(`SQLs Hostinger gerados para ${databaseName} em ${outputDirectory}\n`)
