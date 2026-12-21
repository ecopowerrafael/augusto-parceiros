/* global console, process */
import express from 'express'
import { knowledgeRouter } from './knowledge/routes.js'
import { library } from './knowledge/store.js'
import { sitemapEntries as knowledgeSitemapEntries } from './knowledge/render.js'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from './config.js'
import { registerBI } from './admin-bi.js'
import { bindGoogle, registerGoogleAuth } from './google-auth.js'
import { classifyDatabaseError, getDatabasePool, isDatabaseConfigured, withTransaction } from './database.js'
import { createPartnerServiceRouter, createPublicServiceRouter, createServiceRouter } from './services.js'
import { createMotorRouter, createPublicMotorRouter } from './motor-flow.js'
import { createSuspensionRouter } from './suspension-flow.js'
import { createModificationsRouter } from './modifications-flow.js'
import { createBudgetRouter } from './budgets.js'
import { createOrderRouter } from './orders.js'
import { createWalletRouter } from './wallet.js'
import { createRepresentativeRouter } from './representatives.js'
import { createConsultationRouter } from './consultations.js'
import { createDocumentTemplateRouter } from './document-templates.js'
import { createDocumentRecognitionProfilesRouter } from './document-recognition-profiles.js'
import { createClientDocumentGenerationRouter, createDocumentGenerationRouter } from './document-generation-routes.js'
import { createOperationalAutomationRouter } from './operational-automation.js'
import { HYBRID_SERVICES, createCommercialConfigRouter, isCommercialBillingReady } from './commercial-config.js'
import { fetchSimplesBalance, normalizeBalanceResponse } from './integrations/simples-api.js'
import { getCredentialMetadata, removeIntegrationCredential, resolveIntegrationCredential, saveIntegrationCredential, SIMPLES_API_INTEGRATION } from './integrations/credentials.js'
import { lookupVehicleByPlate, readLookupSettings } from './integrations/vehicle-lookup.js'
import { createSmtpTransport, isSmtpConfigured, readSmtpConfiguration, smtpErrorLog, smtpFrom } from './integrations/smtp.js'
import { passwordNotificationEmail } from './notification-transports.js'
import { createNotificationRouter } from './notification-routes.js'
import { diagnosePrivateDocumentsStorage } from './private-storage.js'
import { isPartnerCompanyStatus, partnerUserStatusForCompanyStatus } from './partner-flow.js'
import { LEGAL_DOCUMENTS, legalDocumentFromRow, legalDocumentKind, legalDocumentText } from './legal-documents.js'
import { COMMISSION_MODELS, evaluateCommission, resolveCommissionConfig, validateCommissionConfig } from './commissions.js'
import { associateReferralVisitor, associateRepresentativeVisitor, ensurePartnerReferral, newReferralVisitor, readReferralVisitor, recordReferralVisit, recordRepresentativeVisit, REFERRAL_COOKIE, REFERRAL_VISITOR_MAX_AGE_SECONDS } from './referrals.js'
import { createBrandConfigRouter, DEFAULT_BRAND_CONFIG, readPublishedBrandConfig } from './brand-config.js'
import { createMarketingMediaRouter } from './marketing-media.js'
import { createUserManagementRouter } from './user-management.js'
import { createVehicleTransferRouter } from './vehicle-transfer.js'
import { buildPublicManifest, inspectPublicBrandImage } from './public-manifest.js'
import { buildSeoAuthorityReport, canonicalUrl, escapeHtml, isAppPage, isIndexable, renderRobots, renderSitemap, renderStructuredData, resolveSeoPage, seoPreset } from './public-seo.js'
import seoRoutes from '../shared/seo-routes.json' with { type: 'json' }
import {
  assertSameOrigin,
  bcrypt,
  changePasswordSchema,
  clientRegistrationSchema,
  collaboratorRegistrationSchema,
  consumeRateLimit,
  createPasswordResetToken,
  createSession,
  forgotPasswordSchema,
  hashPassword,
  hashToken,
  issuePasswordReset,
  loadSession,
  loginSchema,
  inferDocumentType,
  normalizeDocument,
  findPasswordRecoveryAccounts,
  normalizeRecoveryIdentifier,
  partnerRegistrationSchema,
  representativeRegistrationSchema,
  passwordPolicyError,
  publicUser,
  requireAuth,
  requireCsrf,
  requireRole,
  resetPasswordSchema,
  revokeSession,
  validationError,
  verifyPassword,
  writeAudit,
  writeAuditWithExecutor,
} from './auth.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dist = path.resolve(__dirname, '../dist')
const indexFile = path.join(dist, 'index.html')
const app = express()
const installationSeo = { preset: seoPreset(config.publicBaseUrl), publicBaseUrl: config.publicBaseUrl }

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const databaseRequired = (_request, response, next) => isDatabaseConfigured() ? next() : response.status(503).json({ error: 'DATABASE_NOT_CONFIGURED' })
const activeAccount = (request, response, next) => request.auth?.user.status === 'ACTIVE' ? next() : response.status(403).json({ error: 'ACCOUNT_NOT_ACTIVE' })
app.disable('x-powered-by')
app.set('trust proxy', 1)
app.use('/api/orders', express.json({ limit: '14mb' }))
app.put('/api/admin/brand-config/draft', express.json({ limit: '2mb' }))
app.use(express.json({ limit: '100kb' }))
app.use((request, response, next) => {
  request.requestId = String(request.headers['x-request-id'] || randomUUID()).slice(0, 80)
  response.setHeader('X-Request-ID', request.requestId)
  if (!config.allowIndexing || request.path.startsWith('/api/')) response.setHeader('X-Robots-Tag', 'noindex, nofollow')
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  response.setHeader('X-Frame-Options', 'SAMEORIGIN')
  next()
})
app.use(asyncRoute(async (request, _response, next) => {
  request.auth = await loadSession(request)
  next()
}))

if (installationSeo.preset === 'despachante') app.use(knowledgeRouter({ databaseRequired, activeAccount, metadata: renderPublicMetadata }))

app.get('/api/health', (_request, response) => response.json({ status: 'ok', environment: config.appEnv, version: config.version }))
app.get('/api/runtime-config', asyncRoute(async (_request, response) => {
  let brand = DEFAULT_BRAND_CONFIG
  try { brand = await readPublishedBrandConfig() } catch (error) { console.warn(JSON.stringify({ event: 'brand_config_fallback', code: error.code || 'BRAND_CONFIG_READ_FAILED' })) }
  response.set('Cache-Control', 'no-store, no-cache, must-revalidate')
  response.set('Vary', 'Cookie')
  response.json({ appEnv: config.appEnv, version: config.version, allowIndexing: config.allowIndexing, brand })
}))
app.get('/api/legal/:kind', asyncRoute(async (request, response) => {
  const document = LEGAL_DOCUMENTS[request.params.kind]
  if (!document) return response.status(404).json({ error: 'LEGAL_DOCUMENT_NOT_FOUND' })
  try {
    const type = legalDocumentKind(request.params.kind)
    const [[published]] = await getDatabasePool().execute('SELECT id, document_type, version, title, content, status, published_at, created_at FROM legal_documents WHERE document_type = ? AND status = \'PUBLISHED\' ORDER BY published_at DESC, created_at DESC LIMIT 1', [type])
    if (published) return response.json({ title: published.title, version: published.version, content: published.content })
  } catch (error) {
    if (!['ER_NO_SUCH_TABLE', 'DATABASE_CONFIG_MISSING', 'DATABASE_CONFIG_INVALID'].includes(error.code)) throw error
  }
  return response.json({ title: document.title, version: document.version, content: legalDocumentText(document) })
}))
app.get('/api/robots-diagnostic', requireRole('ADMINISTRATOR'), (_request, response) => response.json({ indexingAllowed: config.allowIndexing }))
app.get('/api/admin/seo-authority', databaseRequired, requireRole('ADMINISTRATOR'), activeAccount, asyncRoute(async (_request, response) => {
  response.set('Cache-Control', 'private, no-store')
  response.json(buildSeoAuthorityReport(await library(undefined, true)))
}))

app.get('/robots.txt', (_request, response) => {
  response.set('Cache-Control', 'no-cache').type('text/plain').send(renderRobots(config.publicBaseUrl, config.allowIndexing))
})
app.get('/sitemap.xml', asyncRoute(async (_request, response) => {
  const brand = config.allowIndexing ? await readPublishedBrandConfig() : DEFAULT_BRAND_CONFIG
  response.set('Cache-Control', 'no-store, no-cache, must-revalidate').type('application/xml').send(renderSitemap(brand, config.publicBaseUrl, config.allowIndexing, config.allowIndexing && installationSeo.preset === 'despachante' ? knowledgeSitemapEntries(await library()) : []))
}))
app.get(['/manifest.json', '/manifest.webmanifest'], asyncRoute(async (_request, response) => {
  response.set('Cache-Control', 'no-store, no-cache, must-revalidate')
  const brand = await readPublishedBrandConfig()
  const manifest = await buildPublicManifest(brand, config.version, dist)
  response.type('application/manifest+json').send(JSON.stringify(manifest))
}))

app.get('/api/auth/me', databaseRequired, (request, response) => {
  if (!request.auth) return response.json({ authenticated: false })
  return response.json({ authenticated: true, user: request.auth.user })
})

app.get('/api/auth/csrf', databaseRequired, requireAuth, asyncRoute(async (request, response) => {
  const rawCsrf = createPasswordResetToken()
  await getDatabasePool().execute('UPDATE sessions SET csrf_token_hash = ? WHERE id = ?', [hashToken(rawCsrf), request.auth.sessionId])
  response.json({ csrfToken: rawCsrf })
}))

const registration = registerGoogleAuth(app, { databaseRequired, activeAccount, attachVisitor, createClient })

async function attachVisitor(connection, request, clientUserId) {
  const visitorId = readReferralVisitor(request)
  if (!visitorId) return
  // Serialize competing logins. Never override a direct or partner attribution.
  await connection.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [clientUserId])
  const [[direct]] = await connection.execute('SELECT id FROM representative_client_referrals WHERE client_user_id = ? LIMIT 1 FOR UPDATE', [clientUserId])
  if (direct) return
  const partner = await associateReferralVisitor(connection, { visitorId, clientUserId })
  if (partner.associated || partner.retained) return
  const [[existing]] = await connection.execute('SELECT id FROM referral_attributions WHERE client_user_id = ? LIMIT 1 FOR UPDATE', [clientUserId])
  if (!existing) await associateRepresentativeVisitor(connection, { visitorId, clientUserId })
}

async function createClient(connection, request, data, identity) {
  const userId = cryptoRandomId()
  const email = data.email.toLowerCase()
  const passwordHash = identity ? null : await hashPassword(data.password)
  await connection.execute(
    `INSERT INTO users (id, role, status, name, cpf, email, whatsapp, password_hash, terms_accepted_at, privacy_acknowledged_at)
     VALUES (?, 'CLIENT', 'ACTIVE', ?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
    [userId, data.name, data.cpf ?? null, email, data.whatsapp ?? null, passwordHash],
  )
  await connection.execute('INSERT INTO client_profiles (user_id) VALUES (?)', [userId])
  if (identity) await bindGoogle(connection, userId, identity.sub)
  await attachVisitor(connection, request, userId)
  return { id: userId, role: 'CLIENT', status: 'ACTIVE', name: data.name, email, cpf: data.cpf ?? null, whatsapp: data.whatsapp ?? null }
}

app.post('/api/auth/register/client', databaseRequired, registration('client', clientRegistrationSchema), asyncRoute(async (request, response) => {
  if (!await consumeRateLimit(`register-client:${request.ip}`, 5, 900)) return response.status(429).json({ error: 'TOO_MANY_REQUESTS' })
  try {
    const user = await withTransaction(connection => createClient(connection, request, request.registration))
    const csrfToken = await createSession(user, request, response)
    return response.status(201).json({ user, csrfToken })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'REGISTRATION_CONFLICT' })
    throw error
  }
}))

app.post('/api/auth/register/partner', databaseRequired, registration('partner', partnerRegistrationSchema), asyncRoute(async (request, response) => {
  if (!await consumeRateLimit(`register-partner:${request.ip}`, 5, 900)) return response.status(429).json({ error: 'TOO_MANY_REQUESTS' })
  const data = request.registration
  const document = normalizeDocument(data.cpfCnpj)
  const inferredPersonType = inferDocumentType(document)
  if (!inferredPersonType) return response.status(400).json({ error: 'INVALID_DOCUMENT' })
  if (data.personType && data.personType !== inferredPersonType) return response.status(400).json({ error: 'DOCUMENT_TYPE_MISMATCH' })
  const email = data.email.toLowerCase()
  try {
    const user = await withTransaction(async (connection) => {
      const userId = cryptoRandomId()
      const companyId = cryptoRandomId()
      const passwordHash = request.googleIdentity ? null : await hashPassword(data.password)
      await connection.execute(
        `INSERT INTO users (id, role, status, name, email, whatsapp, password_hash, terms_accepted_at, privacy_acknowledged_at)
         VALUES (?, 'PARTNER', 'PENDING', ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`,
        [userId, data.responsibleName, email, data.whatsapp, passwordHash],
      )
      await connection.execute(
        `INSERT INTO partner_companies (id, person_type, legal_name, trade_name, cpf_cnpj, responsible_name, email, whatsapp, zip_code, address, address_number, complement, neighborhood, city, state, segment)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [companyId, inferredPersonType, data.legalName, data.tradeName || null, document, data.responsibleName, email, data.whatsapp, data.zipCode || null, data.address || null, data.addressNumber || null, data.complement || null, data.neighborhood || null, data.city || null, data.state, data.segment],
      )
      await connection.execute('INSERT INTO company_members (company_id, user_id, company_role) VALUES (?, ?, \'OWNER\')', [companyId, userId])
      if (data.representativeReferralCode) {
        try {
          const [[representative]] = await connection.execute("SELECT user_id FROM representative_profiles rp JOIN users u ON u.id = rp.user_id WHERE rp.referral_code = ? AND u.role = 'REPRESENTATIVE' AND u.status = 'ACTIVE' LIMIT 1", [data.representativeReferralCode])
          if (representative) await connection.execute("INSERT INTO representative_partner_links (id, representative_user_id, partner_company_id, status, source) VALUES (?, ?, ?, 'ACTIVE', 'REFERRAL')", [cryptoRandomId(), representative.user_id, companyId])
        } catch (error) { if (!['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR'].includes(error.code)) throw error }
      }
      if (request.googleIdentity) await bindGoogle(connection, userId, request.googleIdentity.sub)
      return { id: userId, role: 'PARTNER', status: 'PENDING', name: data.responsibleName, email, cpf: null, whatsapp: data.whatsapp, companyId }
    })
    const csrfToken = await createSession(user, request, response)
    return response.status(201).json({ user, csrfToken, status: 'PENDING_APPROVAL' })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'REGISTRATION_CONFLICT' })
    throw error
  }
}))

app.post('/api/auth/register/representative', databaseRequired, registration('representative', representativeRegistrationSchema), asyncRoute(async (request, response) => {
  if (!await consumeRateLimit(`register-representative:${request.ip}`, 5, 900)) return response.status(429).json({ error: 'TOO_MANY_REQUESTS' })
  const data = request.registration; const email = data.email.toLowerCase(); const document = normalizeDocument(data.cpfCnpj)
  try {
    const user = await withTransaction(async (connection) => {
      const userId = randomUUID(); const referralCode = `REP${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`; const passwordHash = request.googleIdentity ? null : await hashPassword(data.password); const [[commissionSettings]] = await connection.execute('SELECT representative_default_amount_cents FROM commission_settings WHERE id = ? LIMIT 1', ['45000000-0000-4000-8000-000000000001'])
      await connection.execute(`INSERT INTO users (id, role, status, name, cpf, email, whatsapp, password_hash, terms_accepted_at, privacy_acknowledged_at) VALUES (?, 'REPRESENTATIVE', 'PENDING', ?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())`, [userId, data.name, document || null, email, data.whatsapp, passwordHash])
      await connection.execute('INSERT INTO representative_profiles (user_id, cpf_cnpj, city, state, referral_code, commission_amount_cents) VALUES (?, ?, ?, ?, ?, ?)', [userId, document || null, data.city || null, data.state, referralCode, Number(commissionSettings?.representative_default_amount_cents || 7500)])
      if (request.googleIdentity) await bindGoogle(connection, userId, request.googleIdentity.sub)
      return { id: userId, role: 'REPRESENTATIVE', status: 'PENDING', name: data.name, email, cpf: document || null, whatsapp: data.whatsapp }
    })
    const csrfToken = await createSession(user, request, response); return response.status(201).json({ user, csrfToken, status: 'PENDING_APPROVAL' })
  } catch (error) { if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'REGISTRATION_CONFLICT' }); throw error }
}))

app.get('/api/public/representative-program', databaseRequired, asyncRoute(async (_request, response) => {
  const [[settings]] = await getDatabasePool().execute('SELECT representative_default_amount_cents FROM commission_settings WHERE id = ? LIMIT 1', ['45000000-0000-4000-8000-000000000001'])
  response.json({ commissionAmountCents: Number(settings?.representative_default_amount_cents || 0) })
}))

app.post('/api/auth/login', databaseRequired, asyncRoute(async (request, response) => {
  if (!assertSameOrigin(request)) return response.status(403).json({ error: 'ORIGIN_NOT_ALLOWED' })
  const parsed = loginSchema.safeParse(request.body)
  if (!parsed.success) return response.status(400).json(validationError(parsed.error))
  const email = parsed.data.email.toLowerCase()
  if (!await consumeRateLimit(`login:${request.ip}:${email}`, 8, 900)) return response.status(429).json({ error: 'TOO_MANY_REQUESTS' })
  const [rows] = await getDatabasePool().execute('SELECT id, role, status, name, email, cpf, whatsapp, password_hash FROM users WHERE email = ? LIMIT 1', [email])
  const user = rows[0]
  const valid = user?.password_hash ? await verifyPassword(parsed.data.password, user.password_hash) : await bcrypt.compare(parsed.data.password, '$2b$12$P8sShDEiMudMS8KHptdtEuvg3TeNonKxaLu6TCBtvKUV15zY5.UIC')
  if (!user?.password_hash || !valid || ['SUSPENDED', 'DISABLED'].includes(user.status)) return response.status(401).json({ error: 'INVALID_CREDENTIALS' })
  if (user.role === 'CLIENT') await withTransaction(connection => attachVisitor(connection, request, user.id))
  await getDatabasePool().execute('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?', [user.id])
  const csrfToken = await createSession(publicUser(user), request, response)
  return response.json({ user: publicUser(user), csrfToken })
}))

app.post('/api/auth/logout', databaseRequired, requireAuth, asyncRoute(async (request, response) => {
  if (!assertSameOrigin(request)) return response.status(403).json({ error: 'ORIGIN_NOT_ALLOWED' })
  await revokeSession(request)
  response.setHeader('Set-Cookie', 'doc_motor_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0')
  return response.status(204).send()
}))

app.post('/api/auth/change-password', databaseRequired, requireAuth, requireCsrf, asyncRoute(async (request, response) => {
  const parsed = changePasswordSchema.safeParse(request.body)
  if (!parsed.success) return response.status(400).json(validationError(parsed.error))
  const policyMessage = passwordPolicyError(parsed.data.newPassword, request.auth.user.role)
  if (policyMessage) return response.status(400).json({ error: 'VALIDATION_ERROR', fields: [{ field: 'newPassword', message: policyMessage }] })
  const [rows] = await getDatabasePool().execute('SELECT password_hash FROM users WHERE id = ? LIMIT 1', [request.auth.user.id])
  if (!rows[0] || !await verifyPassword(parsed.data.currentPassword, rows[0].password_hash)) return response.status(400).json({ error: 'CURRENT_PASSWORD_INVALID' })
  await getDatabasePool().execute('UPDATE users SET password_hash = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [await hashPassword(parsed.data.newPassword), request.auth.user.id])
  await getDatabasePool().execute('UPDATE sessions SET revoked_at = UTC_TIMESTAMP() WHERE user_id = ? AND id <> ?', [request.auth.user.id, request.auth.sessionId])
  return response.json({ status: 'ok' })
}))

app.get('/api/support/contact', databaseRequired, asyncRoute(async (_request, response) => {
  const [[settings]] = await getDatabasePool().execute('SELECT support_whatsapp, support_email FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001'])
  response.json({ whatsapp: String(settings?.support_whatsapp || '').replace(/\D/g, ''), email: String(settings?.support_email || '') })
}))

app.post('/api/auth/forgot-password', databaseRequired, asyncRoute(async (request, response) => {
  if (!assertSameOrigin(request)) return response.status(403).json({ error: 'ORIGIN_NOT_ALLOWED' })
  const parsed = forgotPasswordSchema.safeParse(request.body)
  if (!parsed.success) return response.status(400).json(validationError(parsed.error))
  const generic = { status: 'ok', message: 'Se os dados estiverem cadastrados, enviaremos um link de recuperação para o seu e-mail.' }
  try {
    if (!await consumeRateLimit(`forgot-password:${request.ip}`, 5, 900)) return response.status(429).json({ error: 'TOO_MANY_REQUESTS' })
  } catch (error) {
    console.error(JSON.stringify({ event: 'password_recovery_database_failed', requestId: request.requestId, stage: 'rate_limit', code: error?.code || null, errno: error?.errno || null, sqlState: error?.sqlState || null, classification: classifyDatabaseError(error) }))
    return response.status(503).json({ error: 'PASSWORD_RECOVERY_UNAVAILABLE' })
  }
  const identifier = normalizeRecoveryIdentifier(parsed.data.identifier || parsed.data.email || parsed.data.document)
  let rows
  try { rows = await findPasswordRecoveryAccounts(getDatabasePool(), identifier) } catch (error) {
    console.error(JSON.stringify({ event: 'password_recovery_database_failed', requestId: request.requestId, stage: 'account_lookup', code: error?.code || null, errno: error?.errno || null, sqlState: error?.sqlState || null, classification: classifyDatabaseError(error) }))
    return response.status(503).json({ error: 'PASSWORD_RECOVERY_UNAVAILABLE' })
  }
  if (rows.length !== 1) return response.json(generic)
  let smtp
  try { smtp = await readSmtpConfiguration() } catch (error) {
    console.error(JSON.stringify({ event: 'password_recovery_smtp_unavailable', requestId: request.requestId, stage: 'smtp_configuration', classification: classifyDatabaseError(error), ...smtpErrorLog(error) }))
    return response.json(generic)
  }
  if (!smtp.host || !smtp.from || !smtp.user || !smtp.password) return response.json(generic)
  let token
  try { token = await issuePasswordReset(rows[0].id) } catch (error) {
    console.error(JSON.stringify({ event: 'password_recovery_database_failed', requestId: request.requestId, stage: 'token_issue', code: error?.code || null, errno: error?.errno || null, sqlState: error?.sqlState || null, classification: classifyDatabaseError(error) }))
    return response.json(generic)
  }
  const resetUrl = `${config.publicBaseUrl}/redefinir-senha?token=${encodeURIComponent(token)}`
  // Recuperação de senha é comunicação essencial: em produção ela segue o
  // SMTP administrativo já configurado, independentemente da ativação dos
  // transportes opcionais da central de notificações. Fora de produção,
  // continua sem envio externo.
  if (config.appEnv !== 'production') return response.json(generic)
  try {
    const transporter = createSmtpTransport(smtp)
    const brand = await readPublishedBrandConfig().catch(() => DEFAULT_BRAND_CONFIG)
    const email = await passwordNotificationEmail(getDatabasePool(), rows[0], brand, resetUrl)
    await transporter.sendMail({ from: smtpFrom(smtp), to: rows[0].email, ...email })
  } catch (error) {
    console.error(JSON.stringify({ event: 'password_recovery_email_failed', requestId: request.requestId, ...smtpErrorLog(error) }))
  }
  return response.json(generic)
}))

app.post('/api/auth/reset-password', databaseRequired, asyncRoute(async (request, response) => {
  if (!assertSameOrigin(request)) return response.status(403).json({ error: 'ORIGIN_NOT_ALLOWED' })
  const parsed = resetPasswordSchema.safeParse(request.body)
  if (!parsed.success) return response.status(400).json(validationError(parsed.error))
  const tokenHash = hashToken(parsed.data.token)
  const [rows] = await getDatabasePool().execute('SELECT prt.user_id, u.role FROM password_reset_tokens prt JOIN users u ON u.id = prt.user_id WHERE prt.token_hash = ? AND prt.used_at IS NULL AND prt.expires_at > UTC_TIMESTAMP() LIMIT 1', [tokenHash])
  if (!rows[0]) return response.status(400).json({ error: 'RESET_TOKEN_INVALID' })
  const policyMessage = passwordPolicyError(parsed.data.password, rows[0].role)
  if (policyMessage) return response.status(400).json({ error: 'VALIDATION_ERROR', fields: [{ field: 'password', message: policyMessage }] })
  try {
    await withTransaction(async (connection) => {
      const [lockedRows] = await connection.execute('SELECT prt.id, prt.user_id, u.role FROM password_reset_tokens prt JOIN users u ON u.id = prt.user_id WHERE prt.token_hash = ? AND prt.used_at IS NULL AND prt.expires_at > UTC_TIMESTAMP() LIMIT 1 FOR UPDATE', [tokenHash])
      if (!lockedRows[0]) throw Object.assign(new Error('RESET_TOKEN_INVALID'), { code: 'RESET_TOKEN_INVALID' })
      const [used] = await connection.execute('UPDATE password_reset_tokens SET used_at = UTC_TIMESTAMP() WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()', [tokenHash])
      if (used.affectedRows !== 1) throw Object.assign(new Error('RESET_TOKEN_INVALID'), { code: 'RESET_TOKEN_INVALID' })
      await connection.execute('UPDATE password_reset_tokens SET used_at = UTC_TIMESTAMP() WHERE user_id = ? AND id <> ? AND used_at IS NULL', [lockedRows[0].user_id, lockedRows[0].id])
      await connection.execute('UPDATE users SET password_hash = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [await hashPassword(parsed.data.password), lockedRows[0].user_id])
      await connection.execute('UPDATE sessions SET revoked_at = UTC_TIMESTAMP() WHERE user_id = ?', [lockedRows[0].user_id])
    })
  } catch (error) {
    if (error.code === 'RESET_TOKEN_INVALID') return response.status(400).json({ error: 'RESET_TOKEN_INVALID' })
    throw error
  }
  return response.json({ status: 'ok' })
}))

registerBI(app, { databaseRequired, activeAccount, asyncRoute, environment: config.appEnv === 'production' ? 'PRODUCTION' : 'TEST' })

app.get('/api/admin/summary', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => {
  const pool = getDatabasePool()
  const [userRows] = await pool.query(`SELECT COUNT(*) AS total_users, SUM(role = 'CLIENT') AS total_clients, SUM(role = 'PARTNER') AS total_partner_users FROM users`)
  const [companyRows] = await pool.query(`SELECT COUNT(*) AS total_partners, SUM(status = 'PENDING') AS pending_partners, SUM(status = 'ACTIVE') AS active_partners, SUM(status = 'REJECTED') AS rejected_partners, SUM(status = 'SUSPENDED') AS suspended_partners FROM partner_companies`)
  response.json({ users: userRows[0], partners: companyRows[0] })
}))

app.get('/api/admin/partners', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
  const page = Math.max(1, Number(request.query.page || 1))
  const pageSize = Math.min(50, Math.max(1, Number(request.query.pageSize || 20)))
  const offset = (page - 1) * pageSize
  const status = String(request.query.status || '').toUpperCase()
  const params = []
  const filters = []
  if (request.query.q) { filters.push('(legal_name LIKE ? OR trade_name LIKE ? OR email LIKE ? OR cpf_cnpj LIKE ?)'); const query = `%${String(request.query.q).trim().slice(0, 80)}%`; params.push(query, query, query, query) }
  if (['PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED'].includes(status)) { filters.unshift('status = ?'); params.unshift(status) }
  if (request.query.segment) { filters.push('segment = ?'); params.push(String(request.query.segment).trim().slice(0, 120)) }
  if (request.query.state) { filters.push('state = ?'); params.push(String(request.query.state).trim().toUpperCase().slice(0, 2)) }
  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : ''
  const [rows] = await getDatabasePool().execute(`SELECT id, person_type, legal_name, trade_name, cpf_cnpj, responsible_name, email, whatsapp, zip_code, address, address_number, complement, neighborhood, city, state, segment, status, rejection_reason, created_at FROM partner_companies ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset])
  const [countRows] = await getDatabasePool().query(`SELECT COUNT(*) AS total FROM partner_companies ${where}`, params)
  response.json({ items: rows, page, pageSize, total: countRows[0].total })
}))

app.get('/api/admin/users', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
  const page = Math.max(1, Number(request.query.page || 1)); const pageSize = Math.min(50, Math.max(1, Number(request.query.pageSize || 20))); const offset = (page - 1) * pageSize
  const filters = []; const params = []; const role = String(request.query.role || '').toUpperCase(); const status = String(request.query.status || '').toUpperCase()
  if (['ADMINISTRATOR', 'PARTNER', 'CLIENT'].includes(role)) { filters.push('role = ?'); params.push(role) }
  if (['ACTIVE', 'PENDING', 'SUSPENDED', 'DISABLED'].includes(status)) { filters.push('status = ?'); params.push(status) }
  if (request.query.q) { filters.push('(name LIKE ? OR email LIKE ?)'); const query = `%${String(request.query.q).trim().slice(0, 80)}%`; params.push(query, query) }
  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : ''
  const [rows] = await getDatabasePool().execute(`SELECT id, role, status, name, email, whatsapp, created_at, last_login_at FROM users ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, pageSize, offset])
  const [countRows] = await getDatabasePool().query(`SELECT COUNT(*) AS total FROM users ${where}`, params)
  response.json({ items: rows, page, pageSize, total: countRows[0].total })
}))

app.get('/api/admin/audit', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
  const page = Math.max(1, Number(request.query.page || 1)); const pageSize = Math.min(50, Math.max(1, Number(request.query.pageSize || 20))); const offset = (page - 1) * pageSize
  const [items] = await getDatabasePool().execute('SELECT id, actor_user_id, action, entity_type, entity_id, metadata, created_at FROM audit_logs ORDER BY created_at DESC LIMIT ? OFFSET ?', [pageSize, offset])
  response.json({ items, page, pageSize })
}))

app.get('/api/admin/settings', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => {
  try {
    const [rows] = await getDatabasePool().execute('SELECT id, company_name, support_whatsapp, support_email, manual_whatsapp, manual_team_name, manual_message_template, city, state, privacy_url, terms_url, timezone, budget_validity_days, public_budget_enabled, updated_at FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001'])
    response.json({ settings: rows[0] || null, migrationRequired: !rows[0], runtime: { appEnv: config.appEnv, version: config.version, allowIndexing: config.allowIndexing } })
  } catch (error) {
    if (error.code === 'ER_NO_SUCH_TABLE') return response.json({ settings: null, migrationRequired: true, runtime: { appEnv: config.appEnv, version: config.version, allowIndexing: config.allowIndexing } })
    throw error
  }
}))

app.put('/api/admin/settings', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const body = request.body || {}
  const values = {
    companyName: String(body.companyName || '').trim().slice(0, 180),
    supportWhatsapp: String(body.supportWhatsapp || '').trim().slice(0, 30) || null,
    supportEmail: String(body.supportEmail || '').trim().slice(0, 255) || null,
    city: String(body.city || '').trim().slice(0, 120) || null,
    state: String(body.state || '').trim().toUpperCase().slice(0, 2) || null,
    privacyUrl: String(body.privacyUrl || '').trim().slice(0, 500) || null,
    termsUrl: String(body.termsUrl || '').trim().slice(0, 500) || null,
    manualWhatsapp: String(body.manualWhatsapp || '').trim().slice(0, 30) || null,
    manualTeamName: String(body.manualTeamName || '').trim().slice(0, 180) || null,
    manualMessageTemplate: String(body.manualMessageTemplate || '').trim().slice(0, 1000) || null,
    budgetValidityDays: Math.min(90, Math.max(1, Number(body.budgetValidityDays || 7))),
    publicBudgetEnabled: body.publicBudgetEnabled !== false,
  }
  if (!values.companyName) return response.status(400).json({ error: 'COMPANY_NAME_REQUIRED' })
  if (values.state && !/^[A-Z]{2}$/.test(values.state)) return response.status(400).json({ error: 'INVALID_STATE' })
  if (values.supportEmail && !/^\S+@\S+\.\S+$/.test(values.supportEmail)) return response.status(400).json({ error: 'INVALID_EMAIL' })
  try {
    await getDatabasePool().execute(`UPDATE application_settings SET company_name = ?, support_whatsapp = ?, support_email = ?, manual_whatsapp = ?, manual_team_name = ?, manual_message_template = ?, city = ?, state = ?, privacy_url = ?, terms_url = ?, budget_validity_days = ?, public_budget_enabled = ?, updated_by = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?`, [values.companyName, values.supportWhatsapp, values.supportEmail, values.manualWhatsapp, values.manualTeamName, values.manualMessageTemplate, values.city, values.state, values.privacyUrl, values.termsUrl, values.budgetValidityDays, values.publicBudgetEnabled ? 1 : 0, request.auth.user.id, '55000000-0000-4000-8000-000000000001'])
  } catch (error) {
    if (error.code === 'ER_NO_SUCH_TABLE') return response.status(409).json({ error: 'SETTINGS_MIGRATION_REQUIRED' })
    throw error
  }
  await writeAudit(request.auth.user.id, 'APPLICATION_SETTINGS_UPDATED', 'application_settings', '55000000-0000-4000-8000-000000000001', { fields: Object.keys(values).filter((key) => key !== 'supportEmail') })
  response.json({ status: 'updated' })
}))

app.get('/api/admin/legal-documents', databaseRequired, requireRole('ADMINISTRATOR'), activeAccount, asyncRoute(async (_request, response) => {
  try {
    const [rows] = await getDatabasePool().execute('SELECT id, document_type, version, title, content, status, published_at, created_at FROM legal_documents ORDER BY document_type, created_at DESC')
    return response.json({ items: rows.map(legalDocumentFromRow) })
  } catch (error) {
    if (error.code === 'ER_NO_SUCH_TABLE') return response.status(409).json({ error: 'LEGAL_DOCUMENTS_MIGRATION_REQUIRED' })
    throw error
  }
}))

app.post('/api/admin/legal-documents', databaseRequired, requireRole('ADMINISTRATOR'), activeAccount, requireCsrf, asyncRoute(async (request, response) => {
  const body = request.body || {}; const type = legalDocumentKind(String(body.kind || '')); const version = String(body.version || '').trim().slice(0, 40); const title = String(body.title || '').trim().slice(0, 180); const content = String(body.content || '').trim().slice(0, 200000)
  if (!type || !/^\d{4}-\d{2}-\d{2}(?:\.\d+)?$/.test(version) || !title || !content) return response.status(400).json({ error: 'LEGAL_DOCUMENT_INVALID' })
  try {
    const id = cryptoRandomId(); await getDatabasePool().execute('INSERT INTO legal_documents (id, document_type, version, title, content, status, created_by) VALUES (?, ?, ?, ?, ?, \'DRAFT\', ?)', [id, type, version, title, content, request.auth.user.id]); await writeAudit(request.auth.user.id, 'LEGAL_DOCUMENT_DRAFT_CREATED', 'legal_document', id, { type, version }); return response.status(201).json({ id, status: 'DRAFT' })
  } catch (error) {
    if (error.code === 'ER_NO_SUCH_TABLE') return response.status(409).json({ error: 'LEGAL_DOCUMENTS_MIGRATION_REQUIRED' })
    if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'LEGAL_DOCUMENT_VERSION_EXISTS' })
    throw error
  }
}))

app.post('/api/admin/legal-documents/:id/publish', databaseRequired, requireRole('ADMINISTRATOR'), activeAccount, requireCsrf, asyncRoute(async (request, response) => {
  try {
    await withTransaction(async (connection) => {
      const [[document]] = await connection.execute('SELECT id, document_type, version FROM legal_documents WHERE id = ? FOR UPDATE', [request.params.id]); if (!document) throw Object.assign(new Error('LEGAL_DOCUMENT_NOT_FOUND'), { code: 'LEGAL_DOCUMENT_NOT_FOUND' })
      await connection.execute('UPDATE legal_documents SET status = \'ARCHIVED\' WHERE document_type = ? AND status = \'PUBLISHED\' AND id <> ?', [document.document_type, document.id]); await connection.execute('UPDATE legal_documents SET status = \'PUBLISHED\', published_at = UTC_TIMESTAMP() WHERE id = ?', [document.id]); await writeAuditWithExecutor(connection, request.auth.user.id, 'LEGAL_DOCUMENT_PUBLISHED', 'legal_document', document.id, { type: document.document_type, version: document.version })
    }); return response.json({ status: 'PUBLISHED' })
  } catch (error) {
    if (error.code === 'LEGAL_DOCUMENT_NOT_FOUND') return response.status(404).json({ error: error.code })
    if (error.code === 'ER_NO_SUCH_TABLE') return response.status(409).json({ error: 'LEGAL_DOCUMENTS_MIGRATION_REQUIRED' })
    throw error
  }
}))

app.get('/api/admin/commissions', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => {
  const [settings] = await getDatabasePool().execute('SELECT default_model, default_percentage, default_fixed_amount_cents, honorarium_only, updated_at FROM commission_settings WHERE id = ? LIMIT 1', ['45000000-0000-4000-8000-000000000001'])
  response.json({ models: COMMISSION_MODELS, settings: settings[0] || { default_model: 'NONE', default_percentage: null, default_fixed_amount_cents: null, honorarium_only: 0 }, migrationRequired: !settings[0] })
}))

app.get('/api/admin/api-keys', databaseRequired, requireRole('ADMINISTRATOR'), (_request, response) => {
  response.json({ storage: 'backend-encrypted-or-environment', integrations: [{ code: SIMPLES_API_INTEGRATION, name: 'Simples API', configured: Boolean(process.env.SIMPLES_API_KEY), secretName: 'SIMPLES_API_KEY', realCallsEnabled: false }] })
})

app.get('/api/admin/integrations/simples-api', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => {
  const settings = await readLookupSettings(getDatabasePool())
  const credential = await getCredentialMetadata(SIMPLES_API_INTEGRATION, { pool: getDatabasePool() })
  if (!settings) return response.json({ migrationRequired: true, ...credential, enabled: false })
  let stats = { externalQueries: 0, cacheHits: 0, notFound: 0, failures: 0, applicationConsumed: 0 }
  try {
    const [rows] = await getDatabasePool().execute("SELECT action, COUNT(*) AS count FROM audit_logs WHERE action IN ('VEHICLE_LOOKUP_COMPLETED', 'VEHICLE_LOOKUP_CACHE_HIT', 'VEHICLE_LOOKUP_FAILED') GROUP BY action")
    for (const row of rows) { if (row.action === 'VEHICLE_LOOKUP_COMPLETED') stats.externalQueries = Number(row.count); if (row.action === 'VEHICLE_LOOKUP_CACHE_HIT') stats.cacheHits = Number(row.count); if (row.action === 'VEHICLE_LOOKUP_FAILED') stats.failures = Number(row.count) }
    const [[notFound]] = await getDatabasePool().execute("SELECT COUNT(*) AS count FROM vehicle_lookup_cache WHERE status = 'NOT_FOUND'"); stats.notFound = Number(notFound?.count || 0)
    const [[applicationRate]] = await getDatabasePool().execute("SELECT attempts FROM rate_limit_events WHERE bucket_key = 'simples-vehicle:application' ORDER BY window_started_at DESC LIMIT 1"); stats.applicationConsumed = Number(applicationRate?.attempts || 0)
  } catch (error) { if (!['ER_NO_SUCH_TABLE', 'ER_NO_SUCH_COLUMN'].includes(error.code)) throw error }
  response.json({ migrationRequired: credential.migrationRequired, ...credential, enabled: settings.enabled, cache: { foundTtlSeconds: settings.foundTtlSeconds, negativeTtlSeconds: settings.negativeTtlSeconds }, limits: { visitorDaily: settings.userDailyLimit, userDaily: settings.userDailyLimit, partnerDaily: settings.partnerDailyLimit, applicationDaily: settings.appDailyLimit }, stats: { ...stats, estimatedCostCents: stats.externalQueries * 10, estimatedSavedCents: stats.cacheHits * 10, estimateBasis: 'R$ 0,10 por consulta conforme contrato de referência; não é custo efetivo.' } })
}))

app.get('/api/admin/integrations/mercado-pago', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => {
  const [[settings]] = await getDatabasePool().execute('SELECT mercado_pago_enabled, mercado_pago_environment, mercado_pago_public_key_test, mercado_pago_public_key_production, mercado_pago_methods_json FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001'])
  const environment = String(settings?.mercado_pago_environment || 'TEST')
  const accessToken = await getCredentialMetadata(`MERCADO_PAGO_ACCESS_TOKEN_${environment}`, { pool: getDatabasePool() })
  const webhookSecret = await getCredentialMetadata(`MERCADO_PAGO_WEBHOOK_SECRET_${environment}`, { pool: getDatabasePool() })
  const methods = Array.isArray(settings?.mercado_pago_methods_json) ? settings.mercado_pago_methods_json : typeof settings?.mercado_pago_methods_json === 'string' ? JSON.parse(settings.mercado_pago_methods_json) : ['PIX', 'CARD']
  response.json({ enabled: Boolean(settings?.mercado_pago_enabled), environment, publicKey: environment === 'PRODUCTION' ? settings?.mercado_pago_public_key_production || null : settings?.mercado_pago_public_key_test || null, methods, webhookUrl: `${config.publicBaseUrl}/api/orders/webhooks/mercado-pago`, accessTokenConfigured: accessToken.configured, accessTokenMasked: accessToken.masked, webhookSecretConfigured: webhookSecret.configured, webhookSecretMasked: webhookSecret.masked, migrationRequired: accessToken.migrationRequired || webhookSecret.migrationRequired })
}))

app.put('/api/admin/integrations/mercado-pago', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const body = request.body || {}; const environment = body.environment === 'PRODUCTION' ? 'PRODUCTION' : 'TEST'; const methods = Array.isArray(body.methods) ? body.methods.filter((item) => ['PIX', 'CARD'].includes(String(item))) : ['PIX', 'CARD']; const publicKey = typeof body.publicKey === 'string' ? body.publicKey.trim().slice(0, 255) : ''
  if (environment === 'PRODUCTION' && !(config.appEnv === 'production' && process.env.ALLOW_PRODUCTION_PAYMENTS === 'true')) return response.status(409).json({ error: 'PRODUCTION_PAYMENTS_NOT_HOMOLOGATED' })
  await getDatabasePool().execute(`UPDATE application_settings SET mercado_pago_enabled = ?, mercado_pago_environment = ?, ${environment === 'PRODUCTION' ? 'mercado_pago_public_key_production' : 'mercado_pago_public_key_test'} = ?, mercado_pago_methods_json = ?, updated_by = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?`, [body.enabled === true ? 1 : 0, environment, publicKey || null, JSON.stringify(methods), request.auth.user.id, '55000000-0000-4000-8000-000000000001'])
  await writeAudit(request.auth.user.id, 'MERCADO_PAGO_SETTINGS_UPDATED', 'application_settings', '55000000-0000-4000-8000-000000000001', { enabled: body.enabled === true, environment, methods })
  response.json({ status: 'updated', enabled: body.enabled === true, environment, methods })
}))

app.put('/api/admin/integrations/mercado-pago/credential', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const environment = request.body?.environment === 'PRODUCTION' ? 'PRODUCTION' : 'TEST'; const kind = request.body?.kind === 'WEBHOOK_SECRET' ? 'WEBHOOK_SECRET' : 'ACCESS_TOKEN'; const value = typeof request.body?.value === 'string' ? request.body.value.trim() : ''; if (!value || value.length > 2048) return response.status(400).json({ error: 'INVALID_INTEGRATION_CREDENTIAL' })
  const code = `MERCADO_PAGO_${kind}_${environment}`; await saveIntegrationCredential(code, value, { pool: getDatabasePool(), actorUserId: request.auth.user.id }); await writeAudit(request.auth.user.id, 'INTEGRATION_CREDENTIAL_SAVED', 'integration_credentials', code, { integration: 'MERCADO_PAGO', environment, kind }); const metadata = await getCredentialMetadata(code, { pool: getDatabasePool() }); response.json({ status: 'saved', configured: metadata.configured, masked: metadata.masked })
}))

app.get('/api/admin/integrations/smtp', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => {
  try {
    const smtp = await readSmtpConfiguration()
    const passwordMetadata = await getCredentialMetadata('SMTP_PASSWORD', { pool: getDatabasePool() })
    response.json({ configured: isSmtpConfigured(smtp), host: smtp.host || '', port: smtp.port, secure: smtp.secure, tlsMode: smtp.tlsMode, user: smtp.user || '', from: smtp.from || '', fromName: smtp.fromName || '', passwordConfigured: passwordMetadata.configured, passwordMasked: passwordMetadata.masked, passwordSource: passwordMetadata.source, source: smtp.source })
  } catch (error) {
    if (error?.code === 'INTEGRATION_CREDENTIAL_INVALID') return response.status(409).json({ error: 'SMTP_CREDENTIAL_INVALID' })
    throw error
  }
}))

app.put('/api/admin/integrations/smtp', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const body = request.body || {}; const host = typeof body.host === 'string' ? body.host.trim().slice(0, 255) : ''; const port = Number(body.port || 587); const tlsMode = body.tlsMode === 'SSL_TLS' ? 'SSL_TLS' : body.tlsMode === 'STARTTLS' ? 'STARTTLS' : body.secure === true ? 'SSL_TLS' : 'STARTTLS'; const secure = tlsMode === 'SSL_TLS'; const user = typeof body.user === 'string' ? body.user.trim().slice(0, 255) : ''; const password = typeof body.password === 'string' ? body.password : ''; const from = typeof body.from === 'string' ? body.from.trim().slice(0, 255) : ''; const fromName = typeof body.fromName === 'string' ? body.fromName.trim().slice(0, 180) : ''
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || (port === 465 && !secure) || (port === 587 && secure) || !user || !from || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(from) || password.length > 2048 || fromName.length > 180) return response.status(400).json({ error: 'INVALID_SMTP_CONFIGURATION' })
  const values = { HOST: host, PORT: String(port), SECURE: String(secure), TLS_MODE: tlsMode, USER: user, FROM: from, FROM_NAME: fromName }
  for (const [key, value] of Object.entries(values)) await saveIntegrationCredential(`SMTP_${key}`, value, { pool: getDatabasePool(), actorUserId: request.auth.user.id })
  if (password.trim()) await saveIntegrationCredential('SMTP_PASSWORD', password, { pool: getDatabasePool(), actorUserId: request.auth.user.id })
  await writeAudit(request.auth.user.id, 'SMTP_SETTINGS_UPDATED', 'integration_credentials', 'SMTP', { host, port, tlsMode, user, from, fromName, passwordUpdated: Boolean(password.trim()) })
  try {
    const updated = await readSmtpConfiguration(); const passwordMetadata = await getCredentialMetadata('SMTP_PASSWORD', { pool: getDatabasePool() }); response.json({ status: 'updated', configured: isSmtpConfigured(updated), tlsMode: updated.tlsMode, passwordConfigured: passwordMetadata.configured, passwordMasked: passwordMetadata.masked, passwordSource: passwordMetadata.source })
  } catch (error) {
    if (error?.code === 'INTEGRATION_CREDENTIAL_INVALID') return response.status(409).json({ error: 'SMTP_CREDENTIAL_INVALID' })
    throw error
  }
}))

app.post('/api/admin/integrations/smtp/test', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const recipient = typeof request.body?.recipient === 'string' ? request.body.recipient.trim() : ''
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(recipient)) return response.status(400).json({ error: 'INVALID_TEST_RECIPIENT' })
  try {
    const smtp = await readSmtpConfiguration(); if (!isSmtpConfigured(smtp)) return response.status(409).json({ error: 'SMTP_CONFIGURATION_INCOMPLETE' })
    const brand = await readPublishedBrandConfig().catch(() => DEFAULT_BRAND_CONFIG); const transporter = createSmtpTransport(smtp); await transporter.verify(); await transporter.sendMail({ from: smtpFrom(smtp), to: recipient, subject: `Teste de e-mail — ${brand.siteName}`, text: `Este é um teste autorizado da configuração de e-mail do ${brand.siteName}.` })
    await writeAudit(request.auth.user.id, 'SMTP_TEST_SENT', 'integration_credentials', 'SMTP', { recipientDomain: recipient.split('@')[1], tlsMode: smtp.tlsMode })
    response.json({ status: 'sent', verified: true })
  } catch (error) {
    const diagnostic = smtpErrorLog(error); console.error(JSON.stringify({ event: 'smtp_test_failed', requestId: request.requestId, ...diagnostic })); response.status(502).json({ error: diagnostic.code, requestId: request.requestId })
  }
}))

app.get('/api/admin/storage/private', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => {
  response.json(await diagnosePrivateDocumentsStorage())
}))

app.get('/api/admin/integrations/simples-api/cache', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => {
  try {
    const [rows] = await getDatabasePool().execute('SELECT id, normalized_plate, status, normalized_data, provenance, external_request_id, normalizer_version, queried_at, expires_at, last_error_code, updated_at FROM vehicle_lookup_cache ORDER BY updated_at DESC LIMIT 100')
    const parse = (value) => { if (value === null || value === undefined || typeof value !== 'string') return value || null; try { return JSON.parse(value) } catch { return null } }
    response.json({ items: rows.map((row) => ({ id: row.id, plate: row.normalized_plate, status: row.status, data: parse(row.normalized_data), provenance: parse(row.provenance), externalRequestId: row.external_request_id, normalizerVersion: row.normalizer_version, queriedAt: row.queried_at, expiresAt: row.expires_at, lastErrorCode: row.last_error_code, updatedAt: row.updated_at })) })
  } catch (error) { if (['ER_NO_SUCH_TABLE', 'ER_NO_SUCH_COLUMN'].includes(error.code)) return response.status(409).json({ error: 'VEHICLE_LOOKUP_MIGRATION_REQUIRED' }); throw error }
}))

app.get('/api/admin/services/public-availability', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (_request, response) => {
  const [services] = await getDatabasePool().execute("SELECT id, code, name, is_active, available_to_client FROM services WHERE code IN ('ENGINE_REGISTRATION', 'LOWERED_SUSPENSION', 'OTHER_MODIFICATIONS') ORDER BY code")
  const [versions] = await getDatabasePool().execute('SELECT id, service_id, status, version_number FROM service_versions WHERE service_id IN (SELECT id FROM services WHERE code IN (\'ENGINE_REGISTRATION\', \'LOWERED_SUSPENSION\', \'OTHER_MODIFICATIONS\'))')
  const [billing] = await getDatabasePool().execute("SELECT sbi.service_version_id, sbi.visible_to_client, sbi.include_in_total, sbi.amount_override_cents, bi.code, bi.default_amount_cents, bi.amount_status, bi.charge_nature, bi.payment_mode FROM service_billing_items sbi JOIN billing_items bi ON bi.id = sbi.billing_item_id WHERE bi.status NOT IN ('INACTIVE', 'ARCHIVED')")
  const items = services.map((service) => { const serviceVersions = versions.filter((version) => version.service_id === service.id); const published = serviceVersions.filter((version) => version.status === 'PUBLISHED').sort((a, b) => Number(b.version_number) - Number(a.version_number))[0]; const visibleBilling = published ? billing.filter((item) => item.service_version_id === published.id && Number(item.visible_to_client)) : []; const reasons = []; if (!Number(service.is_active)) reasons.push('SERVIÇO_INATIVO'); if (!Number(service.available_to_client)) reasons.push('NÃO_DISPONÍVEL_AO_CLIENTE'); if (!published) reasons.push('SEM_VERSÃO_PUBLICADA'); if (!visibleBilling.length) reasons.push('SEM_COBRANÇAS_VISÍVEIS'); const spec = HYBRID_SERVICES.find((item) => item.code === service.code); if (published && !isCommercialBillingReady(spec, visibleBilling)) reasons.push('CONFIGURAÇÃO_COMERCIAL_INCOMPLETA'); return { code: service.code, name: service.name, active: Boolean(service.is_active), availableToClient: Boolean(service.available_to_client), versionCount: serviceVersions.length, publishedVersionCount: published ? 1 : 0, visibleBillingCount: visibleBilling.length, publicAvailable: reasons.length === 0, reasons } })
  response.json({ items })
}))

app.post('/api/admin/integrations/simples-api/cache/:cacheId/refresh', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  if (request.body?.confirm !== true) return response.status(400).json({ error: 'CACHE_REFRESH_CONFIRMATION_REQUIRED' })
  const [[row]] = await getDatabasePool().execute('SELECT id, normalized_plate FROM vehicle_lookup_cache WHERE id = ? LIMIT 1', [request.params.cacheId])
  if (!row) return response.status(404).json({ error: 'VEHICLE_CACHE_NOT_FOUND' })
  const category = String(request.body?.category || '').toUpperCase()
  if (!['AUTOMOBILE', 'TRUCK', 'BUS'].includes(category)) return response.status(422).json({ error: 'VEHICLE_LOOKUP_CATEGORY_NOT_SUPPORTED' })
  const settings = await readLookupSettings(getDatabasePool())
  if (!settings) return response.status(409).json({ error: 'VEHICLE_LOOKUP_MIGRATION_REQUIRED' })
  if (!settings.enabled) return response.status(409).json({ error: 'SIMPLES_API_DISABLED' })
  try {
    const apiKey = await resolveIntegrationCredential(SIMPLES_API_INTEGRATION)
    const result = await lookupVehicleByPlate(row.normalized_plate, { category, apiKey, settings })
    await writeAudit(request.auth.user.id, 'VEHICLE_LOOKUP_CACHE_REFRESHED', 'vehicle_lookup_cache', row.id, { provider: SIMPLES_API_INTEGRATION, status: result.status })
    response.json({ ...result, source: 'SIMPLES_API', refresh: true })
  } catch (error) { await writeAudit(request.auth.user.id, 'VEHICLE_LOOKUP_CACHE_REFRESH_FAILED', 'vehicle_lookup_cache', row.id, { code: error.code || 'SIMPLES_API_ERROR' }); response.status(error.status && error.status >= 400 && error.status < 500 ? error.status : 503).json({ error: error.code || 'SIMPLES_API_ERROR' }) }
}))

app.put('/api/admin/integrations/simples-api/credential', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const apiKey = typeof request.body?.apiKey === 'string' ? request.body.apiKey.trim() : ''
  if (!apiKey || apiKey.length > 512) return response.status(400).json({ error: 'INVALID_INTEGRATION_CREDENTIAL' })
  try {
    await saveIntegrationCredential(SIMPLES_API_INTEGRATION, apiKey, { pool: getDatabasePool(), actorUserId: request.auth.user.id })
  } catch (error) {
    if (error.code === 'ER_NO_SUCH_TABLE') return response.status(409).json({ error: 'CREDENTIALS_MIGRATION_REQUIRED' })
    if (error.code === 'API_CREDENTIALS_ENCRYPTION_KEY_MISSING' || error.code === 'API_CREDENTIALS_ENCRYPTION_KEY_INVALID') return response.status(503).json({ error: error.code })
    throw error
  }
  await writeAudit(request.auth.user.id, 'INTEGRATION_CREDENTIAL_SAVED', 'integration_credentials', SIMPLES_API_INTEGRATION, { integration: SIMPLES_API_INTEGRATION })
  const metadata = await getCredentialMetadata(SIMPLES_API_INTEGRATION, { pool: getDatabasePool() }); response.json({ status: 'saved', ...metadata, source: 'database' })
}))

app.delete('/api/admin/integrations/simples-api/credential', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  try { await removeIntegrationCredential(SIMPLES_API_INTEGRATION, { pool: getDatabasePool() }) } catch (error) { if (error.code === 'ER_NO_SUCH_TABLE') return response.status(409).json({ error: 'CREDENTIALS_MIGRATION_REQUIRED' }); throw error }
  await writeAudit(request.auth.user.id, 'INTEGRATION_CREDENTIAL_REMOVED', 'integration_credentials', SIMPLES_API_INTEGRATION, { integration: SIMPLES_API_INTEGRATION, environmentFallback: Boolean(process.env.SIMPLES_API_KEY) })
  const metadata = await getCredentialMetadata(SIMPLES_API_INTEGRATION, { pool: getDatabasePool() }); response.json({ status: 'removed', ...metadata })
}))

app.put('/api/admin/integrations/simples-api', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const body = request.body || {}; const enabled = body.enabled === true
  const values = { foundTtlSeconds: Number(body.foundTtlSeconds), negativeTtlSeconds: Number(body.negativeTtlSeconds), userDailyLimit: Number(body.userDailyLimit), partnerDailyLimit: Number(body.partnerDailyLimit), applicationDailyLimit: Number(body.applicationDailyLimit) }
  const ttlValues = [values.foundTtlSeconds, values.negativeTtlSeconds]
  const limitValues = [values.userDailyLimit, values.partnerDailyLimit, values.applicationDailyLimit]
  if (!ttlValues.every((value) => Number.isInteger(value) && value >= 60 && value <= 31536000) || !limitValues.every((value) => Number.isInteger(value) && value >= 1 && value <= 100000)) return response.status(400).json({ error: 'INVALID_VEHICLE_LOOKUP_SETTINGS' })
  await getDatabasePool().execute('UPDATE application_settings SET simples_api_enabled = ?, simples_cache_found_ttl_seconds = ?, simples_cache_negative_ttl_seconds = ?, simples_rate_limit_user_daily = ?, simples_rate_limit_partner_daily = ?, simples_rate_limit_app_daily = ?, updated_by = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [enabled ? 1 : 0, values.foundTtlSeconds, values.negativeTtlSeconds, values.userDailyLimit, values.partnerDailyLimit, values.applicationDailyLimit, request.auth.user.id, '55000000-0000-4000-8000-000000000001'])
  await writeAudit(request.auth.user.id, 'SIMPLES_API_SETTINGS_UPDATED', 'application_settings', '55000000-0000-4000-8000-000000000001', { enabled, ...values })
  response.json({ status: 'updated', enabled, ...values })
}))

app.post('/api/admin/integrations/simples-api/balance', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  try { const apiKey = await resolveIntegrationCredential(SIMPLES_API_INTEGRATION); if (!apiKey) return response.status(409).json({ error: 'SIMPLES_API_NOT_CONFIGURED' }); const result = await fetchSimplesBalance({ apiKey }); const balance = normalizeBalanceResponse(result.body); await writeAudit(request.auth.user.id, 'SIMPLES_API_BALANCE_CONSULTED', 'integration', SIMPLES_API_INTEGRATION, { status: result.status }); response.json({ balance, requestId: result.requestId }) } catch (error) { await writeAudit(request.auth.user.id, 'SIMPLES_API_BALANCE_FAILED', 'integration', SIMPLES_API_INTEGRATION, { code: error.code || 'SIMPLES_API_ERROR' }); response.status(error.status && error.status >= 400 && error.status < 500 ? error.status : 503).json({ error: error.code || 'SIMPLES_API_ERROR' }) }
}))

app.put('/api/admin/commissions', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const body = request.body || {}
  const model = String(body.model || 'NONE').toUpperCase()
  const percentage = body.percentage === null || body.percentage === undefined || body.percentage === '' ? null : Number(body.percentage)
  const fixedAmountCents = body.fixedAmountCents === null || body.fixedAmountCents === undefined || body.fixedAmountCents === '' ? null : Number(body.fixedAmountCents)
  try { validateCommissionConfig({ model, percentage, fixedAmountCents }) } catch (error) { return response.status(400).json({ error: error.message }) }
  await getDatabasePool().execute('UPDATE commission_settings SET default_model = ?, default_percentage = ?, default_fixed_amount_cents = ?, honorarium_only = ?, updated_by = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [model, percentage, fixedAmountCents, body.honorariumOnly ? 1 : 0, request.auth.user.id, '45000000-0000-4000-8000-000000000001'])
  await writeAudit(request.auth.user.id, 'COMMISSION_SETTINGS_UPDATED', 'commission_settings', '45000000-0000-4000-8000-000000000001', { model })
  response.json({ status: 'updated', model })
}))

app.post('/api/admin/commissions/simulate', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const body = request.body || {}
  const inputConfig = { model: String(body.model || 'NONE').toUpperCase(), percentage: body.percentage === null || body.percentage === undefined || body.percentage === '' ? null : Number(body.percentage), fixedAmountCents: body.fixedAmountCents === null || body.fixedAmountCents === undefined || body.fixedAmountCents === '' ? null : Number(body.fixedAmountCents) }
  let effectiveConfig = inputConfig
  if (body.partnerCompanyId) {
    const [globalRows] = await getDatabasePool().execute('SELECT default_model AS model, default_percentage AS percentage, default_fixed_amount_cents AS fixedAmountCents, honorarium_only AS honorariumOnly FROM commission_settings WHERE id = ? LIMIT 1', ['45000000-0000-4000-8000-000000000001'])
    const [overrideRows] = await getDatabasePool().execute('SELECT model, percentage, fixed_amount_cents AS fixedAmountCents, honorarium_only AS honorariumOnly FROM partner_commission_overrides WHERE partner_company_id = ? LIMIT 1', [String(body.partnerCompanyId)])
    const globalConfig = globalRows[0] ? { ...globalRows[0], model: String(globalRows[0].model).toUpperCase() } : { model: 'NONE' }
    effectiveConfig = resolveCommissionConfig(globalConfig, overrideRows[0] || null)
  }
  const charges = Array.isArray(body.charges) ? body.charges.map((charge) => ({ amountCents: charge.amountCents, chargeNature: charge.chargeNature, isPublicFee: Boolean(charge.isPublicFee) })) : []
  try {
    const result = evaluateCommission(effectiveConfig, charges)
    response.json({ simulated: true, config: effectiveConfig, result })
  } catch (error) {
    return response.status(400).json({ error: error.message })
  }
}))

app.get('/api/admin/partners/:id/details', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
  const [companies] = await getDatabasePool().execute('SELECT id, person_type, legal_name, trade_name, cpf_cnpj, responsible_name, email, whatsapp, zip_code, address, address_number, complement, neighborhood, city, state, segment, status, rejection_reason, approved_at, approved_by, created_at, updated_at FROM partner_companies WHERE id = ? LIMIT 1', [request.params.id])
  if (!companies[0]) return response.status(404).json({ error: 'PARTNER_NOT_FOUND' })
  const [members] = await getDatabasePool().execute('SELECT u.id, u.name, u.email, u.status, cm.company_role, cm.created_at FROM users u JOIN company_members cm ON cm.user_id = u.id WHERE cm.company_id = ? ORDER BY cm.created_at', [request.params.id])
  const [history] = await getDatabasePool().execute('SELECT action, entity_type, entity_id, metadata, created_at FROM audit_logs WHERE entity_type = \'partner_company\' AND entity_id = ? ORDER BY created_at DESC LIMIT 50', [request.params.id])
  response.json({ company: companies[0], members, history })
}))

app.patch('/api/admin/partners/:id', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const allowed = { legalName: 'legal_name', tradeName: 'trade_name', responsibleName: 'responsible_name', email: 'email', whatsapp: 'whatsapp', segment: 'segment', zipCode: 'zip_code', address: 'address', addressNumber: 'address_number', complement: 'complement', neighborhood: 'neighborhood', city: 'city', state: 'state' }
  const fields = Object.entries(allowed).filter(([key]) => Object.prototype.hasOwnProperty.call(request.body || {}, key))
  if (fields.length === 0) return response.status(400).json({ error: 'NO_EDITABLE_FIELDS' })
  const values = fields.map(([key]) => { const value = request.body[key]; return value === null || value === '' ? null : String(value).trim().slice(0, key === 'email' ? 255 : 180) })
  const assignments = fields.map(([, column]) => `\`${column}\` = ?`).join(', ')
  const [result] = await getDatabasePool().execute(`UPDATE partner_companies SET ${assignments}, updated_at = UTC_TIMESTAMP() WHERE id = ?`, [...values, request.params.id])
  if (!result.affectedRows) return response.status(404).json({ error: 'PARTNER_NOT_FOUND' })
  await writeAudit(request.auth.user.id, 'PARTNER_UPDATED', 'partner_company', request.params.id, { fields: fields.map(([key]) => key) })
  response.json({ status: 'updated' })
}))

app.get('/api/admin/partners/:id/commission', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
  const [rows] = await getDatabasePool().execute('SELECT id, partner_company_id, model, percentage, fixed_amount_cents, honorarium_only, notes, valid_from, valid_until, updated_at FROM partner_commission_overrides WHERE partner_company_id = ? LIMIT 1', [request.params.id])
  response.json({ override: rows[0] || null })
}))

app.get('/api/admin/partners/:id/referral', databaseRequired, requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
  const [[referral]] = await getDatabasePool().execute(`SELECT r.referral_code AS referralCode, r.status, r.created_at AS createdAt, r.disabled_at AS disabledAt,
    (SELECT COUNT(*) FROM referral_attributions a WHERE a.partner_company_id = r.partner_company_id) AS indications,
    (SELECT COUNT(*) FROM budgets b WHERE b.partner_company_id = r.partner_company_id) AS budgetsGenerated,
    (SELECT COUNT(*) FROM service_orders o WHERE o.partner_company_id = r.partner_company_id) AS servicesContracted,
    (SELECT COUNT(*) FROM service_orders o WHERE o.partner_company_id = r.partner_company_id AND o.operational_status = 'COMPLETED') AS servicesCompleted
    FROM partner_referrals r WHERE r.partner_company_id = ? LIMIT 1`, [request.params.id])
  response.json({ referral: referral || null })
}))

app.patch('/api/admin/partners/:id/referral', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const status = String(request.body?.status || '').toUpperCase()
  if (!['ACTIVE', 'DISABLED'].includes(status)) return response.status(400).json({ error: 'REFERRAL_STATUS_INVALID' })
  const [result] = await getDatabasePool().execute('UPDATE partner_referrals SET status = ?, disabled_at = IF(? = \'DISABLED\', COALESCE(disabled_at, UTC_TIMESTAMP()), NULL) WHERE partner_company_id = ?', [status, status, request.params.id])
  if (result.affectedRows !== 1) return response.status(404).json({ error: 'REFERRAL_NOT_FOUND' })
  await writeAudit(request.auth.user.id, 'PARTNER_REFERRAL_STATUS_UPDATED', 'partner_referral', request.params.id, { status })
  response.json({ status })
}))

app.put('/api/admin/partners/:id/commission', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const body = request.body || {}; const scope = String(body.scope || 'CUSTOM').toUpperCase()
  const [companies] = await getDatabasePool().execute('SELECT id FROM partner_companies WHERE id = ? LIMIT 1', [request.params.id]); if (!companies[0]) return response.status(404).json({ error: 'PARTNER_NOT_FOUND' })
  if (scope === 'INHERIT') {
    await getDatabasePool().execute('DELETE FROM partner_commission_overrides WHERE partner_company_id = ?', [request.params.id])
    await writeAudit(request.auth.user.id, 'PARTNER_COMMISSION_INHERIT', 'partner_company', request.params.id, {})
    return response.json({ status: 'updated', scope })
  }
  const bodyModel = scope === 'DISABLED' ? 'NONE' : String(body.model || 'NONE').toUpperCase(); const model = bodyModel; const percentage = body.percentage === null || body.percentage === undefined || body.percentage === '' ? null : Number(body.percentage); const fixedAmountCents = body.fixedAmountCents === null || body.fixedAmountCents === undefined || body.fixedAmountCents === '' ? null : Number(body.fixedAmountCents)
  try { validateCommissionConfig({ model, percentage, fixedAmountCents }) } catch (error) { return response.status(400).json({ error: error.message }) }
  await getDatabasePool().execute(`INSERT INTO partner_commission_overrides (id, partner_company_id, model, percentage, fixed_amount_cents, honorarium_only, notes, valid_from, valid_until, created_by, updated_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE model = VALUES(model), percentage = VALUES(percentage), fixed_amount_cents = VALUES(fixed_amount_cents), honorarium_only = VALUES(honorarium_only), notes = VALUES(notes), valid_from = VALUES(valid_from), valid_until = VALUES(valid_until), updated_by = VALUES(updated_by), updated_at = UTC_TIMESTAMP()`, [cryptoRandomId(), request.params.id, model, percentage, fixedAmountCents, body.honorariumOnly ? 1 : 0, body.notes ? String(body.notes).trim().slice(0, 500) : null, body.validFrom || null, body.validUntil || null, request.auth.user.id, request.auth.user.id])
  await writeAudit(request.auth.user.id, 'PARTNER_COMMISSION_UPDATED', 'partner_company', request.params.id, { model })
  response.json({ status: 'updated', model, scope: scope === 'DISABLED' ? 'DISABLED' : 'CUSTOM' })
}))

app.patch('/api/admin/partners/:id/status', databaseRequired, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
  const status = String(request.body.status || '').toUpperCase()
  if (!isPartnerCompanyStatus(status) || status === 'PENDING') return response.status(400).json({ error: 'INVALID_STATUS' })
  const reason = ['REJECTED', 'SUSPENDED'].includes(status) ? String(request.body.reason || '').trim().slice(0, 500) || null : null
  try {
    const result = await withTransaction(async (connection) => {
      const [companies] = await connection.execute('SELECT id FROM partner_companies WHERE id = ? FOR UPDATE', [request.params.id])
      if (companies.length === 0) return false
      const approvedAt = status === 'ACTIVE' ? new Date() : null
      const approvedBy = status === 'ACTIVE' ? request.auth.user.id : null
      await connection.execute('UPDATE partner_companies SET status = ?, rejection_reason = ?, approved_at = COALESCE(?, approved_at), approved_by = COALESCE(?, approved_by), updated_at = UTC_TIMESTAMP() WHERE id = ?', [status, reason, approvedAt, approvedBy, request.params.id])
      await connection.execute('UPDATE users u JOIN company_members cm ON cm.user_id = u.id SET u.status = ?, u.approved_at = COALESCE(?, u.approved_at), u.approved_by = COALESCE(?, u.approved_by), u.updated_at = UTC_TIMESTAMP() WHERE cm.company_id = ?', [partnerUserStatusForCompanyStatus(status), approvedAt, approvedBy, request.params.id])
      await writeAuditWithExecutor(connection, request.auth.user.id, `PARTNER_${status}`, 'partner_company', request.params.id, { reason })
      return true
    })
    if (!result) return response.status(404).json({ error: 'PARTNER_NOT_FOUND' })
    if (status === 'ACTIVE') await getDatabasePool().getConnection().then(async (connection) => { try { await ensurePartnerReferral(connection, request.params.id) } finally { connection.release() } }).catch((error) => { if (error.code !== 'ER_NO_SUCH_TABLE') throw error })
    return response.json({ status })
  } catch (error) {
    console.error(JSON.stringify({ event: 'admin_partner_status_failed', requestId: request.requestId, companyId: request.params.id, targetStatus: status, code: error.code || 'UNKNOWN', errno: error.errno || null, sqlState: error.sqlState || null }))
    return response.status(500).json({ error: 'PARTNER_STATUS_UPDATE_FAILED', requestId: request.requestId })
  }
}))

app.get('/api/partner/dashboard', databaseRequired, requireRole('PARTNER'), activeAccount, asyncRoute(async (request, response) => {
  const [rows] = await getDatabasePool().execute(`SELECT c.id, c.legal_name, c.trade_name, c.person_type, c.cpf_cnpj, c.email, c.whatsapp, c.segment, c.city, c.state, c.zip_code, c.status, cm.company_role FROM partner_companies c JOIN company_members cm ON cm.company_id = c.id WHERE cm.user_id = ? LIMIT 1`, [request.auth.user.id])
  response.json({ user: request.auth.user, company: rows[0] || null })
}))

app.get('/api/partner/referral', databaseRequired, requireRole('PARTNER'), activeAccount, asyncRoute(async (request, response) => {
  const pool = getDatabasePool()
  const [[company]] = await pool.execute("SELECT c.id FROM partner_companies c JOIN company_members cm ON cm.company_id = c.id WHERE cm.user_id = ? AND cm.company_role = 'OWNER' AND c.status = 'ACTIVE' LIMIT 1", [request.auth.user.id])
  if (!company) return response.status(403).json({ error: 'REFERRAL_MANAGEMENT_FORBIDDEN' })
  const referral = await withTransaction((connection) => ensurePartnerReferral(connection, company.id))
  const referralUrl = referral?.referralCode ? `${config.publicBaseUrl}/ref${encodeURIComponent(referral.referralCode)}` : null
  response.json({ referral, referralUrl })
}))

app.get('/api/partner/referrals', databaseRequired, requireRole('PARTNER'), activeAccount, asyncRoute(async (request, response) => {
  const [[company]] = await getDatabasePool().execute("SELECT c.id FROM partner_companies c JOIN company_members cm ON cm.company_id = c.id WHERE cm.user_id = ? AND c.status = 'ACTIVE' LIMIT 1", [request.auth.user.id])
  if (!company) return response.status(403).json({ error: 'PARTNER_COMPANY_REQUIRED' })
  const validDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))
  const from = validDate(request.query.from) ? `${request.query.from} 00:00:00` : null
  const to = validDate(request.query.to) ? `${request.query.to} 23:59:59` : null
  const params = []
  const scoped = (column, extra = '') => { params.push(company.id); const dates = []; if (from) { dates.push(`${column} >= ?`); params.push(from) } if (to) { dates.push(`${column} <= ?`); params.push(to) } return `partner_company_id = ?${extra ? ` AND ${extra}` : ''}${dates.length ? ` AND ${dates.join(' AND ')}` : ''}` }
  const [[stats]] = await getDatabasePool().execute(`SELECT
    (SELECT COUNT(*) FROM referral_events WHERE ${scoped('created_at')}) AS linkAccesses,
    (SELECT COUNT(*) FROM referral_attributions WHERE ${scoped('last_indication_at')}) AS total_indications,
    (SELECT COUNT(DISTINCT client_user_id) FROM referral_attributions WHERE ${scoped('last_indication_at', 'client_user_id IS NOT NULL')}) AS unique_clients,
    (SELECT COUNT(*) FROM budgets WHERE ${scoped('created_at')}) AS budgets_generated,
    (SELECT COUNT(*) FROM budgets WHERE ${scoped('created_at', "JSON_UNQUOTE(JSON_EXTRACT(commission_snapshot, '$.origin')) = 'PARTNER_QUOTE'")}) AS direct_budgets,
    (SELECT COUNT(*) FROM budgets WHERE ${scoped('created_at', "JSON_UNQUOTE(JSON_EXTRACT(commission_snapshot, '$.origin')) = 'AFFILIATE_REFERRAL'")}) AS referral_budgets,
    (SELECT COUNT(*) FROM service_orders WHERE ${scoped('created_at')}) AS services_contracted,
    (SELECT COUNT(*) FROM service_orders WHERE ${scoped('created_at', "JSON_UNQUOTE(JSON_EXTRACT(commission_snapshot, '$.origin')) = 'PARTNER_QUOTE'")}) AS direct_services,
    (SELECT COUNT(*) FROM service_orders WHERE ${scoped('created_at', "JSON_UNQUOTE(JSON_EXTRACT(commission_snapshot, '$.origin')) = 'AFFILIATE_REFERRAL'")}) AS referral_services,
    (SELECT COUNT(*) FROM service_orders WHERE ${scoped('created_at', "financial_status = 'PAID'")}) AS payments_confirmed,
    (SELECT COUNT(*) FROM service_orders WHERE ${scoped('created_at', "operational_status = 'COMPLETED'")}) AS services_completed,
    (SELECT COALESCE(SUM(CAST(JSON_UNQUOTE(JSON_EXTRACT(commission_snapshot, '$.commissionCents')) AS UNSIGNED)), 0) FROM service_orders WHERE ${scoped('created_at')}) AS commissions_expected,
    (SELECT COALESCE(SUM(amount_cents), 0) FROM wallet_ledger WHERE ${scoped('created_at', "entry_type = 'COMMISSION_CREDIT'")}) AS commissions_credited`, params)
  response.json({ from, to, linkAccesses: Number(stats?.linkAccesses || 0), totalIndications: Number(stats?.total_indications || 0), uniqueClients: Number(stats?.unique_clients || 0), budgetsGenerated: Number(stats?.budgets_generated || 0), directBudgets: Number(stats?.direct_budgets || 0), referralBudgets: Number(stats?.referral_budgets || 0), servicesContracted: Number(stats?.services_contracted || 0), directServices: Number(stats?.direct_services || 0), referralServices: Number(stats?.referral_services || 0), paymentsConfirmed: Number(stats?.payments_confirmed || 0), servicesCompleted: Number(stats?.services_completed || 0), commissionsExpectedCents: Number(stats?.commissions_expected || 0), commissionsCreditedCents: Number(stats?.commissions_credited || 0) })
}))

app.get('/api/partner/status', databaseRequired, requireRole('PARTNER'), asyncRoute(async (request, response) => {
  const [rows] = await getDatabasePool().execute(`SELECT c.id, c.legal_name, c.trade_name, c.person_type, c.status, c.segment, c.city, c.state, c.created_at, c.rejection_reason, cm.company_role FROM partner_companies c JOIN company_members cm ON cm.company_id = c.id WHERE cm.user_id = ? LIMIT 1`, [request.auth.user.id])
  if (rows.length === 0) return response.status(404).json({ error: 'PARTNER_COMPANY_NOT_FOUND' })
  response.json({ user: request.auth.user, company: rows[0] })
}))

app.get('/api/partner/members', databaseRequired, requireRole('PARTNER'), activeAccount, asyncRoute(async (request, response) => {
  const [rows] = await getDatabasePool().execute(`SELECT u.id, u.name, u.email, u.status, cm.company_role, cm.created_at FROM users u JOIN company_members cm ON cm.user_id = u.id WHERE cm.company_id = (SELECT company_id FROM company_members WHERE user_id = ? LIMIT 1) ORDER BY cm.created_at`, [request.auth.user.id])
  response.json({ items: rows })
}))

app.post('/api/partner/members', databaseRequired, requireRole('PARTNER'), activeAccount, requireCsrf, asyncRoute(async (request, response) => {
  const parsed = collaboratorRegistrationSchema.safeParse(request.body)
  if (!parsed.success) return response.status(400).json(validationError(parsed.error))
  const [owners] = await getDatabasePool().execute('SELECT company_id FROM company_members WHERE user_id = ? AND company_role = \'OWNER\' LIMIT 1', [request.auth.user.id])
  if (owners.length === 0) return response.status(403).json({ error: 'COLLABORATOR_MANAGEMENT_FORBIDDEN' })
  const data = parsed.data; const email = data.email.toLowerCase()
  try {
    const user = await withTransaction(async (connection) => {
      const userId = cryptoRandomId(); const passwordHash = await hashPassword(data.password)
      await connection.execute(`INSERT INTO users (id, role, status, name, email, whatsapp, password_hash, terms_accepted_at, privacy_acknowledged_at, approved_at) VALUES (?, 'PARTNER', 'ACTIVE', ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP(), UTC_TIMESTAMP())`, [userId, data.name, email, data.whatsapp || null, passwordHash])
      await connection.execute('INSERT INTO company_members (company_id, user_id, company_role) VALUES (?, ?, \'COLLABORATOR\')', [owners[0].company_id, userId])
      return { id: userId, role: 'PARTNER', status: 'ACTIVE', name: data.name, email, cpf: null, whatsapp: data.whatsapp || null }
    })
    await writeAudit(request.auth.user.id, 'COLLABORATOR_CREATED', 'user', user.id, { companyId: owners[0].company_id })
    return response.status(201).json({ user })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'REGISTRATION_CONFLICT' })
    throw error
  }
}))

app.get('/api/client/dashboard', databaseRequired, requireRole('CLIENT'), activeAccount, (request, response) => response.json({ user: request.auth.user, features: { vehicles: false, budgets: false, services: false, documents: false } }))

app.get(/^\/rep([0-9]{4,})\/(cliente|parceiro)$/, databaseRequired, asyncRoute(async (request, response) => {
  const publicNumber = Number(request.params[0]); const choice = request.params[1]
  if (!Number.isSafeInteger(publicNumber) || publicNumber < 1001) return response.status(404).json({ error: 'REPRESENTATIVE_REFERRAL_NOT_FOUND' })
  const [[representative]] = await getDatabasePool().execute("SELECT rp.user_id AS representativeUserId, rp.referral_code AS referralCode FROM representative_profiles rp JOIN users u ON u.id = rp.user_id WHERE rp.public_referral_number = ? AND u.role = 'REPRESENTATIVE' AND u.status = 'ACTIVE' LIMIT 1", [publicNumber])
  if (!representative?.referralCode) return response.status(404).json({ error: 'REPRESENTATIVE_REFERRAL_NOT_FOUND' })
  if (choice === 'cliente') {
    const visitorId = readReferralVisitor(request) || newReferralVisitor()
    try { await recordRepresentativeVisit({ code: representative.referralCode, visitorId, clientUserId: request.auth?.user?.role === 'CLIENT' ? request.auth.user.id : null }) } catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error }
    response.setHeader('Set-Cookie', `${REFERRAL_COOKIE}=${encodeURIComponent(visitorId)}; Max-Age=${REFERRAL_VISITOR_MAX_AGE_SECONDS}; Path=/; HttpOnly; SameSite=Lax; Secure`)
    return response.redirect(`/servicos?representativeReferralCode=${encodeURIComponent(representative.referralCode)}`)
  }
  return response.redirect(`/parceiros/cadastro?representativeReferralCode=${encodeURIComponent(representative.referralCode)}`)
}))

app.get(/^\/rep([0-9]{4,})$/, databaseRequired, asyncRoute(async (request, response) => {
  const publicNumber = Number(request.params[0])
  if (!Number.isSafeInteger(publicNumber) || publicNumber < 1001) return response.status(404).json({ error: 'REPRESENTATIVE_REFERRAL_NOT_FOUND' })
  let representative
  try {
    [[representative]] = await getDatabasePool().execute("SELECT rp.referral_code AS referralCode FROM representative_profiles rp JOIN users u ON u.id = rp.user_id WHERE rp.public_referral_number = ? AND u.role = 'REPRESENTATIVE' AND u.status = 'ACTIVE' LIMIT 1", [publicNumber])
  } catch (error) {
    if (!['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR'].includes(error?.code)) throw error
  }
  if (!representative?.referralCode) return response.status(404).json({ error: 'REPRESENTATIVE_REFERRAL_NOT_FOUND' })
  response.type('html').set('X-Robots-Tag', 'noindex, nofollow').send(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Como você quer seguir?</title></head><body><main><h1>Como você quer seguir?</h1><p>Escolha a forma de atendimento que combina com você.</p><p><a href="/rep${publicNumber}/cliente">Quero regularizar meu veículo</a></p><p><a href="/rep${publicNumber}/parceiro">Quero ser parceiro</a></p></main></body></html>`)
}))

app.get('/ref:code', asyncRoute(async (request, response) => {
  if (!isDatabaseConfigured()) return response.status(503).json({ error: 'DATABASE_NOT_CONFIGURED' })
  const visitorId = readReferralVisitor(request) || newReferralVisitor()
  try { await recordReferralVisit({ code: request.params.code, visitorId, clientUserId: request.auth?.user?.role === 'CLIENT' ? request.auth.user.id : null }) } catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error }
  response.setHeader('Set-Cookie', `${REFERRAL_COOKIE}=${encodeURIComponent(visitorId)}; Max-Age=${REFERRAL_VISITOR_MAX_AGE_SECONDS}; Path=/; HttpOnly; SameSite=Lax; Secure`)
  response.redirect('/')
}))

app.get('/parceiros/cadastro', (request, response) => {
  const queryStart = request.originalUrl.indexOf('?')
  response.set('Cache-Control', 'no-store').set('X-Robots-Tag', 'noindex, nofollow')
    .redirect(302, '/cadastro-parceiro' + (queryStart < 0 ? '' : request.originalUrl.slice(queryStart)))
})

app.get('/cadastro-de-motor-sem-nota-fiscal', (request, response, next) => {
  if (installationSeo.preset === 'despachante') return next()
  const queryStart = request.originalUrl.indexOf('?')
  response.redirect(302, '/cadastro-de-motor' + (queryStart < 0 ? '' : request.originalUrl.slice(queryStart)))
})

app.use('/api/services', createPublicServiceRouter({ databaseRequired }))
app.use('/api/public/motor', createPublicMotorRouter({ databaseRequired }))
app.use('/api/public/suspension', createSuspensionRouter({ databaseRequired, role: 'PUBLIC' }))
app.use('/api/public/modifications', createModificationsRouter({ databaseRequired, role: 'PUBLIC' }))
app.use(createNotificationRouter({ databaseRequired }))
app.use('/api/budgets', createBudgetRouter({ databaseRequired }))
app.use(createVehicleTransferRouter({ databaseRequired }))
app.use('/api/orders', createOrderRouter({ databaseRequired }))
app.use('/api/orders', createClientDocumentGenerationRouter({ databaseRequired }))
app.use('/api/wallet', createWalletRouter({ databaseRequired, activeAccount }))
app.use(createRepresentativeRouter({ databaseRequired }))
app.use(createConsultationRouter({ databaseRequired, activeAccount }))
app.use('/api/partner', createPartnerServiceRouter({ databaseRequired, activeAccount }))
app.use('/api/admin', createServiceRouter({ databaseRequired, activeAccount }))
app.use('/api/admin', createDocumentTemplateRouter({ databaseRequired, activeAccount }))
app.use('/api', createDocumentRecognitionProfilesRouter({ databaseRequired, activeAccount }))
app.use('/api/orders/admin', createDocumentGenerationRouter({ databaseRequired }))
app.use('/api', createOperationalAutomationRouter({ databaseRequired }))
app.use('/api/admin/motor', createMotorRouter({ databaseRequired, activeAccount, role: 'ADMINISTRATOR' }))
app.use('/api/partner/motor', createMotorRouter({ databaseRequired, activeAccount, role: 'PARTNER' }))
app.use('/api/admin/suspension', createSuspensionRouter({ databaseRequired, activeAccount, role: 'ADMINISTRATOR' }))
app.use('/api/partner/suspension', createSuspensionRouter({ databaseRequired, activeAccount, role: 'PARTNER' }))
app.use('/api/admin/modifications', createModificationsRouter({ databaseRequired, activeAccount, role: 'ADMINISTRATOR' }))
app.use('/api/admin/commercial-config', createCommercialConfigRouter({ databaseRequired, activeAccount }))
app.use('/api/partner/modifications', createModificationsRouter({ databaseRequired, activeAccount, role: 'PARTNER' }))
app.use(createBrandConfigRouter({ databaseRequired, activeAccount }))
app.use(createMarketingMediaRouter({ databaseRequired }))
app.use(createUserManagementRouter({ databaseRequired }))

app.get('/index.html', (_request, response) => response.redirect(302, '/'))
app.use(express.static(dist, { index: false }))
const publicPartnerMetadata = (brand) => ({
  '/parceiros': { title: `Programa de parceiros | ${brand.siteName}`, description: `Ofereça regularização veicular aos seus clientes ou compartilhe ${brand.siteName} como parceiro.`, image: '/assets/partner.png' },
  '/parceiros/desmanches': { title: `Parceria para desmanches e vendedores de motores | ${brand.siteName}`, description: 'Agregue a regularização documental à venda de motores e amplie as oportunidades de atendimento.', image: '/assets/service-motor.png' },
  '/parceiros/oficinas': { title: `Parceria para oficinas e centros automotivos | ${brand.siteName}`, description: 'Ofereça uma solução complementar de documentação veicular aos clientes da sua oficina.', image: '/assets/service-suspensao.png' },
  '/parceiros/comercios': { title: `Parceria para comércios | ${brand.siteName}`, description: 'Apresente serviços de documentação veicular aos clientes do seu comércio.', image: '/assets/hero.png' },
  '/parceiros/empreendedores': { title: `Parceria para afiliados e empreendedores | ${brand.siteName}`, description: `Compartilhe ${brand.siteName} com sua rede e acompanhe as indicações elegíveis.`, image: '/assets/partner.png' },
  '/cadastro-parceiro': { title: `Cadastro de parceiros | ${brand.siteName}`, description: 'Conheça o programa e envie seu cadastro para análise.', image: '/assets/partner.png' },
})

async function socialImageMetadata(brand, pageMetadata, readImage) {
  const candidates = new Set([brand.socialImage, pageMetadata?.image, brand.logoPrimary].filter(Boolean))
  for (const src of candidates) {
    if (!src) continue
    const image = await readImage(src)
    if (image && ['image/png', 'image/jpeg'].includes(image.type)) return image
  }
  return null
}

export async function renderPublicMetadata(html, request, brand = DEFAULT_BRAND_CONFIG, publicBaseUrl = config.publicBaseUrl, readImage = (src) => inspectPublicBrandImage(src, dist)) {
  const seo = request.guide || resolveSeoPage(request.path, brand, seoPreset(publicBaseUrl))
  const pageMetadata = publicPartnerMetadata(brand)[request.path]
  const title = seo?.title || (request.path === '/' ? brand.seo.title : `${seoRoutes.pages[request.path]} | ${brand.siteName}`)
  const description = seo?.description || brand.seo.description
  const landingPage = request.guide || seoRoutes.landingPages.includes(request.path) || request.path === '/guias' || request.path === '/ferramentas'
  const values = {
    title: landingPage ? title : pageMetadata?.title || brand.seo.shareTitle || title,
    description: landingPage ? description : pageMetadata?.description || brand.seo.shareDescription || description,
    url: canonicalUrl(publicBaseUrl, request.guide?.canonical || request.path),
    siteName: brand.publicSiteName || brand.siteName,
  }
  const withoutDynamicTags = html.replace(/<title>[^<]*<\/title>|<meta\s+[^>]*\b(?:name|property)=(?:"(?:description|og:[^"]+|twitter:[^"]+)"|'(?:description|og:[^']+|twitter:[^']+)')[^>]*>\s*|<link\s+[^>]*\brel=(?:"canonical"|'canonical')[^>]*>\s*/gi, '')
  const seoTags = `<title>${escapeHtml(title)}</title>\n<meta name="description" content="${escapeHtml(description)}" />`
  if (!seo) {
    const appTitle = isAppPage(request.path) ? brand.siteName : `Página não encontrada | ${brand.siteName}`
    return withoutDynamicTags.replace('</head>', () => `<title>${escapeHtml(appTitle)}</title>\n</head>`)
  }
  const image = await socialImageMetadata(brand, pageMetadata, readImage)
  const imageUrl = image && escapeHtml(canonicalUrl(publicBaseUrl, image.src))
  const imageTags = image ? [
    `<meta property="og:image" content="${imageUrl}" />`,
    `<meta property="og:image:secure_url" content="${imageUrl}" />`,
    `<meta property="og:image:type" content="${image.type}" />`,
    `<meta property="og:image:width" content="${image.width}" />`,
    `<meta property="og:image:height" content="${image.height}" />`,
  ].join('\n') + '\n' : ''
  const twitterImage = image ? `<meta name="twitter:image" content="${imageUrl}" />\n` : ''
  const tags = `<meta property="og:title" content="${escapeHtml(values.title)}" />\n<meta property="og:description" content="${escapeHtml(values.description)}" />\n<meta property="og:type" content="${request.guide?.article ? 'article' : 'website'}" />\n<meta property="og:locale" content="pt_BR" />\n<meta property="og:site_name" content="${escapeHtml(values.siteName)}" />\n${imageTags}<meta property="og:url" content="${escapeHtml(values.url)}" />\n<meta name="twitter:card" content="summary_large_image" />\n<meta name="twitter:title" content="${escapeHtml(values.title)}" />\n<meta name="twitter:description" content="${escapeHtml(values.description)}" />\n${twitterImage}<link rel="canonical" href="${escapeHtml(values.url)}" />`
  const structuredData = request.guide?.structured || renderStructuredData(request.path, brand, publicBaseUrl, description)
  return withoutDynamicTags.replace('</head>', () => `${seoTags}\n${tags}\n<script type="application/ld+json">${structuredData}</script>\n</head>`)
}
function toolsInitialHtml(brand) {
  const name = escapeHtml(brand.siteName)
  return `<main class="public-tools-initial"><p>FERRAMENTAS GRATUITAS</p><h1>Ferramentas para organizar sua regularização veicular</h1><p>Simulações orientativas de transferência, cadastro de motor, alteração de potência e oportunidades comerciais da ${name}. Os resultados dependem do catálogo publicado e da análise do caso concreto.</p><section><h2>Custo inicial de transferência</h2><p>Consulte a referência das cobranças publicadas para a comunicação de venda e avance para o orçamento.</p><h2>Cadastro e regularização de motor</h2><p>Organize os dados do motor instalado e confira a referência comercial publicada.</p><h2>Alteração percentual de potência</h2><p>Compare a potência original e atual com uma fórmula matemática orientativa.</p><h2>Simuladores comerciais</h2><p>Projete cenários de parceiros, oficinas e representantes usando as regras publicadas, sem promessa de renda.</p></section></main>`
}
app.get('*', asyncRoute(async (request, response, next) => {
  try {
    const requestPath = request.path.replace(/\/+$/, '') || '/'
    if (requestPath === '/api' || requestPath.startsWith('/api/') || requestPath === '/media' || requestPath.startsWith('/media/')) {
      return response.status(404).set('X-Robots-Tag', 'noindex, nofollow').end()
    }
    let html = await fs.readFile(indexFile, 'utf8')
    let brand = DEFAULT_BRAND_CONFIG
    try { brand = await readPublishedBrandConfig() } catch (error) { console.warn(JSON.stringify({ event: 'brand_config_html_fallback', code: error.code || 'BRAND_CONFIG_READ_FAILED' })) }
    const route = { path: requestPath }
    const found = isAppPage(requestPath) || resolveSeoPage(requestPath, brand, installationSeo.preset)
    if (requestPath === '/ferramentas' && installationSeo.preset === 'despachante') html = html.replace('<div id="root"></div>', `<div id="root">${toolsInitialHtml(brand)}</div>`)
    const robots = isIndexable(requestPath, brand, installationSeo.preset, config.allowIndexing) ? 'index, follow' : 'noindex, nofollow'
    const runtimeConfig = JSON.stringify({ appEnv: config.appEnv, version: config.version, allowIndexing: config.allowIndexing, brand, seo: installationSeo, notFound: !found }).replace(/</g, '\\u003c')
    response.status(found ? 200 : 404).set('X-Robots-Tag', robots).set('Cache-Control', 'no-store').type('html').send(
      (await renderPublicMetadata(html, route, brand, config.publicBaseUrl))
        .replace('</head>', () => `<meta name="robots" content="${robots}" />\n</head>`)
        .replace('</body>', () => `<script>window.__DOC_MOTOR_CONFIG__=${runtimeConfig}</script></body>`)
    )
  } catch (error) { next(error) }
}))

app.use((error, request, response, _next) => {
  void _next
  console.error(JSON.stringify({ event: 'unhandled_request_error', requestId: request.requestId || null, method: request.method, path: request.path.startsWith('/api/notifications/unsubscribe/') ? '/api/notifications/unsubscribe/[redacted]' : request.path, code: error.code || 'UNKNOWN', stage: request.documentGenerationStage || request.publicationStage || null, versionId: request.publicationVersionId || null, errno: error.errno || null, sqlState: error.sqlState || null, message: config.debug ? error.message : 'request_failed' }))
  if (response.headersSent) return
  const databaseUnavailable = error.code === 'DATABASE_NOT_CONFIGURED' || ['ECONNREFUSED', 'ETIMEDOUT', 'PROTOCOL_CONNECTION_LOST', 'ENOTFOUND', 'EAI_AGAIN'].includes(error.code)
  const sqlExecutionFailure = String(error.code || '').startsWith('ER_')
  const publicError = error.code === 'DATABASE_NOT_CONFIGURED' ? 'DATABASE_NOT_CONFIGURED' : databaseUnavailable ? 'DATABASE_NOT_READY' : sqlExecutionFailure ? 'DATABASE_QUERY_FAILED' : 'INTERNAL_ERROR'
  response.status(databaseUnavailable ? 503 : 500).json({ error: publicError, requestId: request.requestId })
})

function cryptoRandomId() {
  return randomUUID()
}

export default app
