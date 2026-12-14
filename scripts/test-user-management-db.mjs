/* global process, console, URL, fetch */
import assert from 'node:assert/strict'
import express from 'express'
import mysql from 'mysql2/promise'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'

const databaseUrl = process.env.USER_MANAGEMENT_TEST_DATABASE_URL
if (!databaseUrl) throw new Error('USER_MANAGEMENT_TEST_DATABASE_URL é obrigatório e deve apontar para uma instância descartável local.')
const parsedUrl = new URL(databaseUrl)
if (!['127.0.0.1', 'localhost', '::1'].includes(parsedUrl.hostname)) throw new Error('O teste de gestão de usuários aceita somente banco local.')
const databaseName = decodeURIComponent(parsedUrl.pathname.replace(/^\//, ''))
if (!/^user_management_test_[a-z0-9_]+$/i.test(databaseName)) throw new Error('O banco de teste deve usar o prefixo user_management_test_.')
process.env.DATABASE_URL = databaseUrl
process.env.APP_ENV = 'development'
process.env.PUBLIC_APP_URL = 'http://127.0.0.1:4173'

const { closeDatabasePool } = await import('../server/database.js')
const { convertUser, createUserManagementRouter } = await import('../server/user-management.js')

const connection = await mysql.createConnection(databaseUrl)
const adminId = randomUUID()
const ids = []
const keep = (value) => { ids.push(value); return value }

async function query(sql, params = []) { await connection.execute(sql, params) }
async function row(sql, params = []) { const [rows] = await connection.execute(sql, params); return rows[0] || null }
async function user(role, status = 'ACTIVE') {
  const id = keep(randomUUID())
  await query('INSERT INTO users (id,role,status,name,email,password_hash) VALUES (?,?,?,?,?,?)', [id, role, status, `${role} ${id.slice(0, 6)}`, `${id}@example.test`, 'hash'])
  return id
}
async function company(status = 'ACTIVE') {
  const id = keep(randomUUID())
  await query('INSERT INTO partner_companies (id,person_type,legal_name,cpf_cnpj,responsible_name,email,whatsapp,segment,status) VALUES (?,?,?,?,?,?,?,?,?)', [id, 'PF', `Empresa ${id.slice(0, 6)}`, id.replace(/-/g, '').slice(0, 14), 'Responsável', `${id}@example.test`, '11999999999', 'Automotivo', status])
  return id
}
async function member(companyId, userId, role = 'OWNER') { await query('INSERT INTO company_members (company_id,user_id,company_role) VALUES (?,?,?)', [companyId, userId, role]) }
async function representativeProfile(userId, code = `REP${userId.slice(0, 8)}`) { await query('INSERT INTO representative_profiles (user_id,referral_code,commission_amount_cents) VALUES (?,?,?)', [userId, code, 7500]) }
async function activeLink(representativeUserId, partnerCompanyId) { await query("INSERT INTO representative_partner_links (id,representative_user_id,partner_company_id,status,source) VALUES (?,?,?,'ACTIVE','TEST')", [randomUUID(), representativeUserId, partnerCompanyId]) }
async function schema() {
  await query('SET FOREIGN_KEY_CHECKS=0')
  for (const name of ['audit_logs','google_identities','sessions','withdrawal_requests','wallet_ledger','partner_wallet_balances','representative_partner_links','representative_referral_sequences','representative_profiles','client_profiles','company_members','partner_companies','commission_settings','users']) await query(`DROP TABLE IF EXISTS ${name}`)
  await query('SET FOREIGN_KEY_CHECKS=1')
  await query(`CREATE TABLE users (id CHAR(36) PRIMARY KEY,role VARCHAR(24) NOT NULL,status VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',name VARCHAR(180) NOT NULL,cpf VARCHAR(14) NULL,email VARCHAR(255) NOT NULL UNIQUE,whatsapp VARCHAR(30) NULL,password_hash VARCHAR(255) NOT NULL,approved_at DATETIME NULL,approved_by CHAR(36) NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`)
  await query(`CREATE TABLE partner_companies (id CHAR(36) PRIMARY KEY,person_type VARCHAR(2) NOT NULL,legal_name VARCHAR(180) NOT NULL,trade_name VARCHAR(180) NULL,cpf_cnpj VARCHAR(18) NOT NULL UNIQUE,responsible_name VARCHAR(180) NOT NULL,email VARCHAR(255) NOT NULL,whatsapp VARCHAR(30) NOT NULL,zip_code VARCHAR(10) NULL,address VARCHAR(180) NULL,address_number VARCHAR(20) NULL,complement VARCHAR(120) NULL,neighborhood VARCHAR(120) NULL,city VARCHAR(120) NULL,state CHAR(2) NULL,segment VARCHAR(80) NOT NULL,status VARCHAR(24) NOT NULL DEFAULT 'PENDING',rejection_reason VARCHAR(500) NULL,approved_at DATETIME NULL,approved_by CHAR(36) NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`)
  await query(`CREATE TABLE company_members (company_id CHAR(36) NOT NULL,user_id CHAR(36) NOT NULL,company_role VARCHAR(24) NOT NULL DEFAULT 'COLLABORATOR',created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(company_id,user_id))`)
  await query('CREATE TABLE client_profiles (user_id CHAR(36) PRIMARY KEY,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)')
  await query(`CREATE TABLE sessions (id CHAR(36) PRIMARY KEY,user_id CHAR(36) NOT NULL,revoked_at DATETIME NULL,expires_at DATETIME NOT NULL,token_hash CHAR(64) NOT NULL,csrf_token_hash CHAR(64) NOT NULL)`)
  await query(`CREATE TABLE google_identities (id CHAR(36) PRIMARY KEY,user_id CHAR(36) NOT NULL,google_sub VARCHAR(255) NOT NULL UNIQUE)`)
  await query(`CREATE TABLE representative_profiles (user_id CHAR(36) PRIMARY KEY,cpf_cnpj VARCHAR(18) NULL,city VARCHAR(120) NULL,state CHAR(2) NULL,referral_code VARCHAR(32) NOT NULL UNIQUE,public_referral_number INT UNSIGNED NULL UNIQUE,commission_amount_cents BIGINT NOT NULL DEFAULT 7500,commission_enabled TINYINT(1) NOT NULL DEFAULT 1,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`)
  await query('CREATE TABLE representative_referral_sequences (id TINYINT UNSIGNED PRIMARY KEY,next_number INT UNSIGNED NOT NULL DEFAULT 1001,updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)')
  await query('INSERT INTO representative_referral_sequences (id,next_number) VALUES (1,1001)')
  await query(`CREATE TABLE representative_partner_links (id CHAR(36) PRIMARY KEY,representative_user_id CHAR(36) NOT NULL,partner_company_id CHAR(36) NOT NULL,status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',source VARCHAR(32) NOT NULL DEFAULT 'ADMIN',assigned_by CHAR(36) NULL,started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,ended_at DATETIME NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`)
  await query('CREATE TABLE commission_settings (id CHAR(36) PRIMARY KEY,representative_default_amount_cents BIGINT UNSIGNED NOT NULL DEFAULT 7500)')
  await query("INSERT INTO commission_settings (id,representative_default_amount_cents) VALUES ('45000000-0000-4000-8000-000000000001',7500)")
  await query(`CREATE TABLE partner_wallet_balances (id CHAR(36) PRIMARY KEY,partner_company_id CHAR(36) NULL,beneficiary_user_id CHAR(36) NULL,financial_environment VARCHAR(16) NOT NULL,available_cents BIGINT NOT NULL DEFAULT 0,reserved_cents BIGINT NOT NULL DEFAULT 0,UNIQUE KEY uq_wallet_balance_beneficiary_environment (beneficiary_user_id,financial_environment))`)
  await query(`CREATE TABLE wallet_ledger (id CHAR(36) PRIMARY KEY,partner_company_id CHAR(36) NULL,beneficiary_user_id CHAR(36) NULL,entry_type VARCHAR(40) NOT NULL,amount_cents BIGINT NOT NULL,financial_environment VARCHAR(16) NOT NULL,description VARCHAR(255) NOT NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`)
  await query(`CREATE TABLE withdrawal_requests (id CHAR(36) PRIMARY KEY,partner_company_id CHAR(36) NULL,beneficiary_user_id CHAR(36) NULL,amount_cents BIGINT NOT NULL,status VARCHAR(24) NOT NULL,financial_environment VARCHAR(16) NOT NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`)
  await query(`CREATE TABLE audit_logs (id BIGINT PRIMARY KEY AUTO_INCREMENT,actor_user_id CHAR(36) NULL,action VARCHAR(80) NOT NULL,entity_type VARCHAR(80) NOT NULL,entity_id CHAR(36) NULL,metadata JSON NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`)
}
async function convert(id, expectedRole, targetRole, extra = {}) {
  return convertUser(id, adminId, { expectedRole, targetRole, confirm: true, reason: `Homologação administrativa ${expectedRole} para ${targetRole}`, ...extra })
}
async function httpUnauthorized() {
  const app = express()
  app.use(createUserManagementRouter({ databaseRequired: (_request, _response, next) => next() }))
  const server = createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const response = await fetch(`http://127.0.0.1:${address.port}/api/admin/user-management`)
  await new Promise((resolve) => server.close(resolve))
  assert.equal(response.status, 401)
}

await schema()
await query('INSERT INTO users (id,role,status,name,email,password_hash) VALUES (?,?,?,?,?,?)', [adminId, 'ADMINISTRATOR', 'ACTIVE', 'Administrador de teste', 'admin@example.test', 'hash'])

const clientPartner = await user('CLIENT')
const partnerResult = await convert(clientPartner, 'CLIENT', 'PARTNER', { company: { personType: 'PF', cpfCnpj: '52998224725', legalName: 'Parceiro convertido', whatsapp: '11999999999', segment: 'Automotivo', status: 'PENDING' } })
assert.equal(partnerResult.role, 'PARTNER')
assert.equal(partnerResult.status, 'PENDING')
assert.equal((await row('SELECT role,status FROM users WHERE id=?', [clientPartner])).status, 'PENDING')

const clientRepresentative = await user('CLIENT')
await convert(clientRepresentative, 'CLIENT', 'REPRESENTATIVE', { commissionAmountCents: 8800 })
assert.equal(Number((await row('SELECT commission_amount_cents FROM representative_profiles WHERE user_id=?', [clientRepresentative])).commission_amount_cents), 8800)

const partnerClient = await user('PARTNER')
const partnerClientReplacement = await user('PARTNER')
const partnerClientCompany = await company()
await member(partnerClientCompany, partnerClient, 'OWNER')
await member(partnerClientCompany, partnerClientReplacement, 'OWNER')
await convert(partnerClient, 'PARTNER', 'CLIENT', { partnerPolicy: 'END' })
assert.equal((await row('SELECT role FROM users WHERE id=?', [partnerClient])).role, 'CLIENT')
assert.equal((await row('SELECT company_role FROM company_members WHERE company_id=? AND user_id=?', [partnerClientCompany, partnerClient])).company_role, 'COLLABORATOR')

const partnerRepresentative = await user('PARTNER')
const partnerRepresentativeReplacement = await user('PARTNER')
const partnerRepresentativeCompany = await company()
await member(partnerRepresentativeCompany, partnerRepresentative, 'OWNER')
await convert(partnerRepresentative, 'PARTNER', 'REPRESENTATIVE', { partnerPolicy: 'TRANSFER', replacementPartnerUserId: partnerRepresentativeReplacement })
assert.equal((await row('SELECT role FROM users WHERE id=?', [partnerRepresentative])).role, 'REPRESENTATIVE')
assert.equal((await row('SELECT company_role FROM company_members WHERE company_id=? AND user_id=?', [partnerRepresentativeCompany, partnerRepresentativeReplacement])).company_role, 'OWNER')

const representativeClient = await user('REPRESENTATIVE')
await representativeProfile(representativeClient, 'REP-CLIENT')
const representativeClientCompany = await company()
await activeLink(representativeClient, representativeClientCompany)
await convert(representativeClient, 'REPRESENTATIVE', 'CLIENT', { linkPolicy: 'END' })
assert.equal((await row('SELECT status FROM representative_partner_links WHERE representative_user_id=?', [representativeClient])).status, 'ENDED')

const representativePartner = await user('REPRESENTATIVE')
await representativeProfile(representativePartner, 'REP-PARTNER')
const replacementRepresentative = await user('REPRESENTATIVE')
await representativeProfile(replacementRepresentative, 'REP-REPLACEMENT')
const representativePartnerCompany = await company()
await activeLink(representativePartner, representativePartnerCompany)
const beforeWallet = { available: 12345, reserved: 600 }
await query('INSERT INTO partner_wallet_balances (id,beneficiary_user_id,financial_environment,available_cents,reserved_cents) VALUES (?,?,?,?,?)', [randomUUID(), representativePartner, 'PRODUCTION', beforeWallet.available, beforeWallet.reserved])
await query('INSERT INTO wallet_ledger (id,beneficiary_user_id,entry_type,amount_cents,financial_environment,description) VALUES (?,?,?,?,?,?)', [randomUUID(), representativePartner, 'COMMISSION_CREDIT', 7500, 'PRODUCTION', 'Crédito histórico'])
await query('INSERT INTO sessions (id,user_id,expires_at,token_hash,csrf_token_hash) VALUES (?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 1 DAY),?,?)', [randomUUID(), representativePartner, 'a'.repeat(64), 'b'.repeat(64)])
await query('INSERT INTO google_identities (id,user_id,google_sub) VALUES (?,?,?)', [randomUUID(), representativePartner, 'google-sub-preserved'])
await convert(representativePartner, 'REPRESENTATIVE', 'PARTNER', { linkPolicy: 'TRANSFER', replacementRepresentativeUserId: replacementRepresentative, company: { personType: 'PF', cpfCnpj: '11144477735', legalName: 'Novo parceiro convertido', whatsapp: '11999999999', segment: 'Automotivo', status: 'PENDING' } })
assert.equal((await row('SELECT status FROM representative_partner_links WHERE representative_user_id=?', [representativePartner])).status, 'ENDED')
assert.equal((await row('SELECT COUNT(*) AS total FROM representative_partner_links WHERE representative_user_id=? AND status=\'ACTIVE\'', [replacementRepresentative])).total, 1)
const walletAfter = await row('SELECT available_cents,reserved_cents FROM partner_wallet_balances WHERE beneficiary_user_id=? AND financial_environment=\'PRODUCTION\'', [representativePartner])
assert.deepEqual({ available: Number(walletAfter.available_cents), reserved: Number(walletAfter.reserved_cents) }, beforeWallet)
assert.equal((await row('SELECT revoked_at IS NOT NULL AS revoked FROM sessions WHERE user_id=?', [representativePartner])).revoked, 1)
assert.equal((await row('SELECT google_sub FROM google_identities WHERE user_id=?', [representativePartner])).google_sub, 'google-sub-preserved')

const blockedPartner = await user('PARTNER')
const blockedCompany = await company()
await member(blockedCompany, blockedPartner, 'OWNER')
await assert.rejects(() => convert(blockedPartner, 'PARTNER', 'CLIENT', { partnerPolicy: 'END' }), (error) => error.code === 'COMPANY_RESPONSIBLE_REQUIRED')
assert.equal((await row('SELECT role FROM users WHERE id=?', [blockedPartner])).role, 'PARTNER')
assert.equal((await row('SELECT company_role FROM company_members WHERE company_id=? AND user_id=?', [blockedCompany, blockedPartner])).company_role, 'OWNER')

const concurrent = await user('CLIENT')
const concurrentResults = await Promise.allSettled([
  convert(concurrent, 'CLIENT', 'REPRESENTATIVE'),
  convert(concurrent, 'CLIENT', 'PARTNER', { company: { personType: 'PF', cpfCnpj: '93541134780', legalName: 'Conversão concorrente', whatsapp: '11999999999', segment: 'Automotivo', status: 'PENDING' } }),
])
assert.equal(concurrentResults.filter((result) => result.status === 'fulfilled').length, 1)
assert.equal(concurrentResults.filter((result) => result.status === 'rejected' && result.reason?.code === 'ROLE_CHANGED_CONCURRENTLY').length, 1)
await httpUnauthorized()

const [[version]] = await connection.query('SELECT VERSION() AS version')
console.log(`user-management-db: seis conversões, rollback, concorrência, financeiro, Google, sessões e autorização aprovados em ${version.version}`)
await closeDatabasePool()
await connection.end()
