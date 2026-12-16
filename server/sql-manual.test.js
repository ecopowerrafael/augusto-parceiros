import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const databaseName = 'u891593158_doc'
const manualFiles = [
  'database/updates/002_services_pricing_rules_precheck.sql',
  'database/updates/002_services_pricing_rules.sql',
  'database/updates/002_services_pricing_rules_verify.sql',
  'database/updates/003_complete_engine_service_seed_precheck.sql',
  'database/updates/003_complete_engine_service_seed.sql',
  'database/updates/003_complete_engine_service_seed_verify.sql',
  'database/updates/004_partner_commissions_precheck.sql',
  'database/updates/004_partner_commissions.sql',
  'database/updates/004_partner_commissions_verify.sql',
  'database/updates/005_application_settings_precheck.sql',
  'database/updates/005_application_settings.sql',
  'database/updates/005_application_settings_verify.sql',
  'database/updates/010_suspension_modification_catalog.sql',
  'database/updates/011_suspension_form_usability_precheck.sql',
  'database/updates/011_suspension_form_usability.sql',
  'database/updates/011_suspension_form_usability_verify.sql',
  'database/updates/012_suspension_checklist_semantics_precheck.sql',
  'database/updates/012_suspension_checklist_semantics.sql',
  'database/updates/012_suspension_checklist_semantics_verify.sql',
  'database/updates/014_simples_api_vehicle_lookup_cache_precheck.sql',
  'database/updates/014_simples_api_vehicle_lookup_cache.sql',
  'database/updates/014_simples_api_vehicle_lookup_cache_verify.sql',
  'database/updates/015_integration_credentials_precheck.sql',
  'database/updates/015_integration_credentials.sql',
  'database/updates/015_integration_credentials_verify.sql',
  'database/updates/016_persistent_budgets_precheck.sql',
  'database/updates/016_persistent_budgets.sql',
  'database/updates/016_persistent_budgets_verify.sql',
  'database/updates/017_orders_payments_precheck.sql',
  'database/updates/017_orders_payments.sql',
  'database/updates/017_orders_payments_verify.sql',
  'database/updates/023_partner_referrals_precheck.sql',
  'database/updates/023_partner_referrals.sql',
  'database/updates/023_partner_referrals_verify.sql',
  'database/updates/024_partner_wallet_environments_precheck.sql',
  'database/updates/024_partner_wallet_environments.sql',
  'database/updates/024_partner_wallet_environments_verify.sql',
  'database/updates/034_partner_order_checkout_precheck.sql',
  'database/updates/034_partner_order_checkout.sql',
  'database/updates/034_partner_order_checkout_verify.sql',
  'database/updates/026_group_a_modifications_homologation_precheck.sql',
  'database/updates/026_group_a_modifications_homologation.sql',
  'database/updates/026_group_a_modifications_homologation_verify.sql',
  'database/updates/026_group_a_modifications_homologation_rollback.sql',
  'database/install.sql',
  'database/verify.sql',
  'database/create-admin.sql',
  'database/verify-admin-approval.sql',
]

describe('SQL manual da Hostinger', () => {
  it('seleciona explicitamente o banco e não contém comandos destrutivos ou credenciais', () => {
    for (const relativePath of manualFiles) {
      const sql = fs.readFileSync(path.join(root, relativePath), 'utf8')
      const useStatement = 'USE `' + databaseName + '`;'
      expect(sql.startsWith(`--`)).toBe(true)
      expect(sql).toContain(useStatement)
      expect(sql.split(useStatement).length - 1).toBe(1)
      expect(sql).toContain('SELECT DATABASE() AS selected_database;')
      expect(sql).not.toMatch(/^\s*(?:DROP(?!\s+TEMPORARY\s+TABLE\b)|TRUNCATE)\b/im)
      expect(sql).not.toMatch(/(?:password|secret|token|api[_-]?key)\s*[:=]\s*['"][^'"]+/i)
      expect(sql).not.toMatch(/\b(?:FROM|JOIN|INTO|UPDATE|REFERENCES)\s+`?(?:schema_migrations|users|services|billing_items|technical_rules)`?(?!\s*\.)/i)
      if (relativePath.includes('precheck') || relativePath.includes('verify')) expect(sql).toMatch(new RegExp(`table_schema\\s*=\\s*'${databaseName}'`, 'i'))
    }
  })

  it('qualifica referências das tabelas da aplicação nos SQLs manuais', () => {
    const sql = fs.readFileSync(path.join(root, 'database/updates/003_complete_engine_service_seed.sql'), 'utf8')
    expect(sql).toContain(`UPDATE \`${databaseName}\`.\`service_form_fields\``)
    expect(sql).toContain(`INSERT INTO \`${databaseName}\`.\`service_query_mappings\``)
    expect(sql).toContain(`INSERT INTO \`${databaseName}\`.\`schema_migrations\``)
    expect(sql).not.toMatch(/\b(?:FROM|JOIN|INTO|UPDATE|REFERENCES)\s+`?schema_migrations`?(?!\s*\.)/i)
    expect(sql).not.toMatch(/\b(?:FROM|JOIN|INTO|UPDATE|REFERENCES)\s+`?(?:services|users|billing_items|technical_rules)`?(?!\s*\.)/i)
  })

  it('mantém a migration canônica portável e o instalador completo atualizado', () => {
    const canonical = fs.readFileSync(path.join(root, 'migrations/003_complete_engine_service_seed.sql'), 'utf8')
    const canonical002 = fs.readFileSync(path.join(root, 'migrations/002_services_pricing_rules.sql'), 'utf8')
    const install = fs.readFileSync(path.join(root, 'database/install.sql'), 'utf8')
    expect(canonical).not.toContain(databaseName)
    expect(canonical002).not.toContain(databaseName)
    expect(install).toContain('003_complete_engine_service_seed.sql')
    expect(install).toContain("'PERCENT_VARIATION'")
    expect(install).toContain("'ITL_CSV_INSPECTION'")
  })

  it('valida os literais JSON reais da Migration 010', () => {
    const output = execFileSync(process.execPath, ['scripts/validate-migration-inserts.mjs', 'migrations/010_suspension_modification_catalog.sql'], { cwd: root, encoding: 'utf8' })
    expect(output).toContain('literais JSON SQL verificados; sintaxe JSON aprovada.')
  })
  it('valida a Migration 011 sem execução remota', () => {
    const output = execFileSync(process.execPath, ['scripts/validate-migration-inserts.mjs', 'migrations/011_suspension_form_usability.sql'], { cwd: root, encoding: 'utf8' })
    expect(output).toContain('ordem de criação e uso das tabelas aprovada.')
    expect(output).toContain('literais JSON SQL verificados; sintaxe JSON aprovada.')
    for (const relativePath of ['database/updates/011_suspension_form_usability_precheck.sql', 'database/updates/011_suspension_form_usability_verify.sql']) {
      const sql = fs.readFileSync(path.join(root, relativePath), 'utf8')
      expect(sql).not.toMatch(/\b(?:PREPARE|EXECUTE|DEALLOCATE\s+PREPARE)\b/i)
    }
  })
  it('valida a Migration 012 de semântica dos checklists', () => {
    const output = execFileSync(process.execPath, ['scripts/validate-migration-inserts.mjs', 'migrations/012_suspension_checklist_semantics.sql'], { cwd: root, encoding: 'utf8' })
    expect(output).toContain('literais JSON SQL verificados; sintaxe JSON aprovada.')
    for (const relativePath of ['database/updates/012_suspension_checklist_semantics_precheck.sql', 'database/updates/012_suspension_checklist_semantics_verify.sql']) {
      const sql = fs.readFileSync(path.join(root, relativePath), 'utf8')
      expect(sql).not.toMatch(/\b(?:PREPARE|EXECUTE|DEALLOCATE\s+PREPARE)\b/i)
    }
  })
  it('valida a Migration 014 de cache veicular sem execução remota', () => {
    const output = execFileSync(process.execPath, ['scripts/validate-migration-inserts.mjs', 'migrations/014_simples_api_vehicle_lookup_cache.sql'], { cwd: root, encoding: 'utf8' })
    expect(output).toContain('ordem de criação e uso das tabelas aprovada.')
    for (const relativePath of ['database/updates/014_simples_api_vehicle_lookup_cache_precheck.sql', 'database/updates/014_simples_api_vehicle_lookup_cache_verify.sql']) {
      const sql = fs.readFileSync(path.join(root, relativePath), 'utf8')
      expect(sql).not.toMatch(/\b(?:PREPARE|EXECUTE|DEALLOCATE\s+PREPARE)\b/i)
    }
    expect(fs.readFileSync(path.join(root, 'database/updates/014_simples_api_vehicle_lookup_cache.sql'), 'utf8')).toContain('simples_api_enabled')
  })
  it('mantém a Migration 013 fora do fluxo ativo', () => {
    expect(fs.existsSync(path.join(root, 'migrations/013_suspension_documentation_fields.sql'))).toBe(false)
    expect(fs.readFileSync(path.join(root, 'database/install.sql'), 'utf8')).not.toContain('013_suspension_documentation_fields')
    expect(fs.readFileSync(path.join(root, 'scripts/generate-hostinger-sql.mjs'), 'utf8')).not.toContain('013_suspension_documentation_fields')
  })
  it('valida a Migration 016 de orçamentos persistentes', () => {
    const output = execFileSync(process.execPath, ['scripts/validate-migration-inserts.mjs', 'migrations/016_persistent_budgets.sql'], { cwd: root, encoding: 'utf8' })
    expect(output).toContain('ordem de criação e uso das tabelas aprovada.')
    expect(output).toContain('registro de schema_migrations ocorre após os demais comandos.')
    for (const relativePath of ['database/updates/016_persistent_budgets_precheck.sql', 'database/updates/016_persistent_budgets_verify.sql']) {
      const sql = fs.readFileSync(path.join(root, relativePath), 'utf8')
      expect(sql).not.toMatch(/\b(?:PREPARE|EXECUTE|DEALLOCATE\s+PREPARE)\b/i)
      expect(sql).not.toContain('``u891593158_doc`')
    }
    const migration = fs.readFileSync(path.join(root, 'database/updates/016_persistent_budgets.sql'), 'utf8')
    expect(migration).toContain('CREATE TABLE IF NOT EXISTS `u891593158_doc`.`budget_public_tokens`')
    expect(migration.indexOf('CREATE TABLE IF NOT EXISTS `u891593158_doc`.`budget_public_tokens`')).toBeGreaterThan(migration.indexOf('CREATE TABLE IF NOT EXISTS `u891593158_doc`.`budgets`'))
  })
  it('valida a Migration 017 de pedidos e pagamentos', () => {
    const output = execFileSync(process.execPath, ['scripts/validate-migration-inserts.mjs', 'migrations/017_orders_payments.sql'], { cwd: root, encoding: 'utf8' })
    expect(output).toContain('ordem de criação e uso das tabelas aprovada.')
    expect(output).toContain('registro de schema_migrations ocorre após os demais comandos.')
    const install = fs.readFileSync(path.join(root, 'database/install.sql'), 'utf8')
    expect(install).toContain('017_orders_payments.sql')
    for (const relativePath of ['database/updates/017_orders_payments_precheck.sql', 'database/updates/017_orders_payments_verify.sql']) {
      const sql = fs.readFileSync(path.join(root, relativePath), 'utf8')
      expect(sql).not.toMatch(/\b(?:PREPARE|EXECUTE|DEALLOCATE\s+PREPARE)\b/i)
      expect(sql).not.toContain('``u891593158_doc`')
      expect(sql).toMatch(/table_schema\s*=\s*'u891593158_doc'/i)
    }
  })
  it('valida a Migration 024 de segregação financeira sem execução remota', () => {
    const output = execFileSync(process.execPath, ['scripts/validate-migration-inserts.mjs', 'migrations/024_partner_wallet_environments.sql'], { cwd: root, encoding: 'utf8' })
    expect(output).toContain('ordem de criação e uso das tabelas aprovada.')
    expect(output).toContain('registro de schema_migrations ocorre após os demais comandos.')
    expect(fs.readFileSync(path.join(root, 'database/install.sql'), 'utf8')).toContain('partner_wallet_balances')
    for (const relativePath of ['database/updates/024_partner_wallet_environments_precheck.sql', 'database/updates/024_partner_wallet_environments_verify.sql']) {
      const sql = fs.readFileSync(path.join(root, relativePath), 'utf8')
      expect(sql).not.toMatch(/\b(?:PREPARE|EXECUTE|DEALLOCATE\s+PREPARE)\b/i)
      expect(sql).not.toContain('``u891593158_doc`')
      expect(sql).toMatch(/table_schema\s*=\s*'u891593158_doc'/i)
    }
  })

  it('valida a Migration 034 de contratação pelo parceiro sem execução remota', () => {
    const output = execFileSync(process.execPath, ['scripts/validate-migration-inserts.mjs', 'migrations/034_partner_order_checkout.sql'], { cwd: root, encoding: 'utf8' })
    expect(output).toContain('ordem de criação e uso das tabelas aprovada.')
    const install = fs.readFileSync(path.join(root, 'database/install.sql'), 'utf8')
    expect(install).toContain('034_partner_order_checkout.sql')
    for (const relativePath of ['database/updates/034_partner_order_checkout_precheck.sql', 'database/updates/034_partner_order_checkout.sql', 'database/updates/034_partner_order_checkout_verify.sql']) {
      const sql = fs.readFileSync(path.join(root, relativePath), 'utf8')
      expect(sql).not.toMatch(/^\s*(?:DROP|TRUNCATE|PREPARE|EXECUTE|DEALLOCATE\s+PREPARE)\b/im)
      expect(sql).toMatch(/table_schema\s*=\s*'u891593158_doc'/i)
    }
  })

  it('valida a Migration 043 de transferência sem SQL remoto', () => {
    const output = execFileSync(process.execPath, ['scripts/validate-migration-inserts.mjs', 'migrations/043_vehicle_transfer.sql'], { cwd: root, encoding: 'utf8' })
    expect(output).toContain('ordem de criação e uso das tabelas aprovada.')
    expect(output).toContain('literais JSON SQL verificados; sintaxe JSON aprovada.')
    expect(fs.readFileSync(path.join(root, 'database/install.sql'), 'utf8')).toContain('043_vehicle_transfer.sql')
    for (const relativePath of [
      'database/updates/043_vehicle_transfer_precheck.sql',
      'database/updates/043_vehicle_transfer.sql',
      'database/updates/043_vehicle_transfer_verify.sql',
      'database/hostinger/despachante-autos/043_vehicle_transfer_precheck.sql',
      'database/hostinger/despachante-autos/043_vehicle_transfer.sql',
      'database/hostinger/despachante-autos/043_vehicle_transfer_verify.sql'
    ]) {
      const sql = fs.readFileSync(path.join(root, relativePath), 'utf8')
      expect(sql).not.toMatch(/^\s*(?:DROP|TRUNCATE|PREPARE|EXECUTE|DEALLOCATE\s+PREPARE)\b/im)
      expect(sql).toMatch(/u891593158_(?:doc|despachante)/i)
    }
    const migration = fs.readFileSync(path.join(root, 'migrations/043_vehicle_transfer.sql'), 'utf8')
    expect(migration).toContain("'VEHICLE_TRANSFER_SERVICE_FEE'")
    expect(migration).toContain('7000')
    expect(migration).toContain("'transfer.debt_consultation'")
    expect(migration).toContain("'DEBT_REVIEW'")
  })
})
