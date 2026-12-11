/* global console, process */

import express from 'express'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import { getDatabasePool, withTransaction } from './database.js'
import { consumeRateLimit, requireAuth, requireCsrf, requireRole, writeAudit, writeAuditWithExecutor } from './auth.js'
import { buildMercadoPagoOrderPayload, createMercadoPagoOrder, fetchMercadoPagoOrder, isUncertainMercadoPagoError, resolveMercadoPagoAccessToken, verifyMercadoPagoSignature } from './integrations/mercado-pago.js'
import { resolveIntegrationCredential } from './integrations/credentials.js'
import { LEGAL_DOCUMENTS, legalDocumentText } from './legal-documents.js'
import { operationalDocumentRequestEmail } from './email-templates.js'
import { readPublishedBrandConfig } from './brand-config.js'
import { config } from './config.js'
import { createSmtpTransport, isSmtpConfigured, readSmtpConfiguration, smtpFrom } from './integrations/smtp.js'
import { canonicalOperationalDocumentCode, collapseEquivalentOperationalRequests, detectDocumentContentType, documentStorageKey, operationalDocumentCodesForLookup, OPERATIONAL_STATUSES, operationalDocumentsForOrder, validateDocumentPayload } from './order-documents.js'
import { documentGenerationAvailability, documentRequestView, normalizeDocumentRequest, normalizeOperationalData, operationalChecklist, operationalDocumentGroups, operationalDocumentJourney, operationalDocumentView, operationalNextAction } from './operational-documents.js'
import { canAccessOperationalRow, operationalRequestRecipientUserId } from './operational-access.js'
import { assertPrivateStoragePath, ensurePrivateDocumentsStorage, privateDocumentsRoot } from './private-storage.js'
import { creditPartnerForCompletedOrder, creditRepresentativeForCompletedOrder, reversePartnerCommissionForOrder, reverseRepresentativeCommissionForOrder } from './wallet.js'
import { operationalTransitions, orderCompletionRequirements } from './order-documents.js'

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const contractSchema = z.object({ acceptTerms: z.literal(true), idempotencyKey: z.string().min(16).max(180).optional(), termsVersion: z.string().min(1).max(80).optional(), privacyVersion: z.string().min(1).max(80).optional() }).strict()
const paymentSchema = z.object({ method: z.enum(['PIX', 'CARD']), idempotencyKey: z.string().min(16).max(180), payerEmail: z.string().email().max(255).optional(), cardToken: z.string().min(8).max(512).optional(), paymentMethodId: z.string().min(2).max(40).optional(), paymentMethodType: z.string().min(2).max(40).optional(), installments: z.number().int().min(1).max(24).optional(), payerIdentification: z.object({ type: z.string().min(1).max(20), number: z.string().min(3).max(40) }).strict().optional() }).strict()
const partnerContractSchema = contractSchema.extend({ contractingMode: z.enum(['PARTNER_CUSTOMER_PAYMENT_LINK', 'PARTNER_NET_PAYMENT']), customer: z.object({ name: z.string().trim().min(2).max(180), document: z.string().trim().min(3).max(32).optional(), whatsapp: z.string().trim().min(8).max(32).optional(), email: z.string().email().max(255).optional() }).strict() }).strict()
const partnerContractFieldMessages = { acceptTerms: 'Aceite os termos de contratação.', contractingMode: 'Selecione como o pagamento será realizado.', name: 'Informe o nome do cliente.', document: 'Confira o CPF/CNPJ informado.', whatsapp: 'Informe um WhatsApp válido.', email: 'Informe um e-mail válido.' }
const normalizeOptionalPartnerText = (value) => value === null || value === undefined ? undefined : typeof value === 'string' ? value.trim() || undefined : value
export function normalizePartnerContractPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || !body.customer || typeof body.customer !== 'object' || Array.isArray(body.customer)) return body
  return { ...body, customer: { ...body.customer, document: normalizeOptionalPartnerText(body.customer.document), whatsapp: normalizeOptionalPartnerText(body.customer.whatsapp), email: normalizeOptionalPartnerText(body.customer.email) } }
}
function partnerContractFieldErrors(issues) {
  return Object.fromEntries(issues.reduce((entries, issue) => {
    const path = Array.isArray(issue.path) ? issue.path : []
    const field = path[0] === 'customer' ? path[1] : path[0]
    if (typeof field === 'string' && !entries.some(([key]) => key === field)) entries.push([field, partnerContractFieldMessages[field] || 'Confira este campo.'])
    return entries
  }, []))
}
const publicPaymentSchema = paymentSchema.extend({ payerName: z.string().trim().min(2).max(180).optional() })
const externalSettlementSchema = z.object({ amountCents: z.number().int().nonnegative(), idempotencyKey: z.string().min(16).max(180) }).strict()
const addressSchema = z.object({ cep: z.string().trim().min(8).max(9), logradouro: z.string().trim().min(2).max(180), numero: z.string().trim().min(1).max(30), complemento: z.string().trim().max(120).optional().nullable(), bairro: z.string().trim().min(2).max(120), municipio: z.string().trim().min(2).max(120), uf: z.string().trim().length(2) }).strict()
const brazilianUfCodes = new Set('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '))
export const productionPaymentsAllowed = () => process.env.APP_ENV === 'production' && process.env.ALLOW_PRODUCTION_PAYMENTS === 'true'
export const paymentCreatedMessage = (environment) => environment === 'PRODUCTION' ? 'Pagamento criado.' : 'Pagamento criado em ambiente de teste.'
export const paymentCredentialMissingMessage = (environment) => environment === 'PRODUCTION'
  ? 'A credencial do Mercado Pago para produção não está disponível.'
  : environment === 'TEST'
    ? 'A credencial de teste do Mercado Pago não está disponível.'
    : 'A credencial do Mercado Pago para o ambiente configurado não está disponível.'

const operationalDocumentSelect = `SELECT id, order_id, request_id, document_code, document_name, description, content_type, file_size, status, direction, purpose, recipient_user_id, requires_signature, rejection_reason, requested_at, due_at, uploaded_at, reviewed_at, created_at, updated_at FROM service_order_documents WHERE order_id = ? ORDER BY created_at ASC`
const documentRequestSelect = `SELECT id, order_id, document_code, document_name, description, requirement_type, purpose, requested_by, recipient_user_id, due_at, status, requires_signature, return_document_id, created_at, updated_at FROM service_order_document_requests WHERE order_id = ? ORDER BY created_at ASC`
const supportedDocumentExtensions = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' }
function safeDocumentDownloadName(name, contentType) {
  const extension = supportedDocumentExtensions[contentType] || ''
  const normalized = String(name || 'documento').normalize('NFKC').replace(/\.(pdf|jpe?g|png)$/iu, '').replace(/[^\p{L}\p{N}._-]+/gu, '_').slice(0, 120) || 'documento'
  return `${normalized}${extension}`
}

function requestViewForOrder(order, row) {
  const view = documentRequestView(row)
  const canonicalCode = canonicalOperationalDocumentCode({ serviceCode: order.service_code, documentCode: view.documentCode })
  return canonicalCode === 'ECV_REPORT' ? { ...view, documentCode: canonicalCode, documentName: 'Laudo de vistoria veicular (ECV)' } : view
}

function orderView(row) {
  let pricingSnapshot = row.pricing_snapshot
  if (typeof pricingSnapshot === 'string') {
    try { pricingSnapshot = JSON.parse(pricingSnapshot) } catch { pricingSnapshot = null }
  }
  const vehicle = vehicleFieldsFromSnapshot(row.budget_input_snapshot)
  return { id: row.id, commercialNumber: row.commercial_number, budgetId: row.budget_id, serviceCode: row.service_code, serviceName: row.service_name, vehiclePlate: row.vehicle_plate, vehicleCategory: vehicle.category, vehicleModel: vehicle.model, totalCents: Number(row.total_cents), operationalStatus: row.operational_status, financialStatus: row.financial_status, contractingMode: row.contracting_mode || 'CLIENT_CHECKOUT', acceptedAt: row.accepted_at, createdAt: row.created_at, pricingSnapshot: pricingSnapshot && typeof pricingSnapshot === 'object' ? pricingSnapshot : null }
}

function vehicleFieldsFromSnapshot(value) {
  const parsed = typeof value === 'string' ? parseSnapshot(value) : value
  const root = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  const target = root.vehicle_target && typeof root.vehicle_target === 'object' ? root.vehicle_target : root.vehicle && typeof root.vehicle === 'object' ? root.vehicle : root.veiculo && typeof root.veiculo === 'object' ? root.veiculo : {}
  return {
    category: root['vehicle_target.category'] || root['vehicle.category'] || target.category || target.categoria || null,
    model: root['vehicle_target.make_model'] || root['vehicle_target.model'] || root['vehicle.make_model'] || target.make_model || target.marca_modelo || target.model || [target.marca, target.modelo].filter(Boolean).join(' / ') || null,
  }
}

function orderListView(row) {
  const vehicle = vehicleFieldsFromSnapshot(row.budget_input_snapshot)
  const { budget_input_snapshot: _snapshot, ...safeRow } = row
  void _snapshot
  return { ...safeRow, vehicle_category: vehicle.category, vehicle_model: vehicle.model }
}

function parseSnapshot(value) { try { return JSON.parse(value) } catch { return {} } }

export function paymentConfiguration(settings) {
  const environment = settings?.mercado_pago_environment === 'PRODUCTION' ? 'PRODUCTION' : 'TEST'
  const methods = Array.isArray(settings?.mercado_pago_methods_json) ? settings.mercado_pago_methods_json : typeof settings?.mercado_pago_methods_json === 'string' ? JSON.parse(settings.mercado_pago_methods_json) : ['PIX', 'CARD']
  return { environment, enabled: Boolean(settings?.mercado_pago_enabled), methods: methods.filter((method) => method === 'PIX' || method === 'CARD') }
}

const paymentStatusLabel = (status) => String(status || 'PENDING').toUpperCase()
const paymentIsConfirmed = (status, detail) => ['PROCESSED', 'APPROVED'].includes(paymentStatusLabel(status)) && String(detail || '').toLowerCase() === 'accredited'
const mercadoPagoDeclineDetails = [
  [/cc_rejected_other_reason|other_reason/, 'OTHE'],
  [/cc_rejected_call_for_authorize|call_for_authorize/, 'CALL'],
  [/cc_rejected_insufficient_amount|insufficient_amount/, 'FUND'],
  [/cc_rejected_bad_filled_security_code|security_code/, 'SECU'],
  [/cc_rejected_expired|expired/, 'EXPI'],
  [/cc_rejected_bad_filled_card_number|card_number/, 'CARD'],
  [/cc_rejected_invalid_installments|installments/, 'INST'],
  [/cc_rejected_duplicated_payment|duplicated/, 'DUPL'],
  [/cc_rejected_card_disabled|card_disabled/, 'LOCK'],
  [/cc_rejected_bad_filled_date|bad_filled_date/, 'FORM'],
  [/cc_rejected_card_type_not_allowed|card_type_not_allowed/, 'CTNA'],
  [/cc_rejected_max_attempts|max_attempts/, 'ATTE'],
  [/cc_rejected_blacklist|blacklist/, 'BLAC'],
  [/cc_rejected_unsupported|unsupported/, 'UNSU'],
]
export function classifyMercadoPagoPaymentError(error) {
  const values = [error?.providerCode, error?.providerReasonCode, error?.providerMessage, error?.providerOrderStatusDetail, error?.providerPaymentStatusDetail, ...(Array.isArray(error?.providerDetails) ? error.providerDetails.flatMap((item) => [item?.code, item?.message]) : [])].map((value) => String(value || '').toLowerCase())
  const decline = mercadoPagoDeclineDetails.find(([pattern]) => values.some((value) => pattern.test(value)))
  if (isUncertainMercadoPagoError(error)) return { status: 'PENDING', statusDetail: 'RECONCILIATION_REQUIRED', code: 'MERCADO_PAGO_ORDER_UNCERTAIN', httpStatus: 202, message: 'Não foi possível confirmar o resultado. A tentativa será reconciliada antes de uma nova cobrança.' }
  if (decline) return { status: 'REJECTED', statusDetail: decline[1], code: 'MERCADO_PAGO_PAYMENT_DECLINED', httpStatus: 402, message: 'O pagamento foi recusado pelo Mercado Pago. Tente outro cartão, altere as parcelas ou use Pix.' }
  if (Number(error?.providerStatus) === 402 || ['FAILED', 'REJECTED', 'DECLINED'].includes(String(error?.providerPaymentStatus || error?.providerOrderStatus || '').toUpperCase())) return { status: 'REJECTED', statusDetail: error?.providerReasonCode || 'PAYMENT_REJECTED', code: 'MERCADO_PAGO_PAYMENT_DECLINED', httpStatus: 402, message: 'O pagamento foi recusado pelo Mercado Pago. Tente outro cartão, altere as parcelas ou use Pix.' }
  if ([401, 403].includes(Number(error?.providerStatus))) return { status: 'FAILED', statusDetail: 'INTEGRATION_AUTHENTICATION_FAILED', code: 'MERCADO_PAGO_CONFIGURATION_ERROR', httpStatus: 502, message: 'A integração de pagamentos não está autorizada. Fale com a equipe antes de tentar novamente.' }
  if (Number(error?.providerStatus) === 400) return { status: 'FAILED', statusDetail: 'INVALID_PROVIDER_REQUEST', code: 'MERCADO_PAGO_INVALID_REQUEST', httpStatus: 422, message: 'Os dados do pagamento não foram aceitos. Confira o formulário e tente novamente.' }
  return { status: 'FAILED', statusDetail: error?.code || 'MERCADO_PAGO_ORDER_FAILED', code: error?.code || 'MERCADO_PAGO_ORDER_FAILED', httpStatus: 502, message: 'Não foi possível concluir o pagamento agora. A tentativa foi preservada; tente novamente quando o sistema estiver disponível.' }
}
const paymentLinkToken = () => randomBytes(32).toString('base64url')
const paymentLinkHash = (token) => createHash('sha256').update(String(token)).digest('hex')
const parseJson = (value, fallback = null) => {
  if (value === null || value === undefined) return fallback
  if (typeof value !== 'string') return value
  try { return JSON.parse(value) } catch { return fallback }
}

function partnerCommissionCents(snapshot) {
  const parsed = parseJson(snapshot, snapshot)
  const amount = Number(parsed?.commissionCents || 0)
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : 0
}

export function buildPartnerFinancialSnapshot({ budget, mode }) {
  const grossCents = Number(budget.total_cents)
  if (!Number.isSafeInteger(grossCents) || grossCents < 0) throw Object.assign(new Error('ORDER_AMOUNT_INVALID'), { code: 'ORDER_AMOUNT_INVALID' })
  const partnerHonorariaCents = partnerCommissionCents(budget.commission_snapshot)
  if (partnerHonorariaCents > grossCents) throw Object.assign(new Error('PARTNER_NET_MODE_UNAVAILABLE'), { code: 'PARTNER_NET_MODE_UNAVAILABLE' })
  const platformDueCents = mode === 'PARTNER_NET_PAYMENT' ? grossCents - partnerHonorariaCents : grossCents
  return {
    currency: 'BRL',
    contractingMode: mode,
    grossCommercialCents: grossCents,
    partnerHonorariaCents,
    externallyRetainedCents: mode === 'PARTNER_NET_PAYMENT' ? partnerHonorariaCents : 0,
    platformDueCents,
    platformReceivedCents: 0,
    representativeCommissionCents: parseJson(budget.commission_snapshot, {})?.representative?.amountCents || 0,
    environment: process.env.APP_ENV === 'production' ? 'PRODUCTION' : 'TEST',
  }
}

export function deriveOrderCommercialNumber(budgetCommercialNumber) {
  const value = String(budgetCommercialNumber || '')
  if (!/^DM-\d{4}-\d{6}$/.test(value)) throw Object.assign(new Error('BUDGET_COMMERCIAL_NUMBER_INVALID'), { code: 'BUDGET_COMMERCIAL_NUMBER_INVALID' })
  return value.replace(/^DM-/, 'OS-')
}

export async function settlePartnerExternalHonoraria({ connection, orderId, source = 'AUTOMATIC_PAYMENT', actorUserId = null, declaredAt = null, order: lockedOrder = null }) {
  const [[order]] = lockedOrder ? [[lockedOrder]] : await connection.execute(`SELECT id, contracting_mode, financial_status, partner_company_id, financial_snapshot, partner_remuneration_status
    FROM service_orders WHERE id = ? FOR UPDATE`, [orderId])
  if (!order) throw Object.assign(new Error('ORDER_NOT_FOUND'), { code: 'ORDER_NOT_FOUND' })
  if (order.contracting_mode !== 'PARTNER_NET_PAYMENT') return { settled: false, reason: 'NOT_PARTNER_NET_PAYMENT' }
  if (String(order.financial_status || '').toUpperCase() !== 'PAID') return { settled: false, reason: 'PAYMENT_NOT_CONFIRMED' }
  if (!order.partner_company_id) return { settled: false, reason: 'PARTNER_COMPANY_REQUIRED' }
  const snapshot = parseJson(order.financial_snapshot, {})
  const amountCents = Number(snapshot?.partnerHonorariaCents || 0)
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) return { settled: false, reason: 'NO_HONORARIA' }
  const retainedCents = snapshot?.externallyRetainedCents
  if (retainedCents !== undefined && retainedCents !== null && Number(retainedCents) !== amountCents) return { settled: false, reason: 'HONORARIA_SNAPSHOT_MISMATCH' }
  const idempotencyKey = `partner-net-honoraria:${order.id}`
  const [[existing]] = await connection.execute('SELECT id, amount_cents, status FROM order_external_settlements WHERE order_id = ? FOR UPDATE', [order.id])
  if (existing) {
    if (Number(existing.amount_cents) !== amountCents) throw Object.assign(new Error('EXTERNAL_SETTLEMENT_AMOUNT_MISMATCH'), { code: 'EXTERNAL_SETTLEMENT_AMOUNT_MISMATCH' })
    if (existing.status === 'EXTERNAL_SETTLED') {
      if (order.partner_remuneration_status !== 'EXTERNAL_SETTLED') await connection.execute("UPDATE service_orders SET partner_remuneration_status = 'EXTERNAL_SETTLED', updated_at = UTC_TIMESTAMP() WHERE id = ?", [order.id])
      return { settled: true, reused: true, settlementId: existing.id, amountCents, idempotencyKey }
    }
    return { settled: false, reused: true, status: existing.status, reason: 'EXTERNAL_SETTLEMENT_REQUIRES_REVIEW', settlementId: existing.id, amountCents, idempotencyKey }
  }
  const settlementId = randomUUID()
  await connection.execute(`INSERT INTO order_external_settlements (id, order_id, partner_company_id, amount_cents, status, source, declared_by, idempotency_key, declared_at)
    VALUES (?, ?, ?, ?, 'EXTERNAL_SETTLED', ?, NULL, ?, COALESCE(?, UTC_TIMESTAMP()))`, [settlementId, order.id, order.partner_company_id, amountCents, source, idempotencyKey, declaredAt])
  await connection.execute("UPDATE service_orders SET partner_remuneration_status = 'EXTERNAL_SETTLED', updated_at = UTC_TIMESTAMP() WHERE id = ?", [order.id])
  const [[event]] = await connection.execute("SELECT id FROM order_events WHERE order_id = ? AND event_type = 'PARTNER_HONORARIA_AUTO_SETTLED' LIMIT 1", [order.id])
  const metadata = { settlementId, amountCents, source, idempotencyKey, effectiveDeclaredAt: declaredAt || null }
  if (!event) await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, \'PARTNER_HONORARIA_AUTO_SETTLED\', ?, ?)', [randomUUID(), order.id, actorUserId, JSON.stringify(metadata)])
  await writeAuditWithExecutor(connection, actorUserId, 'PARTNER_HONORARIA_AUTO_SETTLED', 'service_order', order.id, metadata)
  return { settled: true, reused: false, settlementId, amountCents, idempotencyKey, declaredAt: declaredAt || null }
}

export async function recoverPartnerExternalHonoraria({ orderId, actorUserId = null }) {
  return withTransaction(async (connection) => {
    const [[order]] = await connection.execute(`SELECT id, total_cents, contracting_mode, financial_status, partner_company_id, financial_snapshot, partner_remuneration_status
      FROM service_orders WHERE id = ? FOR UPDATE`, [orderId])
    if (!order) throw Object.assign(new Error('ORDER_NOT_FOUND'), { code: 'ORDER_NOT_FOUND' })
    if (order.contracting_mode !== 'PARTNER_NET_PAYMENT') return { settled: false, reason: 'NOT_PARTNER_NET_PAYMENT' }
    if (String(order.financial_status || '').toUpperCase() !== 'PAID') return { settled: false, reason: 'PAYMENT_NOT_CONFIRMED' }
    if (!order.partner_company_id) return { settled: false, reason: 'PARTNER_COMPANY_REQUIRED' }
    const snapshot = parseJson(order.financial_snapshot, {})
    const honorariaCents = Number(snapshot?.partnerHonorariaCents || 0)
    const retainedCents = Number(snapshot?.externallyRetainedCents || 0)
    if (!Number.isSafeInteger(honorariaCents) || honorariaCents <= 0 || retainedCents !== honorariaCents) return { settled: false, reason: 'HONORARIA_SNAPSHOT_MISMATCH' }
    const [[payment]] = await connection.execute(`SELECT id, amount_cents, currency, environment, updated_at, created_at
      FROM order_payments
      WHERE order_id = ? AND status IN ('APPROVED', 'PROCESSED')
      ORDER BY updated_at DESC, created_at DESC, id DESC LIMIT 1`, [orderId])
    if (!payment) return { settled: false, reason: 'CONFIRMED_PAYMENT_NOT_FOUND' }
    if (Number(payment.amount_cents) !== Number(order.total_cents) || String(payment.currency || '').toUpperCase() !== 'BRL') return { settled: false, reason: 'PAYMENT_SNAPSHOT_MISMATCH' }
    const paymentEnvironment = String(payment.environment || '').toUpperCase()
    const snapshotEnvironment = snapshot?.environment === undefined || snapshot?.environment === null ? null : String(snapshot.environment).toUpperCase()
    if (!['TEST', 'PRODUCTION'].includes(paymentEnvironment) || (snapshotEnvironment && snapshotEnvironment !== paymentEnvironment)) return { settled: false, reason: 'FINANCIAL_ENVIRONMENT_MISMATCH' }
    const [[confirmationEvent]] = await connection.execute(`SELECT id, created_at
      FROM order_events
      WHERE order_id = ? AND event_type = 'PAYMENT_CONFIRMED'
      ORDER BY created_at ASC, id ASC LIMIT 1`, [orderId])
    if (!confirmationEvent) return { settled: false, reason: 'PAYMENT_CONFIRMATION_EVENT_MISSING' }
    return settlePartnerExternalHonoraria({ connection, orderId, source: 'AUTOMATIC_RECOVERY', actorUserId, declaredAt: confirmationEvent.created_at, order })
  })
}

export async function reconcilePaidOperationalStatus(connection, { orderId, actorUserId = null, source = 'PAYMENT_CONFIRMATION' }) {
  const [result] = await connection.execute("UPDATE service_orders SET operational_status = 'DOCUMENTATION_PENDING', updated_at = UTC_TIMESTAMP() WHERE id = ? AND financial_status = 'PAID' AND operational_status = 'AWAITING_PAYMENT'", [orderId])
  if (result.affectedRows !== 1) return { reconciled: false }
  const metadata = { from: 'AWAITING_PAYMENT', to: 'DOCUMENTATION_PENDING', source }
  await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, ?, ?)', [randomUUID(), orderId, 'STATUS_RECONCILED', actorUserId, JSON.stringify(metadata)])
  await writeAuditWithExecutor(connection, actorUserId, 'ORDER_OPERATIONAL_STATUS_RECONCILED', 'service_order', orderId, metadata)
  return { reconciled: true, status: 'DOCUMENTATION_PENDING' }
}

export async function reconcileOrderPayment({ pool, orderId, paymentId = null }) {
  const [[payment]] = await pool.execute(`SELECT p.*, o.total_cents AS order_total_cents, o.financial_status AS order_financial_status
    , o.contracting_mode AS order_contracting_mode
    FROM order_payments p JOIN service_orders o ON o.id = p.order_id
    WHERE p.order_id = ? ${paymentId ? 'AND p.id = ?' : ''} ORDER BY p.created_at DESC LIMIT 1`, paymentId ? [orderId, paymentId] : [orderId])
  if (!payment) throw Object.assign(new Error('PAYMENT_NOT_FOUND'), { code: 'PAYMENT_NOT_FOUND' })
  if (!payment.external_order_id) throw Object.assign(new Error('PAYMENT_PROVIDER_REFERENCE_MISSING'), { code: 'PAYMENT_PROVIDER_REFERENCE_MISSING' })
  const environment = payment.environment === 'PRODUCTION' ? 'PRODUCTION' : 'TEST'
  const token = await resolveMercadoPagoAccessToken({ pool, environment }).catch(() => null)
  if (!token) throw Object.assign(new Error('MERCADO_PAGO_CREDENTIAL_MISSING'), { code: 'MERCADO_PAGO_CREDENTIAL_MISSING' })
  const provider = await fetchMercadoPagoOrder({ accessToken: token, externalOrderId: payment.external_order_id })
  const expectedAmount = Number(payment.order_total_cents)
  const amountMatches = Math.round(provider.amount * 100) === expectedAmount
  const paidAmount = provider.paidAmount ?? 0
  const paidAmountMatches = Math.round(paidAmount * 100) === expectedAmount
  const referenceMatches = provider.externalReference === orderId
  const currencyMatches = String(provider.currency || 'BRL').toUpperCase() === 'BRL'
  const statusConfirmed = paymentIsConfirmed(provider.status, provider.statusDetail) && amountMatches && paidAmountMatches && referenceMatches && currencyMatches
  const snapshot = JSON.stringify({ id: provider.id, status: provider.status, status_detail: provider.statusDetail, amount: provider.amount, paid_amount: paidAmount, currency: provider.currency, payment_id: provider.paymentId })
  let externalHonoraria = null
  await withTransaction(async (connection) => {
    await connection.execute('UPDATE order_payments SET status = ?, status_detail = ?, provider_snapshot = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [statusConfirmed ? 'APPROVED' : paymentStatusLabel(provider.status), provider.statusDetail, snapshot, payment.id])
    if (!statusConfirmed) return
    const [orderResult] = await connection.execute("UPDATE service_orders SET financial_status = 'PAID', updated_at = UTC_TIMESTAMP() WHERE id = ? AND (financial_status <> 'PAID' OR operational_status = 'AWAITING_PAYMENT')", [orderId])
    await reconcilePaidOperationalStatus(connection, { orderId })
    if (payment.order_contracting_mode === 'PARTNER_NET_PAYMENT') externalHonoraria = await settlePartnerExternalHonoraria({ connection, orderId, source: 'AUTOMATIC_PAYMENT' })
    const [confirmationEvents] = await connection.execute("SELECT id FROM order_events WHERE order_id = ? AND event_type = 'PAYMENT_CONFIRMED' LIMIT 1", [orderId])
    if (!confirmationEvents?.[0]) await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, NULL, ?)', [randomUUID(), orderId, 'PAYMENT_CONFIRMED', JSON.stringify({ provider: 'MERCADO_PAGO', orderId: provider.id, paymentId: provider.paymentId, status: provider.status, statusDetail: provider.statusDetail, recoveredFromFinancialStatus: orderResult.affectedRows !== 1 })])
  })
  return { confirmed: statusConfirmed, paymentId: payment.id, providerOrderId: provider.id, status: statusConfirmed ? 'APPROVED' : paymentStatusLabel(provider.status), statusDetail: provider.statusDetail, amountMatches, paidAmountMatches, referenceMatches, currencyMatches, externalHonoraria }
}

async function authorizedOrder(pool, request, orderId) {
  if (request.auth.user.role === 'ADMINISTRATOR') { const [[row]] = await pool.execute('SELECT o.*, b.input_snapshot AS budget_input_snapshot FROM service_orders o LEFT JOIN budgets b ON b.id = o.budget_id WHERE o.id = ? LIMIT 1', [orderId]); return row }
  if (request.auth.user.role === 'CLIENT') { const [[row]] = await pool.execute('SELECT o.*, b.input_snapshot AS budget_input_snapshot FROM service_orders o LEFT JOIN budgets b ON b.id = o.budget_id WHERE o.id = ? AND o.client_user_id = ? LIMIT 1', [orderId, request.auth.user.id]); return row }
  if (request.auth.user.role === 'PARTNER') { const [[row]] = await pool.execute(`SELECT o.*, b.input_snapshot AS budget_input_snapshot FROM service_orders o LEFT JOIN budgets b ON b.id = o.budget_id JOIN company_members cm ON cm.company_id = o.partner_company_id JOIN users u ON u.id = cm.user_id WHERE o.id = ? AND cm.user_id = ? AND u.status = 'ACTIVE' AND EXISTS (SELECT 1 FROM partner_companies pc WHERE pc.id = o.partner_company_id AND pc.status = 'ACTIVE') LIMIT 1`, [orderId, request.auth.user.id]); return row }
  return null
}

async function filterVisibleOperationalRows(pool, request, order, rows) {
  void pool
  return rows.filter((row) => canAccessOperationalRow({ user: request.auth.user, order, row }))
}

export async function currentLegalDocument(connection, documentType, fallback) {
  try {
    const result = await connection.execute("SELECT version, content FROM legal_documents WHERE document_type = ? AND status = 'PUBLISHED' ORDER BY published_at DESC, created_at DESC LIMIT 1", [documentType])
    const row = Array.isArray(result?.[0]) ? result[0][0] : null
    if (row) return { version: row.version, content: row.content }
  } catch (error) {
    if (error.code !== 'ER_NO_SUCH_TABLE') throw error
  }
  return { version: fallback.version, content: legalDocumentText(fallback) }
}

export async function createFromBudget({ budgetId, user, termsVersion, privacyVersion, contractingMode = 'CLIENT_CHECKOUT', customer = null }) {
  return withTransaction(async (connection) => {
    const [[budget]] = await connection.execute(`SELECT b.*, s.is_active, s.available_to_client, s.available_to_partner
      FROM budgets b JOIN services s ON s.code = b.service_code WHERE b.id = ? FOR UPDATE`, [budgetId])
    if (!budget) throw Object.assign(new Error('BUDGET_NOT_FOUND'), { code: 'BUDGET_NOT_FOUND' })
    if (contractingMode === 'CLIENT_CHECKOUT' && budget.client_user_id !== user.id) throw Object.assign(new Error('BUDGET_NOT_FOUND'), { code: 'BUDGET_NOT_FOUND' })
    if (contractingMode !== 'CLIENT_CHECKOUT') {
      if (user.role !== 'PARTNER') throw Object.assign(new Error('PARTNER_ACCOUNT_REQUIRED'), { code: 'PARTNER_ACCOUNT_REQUIRED' })
      const [[membership]] = await connection.execute(`SELECT cm.company_id FROM company_members cm JOIN partner_companies pc ON pc.id = cm.company_id WHERE cm.user_id = ? AND cm.company_id = ? AND pc.status = 'ACTIVE' LIMIT 1`, [user.id, budget.partner_company_id])
      if (!membership || !budget.available_to_partner) throw Object.assign(new Error('BUDGET_NOT_FOUND'), { code: 'BUDGET_NOT_FOUND' })
      if (!customer?.name) throw Object.assign(new Error('CUSTOMER_IDENTIFICATION_REQUIRED'), { code: 'CUSTOMER_IDENTIFICATION_REQUIRED' })
    }
    const [[existing]] = await connection.execute('SELECT * FROM service_orders WHERE budget_id = ? LIMIT 1', [budgetId])
    if (existing) return { order: orderView({ ...existing, budget_input_snapshot: budget.input_snapshot }), reused: true }
    if (budget.status !== 'AVAILABLE') throw Object.assign(new Error('BUDGET_NOT_CONTRACTABLE'), { code: 'BUDGET_NOT_CONTRACTABLE' })
    const available = contractingMode === 'CLIENT_CHECKOUT' ? budget.available_to_client : budget.available_to_partner
    if (!budget.is_active || !available) throw Object.assign(new Error('SERVICE_NOT_AVAILABLE'), { code: 'SERVICE_NOT_AVAILABLE' })
    if (new Date(budget.valid_until).getTime() < Date.now()) throw Object.assign(new Error('BUDGET_EXPIRED'), { code: 'BUDGET_EXPIRED' })
    const commercialNumber = deriveOrderCommercialNumber(budget.commercial_number)
    const orderId = randomUUID()
    const terms = await currentLegalDocument(connection, 'TERMS_OF_USE', LEGAL_DOCUMENTS.terms)
    const privacy = await currentLegalDocument(connection, 'PRIVACY_POLICY', LEGAL_DOCUMENTS.privacy)
    if (!termsVersion || !privacyVersion) throw Object.assign(new Error('LEGAL_DOCUMENT_VERSION_REQUIRED'), { code: 'LEGAL_DOCUMENT_VERSION_REQUIRED' })
    if (termsVersion !== terms.version || privacyVersion !== privacy.version) throw Object.assign(new Error('LEGAL_DOCUMENT_VERSION_CHANGED'), { code: 'LEGAL_DOCUMENT_VERSION_CHANGED' })
    const financialSnapshot = buildPartnerFinancialSnapshot({ budget, mode: contractingMode })
    const customerSnapshot = contractingMode === 'CLIENT_CHECKOUT' ? null : JSON.stringify({ name: customer.name, document: customer.document || null, whatsapp: customer.whatsapp || null, email: customer.email || null })
    const chargedCents = financialSnapshot.platformDueCents
    const partnerStatus = contractingMode === 'PARTNER_NET_PAYMENT' ? 'PENDING_EXTERNAL' : contractingMode === 'PARTNER_CUSTOMER_PAYMENT_LINK' ? 'PENDING_PLATFORM' : 'NOT_APPLICABLE'
    const representativeStatus = financialSnapshot.representativeCommissionCents > 0 ? 'PENDING_COMPLETION' : 'NOT_APPLICABLE'
    const documentsSnapshot = JSON.stringify(operationalDocumentsForOrder({ serviceCode: budget.service_code, snapshot: budget.documents_snapshot, inputSnapshot: budget.input_snapshot, technicalSnapshot: budget.result_snapshot, resultSnapshot: budget.result_snapshot }))
    await connection.execute(`INSERT INTO service_orders (id, commercial_number, budget_id, client_user_id, partner_company_id, partner_user_id, service_code, service_name, vehicle_plate, technical_snapshot, pricing_snapshot, commission_snapshot, documents_snapshot, total_cents, operational_status, financial_status, terms_version, terms_snapshot, privacy_version, privacy_snapshot, accepted_at, contracting_mode, customer_snapshot, financial_snapshot, partner_remuneration_status, representative_commission_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'AWAITING_PAYMENT', 'PENDING', ?, ?, ?, ?, UTC_TIMESTAMP(), ?, ?, ?, ?, ?)`, [orderId, commercialNumber, budget.id, contractingMode === 'CLIENT_CHECKOUT' ? user.id : null, budget.partner_company_id, user.role === 'PARTNER' ? user.id : budget.partner_user_id, budget.service_code, budget.service_name, budget.vehicle_plate, budget.result_snapshot, budget.pricing_snapshot, budget.commission_snapshot, documentsSnapshot, chargedCents, terms.version, terms.content, privacy.version, privacy.content, contractingMode, customerSnapshot, JSON.stringify(financialSnapshot), partnerStatus, representativeStatus])
    try {
      for (const document of operationalDocumentsForOrder({ serviceCode: budget.service_code, snapshot: documentsSnapshot, inputSnapshot: budget.input_snapshot, technicalSnapshot: budget.result_snapshot, resultSnapshot: budget.result_snapshot })) {
        const requestId = randomUUID()
        const recipientUserId = operationalRequestRecipientUserId({ order: { contracting_mode: contractingMode }, userId: user.id })
        await connection.execute(`INSERT INTO service_order_document_requests (id, order_id, document_code, document_name, description, requirement_type, purpose, requested_by, recipient_user_id, requires_signature) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`, [requestId, orderId, document.documentCode, document.documentName, document.description, document.requirementType || 'REQUIRED', document.purpose, user.id, recipientUserId])
        await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, \'DOCUMENT_REQUESTED\', ?, ?)', [randomUUID(), orderId, user.id, JSON.stringify({ requestId, documentCode: document.documentCode, source: 'BASIC_OPERATIONAL_REQUIREMENT' })])
      }
    } catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error }
    await connection.execute("UPDATE budgets SET status = 'CONVERTED', converted_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP() WHERE id = ? AND status = 'AVAILABLE'", [budget.id])
    await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, ?, ?)', [randomUUID(), orderId, 'ORDER_CREATED', user.id, JSON.stringify({ budgetId: budget.id })])
    await writeAuditWithExecutor(connection, user.id, 'ORDER_CREATED', 'service_order', orderId, { budgetId: budget.id, commercialNumber, contractingMode })
    const [[created]] = await connection.execute('SELECT o.*, b.input_snapshot AS budget_input_snapshot FROM service_orders o LEFT JOIN budgets b ON b.id = o.budget_id WHERE o.id = ?', [orderId])
    return { order: orderView(created), reused: false, financialSnapshot }
  })
}

async function ensureBasicOperationalRequests(pool, order) {
  if (!order || ['COMPLETED', 'CANCELLED'].includes(String(order.operational_status || '').toUpperCase())) return
  try {
    let inputSnapshot = null
    if (order.budget_id) {
      const [[budget]] = await pool.execute('SELECT input_snapshot, result_snapshot FROM budgets WHERE id = ? LIMIT 1', [order.budget_id])
      inputSnapshot = budget?.input_snapshot || null
    }
    const requiredDocuments = operationalDocumentsForOrder({ serviceCode: order.service_code, snapshot: order.documents_snapshot, inputSnapshot, technicalSnapshot: order.technical_snapshot, resultSnapshot: order.technical_snapshot })
    if (!requiredDocuments.length) return
    await withTransaction(async (connection) => {
      const [[lockedOrder]] = await connection.execute('SELECT id, operational_status FROM service_orders WHERE id = ? FOR UPDATE', [order.id])
      if (!lockedOrder || ['COMPLETED', 'CANCELLED'].includes(String(lockedOrder.operational_status || '').toUpperCase())) return
      for (const document of requiredDocuments) {
        const lookupCodes = operationalDocumentCodesForLookup({ serviceCode: order.service_code, documentCode: document.documentCode })
        const [[existing]] = await connection.execute(`SELECT id FROM service_order_document_requests WHERE order_id = ? AND document_code IN (${lookupCodes.map(() => '?').join(', ')}) AND status <> 'CANCELLED' LIMIT 1`, [order.id, ...lookupCodes])
        if (existing) continue
        const requestId = randomUUID()
        const recipientUserId = operationalRequestRecipientUserId({ order, userId: order.client_user_id })
        await connection.execute(`INSERT INTO service_order_document_requests (id, order_id, document_code, document_name, description, requirement_type, purpose, requested_by, recipient_user_id, requires_signature) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, 0)`, [requestId, order.id, document.documentCode, document.documentName, document.description, document.requirementType || 'REQUIRED', document.purpose, recipientUserId])
        await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, \'DOCUMENT_REQUESTED\', NULL, ?)', [randomUUID(), order.id, JSON.stringify({ requestId, documentCode: document.documentCode, source: 'BASIC_OPERATIONAL_REQUIREMENT_BACKFILL' })])
      }
    })
  } catch (error) {
    if (error.code !== 'ER_NO_SUCH_TABLE') throw error
  }
}

async function createPaymentAttempt({ pool, order, data, payerEmail }) {
  if (order.financial_status === 'PAID') throw Object.assign(new Error('PAYMENT_ALREADY_CONFIRMED'), { code: 'PAYMENT_ALREADY_CONFIRMED' })
  if (data.method === 'CARD' && !data.cardToken) throw Object.assign(new Error('CARD_TOKEN_REQUIRED'), { code: 'CARD_TOKEN_REQUIRED' })
  const [[settings]] = await pool.execute('SELECT mercado_pago_enabled, mercado_pago_environment, mercado_pago_methods_json FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001'])
  const paymentSettings = paymentConfiguration(settings)
  if (paymentSettings.environment === 'PRODUCTION' && !productionPaymentsAllowed()) throw Object.assign(new Error('PRODUCTION_PAYMENTS_NOT_HOMOLOGATED'), { code: 'PRODUCTION_PAYMENTS_NOT_HOMOLOGATED' })
  const [[existing]] = await pool.execute('SELECT * FROM order_payments WHERE provider = ? AND environment = ? AND idempotency_key = ? LIMIT 1', ['MERCADO_PAGO', paymentSettings.environment, data.idempotencyKey])
  if (existing && existing.order_id !== order.id) throw Object.assign(new Error('IDEMPOTENCY_KEY_REUSED'), { code: 'IDEMPOTENCY_KEY_REUSED' })
  if (existing) return { payment: existing, reused: true }
  if (!paymentSettings.methods.includes(data.method)) throw Object.assign(new Error('PAYMENT_METHOD_NOT_AVAILABLE'), { code: 'PAYMENT_METHOD_NOT_AVAILABLE' })
  const [[activeAttempt]] = await pool.execute(`SELECT * FROM order_payments WHERE order_id = ? AND UPPER(status) IN ('PENDING', 'ACTION_REQUIRED', 'PROCESSED') AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP()) ORDER BY created_at DESC LIMIT 1`, [order.id])
  if (activeAttempt) throw Object.assign(new Error('PAYMENT_ATTEMPT_REQUIRES_RECONCILIATION'), { code: 'PAYMENT_ATTEMPT_REQUIRES_RECONCILIATION', payment: activeAttempt })
  const paymentId = randomUUID()
  try {
    await pool.execute('INSERT INTO order_payments (id, order_id, environment, method, idempotency_key, amount_cents) VALUES (?, ?, ?, ?, ?, ?)', [paymentId, order.id, paymentSettings.environment, data.method, data.idempotencyKey, order.total_cents])
  } catch (error) {
    if (error.code !== 'ER_DUP_ENTRY') throw error
    const [[raced]] = await pool.execute('SELECT * FROM order_payments WHERE provider = ? AND environment = ? AND idempotency_key = ? LIMIT 1', ['MERCADO_PAGO', paymentSettings.environment, data.idempotencyKey])
    if (!raced || raced.order_id !== order.id) throw Object.assign(new Error('IDEMPOTENCY_KEY_REUSED'), { code: 'IDEMPOTENCY_KEY_REUSED' })
    return { payment: raced, reused: true }
  }
  const [[payment]] = await pool.execute('SELECT * FROM order_payments WHERE id = ?', [paymentId])
  const token = paymentSettings.enabled ? await resolveMercadoPagoAccessToken({ pool, environment: paymentSettings.environment }).catch(() => null) : null
  if (!token) return { payment: { id: payment?.id, status: 'PENDING', method: data.method }, message: 'Pagamento online ainda não habilitado.' }
  try {
    if (!payerEmail) throw Object.assign(new Error('PAYER_EMAIL_REQUIRED'), { code: 'PAYER_EMAIL_REQUIRED' })
    const payload = buildMercadoPagoOrderPayload({ order, payment: data, payerEmail, environment: paymentSettings.environment })
    const provider = await createMercadoPagoOrder({ accessToken: token, payload, idempotencyKey: data.idempotencyKey, environment: paymentSettings.environment })
    const transactionData = provider.payment?.point_of_interaction?.transaction_data || {}
    const paymentMethod = provider.payment?.payment_method || {}
    const pixQrCode = paymentMethod.qr_code || transactionData.qr_code || provider.payment?.qr_code || null
    const pixQrCodeBase64 = paymentMethod.qr_code_base64 || transactionData.qr_code_base64 || provider.payment?.qr_code_base64 || null
    const ticketUrl = paymentMethod.ticket_url || transactionData.ticket_url || null
    const expiresAt = provider.payment?.expiration_time && !Number.isNaN(Date.parse(provider.payment.expiration_time)) ? new Date(provider.payment.expiration_time).toISOString() : null
    await pool.execute('UPDATE order_payments SET external_order_id = ?, external_payment_id = ?, status = ?, status_detail = ?, pix_qr_code = ?, pix_qr_code_base64 = ?, expires_at = ?, provider_snapshot = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [provider.id, provider.payment?.id || null, provider.status, provider.statusDetail, pixQrCode, pixQrCodeBase64, expiresAt, JSON.stringify({ id: provider.id, status: provider.status, status_detail: provider.statusDetail, provider_status: provider.providerPaymentStatus || provider.providerOrderStatus || null, provider_status_detail: provider.providerPaymentStatusDetail || provider.providerOrderStatusDetail || null, payment_id: provider.payment?.id || null, ticket_url: ticketUrl, expires_at: expiresAt }), paymentId])
    return { payment: { id: paymentId, externalOrderId: provider.id, status: provider.status, statusDetail: provider.statusDetail, method: data.method, pixQrCode, pixQrCodeBase64, ticketUrl, expiresAt }, message: paymentCreatedMessage(paymentSettings.environment) }
  } catch (error) {
    const failure = classifyMercadoPagoPaymentError(error)
    const diagnostic = { code: error.providerCode || failure.code, message: error.providerMessage || error.providerDetail || null, details: error.providerDetails || [], httpStatus: error.providerStatus || null, requestId: error.providerRequestId || null, environment: paymentSettings.environment, method: data.method, attemptId: paymentId }
    await pool.execute('UPDATE order_payments SET status = ?, status_detail = ?, provider_snapshot = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [failure.status, failure.statusDetail, JSON.stringify(diagnostic), paymentId])
    throw Object.assign(error, { code: failure.code, uncertain: failure.status === 'PENDING' })
  }
}

async function createPaymentLink(pool, { orderId, actorUserId, expiresAt = null }) {
  const rawToken = paymentLinkToken()
  const [result] = await pool.execute('INSERT INTO order_payment_links (id, order_id, token_hash, expires_at, created_by) VALUES (?, ?, ?, COALESCE(?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 DAY)), ?)', [randomUUID(), orderId, paymentLinkHash(rawToken), expiresAt, actorUserId])
  if (result.affectedRows !== 1) throw Object.assign(new Error('PAYMENT_LINK_NOT_CREATED'), { code: 'PAYMENT_LINK_NOT_CREATED' })
  return rawToken
}

function publicPaymentOrderView(row) {
  const payment = row.payment_id ? { id: row.payment_id, status: row.payment_status, statusDetail: row.payment_status_detail, method: row.payment_method, externalOrderId: row.payment_external_order_id, pixQrCode: row.payment_pix_qr_code, pixQrCodeBase64: row.payment_pix_qr_code_base64, ticketUrl: row.payment_ticket_url, expiresAt: row.payment_expires_at } : null
  const vehicle = vehicleFieldsFromSnapshot(row.budget_input_snapshot)
  return { id: row.id, commercialNumber: row.commercial_number, serviceName: row.service_name, vehiclePlate: row.vehicle_plate, vehicleCategory: vehicle.category, vehicleModel: vehicle.model, totalCents: Number(row.total_cents), financialStatus: row.financial_status, operationalStatus: row.operational_status, contractingMode: row.contracting_mode, environment: row.payment_environment === 'PRODUCTION' ? 'PRODUCTION' : 'TEST', payment }
}

export function createOrderRouter({ databaseRequired }) {
  const router = express.Router()
  router.use(databaseRequired)
  router.use((request, response, next) => request.auth?.user?.role === 'ADMINISTRATOR' && request.auth.user.status !== 'ACTIVE' ? response.status(403).json({ error: 'ACCOUNT_NOT_ACTIVE' }) : next())
  router.post('/from-budget/:budgetId', requireAuth, requireCsrf, asyncRoute(async (request, response) => {
    if (request.auth.user.role !== 'CLIENT' || request.auth.user.status !== 'ACTIVE') return response.status(403).json({ error: 'CLIENT_ACCOUNT_REQUIRED' })
    const parsed = contractSchema.safeParse(request.body || {})
    if (!parsed.success) return response.status(400).json({ error: 'TERMS_CONFIRMATION_REQUIRED' })
    try { return response.status(201).json(await createFromBudget({ budgetId: request.params.budgetId, user: request.auth.user, termsVersion: parsed.data.termsVersion, privacyVersion: parsed.data.privacyVersion })) } catch (error) {
      if (['BUDGET_NOT_FOUND', 'SERVICE_NOT_AVAILABLE'].includes(error.code)) return response.status(404).json({ error: error.code })
      if (error.code === 'BUDGET_COMMERCIAL_NUMBER_INVALID') return response.status(409).json({ error: error.code })
      if (['BUDGET_NOT_CONTRACTABLE', 'BUDGET_EXPIRED'].includes(error.code)) return response.status(409).json({ error: error.code })
      if (error.code === 'LEGAL_DOCUMENT_VERSION_REQUIRED') return response.status(400).json({ error: error.code })
      if (error.code === 'LEGAL_DOCUMENT_VERSION_CHANGED') return response.status(409).json({ error: error.code })
      throw error
    }
  }))
  router.post('/partner/from-budget/:budgetId', requireAuth, requireRole('PARTNER'), requireCsrf, asyncRoute(async (request, response) => {
    if (request.auth.user.status !== 'ACTIVE') return response.status(403).json({ error: 'ACCOUNT_NOT_ACTIVE' })
    const parsed = partnerContractSchema.safeParse(normalizePartnerContractPayload(request.body || {}))
    if (!parsed.success) return response.status(400).json({ error: 'PARTNER_CONTRACT_DATA_INVALID', message: 'Confira os dados da contratação.', fieldErrors: partnerContractFieldErrors(parsed.error.issues) })
    try {
      const result = await createFromBudget({ budgetId: request.params.budgetId, user: request.auth.user, termsVersion: parsed.data.termsVersion, privacyVersion: parsed.data.privacyVersion, contractingMode: parsed.data.contractingMode, customer: parsed.data.customer })
      if (result.reused && result.order?.contractingMode !== parsed.data.contractingMode) return response.status(409).json({ error: 'ORDER_ALREADY_CONTRACTED' })
      let paymentUrl = null
      if (parsed.data.contractingMode === 'PARTNER_CUSTOMER_PAYMENT_LINK') {
        const token = await createPaymentLink(getDatabasePool(), { orderId: result.order.id, actorUserId: request.auth.user.id })
        paymentUrl = `/pagamento/${encodeURIComponent(token)}`
        await writeAudit(request.auth.user.id, 'PARTNER_PAYMENT_LINK_CREATED', 'service_order', result.order.id, {})
      }
      return response.status(result.reused ? 200 : 201).json({ ...result, paymentUrl })
    } catch (error) {
      if (['BUDGET_NOT_FOUND', 'SERVICE_NOT_AVAILABLE'].includes(error.code)) return response.status(404).json({ error: error.code })
      if (['BUDGET_NOT_CONTRACTABLE', 'BUDGET_EXPIRED', 'PARTNER_NET_MODE_UNAVAILABLE'].includes(error.code)) return response.status(409).json({ error: error.code })
      if (['PARTNER_ACCOUNT_REQUIRED', 'ACCOUNT_NOT_ACTIVE'].includes(error.code)) return response.status(403).json({ error: error.code })
      if (error.code === 'CUSTOMER_IDENTIFICATION_REQUIRED') return response.status(422).json({ error: error.code })
      if (error.code === 'LEGAL_DOCUMENT_VERSION_REQUIRED') return response.status(400).json({ error: error.code })
      if (error.code === 'LEGAL_DOCUMENT_VERSION_CHANGED') return response.status(409).json({ error: error.code })
      throw error
    }
  }))
  router.post('/partner/:id/payment-link', requireAuth, requireRole('PARTNER'), requireCsrf, asyncRoute(async (request, response) => {
    const order = await authorizedOrder(getDatabasePool(), request, request.params.id)
    if (!order || order.contracting_mode !== 'PARTNER_CUSTOMER_PAYMENT_LINK') return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    const token = await createPaymentLink(getDatabasePool(), { orderId: order.id, actorUserId: request.auth.user.id })
    await writeAudit(request.auth.user.id, 'PARTNER_PAYMENT_LINK_CREATED', 'service_order', order.id, {})
    response.status(201).json({ paymentUrl: `/pagamento/${encodeURIComponent(token)}` })
  }))
  router.get('/public-payment/:token', asyncRoute(async (request, response) => {
    if (!(await consumeRateLimit(`public-payment:read:${request.ip}`, 60, 900))) return response.status(429).json({ error: 'TOO_MANY_REQUESTS' })
    if (!/^[A-Za-z0-9_-]{40,60}$/.test(request.params.token)) return response.status(404).json({ error: 'PAYMENT_LINK_NOT_FOUND' })
    const [[row]] = await getDatabasePool().execute(`SELECT o.*, b.input_snapshot AS budget_input_snapshot, l.expires_at AS link_expires_at, l.revoked_at AS link_revoked_at, p.environment AS payment_environment, p.id AS payment_id, p.status AS payment_status, p.status_detail AS payment_status_detail, p.method AS payment_method, p.external_order_id AS payment_external_order_id, p.pix_qr_code AS payment_pix_qr_code, p.pix_qr_code_base64 AS payment_pix_qr_code_base64, JSON_UNQUOTE(JSON_EXTRACT(p.provider_snapshot, '$.ticket_url')) AS payment_ticket_url, p.expires_at AS payment_expires_at
      FROM order_payment_links l JOIN service_orders o ON o.id = l.order_id LEFT JOIN budgets b ON b.id = o.budget_id LEFT JOIN order_payments p ON p.id = (SELECT p2.id FROM order_payments p2 WHERE p2.order_id = o.id ORDER BY p2.created_at DESC LIMIT 1)
      WHERE l.token_hash = ? LIMIT 1`, [paymentLinkHash(request.params.token)])
    if (!row || row.link_revoked_at || (row.link_expires_at && new Date(row.link_expires_at).getTime() < Date.now())) return response.status(404).json({ error: 'PAYMENT_LINK_NOT_FOUND' })
    if (['CANCELLED', 'REFUNDED', 'CHARGEBACK'].includes(String(row.financial_status).toUpperCase())) return response.status(409).json({ error: 'PAYMENT_LINK_NOT_AVAILABLE' })
    const [[settings]] = await getDatabasePool().execute('SELECT mercado_pago_methods_json, mercado_pago_environment, mercado_pago_public_key_test, mercado_pago_public_key_production FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001'])
    const paymentSettings = paymentConfiguration(settings)
    response.json({ order: publicPaymentOrderView({ ...row, payment_environment: paymentSettings.environment }), paymentMethods: paymentSettings.methods, paymentEnvironment: paymentSettings.environment, mercadoPagoPublicKey: paymentSettings.environment === 'PRODUCTION' ? settings?.mercado_pago_public_key_production || null : settings?.mercado_pago_public_key_test || null })
  }))
  router.post('/public-payment/:token/reconcile', asyncRoute(async (request, response) => {
    if (!(await consumeRateLimit(`public-payment:reconcile:${request.ip}`, 20, 900))) return response.status(429).json({ error: 'TOO_MANY_REQUESTS' })
    if (!/^[A-Za-z0-9_-]{40,60}$/.test(request.params.token)) return response.status(404).json({ error: 'PAYMENT_LINK_NOT_FOUND' })
    const [[row]] = await getDatabasePool().execute(`SELECT o.id, o.financial_status, l.expires_at AS link_expires_at, l.revoked_at AS link_revoked_at
      FROM order_payment_links l JOIN service_orders o ON o.id = l.order_id
      WHERE l.token_hash = ? LIMIT 1`, [paymentLinkHash(request.params.token)])
    if (!row || row.link_revoked_at || (row.link_expires_at && new Date(row.link_expires_at).getTime() < Date.now())) return response.status(404).json({ error: 'PAYMENT_LINK_NOT_FOUND' })
    if (['CANCELLED', 'REFUNDED', 'CHARGEBACK'].includes(String(row.financial_status).toUpperCase())) return response.status(409).json({ error: 'PAYMENT_LINK_NOT_AVAILABLE' })
    try {
      const reconciliation = await reconcileOrderPayment({ pool: getDatabasePool(), orderId: row.id, paymentId: request.body?.paymentId || null })
      return response.json({ reconciliation })
    } catch (error) {
      if (['PAYMENT_NOT_FOUND', 'PAYMENT_PROVIDER_REFERENCE_MISSING'].includes(error.code)) return response.status(409).json({ error: error.code, message: 'Ainda não existe uma tentativa de pagamento consultável.' })
      if (error.code === 'MERCADO_PAGO_CREDENTIAL_MISSING') return response.status(503).json({ error: error.code, message: paymentCredentialMissingMessage() })
      throw error
    }
  }))
  router.post('/public-payment/:token/payment', asyncRoute(async (request, response) => {
    if (!(await consumeRateLimit(`public-payment:write:${request.ip}`, 12, 900))) return response.status(429).json({ error: 'TOO_MANY_REQUESTS' })
    if (!/^[A-Za-z0-9_-]{40,60}$/.test(request.params.token)) return response.status(404).json({ error: 'PAYMENT_LINK_NOT_FOUND' })
    const parsed = publicPaymentSchema.safeParse(request.body || {})
    if (!parsed.success) return response.status(400).json({ error: 'INVALID_PAYMENT_REQUEST' })
    const [[order]] = await getDatabasePool().execute(`SELECT o.*, l.expires_at AS link_expires_at, l.revoked_at AS link_revoked_at FROM order_payment_links l JOIN service_orders o ON o.id = l.order_id WHERE l.token_hash = ? LIMIT 1`, [paymentLinkHash(request.params.token)])
    if (!order || order.link_revoked_at || (order.link_expires_at && new Date(order.link_expires_at).getTime() < Date.now())) return response.status(404).json({ error: 'PAYMENT_LINK_NOT_FOUND' })
    try {
      const result = await createPaymentAttempt({ pool: getDatabasePool(), order, data: parsed.data, payerEmail: parsed.data.payerEmail })
      return response.status(result.reused ? 200 : 201).json(result)
    } catch (error) {
      if (['PAYMENT_ALREADY_CONFIRMED', 'PAYMENT_ATTEMPT_REQUIRES_RECONCILIATION', 'PAYMENT_METHOD_NOT_AVAILABLE'].includes(error.code)) return response.status(409).json({ error: error.code, payment: error.payment })
      if (['CARD_TOKEN_REQUIRED', 'PAYER_EMAIL_REQUIRED'].includes(error.code)) return response.status(422).json({ error: error.code })
      if (error.code === 'PRODUCTION_PAYMENTS_NOT_HOMOLOGATED') return response.status(409).json({ error: error.code })
      if (error.code === 'MERCADO_PAGO_ORDER_UNCERTAIN') return response.status(202).json({ error: error.code, message: 'Não foi possível confirmar o resultado. A tentativa será reconciliada antes de uma nova cobrança.' })
      throw error
    }
  }))
  router.post('/partner/:id/payment', requireAuth, requireRole('PARTNER'), requireCsrf, asyncRoute(async (request, response) => {
    const parsed = paymentSchema.safeParse(request.body || {})
    if (!parsed.success) return response.status(400).json({ error: 'INVALID_PAYMENT_REQUEST' })
    const order = await authorizedOrder(getDatabasePool(), request, request.params.id)
    if (!order || order.contracting_mode !== 'PARTNER_NET_PAYMENT') return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    try {
      const result = await createPaymentAttempt({ pool: getDatabasePool(), order, data: parsed.data, payerEmail: parsed.data.payerEmail || request.auth.user.email })
      return response.status(result.reused ? 200 : 201).json(result)
    } catch (error) {
      if (['PAYMENT_ALREADY_CONFIRMED', 'PAYMENT_ATTEMPT_REQUIRES_RECONCILIATION', 'PAYMENT_METHOD_NOT_AVAILABLE'].includes(error.code)) return response.status(409).json({ error: error.code, payment: error.payment })
      if (['CARD_TOKEN_REQUIRED', 'PAYER_EMAIL_REQUIRED'].includes(error.code)) return response.status(422).json({ error: error.code })
      if (error.code === 'PRODUCTION_PAYMENTS_NOT_HOMOLOGATED') return response.status(409).json({ error: error.code })
      if (error.code === 'MERCADO_PAGO_ORDER_UNCERTAIN') return response.status(202).json({ error: error.code, message: 'Não foi possível confirmar o resultado. A tentativa será reconciliada antes de uma nova cobrança.' })
      throw error
    }
  }))
  router.post('/:id/partner-honoraria', requireAuth, requireRole('PARTNER', 'ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const order = await authorizedOrder(getDatabasePool(), request, request.params.id)
    if (!order || order.contracting_mode !== 'PARTNER_NET_PAYMENT') return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    const parsed = externalSettlementSchema.safeParse(request.body || {})
    if (!parsed.success) return response.status(400).json({ error: 'EXTERNAL_SETTLEMENT_INVALID' })
    const snapshot = parseJson(order.financial_snapshot, {})
    if (parsed.data.amountCents !== Number(snapshot.partnerHonorariaCents || 0)) return response.status(409).json({ error: 'EXTERNAL_SETTLEMENT_AMOUNT_MISMATCH' })
    const settlement = await withTransaction((connection) => settlePartnerExternalHonoraria({ connection, orderId: order.id, source: 'PARTNER_DECLARATION', actorUserId: request.auth.user.id }))
      if (!settlement.settled && settlement.reason === 'PAYMENT_NOT_CONFIRMED') return response.status(409).json({ error: 'PAYMENT_NOT_CONFIRMED' })
      if (!settlement.settled) return response.status(409).json({ error: settlement.reason || 'EXTERNAL_SETTLEMENT_NOT_AVAILABLE' })
    return response.status(settlement.reused ? 200 : 201).json({ status: 'EXTERNAL_SETTLED', settlementId: settlement.settlementId, reused: settlement.reused })
  }))
  router.get('/:id/documents/operational', requireAuth, asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const order = await authorizedOrder(pool, request, request.params.id); if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' }); await ensureBasicOperationalRequests(pool, order)
    const [documentRows] = await pool.execute(operationalDocumentSelect, [order.id]); const [requestRows] = await pool.execute(documentRequestSelect, [order.id]); const visibleDocuments = await filterVisibleOperationalRows(pool, request, order, documentRows); const visibleRequests = await filterVisibleOperationalRows(pool, request, order, requestRows); const documents = visibleDocuments.map(operationalDocumentView); let recipients = []
    if (request.auth.user.role === 'ADMINISTRATOR') { const [recipientRows] = await pool.execute(`SELECT DISTINCT u.id, u.name, u.email, u.role FROM users u WHERE u.id = ? OR EXISTS (SELECT 1 FROM company_members cm JOIN partner_companies pc ON pc.id = cm.company_id WHERE cm.user_id = u.id AND cm.company_id = ? AND pc.status = 'ACTIVE') ORDER BY u.name ASC`, [order.client_user_id, order.partner_company_id]); recipients = recipientRows }
    const canonicalRequests = visibleRequests.map((row) => requestViewForOrder(order, row)); const effectiveRequests = collapseEquivalentOperationalRequests({ serviceCode: order.service_code, requests: canonicalRequests }); const configuredDocuments = operationalDocumentsForOrder({ serviceCode: order.service_code, snapshot: order.documents_snapshot, technicalSnapshot: order.technical_snapshot, resultSnapshot: order.technical_snapshot }); const journey = operationalDocumentJourney({ order, configuredDocuments, requests: canonicalRequests, documents }); const checklist = operationalChecklist({ configuredDocuments, requests: canonicalRequests, journey }); response.json({ documents, requests: effectiveRequests, historicalRequests: request.auth.user.role === 'ADMINISTRATOR' ? canonicalRequests : undefined, recipients, checklist, journey, groups: operationalDocumentGroups({ documents, requests: effectiveRequests }) })
  }))
  router.post('/:id/power-of-attorney/help', requireAuth, requireRole('CLIENT', 'PARTNER'), requireCsrf, asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const order = await authorizedOrder(pool, request, request.params.id); if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    const isDeclaration = String(request.body?.documentType || '').toUpperCase() === 'LEGAL_DECLARATION'
    if (String(order.financial_status).toUpperCase() !== 'PAID' || ['COMPLETED', 'CANCELLED'].includes(String(order.operational_status || '').toUpperCase())) return response.status(409).json({ error: isDeclaration ? 'LEGAL_DECLARATION_NOT_AVAILABLE' : 'POWER_OF_ATTORNEY_NOT_AVAILABLE' })
    const [requestRows] = await pool.execute('SELECT document_code, requirement_type, status FROM service_order_document_requests WHERE order_id = ?', [order.id])
    const [documentRows] = await pool.execute('SELECT document_code, status, direction FROM service_order_documents WHERE order_id = ?', [order.id])
    const journey = operationalDocumentJourney({ order, requests: requestRows, documents: documentRows })
    const dependency = documentGenerationAvailability({ documentType: isDeclaration ? 'LEGAL_DECLARATION' : 'POWER_OF_ATTORNEY', journey })
    if (!dependency.available) return response.status(409).json({ error: isDeclaration ? 'LEGAL_DECLARATION_DEPENDENCIES_PENDING' : 'POWER_OF_ATTORNEY_DEPENDENCIES_PENDING', missing: dependency.missing })
    let task = null; let reused = false
    await withTransaction(async (connection) => {
      const taskCode = isDeclaration ? 'LEGAL_DECLARATION_ASSISTANCE' : 'POWER_OF_ATTORNEY_ASSISTANCE'
      const [[existing]] = await connection.execute('SELECT id, status FROM service_order_tasks WHERE order_id = ? AND task_code = ? FOR UPDATE', [order.id, taskCode])
      if (existing) { task = existing; reused = true; return }
      const taskId = randomUUID(); const metadata = JSON.stringify({ source: isDeclaration ? 'CLIENT_LEGAL_DECLARATION' : 'CLIENT_POWER_OF_ATTORNEY', reason: 'OCR_REVIEW_REQUIRED' })
      const title = isDeclaration ? 'Ajudar a preparar declaração de procedência' : 'Ajudar a preparar procuração'
      const description = isDeclaration ? 'Conferir os documentos e campos necessários para preparar a declaração de procedência lícita.' : 'Conferir documentos e campos necessários para preparar a procuração do cliente.'
      const eventType = isDeclaration ? 'LEGAL_DECLARATION_HELP_REQUESTED' : 'POWER_OF_ATTORNEY_HELP_REQUESTED'
      await connection.execute('INSERT INTO service_order_tasks (id, order_id, step_id, task_code, task_type, title, description, status, priority, metadata_json) VALUES (?, ?, NULL, ?, \'DOCUMENT_REVIEW\', ?, ?, \'OPEN\', \'HIGH\', ?)', [taskId, order.id, taskCode, title, description, metadata])
      await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, ?, ?)', [randomUUID(), order.id, eventType, request.auth.user.id, metadata])
      await writeAuditWithExecutor(connection, request.auth.user.id, eventType, 'service_order', order.id, { taskId })
      task = { id: taskId, status: 'OPEN' }
    })
    response.status(reused ? 200 : 201).json({ task, reused })
  }))
  router.get('/:id/operational-data', requireAuth, requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const [[order]] = await pool.execute('SELECT id FROM service_orders WHERE id = ? LIMIT 1', [request.params.id]); if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    const [[data]] = await pool.execute('SELECT data_json, source_metadata_json, human_review_status, updated_by, updated_at FROM service_order_operational_data WHERE order_id = ? LIMIT 1', [order.id]); if (!data) return response.json({ data: {}, sourceMetadata: {}, humanReviewStatus: 'PENDING' })
    const parse = (value) => { try { return value && typeof value === 'string' ? JSON.parse(value) : value || {} } catch { return {} } }
    response.json({ data: parse(data.data_json), sourceMetadata: parse(data.source_metadata_json), humanReviewStatus: data.human_review_status, updatedBy: data.updated_by, updatedAt: data.updated_at })
  }))
  router.patch('/:id/operational-data', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const [[order]] = await pool.execute('SELECT id FROM service_orders WHERE id = ? LIMIT 1', [request.params.id]); if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    let normalized; try { normalized = normalizeOperationalData(request.body || {}) } catch (error) { return response.status(400).json({ error: error.code || 'OPERATIONAL_DATA_INVALID' }) }
    const reviewStatus = ['PENDING', 'REVIEWED', 'CONFLICT'].includes(String(request.body?.humanReviewStatus || '').toUpperCase()) ? String(request.body.humanReviewStatus).toUpperCase() : 'PENDING'
    try {
      await withTransaction(async (connection) => {
        const [[current]] = await connection.execute('SELECT data_json, source_metadata_json, updated_at FROM service_order_operational_data WHERE order_id = ? FOR UPDATE', [order.id])
        if (request.body?.expectedUpdatedAt && (!current?.updated_at || new Date(current.updated_at).getTime() !== new Date(request.body.expectedUpdatedAt).getTime())) throw Object.assign(new Error('OPERATIONAL_DATA_CONFLICT'), { code: 'OPERATIONAL_DATA_CONFLICT' })
        const previous = parseJson(current?.data_json, {})
        const data = { ...previous, ...Object.fromEntries(Object.entries(normalized.data).map(([group, values]) => [group, { ...previous[group], ...values }])) }
        const sources = { ...parseJson(current?.source_metadata_json, {}), ...normalized.sourceMetadata }
        await connection.execute(`INSERT INTO service_order_operational_data (id, order_id, data_json, source_metadata_json, human_review_status, updated_by) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE data_json = VALUES(data_json), source_metadata_json = VALUES(source_metadata_json), human_review_status = VALUES(human_review_status), updated_by = VALUES(updated_by), updated_at = UTC_TIMESTAMP()`, [randomUUID(), order.id, JSON.stringify(data), JSON.stringify(sources), reviewStatus, request.auth.user.id])
        await writeAuditWithExecutor(connection, request.auth.user.id, 'OPERATIONAL_DATA_UPDATED', 'service_order', order.id, { reviewStatus, groups: Object.keys(normalized.data) })
        await connection.execute("INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, 'OPERATIONAL_DATA_UPDATED', ?, ?)", [randomUUID(), order.id, request.auth.user.id, JSON.stringify({ reviewStatus })])
      })
    } catch (error) { if (error.code === 'OPERATIONAL_DATA_CONFLICT') return response.status(409).json({ error: error.code }); throw error }
    response.json({ status: 'updated', humanReviewStatus: reviewStatus })
  }))
  router.patch('/:id/address', requireAuth, requireCsrf, asyncRoute(async (request, response) => {
      const pool = getDatabasePool(); const order = await authorizedOrder(pool, request, request.params.id); if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    if (String(order.financial_status).toUpperCase() !== 'PAID') return response.status(409).json({ error: 'PAYMENT_NOT_CONFIRMED' })
    const parsed = addressSchema.safeParse(request.body || {}); if (!parsed.success) return response.status(400).json({ error: 'ADDRESS_INVALID' })
    const normalizedCep = parsed.data.cep.replace(/\D/g, ''); const normalizedUf = parsed.data.uf.toUpperCase(); if (!/^\d{8}$/.test(normalizedCep) || !brazilianUfCodes.has(normalizedUf)) return response.status(400).json({ error: 'ADDRESS_INVALID' })
    const address = { ...parsed.data, cep: normalizedCep.replace(/^(\d{5})(\d{3})$/, '$1-$2'), uf: normalizedUf }
    await withTransaction(async (connection) => {
      let operational = {}; let existingSourceMetadata = {}
      try { const [[row]] = await connection.execute('SELECT data_json, source_metadata_json FROM service_order_operational_data WHERE order_id = ? FOR UPDATE', [order.id]); if (row?.data_json) operational = JSON.parse(String(row.data_json)); if (row?.source_metadata_json) existingSourceMetadata = JSON.parse(String(row.source_metadata_json)) } catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error }
      const data = { ...(operational && typeof operational === 'object' ? operational : {}), endereco: address }
      const sourceMetadata = { ...(existingSourceMetadata && typeof existingSourceMetadata === 'object' ? existingSourceMetadata : {}), endereco: { source: 'CLIENT_CONFIRMED', confirmedAt: new Date().toISOString(), actorUserId: request.auth.user.id } }
      await connection.execute(`INSERT INTO service_order_operational_data (id, order_id, data_json, source_metadata_json, human_review_status, updated_by) VALUES (?, ?, ?, ?, 'PENDING', ?) ON DUPLICATE KEY UPDATE data_json = VALUES(data_json), source_metadata_json = VALUES(source_metadata_json), updated_by = VALUES(updated_by), updated_at = UTC_TIMESTAMP()`, [randomUUID(), order.id, JSON.stringify(data), JSON.stringify(sourceMetadata), request.auth.user.id])
      await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, ?, ?)', [randomUUID(), order.id, 'OPERATIONAL_ADDRESS_UPDATED', request.auth.user.id, JSON.stringify({ source: 'CLIENT_CONFIRMED' })])
    })
    response.json({ address })
  }))
  router.post('/:id/document-requests', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const orderId = request.params.id; const [[order]] = await pool.execute('SELECT id, commercial_number, service_code, client_user_id, partner_company_id FROM service_orders WHERE id = ? LIMIT 1', [orderId]); if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    let data; try { data = normalizeDocumentRequest(request.body || {}) } catch (error) { return response.status(400).json({ error: error.code || 'DOCUMENT_REQUEST_INVALID' }) }
    const recipientUserId = String(request.body?.recipientUserId || order.client_user_id || '').trim() || null
    if (!recipientUserId) return response.status(400).json({ error: 'DOCUMENT_RECIPIENT_REQUIRED' })
    const [[recipient]] = await pool.execute(`SELECT u.id FROM users u WHERE u.id = ? AND (u.id = ? OR EXISTS (SELECT 1 FROM company_members cm WHERE cm.user_id = u.id AND cm.company_id = ?)) LIMIT 1`, [recipientUserId, order.client_user_id, order.partner_company_id])
    if (!recipient) return response.status(403).json({ error: 'DOCUMENT_RECIPIENT_NOT_AUTHORIZED' })
    const equivalentCodes = operationalDocumentCodesForLookup({ serviceCode: order.service_code, documentCode: data.documentCode }); const [[equivalentRequest]] = await pool.execute(`SELECT * FROM service_order_document_requests WHERE order_id = ? AND document_code IN (${equivalentCodes.map(() => '?').join(', ')}) AND status IN ('PENDING', 'PARTIALLY_RECEIVED', 'RECEIVED', 'REPLACEMENT_REQUIRED') ORDER BY created_at ASC LIMIT 1`, [orderId, ...equivalentCodes]); if (equivalentRequest) return response.json({ request: documentRequestView(equivalentRequest), reused: true, equivalent: true })
    const idempotencyKey = String(request.body?.idempotencyKey || '').trim().slice(0, 180) || null
    if (idempotencyKey) { const [[existing]] = await pool.execute('SELECT * FROM service_order_document_requests WHERE order_id = ? AND idempotency_key = ? LIMIT 1', [orderId, idempotencyKey]); if (existing) return response.json({ request: documentRequestView(existing), reused: true }) }
    const requestId = randomUUID(); const dueAt = request.body?.dueAt ? new Date(String(request.body.dueAt)) : null; const normalizedDueAt = dueAt && !Number.isNaN(dueAt.getTime()) ? dueAt : null
    await withTransaction(async (connection) => {
      await connection.execute(`INSERT INTO service_order_document_requests (id, order_id, document_code, document_name, description, requirement_type, purpose, requested_by, recipient_user_id, due_at, requires_signature, idempotency_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [requestId, orderId, data.documentCode, data.documentName, data.description, data.requirementType, data.purpose, request.auth.user.id, recipientUserId, normalizedDueAt, data.requiresSignature ? 1 : 0, idempotencyKey])
      await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, ?, ?)', [randomUUID(), orderId, 'DOCUMENT_REQUESTED', request.auth.user.id, JSON.stringify({ requestId, documentCode: data.documentCode, purpose: data.purpose, recipientUserId })])
      await writeAuditWithExecutor(connection, request.auth.user.id, 'DOCUMENT_REQUESTED', 'service_order_document_request', requestId, { orderId, documentCode: data.documentCode, purpose: data.purpose })
    })
    const [[created]] = await pool.execute('SELECT * FROM service_order_document_requests WHERE id = ?', [requestId])
    try {
      const [[recipient]] = await pool.execute('SELECT name, email, role FROM users WHERE id = ? LIMIT 1', [recipientUserId]); const smtp = await readSmtpConfiguration(pool)
      if (recipient?.email && isSmtpConfigured(smtp) && !created.notification_sent_at) { const recipientPath = recipient.role === 'PARTNER' ? `/parceiro/servico/${encodeURIComponent(orderId)}` : `/cliente/pedido/${encodeURIComponent(orderId)}`; const brand = await readPublishedBrandConfig(pool).catch(() => undefined); const email = operationalDocumentRequestEmail({ name: recipient.name, orderNumber: order.commercial_number, documentName: data.documentName, description: data.description, orderUrl: `${config.publicBaseUrl}${recipientPath}`, brand }); await createSmtpTransport(smtp).sendMail({ from: smtpFrom(smtp), to: recipient.email, subject: `Documento solicitado — pedido ${order.commercial_number}`, text: email.text, html: email.html }); await pool.execute('UPDATE service_order_document_requests SET notification_sent_at = UTC_TIMESTAMP() WHERE id = ?', [requestId]) }
    } catch (error) { console.error(JSON.stringify({ event: 'operational_document_notification_failed', requestId, code: String(error?.code || 'SMTP_FAILED').slice(0, 60) })) }
    response.status(201).json({ request: documentRequestView(created), reused: false })
  }))
  router.post('/:id/document-requests/:requestId/external-receipt', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const action = request.body?.action
    const observation = String(request.body?.observation || '').trim().slice(0, 1000)
    if (!['RECEIVE', 'APPROVE'].includes(action) || !observation) return response.status(400).json({ error: 'EXTERNAL_RECEIPT_OBSERVATION_REQUIRED' })
    try {
      const result = await withTransaction(async (connection) => {
        const [[order]] = await connection.execute('SELECT * FROM service_orders WHERE id = ? FOR UPDATE', [request.params.id])
        if (!order) throw Object.assign(new Error('ORDER_NOT_FOUND'), { code: 'ORDER_NOT_FOUND' })
        if (['COMPLETED', 'CANCELLED'].includes(order.operational_status)) throw Object.assign(new Error('ORDER_NOT_REOPENABLE'), { code: 'ORDER_NOT_REOPENABLE' })
        const [[item]] = await connection.execute('SELECT * FROM service_order_document_requests WHERE id = ? AND order_id = ? FOR UPDATE', [request.params.requestId, order.id])
        if (!item || item.status === 'CANCELLED') throw Object.assign(new Error('DOCUMENT_REQUEST_NOT_FOUND'), { code: 'DOCUMENT_REQUEST_NOT_FOUND' })
        const signatureRequired = Boolean(item.requires_signature) || ['POWER_OF_ATTORNEY', 'ENGINE_ORIGIN_DECLARATION'].includes(item.document_code) || item.document_code.endsWith('_SIGNED')
        if (signatureRequired && request.body?.signedConfirmed !== true) throw Object.assign(new Error('EXTERNAL_SIGNATURE_CONFIRMATION_REQUIRED'), { code: 'EXTERNAL_SIGNATURE_CONFIRMATION_REQUIRED' })
        const eventType = action === 'APPROVE' ? 'DOCUMENT_EXTERNAL_APPROVED' : 'DOCUMENT_EXTERNAL_RECEIVED'
        const status = action === 'APPROVE' ? 'APPROVED' : 'RECEIVED'
        const [prior] = await connection.execute('SELECT id FROM order_events WHERE order_id = ? AND event_type = ? AND JSON_UNQUOTE(JSON_EXTRACT(metadata, \'$.requestId\')) = ? LIMIT 1', [order.id, eventType, item.id])
        if (prior.length && item.status === status) return { status, reused: true }
        if (action === 'APPROVE' && item.status !== 'RECEIVED') throw Object.assign(new Error('EXTERNAL_RECEIPT_REQUIRED'), { code: 'EXTERNAL_RECEIPT_REQUIRED' })
        if (action === 'RECEIVE' && item.status === 'APPROVED') throw Object.assign(new Error('DOCUMENT_ALREADY_APPROVED'), { code: 'DOCUMENT_ALREADY_APPROVED' })
        await connection.execute('UPDATE service_order_document_requests SET status = ?, updated_at = UTC_TIMESTAMP() WHERE id = ? AND order_id = ?', [status, item.id, order.id])
        const logicalCode = item.document_code.replace(/_SIGNED$/, '')
        if (['POWER_OF_ATTORNEY', 'ENGINE_ORIGIN_DECLARATION'].includes(logicalCode)) {
          await connection.execute("UPDATE service_order_document_requests SET status = ?, updated_at = UTC_TIMESTAMP() WHERE order_id = ? AND document_code IN (?, ?) AND status <> 'CANCELLED'", [status, order.id, logicalCode, `${logicalCode}_SIGNED`])
        }
        await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, ?, ?)', [randomUUID(), order.id, eventType, request.auth.user.id, JSON.stringify({ requestId: item.id, documentCode: item.document_code, source: 'EXTERNAL', signedConfirmed: signatureRequired })])
        await writeAuditWithExecutor(connection, request.auth.user.id, eventType, 'service_order_document_request', item.id, { orderId: order.id, observation, source: 'EXTERNAL', signedConfirmed: signatureRequired })
        return { status, source: 'EXTERNAL' }
      })
      return response.json(result)
    } catch (error) {
      if (['ORDER_NOT_FOUND', 'DOCUMENT_REQUEST_NOT_FOUND'].includes(error.code)) return response.status(404).json({ error: error.code })
      if (['ORDER_NOT_REOPENABLE', 'EXTERNAL_SIGNATURE_CONFIRMATION_REQUIRED', 'EXTERNAL_RECEIPT_REQUIRED', 'DOCUMENT_ALREADY_APPROVED'].includes(error.code)) return response.status(409).json({ error: error.code })
      throw error
    }
  }))
  router.patch('/:id/document-requests/:requestId', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const order = await authorizedOrder(pool, request, request.params.id); if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' }); if (['COMPLETED', 'CANCELLED'].includes(String(order.operational_status).toUpperCase())) return response.status(409).json({ error: 'ORDER_NOT_REOPENABLE' })
    const description = request.body?.description === undefined ? undefined : String(request.body.description || '').trim().slice(0, 1000) || null; const status = request.body?.status ? String(request.body.status).toUpperCase() : undefined; const dueAt = request.body?.dueAt === undefined ? undefined : (request.body.dueAt ? new Date(String(request.body.dueAt)) : null); if (status && !['PENDING', 'CANCELLED', 'REPLACEMENT_REQUIRED'].includes(status)) return response.status(400).json({ error: 'DOCUMENT_REQUEST_STATUS_INVALID' }); if (dueAt instanceof Date && Number.isNaN(dueAt.getTime())) return response.status(400).json({ error: 'DOCUMENT_DUE_DATE_INVALID' })
    const [[requestRow]] = await pool.execute('SELECT id, status FROM service_order_document_requests WHERE id = ? AND order_id = ? LIMIT 1', [request.params.requestId, order.id]); if (!requestRow) return response.status(404).json({ error: 'DOCUMENT_REQUEST_NOT_FOUND' })
    await withTransaction(async (connection) => { const fields = []; const values = []; if (description !== undefined) { fields.push('description = ?'); values.push(description) } if (status) { fields.push('status = ?'); values.push(status) } if (dueAt !== undefined) { fields.push('due_at = ?'); values.push(dueAt) } if (!fields.length) return; fields.push('updated_at = UTC_TIMESTAMP()'); values.push(requestRow.id); await connection.execute(`UPDATE service_order_document_requests SET ${fields.join(', ')} WHERE id = ? AND order_id = ?`, [...values, order.id]); await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, ?, ?)', [randomUUID(), order.id, status === 'CANCELLED' ? 'DOCUMENT_REQUEST_CANCELLED' : 'DOCUMENT_REQUEST_UPDATED', request.auth.user.id, JSON.stringify({ requestId: requestRow.id, status, hasDescription: description !== undefined, hasDueAt: dueAt !== undefined })]); await writeAuditWithExecutor(connection, request.auth.user.id, status === 'CANCELLED' ? 'DOCUMENT_REQUEST_CANCELLED' : 'DOCUMENT_REQUEST_UPDATED', 'service_order_document_request', requestRow.id, { orderId: order.id }) })
    const [[updated]] = await pool.execute('SELECT * FROM service_order_document_requests WHERE id = ?', [requestRow.id]); response.json({ request: documentRequestView(updated) })
  }))
  router.post('/:id/documents/send', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const orderId = request.params.id; const [[order]] = await pool.execute('SELECT id, commercial_number, client_user_id, partner_company_id FROM service_orders WHERE id = ? LIMIT 1', [orderId]); if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    const documentCode = String(request.body?.documentCode || '').trim().slice(0, 80); const documentName = String(request.body?.documentName || '').trim().slice(0, 180); const description = String(request.body?.description || '').trim().slice(0, 1000) || null; const purpose = String(request.body?.purpose || 'INFORMATIONAL').trim().toUpperCase(); const recipientUserId = String(request.body?.recipientUserId || order.client_user_id || '').trim() || null
    if (!documentCode || !documentName || !recipientUserId || !['INFORMATIONAL', 'FOR_SIGNATURE', 'FOR_REVIEW', 'AUTHORIZATION', 'FINAL_DOCUMENT', 'OTHER'].includes(purpose)) return response.status(400).json({ error: 'ADMIN_DOCUMENT_INVALID' })
    const [[recipient]] = await pool.execute(`SELECT u.id FROM users u WHERE u.id = ? AND (u.id = ? OR EXISTS (SELECT 1 FROM company_members cm WHERE cm.user_id = u.id AND cm.company_id = ?)) LIMIT 1`, [recipientUserId, order.client_user_id, order.partner_company_id]); if (!recipient) return response.status(403).json({ error: 'DOCUMENT_RECIPIENT_NOT_AUTHORIZED' })
    const payload = validateDocumentPayload({ contentBase64: request.body?.contentBase64, contentType: request.body?.contentType }); const id = randomUUID(); const storageKey = documentStorageKey({ orderId, documentId: id, contentType: String(request.body.contentType).toLowerCase() }); const root = privateDocumentsRoot(); await ensurePrivateDocumentsStorage({ root }); const filePath = await assertPrivateStoragePath({ root, storageKey }); await fs.mkdir(path.dirname(filePath), { recursive: true, mode: 0o700 }); await fs.writeFile(filePath, payload.buffer, { flag: 'wx', mode: 0o600 })
    let requestId = String(request.body?.requestId || '').trim() || null; let createdReturnRequest = null
    try {
      await withTransaction(async (connection) => {
        if (requestId) { const [[linkedRequest]] = await connection.execute('SELECT id FROM service_order_document_requests WHERE id = ? AND order_id = ? LIMIT 1', [requestId, orderId]); if (!linkedRequest) throw Object.assign(new Error('DOCUMENT_REQUEST_NOT_FOUND'), { code: 'DOCUMENT_REQUEST_NOT_FOUND' }) }
        if (purpose === 'FOR_SIGNATURE' && !requestId) {
          requestId = randomUUID(); const signedCode = `${documentCode}_SIGNED`.slice(0, 80); await connection.execute('INSERT INTO service_order_document_requests (id, order_id, document_code, document_name, description, requirement_type, purpose, requested_by, recipient_user_id, requires_signature) VALUES (?, ?, ?, ?, ?, \'REQUIRED\', \'FOR_SIGNATURE\', ?, ?, 1)', [requestId, orderId, signedCode, `${documentName} assinado`, 'Devolva este documento assinado pelo painel.', request.auth.user.id, recipientUserId]); createdReturnRequest = requestId
        }
        await connection.execute(`INSERT INTO service_order_documents (id, order_id, request_id, document_code, document_name, description, content_type, storage_key, file_size, sha256, status, direction, purpose, uploaded_by, recipient_user_id, requires_signature, due_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'RECEIVED', 'ADMIN_TO_USER', ?, ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 30 DAY))`, [id, orderId, requestId, documentCode, documentName, description, String(request.body.contentType).toLowerCase(), storageKey, payload.size, payload.sha256, purpose, request.auth.user.id, recipientUserId, purpose === 'FOR_SIGNATURE' ? 1 : 0])
        await connection.execute('INSERT INTO service_order_document_events (id, document_id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, \'DOCUMENT_SENT\', ?, ?)', [randomUUID(), id, orderId, request.auth.user.id, JSON.stringify({ documentCode, purpose, recipientUserId })])
        await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, \'DOCUMENT_SENT\', ?, ?)', [randomUUID(), orderId, request.auth.user.id, JSON.stringify({ documentId: id, requestId, purpose })])
        await writeAuditWithExecutor(connection, request.auth.user.id, 'DOCUMENT_SENT', 'service_order_document', id, { orderId, purpose, recipientUserId })
      })
    } catch (error) { await fs.rm(filePath, { force: true }); if (error.code === 'DOCUMENT_REQUEST_NOT_FOUND') return response.status(404).json({ error: error.code }); throw error }
    try { const [[recipientInfo]] = await pool.execute('SELECT name, email, role FROM users WHERE id = ? LIMIT 1', [recipientUserId]); const smtp = await readSmtpConfiguration(pool); if (recipientInfo?.email && isSmtpConfigured(smtp)) { const recipientPath = recipientInfo.role === 'PARTNER' ? `/parceiro/servico/${encodeURIComponent(orderId)}` : `/cliente/pedido/${encodeURIComponent(orderId)}`; const brand = await readPublishedBrandConfig(pool).catch(() => undefined); const email = operationalDocumentRequestEmail({ name: recipientInfo.name, orderNumber: order.commercial_number, documentName, description: description || (purpose === 'FOR_SIGNATURE' ? 'Documento aguardando assinatura e devolução.' : 'Documento enviado pela equipe.'), orderUrl: `${config.publicBaseUrl}${recipientPath}`, brand }); await createSmtpTransport(smtp).sendMail({ from: smtpFrom(smtp), to: recipientInfo.email, subject: `Documento enviado — pedido ${order.commercial_number}`, text: email.text, html: email.html }) } } catch (error) { console.error(JSON.stringify({ event: 'operational_document_sent_notification_failed', documentId: id, code: String(error?.code || 'SMTP_FAILED').slice(0, 60) })) }
    response.status(201).json({ document: { id, documentCode, documentName, status: 'RECEIVED', direction: 'ADMIN_TO_USER', purpose }, returnRequestId: createdReturnRequest })
  }))
  router.get('/:id/documents', requireAuth, asyncRoute(async (request, response) => {
    const order = await authorizedOrder(getDatabasePool(), request, request.params.id); if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    const pool = getDatabasePool(); const [items] = await pool.execute(operationalDocumentSelect, [order.id]); const [requests] = await pool.execute(documentRequestSelect, [order.id]); const visibleItems = await filterVisibleOperationalRows(pool, request, order, items); const visibleRequests = await filterVisibleOperationalRows(pool, request, order, requests); const documents = visibleItems.map(operationalDocumentView); const normalizedRequests = visibleRequests.map((row) => requestViewForOrder(order, row)); const checklist = operationalChecklist({ configuredDocuments: operationalDocumentsForOrder({ serviceCode: order.service_code, snapshot: order.documents_snapshot, technicalSnapshot: order.technical_snapshot, resultSnapshot: order.technical_snapshot }), requests: normalizedRequests }); response.json({ items: documents, documents, requests: normalizedRequests, checklist, groups: operationalDocumentGroups({ documents, requests: normalizedRequests }) })
  }))
  router.get('/:id/documents/:documentId/download', requireAuth, asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); if (request.auth.user.role === 'PARTNER' && request.auth.user.status !== 'ACTIVE') return response.status(403).json({ error: 'ACCOUNT_NOT_ACTIVE' }); const order = await authorizedOrder(pool, request, request.params.id); if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    const [[document]] = await pool.execute('SELECT id, order_id, recipient_user_id, content_type, document_name, storage_key FROM service_order_documents WHERE id = ? AND order_id = ? LIMIT 1', [request.params.documentId, order.id])
    if (!document) return response.status(404).json({ error: 'DOCUMENT_NOT_FOUND' })
    if (!(await filterVisibleOperationalRows(pool, request, order, [document])).length) return response.status(403).json({ error: 'DOCUMENT_ACCESS_FORBIDDEN' })
    try {
      const root = privateDocumentsRoot(); await ensurePrivateDocumentsStorage({ root }); const filePath = await assertPrivateStoragePath({ root, storageKey: document.storage_key }); const stat = await fs.stat(filePath); if (!stat.isFile()) return response.status(404).json({ error: 'DOCUMENT_NOT_FOUND' }); const content = await fs.readFile(filePath); const storedContentType = String(document.content_type || '').toLowerCase(); const contentType = detectDocumentContentType(content) || storedContentType || 'application/octet-stream'; const safeName = safeDocumentDownloadName(document.document_name, contentType); const inline = String(request.query?.view || '') === '1'; response.setHeader('Content-Type', contentType); response.setHeader('Content-Length', content.length); response.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename="${safeName.replace(/[^\x20-\x7E]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(safeName)}`); return response.send(content)
    } catch (error) {
      if (['ENOENT', 'PRIVATE_STORAGE_INVALID', 'PRIVATE_STORAGE_SYMLINK', 'PRIVATE_STORAGE_NOT_CONFIGURED', 'PRIVATE_STORAGE_PATH_INVALID'].includes(error?.code)) return response.status(404).json({ error: 'DOCUMENT_NOT_FOUND' })
      throw error
    }
  }))
  router.post('/:id/documents', requireAuth, requireCsrf, asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); if (request.auth.user.role === 'PARTNER' && request.auth.user.status !== 'ACTIVE') return response.status(403).json({ error: 'ACCOUNT_NOT_ACTIVE' }); const order = await authorizedOrder(pool, request, request.params.id); if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    const submittedCode = String(request.body?.documentCode || '').trim().slice(0, 80); const submittedName = String(request.body?.documentName || '').trim().slice(0, 180); const requestId = String(request.body?.requestId || '').trim() || null; if (!submittedCode || !submittedName) return response.status(400).json({ error: 'DOCUMENT_IDENTIFICATION_REQUIRED' }); const requestedDocuments = operationalDocumentsForOrder({ serviceCode: order.service_code, snapshot: order.documents_snapshot, technicalSnapshot: order.technical_snapshot, resultSnapshot: order.technical_snapshot }); let operationalRequest = null; let documentCode = canonicalOperationalDocumentCode({ serviceCode: order.service_code, documentCode: submittedCode }); let documentName = submittedName; if (requestId) { const [[row]] = await pool.execute('SELECT r.id, r.order_id, r.document_code, r.document_name, r.purpose, r.status, r.recipient_user_id, r.requires_signature FROM service_order_document_requests r WHERE r.id = ? AND r.order_id = ? LIMIT 1', [requestId, order.id]); operationalRequest = row || null; if (!operationalRequest || !canAccessOperationalRow({ user: request.auth.user, order, row: operationalRequest }) || !['PENDING', 'REPLACEMENT_REQUIRED', 'PARTIALLY_RECEIVED'].includes(String(operationalRequest.status))) return response.status(422).json({ error: 'DOCUMENT_REQUEST_NOT_AVAILABLE' }); if (canonicalOperationalDocumentCode({ serviceCode: order.service_code, documentCode: operationalRequest.document_code }) !== documentCode) return response.status(422).json({ error: 'DOCUMENT_CODE_MISMATCH' }); if (documentCode === 'ECV_REPORT') documentName = 'Laudo de vistoria veicular (ECV)' } else if (!requestedDocuments.some((item) => item.documentCode === documentCode)) return response.status(422).json({ error: 'DOCUMENT_NOT_REQUESTED' })
    const payload = validateDocumentPayload({ contentBase64: request.body?.contentBase64, contentType: request.body?.contentType }); const id = randomUUID(); const storageKey = documentStorageKey({ orderId: order.id, documentId: id, contentType: String(request.body.contentType).toLowerCase() }); const root = privateDocumentsRoot(); await ensurePrivateDocumentsStorage({ root }); const filePath = await assertPrivateStoragePath({ root, storageKey }); await fs.mkdir(path.dirname(filePath), { recursive: true, mode: 0o700 }); await fs.writeFile(filePath, payload.buffer, { flag: 'wx', mode: 0o600 })
    try {
      await withTransaction(async (connection) => {
        await connection.execute(`INSERT INTO service_order_documents (id, order_id, request_id, document_code, document_name, content_type, storage_key, file_size, sha256, status, direction, purpose, uploaded_by, recipient_user_id, requires_signature, due_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'RECEIVED', 'CLIENT_TO_TEAM', ?, ?, NULL, 0, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 30 DAY))`, [id, order.id, requestId, documentCode, documentName, String(request.body.contentType).toLowerCase(), storageKey, payload.size, payload.sha256, operationalRequest?.purpose || 'FOR_REVIEW', request.auth.user.id])
        await connection.execute('INSERT INTO service_order_document_events (id, document_id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, \'DOCUMENT_RECEIVED\', ?, ?)', [randomUUID(), id, order.id, request.auth.user.id, JSON.stringify({ documentCode, requestId, size: payload.size })])
        if (requestId) await connection.execute("UPDATE service_order_document_requests SET status = 'RECEIVED', return_document_id = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?", [id, requestId])
        await connection.execute("UPDATE service_orders o SET operational_status = 'DOCUMENTS_RECEIVED', updated_at = UTC_TIMESTAMP() WHERE o.id = ? AND o.operational_status = 'DOCUMENTATION_PENDING' AND EXISTS (SELECT 1 FROM service_order_document_requests r WHERE r.order_id = o.id AND r.requirement_type = 'REQUIRED' AND r.status <> 'CANCELLED') AND NOT EXISTS (SELECT 1 FROM service_order_document_requests r WHERE r.order_id = o.id AND r.requirement_type = 'REQUIRED' AND r.status <> 'CANCELLED' AND r.status NOT IN ('RECEIVED', 'APPROVED'))", [order.id])
      })
      return response.status(201).json({ document: { id, documentCode, documentName, status: 'RECEIVED', fileSize: payload.size, requestId } })
    } catch (error) { await fs.rm(filePath, { force: true }); throw error }
  }))
  router.patch('/:id/documents/:documentId', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const status = String(request.body?.status || '').toUpperCase(); const reason = String(request.body?.reason || '').trim().slice(0, 500) || null; if (!['APPROVED', 'REJECTED', 'REPLACEMENT_REQUIRED'].includes(status)) return response.status(400).json({ error: 'DOCUMENT_REVIEW_STATUS_INVALID' }); if (['REJECTED', 'REPLACEMENT_REQUIRED'].includes(status) && !reason) return response.status(400).json({ error: 'DOCUMENT_REVIEW_REASON_REQUIRED' })
    const pool = getDatabasePool(); const [[document]] = await pool.execute('SELECT id, order_id, request_id FROM service_order_documents WHERE id = ? LIMIT 1', [request.params.documentId]); if (!document || document.order_id !== request.params.id) return response.status(404).json({ error: 'DOCUMENT_NOT_FOUND' }); await withTransaction(async (connection) => { await connection.execute('UPDATE service_order_documents SET status = ?, rejection_reason = ?, reviewed_by = ?, reviewed_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP() WHERE id = ?', [status, reason, request.auth.user.id, document.id]); if (document.request_id) { const requestStatus = status === 'APPROVED' ? 'APPROVED' : status === 'REPLACEMENT_REQUIRED' || status === 'REJECTED' ? 'REPLACEMENT_REQUIRED' : 'RECEIVED'; await connection.execute('UPDATE service_order_document_requests SET status = ?, updated_at = UTC_TIMESTAMP() WHERE id = ? AND order_id = ?', [requestStatus, document.request_id, document.order_id]) } await connection.execute('INSERT INTO service_order_document_events (id, document_id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, ?, ?, ?)', [randomUUID(), document.id, document.order_id, `DOCUMENT_${status}`, request.auth.user.id, JSON.stringify({ reason, requestId: document.request_id })]); await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, ?, ?)', [randomUUID(), document.order_id, `DOCUMENT_${status}`, request.auth.user.id, JSON.stringify({ documentId: document.id, requestId: document.request_id, reason })]); await writeAuditWithExecutor(connection, request.auth.user.id, `DOCUMENT_${status}`, 'service_order_document', document.id, { orderId: document.order_id, requestId: document.request_id }) }); response.json({ status })
  }))
  router.patch('/:id/status', requireAuth, requireRole('ADMINISTRATOR'), requireCsrf, asyncRoute(async (request, response) => {
    const status = String(request.body?.status || '').toUpperCase(); const notes = String(request.body?.notes || '').trim().slice(0, 1000) || null; if (!OPERATIONAL_STATUSES.has(status)) return response.status(400).json({ error: 'OPERATIONAL_STATUS_INVALID' })
    if (status === 'COMPLETED' && request.body?.confirmCompletion !== true) return response.status(400).json({ error: 'ORDER_COMPLETION_CONFIRMATION_REQUIRED' })
    try {
      const result = await withTransaction(async (connection) => {
        const [[order]] = await connection.execute('SELECT * FROM service_orders WHERE id = ? FOR UPDATE', [request.params.id])
        if (!order) throw Object.assign(new Error('ORDER_NOT_FOUND'), { code: 'ORDER_NOT_FOUND' })
        if (order.operational_status === status) return { status, previousStatus: status, reused: true }
        if (status === 'COMPLETED' && order.financial_status !== 'PAID') throw Object.assign(new Error('ORDER_PAYMENT_NOT_CONFIRMED'), { code: 'ORDER_PAYMENT_NOT_CONFIRMED' })
        if (!operationalTransitions(order, { administrative: true }).includes(status)) throw Object.assign(new Error('ORDER_TRANSITION_INVALID'), { code: 'ORDER_TRANSITION_INVALID' })
        if (status === 'COMPLETED') {
          const [rows] = await connection.execute(`${documentRequestSelect} FOR UPDATE`, [order.id])
          const [externalEvents] = await connection.execute("SELECT metadata FROM order_events WHERE order_id = ? AND event_type = 'DOCUMENT_EXTERNAL_APPROVED'", [order.id])
          const [tasks] = await connection.execute("SELECT id, title, status FROM service_order_tasks WHERE order_id = ? AND status NOT IN ('DONE', 'CANCELLED') FOR UPDATE", [order.id])
          const completion = orderCompletionRequirements({ order, requests: rows.map((row) => requestViewForOrder(order, row)), tasks, externalEvents: externalEvents.map((event) => parseJson(event.metadata, {})) })
          if (!completion.ready) { const details = completion.requirements.filter((item) => !item.satisfied); const code = details.some((item) => item.section === 'documents') ? 'ORDER_DOCUMENTS_NOT_APPROVED' : 'ORDER_TASKS_PENDING'; throw Object.assign(new Error(code), { code, details }) }
        }
        await connection.execute('UPDATE service_orders SET operational_status = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [status, order.id])
        if (status === 'CANCELLED' && order.contracting_mode === 'PARTNER_NET_PAYMENT') {
          await connection.execute("UPDATE order_external_settlements SET status = 'EXTERNAL_REVIEW_REQUIRED' WHERE order_id = ? AND status = 'EXTERNAL_SETTLED'", [order.id])
          await connection.execute("UPDATE service_orders SET partner_remuneration_status = 'EXTERNAL_REVIEW_REQUIRED', updated_at = UTC_TIMESTAMP() WHERE id = ?", [order.id])
        }
        await connection.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, \'STATUS_CHANGED\', ?, ?)', [randomUUID(), order.id, request.auth.user.id, JSON.stringify({ from: order.operational_status, to: status, notes })])
        await writeAuditWithExecutor(connection, request.auth.user.id, status === 'COMPLETED' ? 'ORDER_COMPLETED' : 'ORDER_STATUS_UPDATED', 'service_order', order.id, { from: order.operational_status, to: status, internalNotes: String(request.body?.internalNotes || '').trim().slice(0, 1000) || null })
        const wallet = status === 'COMPLETED' ? { partner: await creditPartnerForCompletedOrder(connection, { order, actorUserId: request.auth.user.id }), representative: await creditRepresentativeForCompletedOrder(connection, { order, actorUserId: request.auth.user.id }) } : { partner: { credited: false, amountCents: 0 }, representative: { credited: false, amountCents: 0 } }
        return { status, previousStatus: order.operational_status, wallet }
      }); return response.json(result)
    } catch (error) { if (error.code === 'ORDER_NOT_FOUND') return response.status(404).json({ error: error.code }); if (['ORDER_PAYMENT_NOT_CONFIRMED', 'ORDER_TRANSITION_INVALID', 'ORDER_DOCUMENTS_NOT_APPROVED', 'ORDER_TASKS_PENDING'].includes(error.code)) return response.status(409).json({ error: error.code, details: error.details }); throw error }
  }))
  router.get('/client/list', requireAuth, requireRole('CLIENT'), asyncRoute(async (request, response) => {
    const page = Math.min(1000, Math.max(1, Number.parseInt(String(request.query.page || '1'), 10) || 1)); const pageSize = Math.min(50, Math.max(1, Number.parseInt(String(request.query.pageSize || '10'), 10) || 10)); const q = String(request.query.q || '').trim().slice(0, 80); const params = [request.auth.user.id]; const filters = ['o.client_user_id = ?', "o.financial_status <> 'PENDING'"]
    const operationalStatus = String(request.query.operationalStatus || '').trim().slice(0, 32); if (operationalStatus) { filters.push('o.operational_status = ?'); params.push(operationalStatus) }
    if (q) { filters.push('(o.commercial_number LIKE ? OR o.service_name LIKE ? OR o.vehicle_plate LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`) }
    const where = filters.join(' AND '); const pool = getDatabasePool(); const [items] = await pool.execute(`SELECT o.id, o.commercial_number, o.service_name, o.vehicle_plate, o.total_cents, o.financial_status, o.operational_status, o.created_at, o.updated_at, b.input_snapshot AS budget_input_snapshot, (SELECT COUNT(*) FROM service_order_document_requests dr WHERE dr.order_id = o.id AND dr.status IN ('PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED') AND dr.document_code <> 'POWER_OF_ATTORNEY') AS pending_documents FROM service_orders o LEFT JOIN budgets b ON b.id = o.budget_id WHERE ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]); const [[count]] = await pool.execute(`SELECT COUNT(*) AS total FROM service_orders o WHERE ${where}`, params); const [[stats]] = await pool.execute(`SELECT SUM(CASE WHEN o.operational_status NOT IN ('COMPLETED', 'CANCELLED') THEN 1 ELSE 0 END) AS in_progress, SUM(CASE WHEN EXISTS (SELECT 1 FROM service_order_document_requests dr WHERE dr.order_id = o.id AND dr.status IN ('PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED') AND dr.document_code <> 'POWER_OF_ATTORNEY') THEN 1 ELSE 0 END) AS with_pending, SUM(CASE WHEN o.operational_status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed FROM service_orders o WHERE ${where}`, params); response.json({ items: items.map(orderListView), total: Number(count?.total || 0), stats: { inProgress: Number(stats?.in_progress || 0), withPending: Number(stats?.with_pending || 0), completed: Number(stats?.completed || 0) }, page, pageSize })
  }))
  router.get('/client/payments', requireAuth, requireRole('CLIENT'), asyncRoute(async (request, response) => {
    const page = Math.min(1000, Math.max(1, Number.parseInt(String(request.query.page || '1'), 10) || 1)); const pageSize = Math.min(50, Math.max(1, Number.parseInt(String(request.query.pageSize || '10'), 10) || 10)); const params = [request.auth.user.id]; const pool = getDatabasePool(); const [items] = await pool.execute(`SELECT p.id, p.order_id, p.method, p.amount_cents, p.currency, p.status, p.status_detail, p.environment, p.created_at, p.updated_at, o.commercial_number, o.service_name FROM order_payments p JOIN service_orders o ON o.id = p.order_id WHERE o.client_user_id = ? ORDER BY p.created_at DESC LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]); const [[count]] = await pool.execute('SELECT COUNT(*) AS total FROM order_payments p JOIN service_orders o ON o.id = p.order_id WHERE o.client_user_id = ?', params); response.json({ items, total: Number(count?.total || 0), page, pageSize })
  }))
  router.get('/partner/list', requireAuth, requireRole('PARTNER'), asyncRoute(async (request, response) => {
    const page = Math.min(1000, Math.max(1, Number.parseInt(String(request.query.page || '1'), 10) || 1))
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(String(request.query.pageSize || '25'), 10) || 25))
    const financialStatus = String(request.query.financialStatus || '').trim().slice(0, 32)
    const operationalStatus = String(request.query.operationalStatus || '').trim().slice(0, 32)
    const q = String(request.query.q || '').trim().slice(0, 80)
    const filters = ['cm.user_id = ?', "pc.status = 'ACTIVE'", "o.financial_status IN ('PENDING', 'PAID', 'REFUNDED', 'CHARGEBACK')"]
    const params = [request.auth.user.id]
    if (financialStatus) { filters.push('o.financial_status = ?'); params.push(financialStatus) }
    if (operationalStatus) { filters.push('o.operational_status = ?'); params.push(operationalStatus) }
    if (q) { filters.push('(o.commercial_number LIKE ? OR o.service_name LIKE ? OR o.vehicle_plate LIKE ? OR u.name LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`) }
    const where = filters.join(' AND ')
    const pool = getDatabasePool()
    const [items] = await pool.execute(`SELECT o.id, o.commercial_number, o.budget_id, o.service_code, o.service_name, o.vehicle_plate, o.total_cents, o.operational_status, o.financial_status, o.contracting_mode, o.partner_remuneration_status, o.representative_commission_status, o.financial_snapshot, o.created_at, o.updated_at, b.input_snapshot AS budget_input_snapshot, u.name AS client_name, b.commercial_number AS budget_number, p.method AS payment_method, JSON_UNQUOTE(JSON_EXTRACT(o.commission_snapshot, '$.commissionCents')) AS commission_cents, EXISTS (SELECT 1 FROM wallet_ledger wl WHERE wl.order_id = o.id AND wl.entry_type = 'COMMISSION_CREDIT') AS commission_credited FROM service_orders o JOIN company_members cm ON cm.company_id = o.partner_company_id JOIN partner_companies pc ON pc.id = o.partner_company_id LEFT JOIN users u ON u.id = o.client_user_id LEFT JOIN budgets b ON b.id = o.budget_id LEFT JOIN order_payments p ON p.id = (SELECT p2.id FROM order_payments p2 WHERE p2.order_id = o.id ORDER BY p2.created_at DESC LIMIT 1) WHERE ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize])
    const [[count]] = await pool.execute(`SELECT COUNT(*) AS total FROM service_orders o JOIN company_members cm ON cm.company_id = o.partner_company_id JOIN partner_companies pc ON pc.id = o.partner_company_id LEFT JOIN users u ON u.id = o.client_user_id WHERE ${where}`, params)
    response.json({ items: items.map(orderListView), total: Number(count?.total || 0), page, pageSize })
  }))
  router.get('/admin/list', requireAuth, requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
    const page = Math.min(1000, Math.max(1, Number.parseInt(String(request.query.page || '1'), 10) || 1)); const pageSize = Math.min(100, Math.max(1, Number.parseInt(String(request.query.pageSize || '25'), 10) || 25)); const q = String(request.query.q || '').trim().slice(0, 80); const params = []; const filters = []
    if (q) { filters.push('(o.commercial_number LIKE ? OR o.service_name LIKE ? OR o.vehicle_plate LIKE ? OR u.name LIKE ? OR pc.trade_name LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`) }
    if (request.query.financialStatus) { filters.push('o.financial_status = ?'); params.push(String(request.query.financialStatus).slice(0, 32)) }
    if (request.query.operationalStatus) { filters.push('o.operational_status = ?'); params.push(String(request.query.operationalStatus).slice(0, 32)) }
    if (request.query.contractingMode) { filters.push('o.contracting_mode = ?'); params.push(String(request.query.contractingMode).slice(0, 40)) }
    if (request.query.pendingDocuments === 'true') filters.push("EXISTS (SELECT 1 FROM service_order_document_requests dr WHERE dr.order_id = o.id AND dr.requirement_type = 'REQUIRED' AND dr.status IN ('PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED'))")
    const orderBy = request.query.sort === 'oldest' ? 'o.created_at ASC, o.id ASC' : 'o.created_at DESC, o.id DESC'
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : ''; const [items] = await getDatabasePool().execute(`SELECT o.id, o.commercial_number, o.service_name, o.vehicle_plate, o.total_cents, o.operational_status, o.financial_status, o.contracting_mode, b.input_snapshot AS budget_input_snapshot, (SELECT COUNT(*) FROM service_order_document_requests dr WHERE dr.order_id = o.id AND dr.requirement_type = 'REQUIRED' AND dr.status IN ('PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED')) AS pending_documents, o.created_at, u.name AS client_name, pc.trade_name AS partner_name, b.commercial_number AS budget_number, p.method AS payment_method FROM service_orders o LEFT JOIN users u ON u.id = o.client_user_id LEFT JOIN partner_companies pc ON pc.id = o.partner_company_id LEFT JOIN budgets b ON b.id = o.budget_id LEFT JOIN order_payments p ON p.id = (SELECT p2.id FROM order_payments p2 WHERE p2.order_id = o.id ORDER BY p2.created_at DESC LIMIT 1) ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`, [...params, pageSize, (page - 1) * pageSize]); const [[count]] = await getDatabasePool().execute(`SELECT COUNT(*) AS total FROM service_orders o LEFT JOIN users u ON u.id = o.client_user_id LEFT JOIN partner_companies pc ON pc.id = o.partner_company_id LEFT JOIN budgets b ON b.id = o.budget_id ${where}`, params); const [statRows] = await getDatabasePool().execute('SELECT financial_status, operational_status, COUNT(*) AS count FROM service_orders GROUP BY financial_status, operational_status'); const stats = statRows.reduce((result, row) => { result.financial[String(row.financial_status)] = (result.financial[String(row.financial_status)] || 0) + Number(row.count); result.operational[String(row.operational_status)] = (result.operational[String(row.operational_status)] || 0) + Number(row.count); return result }, { financial: {}, operational: {} }); response.json({ items: items.map(orderListView), total: Number(count?.total || 0), page, pageSize, stats })
  }))
  router.get('/admin/:id', requireAuth, requireRole('ADMINISTRATOR'), asyncRoute(async (request, response) => {
    const pool = getDatabasePool(); const [[order]] = await pool.execute('SELECT o.*, b.input_snapshot AS budget_input_snapshot, u.name AS client_name, u.email AS client_email FROM service_orders o LEFT JOIN budgets b ON b.id = o.budget_id LEFT JOIN users u ON u.id = o.client_user_id WHERE o.id = ? LIMIT 1', [request.params.id])
    if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    if (order.financial_status === 'PAID' && order.operational_status === 'AWAITING_PAYMENT') {
      await withTransaction((connection) => reconcilePaidOperationalStatus(connection, { orderId: order.id, actorUserId: request.auth.user.id, source: 'ADMIN_ORDER_ACCESS' }))
      const [[current]] = await pool.execute('SELECT operational_status FROM service_orders WHERE id = ?', [order.id])
      order.operational_status = current.operational_status
    }
    const [events] = await pool.execute('SELECT e.id, e.event_type, e.actor_user_id, e.metadata, e.created_at, u.name AS actor_name FROM order_events e LEFT JOIN users u ON u.id = e.actor_user_id WHERE e.order_id = ? ORDER BY e.created_at ASC', [order.id])
    const [payments] = await pool.execute('SELECT id, provider, environment, method, amount_cents, currency, status, status_detail, external_order_id, external_payment_id, expires_at, provider_snapshot, created_at, updated_at FROM order_payments WHERE order_id = ? ORDER BY created_at DESC', [order.id])
    let documents = []
    try { const [items] = await pool.execute('SELECT id, document_code, document_name, content_type, file_size, status, rejection_reason, due_at, uploaded_at, reviewed_at FROM service_order_documents WHERE order_id = ? ORDER BY created_at ASC', [order.id]); documents = items } catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error }
    const [requestRows] = await pool.execute(documentRequestSelect, [order.id])
    const requests = collapseEquivalentOperationalRequests({ serviceCode: order.service_code, requests: requestRows.filter((row) => row.status !== 'CANCELLED').map((row) => requestViewForOrder(order, row)) })
    const configuredDocuments = operationalDocumentsForOrder({ serviceCode: order.service_code, snapshot: order.documents_snapshot, technicalSnapshot: order.technical_snapshot })
    const journey = operationalDocumentJourney({ order, configuredDocuments, requests, documents })
    const checklist = operationalChecklist({ configuredDocuments, requests, journey })
    const [[operational]] = await pool.execute('SELECT data_json, source_metadata_json, human_review_status, updated_at FROM service_order_operational_data WHERE order_id = ?', [order.id])
    const [tasks] = await pool.execute('SELECT id, title, status, priority, description FROM service_order_tasks WHERE order_id = ? ORDER BY created_at ASC', [order.id])
    const [ledger] = await pool.execute('SELECT id, partner_company_id, beneficiary_user_id, entry_type, amount_cents, financial_environment, description, created_at FROM wallet_ledger WHERE order_id = ? ORDER BY created_at ASC', [order.id])
    const [[partner]] = order.partner_company_id ? await pool.execute('SELECT id, trade_name FROM partner_companies WHERE id = ?', [order.partner_company_id]) : [[]]
    const commissionSnapshot = parseJson(order.commission_snapshot, {})
    const representativeId = commissionSnapshot?.representative?.userId
    const [[representative]] = representativeId ? await pool.execute('SELECT id, name FROM users WHERE id = ?', [representativeId]) : [[]]
    response.json({ order: { ...orderView(order), clientName: order.client_name, clientEmail: order.client_email, partner, representative, commissionSnapshot, customerSnapshot: parseJson(order.customer_snapshot, null), financialSnapshot: parseJson(order.financial_snapshot, null), partnerRemunerationStatus: order.partner_remuneration_status, representativeCommissionStatus: order.representative_commission_status }, events, payments, documents, requests, tasks, ledger, journey, checklist, transitions: operationalTransitions(order, { administrative: true }), completion: orderCompletionRequirements({ order, requests, tasks, externalEvents: events.filter((event) => event.event_type === 'DOCUMENT_EXTERNAL_APPROVED').map((event) => parseJson(event.metadata, {})) }), operationalData: { data: parseJson(operational?.data_json, {}), sourceMetadata: parseJson(operational?.source_metadata_json, {}), humanReviewStatus: operational?.human_review_status || 'PENDING', updatedAt: operational?.updated_at || null }, nextAction: operationalNextAction({ order, requests, documents, checklist, journey, address: parseJson(operational?.data_json, {})?.endereco || {} }) })
  }))
  router.get('/:id', requireAuth, asyncRoute(async (request, response) => {
    const row = await authorizedOrder(getDatabasePool(), request, request.params.id)
    if (!row) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    await ensureBasicOperationalRequests(getDatabasePool(), row)
    const configuredDocuments = operationalDocumentsForOrder({ serviceCode: row.service_code, snapshot: row.documents_snapshot, technicalSnapshot: row.technical_snapshot, resultSnapshot: row.technical_snapshot }); const [events] = await getDatabasePool().execute('SELECT id, event_type, metadata, created_at FROM order_events WHERE order_id = ? ORDER BY created_at ASC', [row.id]); let documents = []; let operationalRequests = []; let canonicalRequests = []; let journey = operationalDocumentJourney({ order: row, configuredDocuments, requests: [], documents: [] }); let checklist = operationalChecklist({ configuredDocuments, requests: [], journey })
    try { const pool = getDatabasePool(); const [items] = await pool.execute(operationalDocumentSelect, [row.id]); const [requests] = await pool.execute(documentRequestSelect, [row.id]); documents = (await filterVisibleOperationalRows(pool, request, row, items)).map(operationalDocumentView); canonicalRequests = (await filterVisibleOperationalRows(pool, request, row, requests)).map((requestRow) => requestViewForOrder(row, requestRow)); journey = operationalDocumentJourney({ order: row, configuredDocuments, requests: canonicalRequests, documents }); checklist = operationalChecklist({ configuredDocuments, requests: canonicalRequests, journey }); operationalRequests = request.auth.user.role === 'ADMINISTRATOR' ? canonicalRequests : collapseEquivalentOperationalRequests({ serviceCode: row.service_code, requests: canonicalRequests }) } catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error }
    let payments = []
    try { const [items] = await getDatabasePool().execute("SELECT id, method, status, status_detail, external_order_id, external_payment_id, pix_qr_code, pix_qr_code_base64, JSON_UNQUOTE(JSON_EXTRACT(provider_snapshot, '$.ticket_url')) AS ticket_url, expires_at, created_at, updated_at FROM order_payments WHERE order_id = ? ORDER BY created_at DESC", [row.id]); payments = items } catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error }
    let paymentMethods = ['PIX', 'CARD']
    let mercadoPagoPublicKey = null; let paymentEnvironment = 'TEST'
    try { const [[settings]] = await getDatabasePool().execute('SELECT mercado_pago_methods_json, mercado_pago_environment, mercado_pago_public_key_test, mercado_pago_public_key_production FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001']); paymentMethods = paymentConfiguration(settings).methods; paymentEnvironment = paymentConfiguration(settings).environment; mercadoPagoPublicKey = paymentEnvironment === 'PRODUCTION' ? settings?.mercado_pago_public_key_production || null : settings?.mercado_pago_public_key_test || null } catch (error) { if (!['ER_NO_SUCH_TABLE', 'ER_NO_SUCH_COLUMN', 'ER_BAD_FIELD_ERROR'].includes(error.code)) throw error }
    const requestedDocuments = [...configuredDocuments, ...operationalRequests.filter((item) => ['PENDING', 'PARTIALLY_RECEIVED', 'REPLACEMENT_REQUIRED'].includes(String(item.status))).map((item) => ({ id: item.id, documentCode: item.documentCode, name: item.documentName, description: item.description, requirementType: item.requirementType }))].filter((item, index, items) => items.findIndex((candidate) => candidate.documentCode === item.documentCode) === index)
    let operationalData = { data: {}, sourceMetadata: {}, humanReviewStatus: 'PENDING' }
    try { const [[dataRow]] = await getDatabasePool().execute('SELECT data_json, source_metadata_json, human_review_status FROM service_order_operational_data WHERE order_id = ? LIMIT 1', [row.id]); if (dataRow) { const parse = (value) => { try { return value && typeof value === 'string' ? JSON.parse(value) : value || {} } catch { return {} } }; const data = parse(dataRow.data_json); const sourceMetadata = parse(dataRow.source_metadata_json); operationalData = { data, sourceMetadata, humanReviewStatus: dataRow.human_review_status } } } catch (error) { if (error.code !== 'ER_NO_SUCH_TABLE') throw error }
    const baseOrder = orderView(row)
    if (request.auth.user.role !== 'ADMINISTRATOR' && operationalData.data?.processo) {
      const processData = { ...operationalData.data.processo }
      delete processData.observacoes_internas
      operationalData.data = { ...operationalData.data, processo: processData }
    }
    const orderResponse = request.auth.user.role === 'PARTNER' ? { ...baseOrder, financialSnapshot: parseJson(row.financial_snapshot, null), partnerRemunerationStatus: row.partner_remuneration_status } : baseOrder
    const nextAction = operationalNextAction({ order: row, checklist, requests: operationalRequests, documents, address: operationalData.data?.endereco || {}, journey })
    response.json({ order: orderResponse, requestedDocuments, operationalRequests, checklist, journey, nextAction, documentGroups: operationalDocumentGroups({ documents, requests: operationalRequests }), operationalData, events, documents, payments, paymentMethods, paymentEnvironment, mercadoPagoPublicKey })
  }))
  router.post('/:id/payment', requireAuth, requireCsrf, asyncRoute(async (request, response) => {
    const parsed = paymentSchema.safeParse(request.body || {})
    if (!parsed.success) return response.status(400).json({ error: 'INVALID_PAYMENT_REQUEST' })
    const pool = getDatabasePool()
    const order = request.auth.user.role === 'PARTNER'
      ? await authorizedOrder(pool, request, request.params.id)
      : request.auth.user.role === 'CLIENT'
        ? (await pool.execute('SELECT * FROM service_orders WHERE id = ? AND client_user_id = ? LIMIT 1', [request.params.id, request.auth.user.id]))[0][0]
        : null
    if (!order || (request.auth.user.role === 'PARTNER' && order.contracting_mode !== 'PARTNER_NET_PAYMENT')) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    if (order.financial_status === 'PAID') return response.status(409).json({ error: 'PAYMENT_ALREADY_CONFIRMED' })
    if (parsed.data.method === 'CARD' && !parsed.data.cardToken) return response.status(422).json({ error: 'CARD_TOKEN_REQUIRED' })
    const [[settings]] = await pool.execute('SELECT mercado_pago_enabled, mercado_pago_environment, mercado_pago_methods_json FROM application_settings WHERE id = ? LIMIT 1', ['55000000-0000-4000-8000-000000000001'])
    const paymentSettings = paymentConfiguration(settings); if (paymentSettings.environment === 'PRODUCTION' && !productionPaymentsAllowed()) return response.status(409).json({ error: 'PRODUCTION_PAYMENTS_NOT_HOMOLOGATED' }); const [[existing]] = await pool.execute('SELECT * FROM order_payments WHERE provider = ? AND environment = ? AND idempotency_key = ? LIMIT 1', ['MERCADO_PAGO', paymentSettings.environment, parsed.data.idempotencyKey])
    if (existing && existing.order_id && existing.order_id !== order.id) return response.status(409).json({ error: 'IDEMPOTENCY_KEY_REUSED' })
    if (existing) return response.json({ payment: existing, reused: true })
    if (!paymentSettings.methods.includes(parsed.data.method)) return response.status(409).json({ error: 'PAYMENT_METHOD_NOT_AVAILABLE' })
    const [[activeAttempt]] = await pool.execute(`SELECT * FROM order_payments WHERE order_id = ? AND UPPER(status) IN ('PENDING', 'ACTION_REQUIRED', 'PROCESSED') AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP()) ORDER BY created_at DESC LIMIT 1`, [order.id])
    if (activeAttempt) return response.status(409).json({ error: 'PAYMENT_ATTEMPT_REQUIRES_RECONCILIATION', payment: activeAttempt, message: 'Já existe uma tentativa de pagamento ativa. Verifique o pagamento antes de gerar outra cobrança.' })
    const paymentId = randomUUID()
    try {
      await pool.execute('INSERT INTO order_payments (id, order_id, environment, method, idempotency_key, amount_cents) VALUES (?, ?, ?, ?, ?, ?)', [paymentId, order.id, paymentSettings.environment, parsed.data.method, parsed.data.idempotencyKey, order.total_cents])
    } catch (error) {
      if (error.code !== 'ER_DUP_ENTRY') throw error
      const [[raced]] = await pool.execute('SELECT * FROM order_payments WHERE provider = ? AND environment = ? AND idempotency_key = ? LIMIT 1', ['MERCADO_PAGO', paymentSettings.environment, parsed.data.idempotencyKey])
      if (!raced || raced.order_id !== order.id) return response.status(409).json({ error: 'IDEMPOTENCY_KEY_REUSED' })
      return response.json({ payment: raced, reused: true })
    }
    const [[payment]] = await pool.execute('SELECT * FROM order_payments WHERE id = ?', [paymentId])
    const token = paymentSettings.enabled ? await resolveMercadoPagoAccessToken({ pool, environment: paymentSettings.environment }).catch(() => null) : null
    if (!token) return response.status(202).json({ payment: { id: payment?.id, status: 'PENDING', method: parsed.data.method }, message: 'Pagamento online ainda não habilitado.' })
    try {
      const payerEmail = parsed.data.payerEmail || String(request.auth.user.email || '').trim()
      if (!payerEmail) return response.status(422).json({ error: 'PAYER_EMAIL_REQUIRED', message: 'Não foi possível identificar o e-mail do pagador.' })
      const payload = buildMercadoPagoOrderPayload({ order, payment: parsed.data, payerEmail, environment: paymentSettings.environment })
      const provider = await createMercadoPagoOrder({ accessToken: token, payload, idempotencyKey: parsed.data.idempotencyKey, environment: paymentSettings.environment })
      const transactionData = provider.payment?.point_of_interaction?.transaction_data || {}
      const paymentMethod = provider.payment?.payment_method || {}
      const pixQrCode = paymentMethod.qr_code || transactionData.qr_code || provider.payment?.qr_code || null
      const pixQrCodeBase64 = paymentMethod.qr_code_base64 || transactionData.qr_code_base64 || provider.payment?.qr_code_base64 || null
      const ticketUrl = paymentMethod.ticket_url || transactionData.ticket_url || null
      const expiresAt = provider.payment?.expiration_time && !Number.isNaN(Date.parse(provider.payment.expiration_time)) ? new Date(provider.payment.expiration_time).toISOString() : null
      await pool.execute('UPDATE order_payments SET external_order_id = ?, external_payment_id = ?, status = ?, status_detail = ?, pix_qr_code = ?, pix_qr_code_base64 = ?, expires_at = ?, provider_snapshot = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [provider.id, provider.payment?.id || null, provider.status, provider.statusDetail, pixQrCode, pixQrCodeBase64, expiresAt, JSON.stringify({ id: provider.id, status: provider.status, status_detail: provider.statusDetail, provider_status: provider.providerPaymentStatus || provider.providerOrderStatus || null, provider_status_detail: provider.providerPaymentStatusDetail || provider.providerOrderStatusDetail || null, payment_id: provider.payment?.id || null, ticket_url: ticketUrl, expires_at: expiresAt }), paymentId])
      const providerPayment = provider.payment || {}
      const directStatus = providerPayment.status || provider.status
      const directStatusDetail = providerPayment.status_detail || provider.statusDetail
      const directAmountCents = Math.round(Number(providerPayment.amount ?? 0) * 100)
      const directPaidAmount = providerPayment.paid_amount ?? provider.raw?.total_paid_amount ?? null
      const directPaymentConfirmed = paymentIsConfirmed(directStatus, directStatusDetail) && directAmountCents === Number(order.total_cents) && directPaidAmount !== null && Math.round(Number(directPaidAmount) * 100) === Number(order.total_cents)
      let externalHonoraria = null
      if (directPaymentConfirmed) externalHonoraria = await withTransaction(async (connection) => {
        await connection.execute("UPDATE service_orders SET financial_status = 'PAID', financial_snapshot = CASE WHEN contracting_mode = 'PARTNER_NET_PAYMENT' THEN JSON_SET(COALESCE(financial_snapshot, JSON_OBJECT()), '$.platformReceivedCents', total_cents) ELSE financial_snapshot END, updated_at = UTC_TIMESTAMP() WHERE id = ? AND total_cents = ?", [order.id, order.total_cents])
        await reconcilePaidOperationalStatus(connection, { orderId: order.id })
        return settlePartnerExternalHonoraria({ connection, orderId: order.id, source: 'AUTOMATIC_PAYMENT' })
      })
      return response.status(201).json({ payment: { id: paymentId, externalOrderId: provider.id, status: provider.status, statusDetail: provider.statusDetail, method: parsed.data.method, pixQrCode, pixQrCodeBase64, ticketUrl, expiresAt }, externalHonoraria, message: 'Pagamento criado em ambiente de teste.' })
    } catch (error) { const failure = classifyMercadoPagoPaymentError(error); const diagnostic = { code: error.providerCode || failure.code, message: error.providerMessage || error.providerDetail || null, details: error.providerDetails || [], httpStatus: error.providerStatus || null, requestId: error.providerRequestId || null, providerOrderId: error.providerOrderId || null, providerPaymentId: error.providerPaymentId || null, providerOrderStatus: error.providerOrderStatus || null, providerOrderStatusDetail: error.providerOrderStatusDetail || null, providerPaymentStatus: error.providerPaymentStatus || null, providerPaymentStatusDetail: error.providerPaymentStatusDetail || null, providerReasonCode: error.providerReasonCode || null, environment: paymentSettings.environment, method: parsed.data.method, attemptId: paymentId }; await pool.execute('UPDATE order_payments SET status = ?, status_detail = ?, provider_snapshot = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [failure.status, failure.statusDetail, JSON.stringify(diagnostic), paymentId]); return response.status(failure.httpStatus).json({ error: failure.code, message: failure.message, payment: { id: paymentId, status: failure.status, statusDetail: failure.statusDetail, method: parsed.data.method, environment: paymentSettings.environment } }) }
  }))
  router.post('/:id/payment/reconcile', requireAuth, requireCsrf, asyncRoute(async (request, response) => {
    const order = await authorizedOrder(getDatabasePool(), request, request.params.id)
    if (!order) return response.status(404).json({ error: 'ORDER_NOT_FOUND' })
    if (!['CLIENT', 'PARTNER', 'ADMINISTRATOR'].includes(request.auth.user.role)) return response.status(403).json({ error: 'FORBIDDEN' })
    if (order.financial_status === 'PAID' && order.contracting_mode === 'PARTNER_NET_PAYMENT') {
      await withTransaction((connection) => reconcilePaidOperationalStatus(connection, { orderId: order.id, actorUserId: request.auth.user.id, source: 'PAYMENT_RECONCILIATION' }))
      return response.json({ reconciliation: { confirmed: true, recovered: true, externalHonoraria: await recoverPartnerExternalHonoraria({ orderId: order.id, actorUserId: request.auth.user.id }) } })
    }
    try { return response.json({ reconciliation: await reconcileOrderPayment({ pool: getDatabasePool(), orderId: order.id, paymentId: request.body?.paymentId || null }) }) } catch (error) { if (['PAYMENT_NOT_FOUND', 'PAYMENT_PROVIDER_REFERENCE_MISSING'].includes(error.code)) return response.status(409).json({ error: error.code, message: 'Ainda não existe uma tentativa de pagamento consultável.' }); if (error.code === 'MERCADO_PAGO_CREDENTIAL_MISSING') return response.status(503).json({ error: error.code, message: paymentCredentialMissingMessage() }); throw error }
  }))
  router.post('/webhooks/mercado-pago', asyncRoute(async (request, response) => {
    const startedAt = Date.now(); const pool = getDatabasePool(); const signature = request.header('x-signature'); const requestId = request.header('x-request-id'); const queryDataId = request.query?.['data.id'] || request.query?.data_id; const dataId = String(queryDataId || request.body?.data?.id || '').slice(0, 120); const timestampRaw = String(signature || '').split(',').find((part) => part.trim().startsWith('ts='))?.split('=')[1] || ''; const timestampValue = Number(timestampRaw); const timestampUnit = Number.isFinite(timestampValue) && timestampValue > 1e12 ? 'milliseconds' : Number.isFinite(timestampValue) && timestampValue > 1e9 ? 'seconds' : 'invalid'
    const finishWebhook = (status, payload, metadata = {}) => { console.info(JSON.stringify({ event: 'mercado_pago_webhook_result', provider: 'MERCADO_PAGO', environment: linked?.environment === 'PRODUCTION' ? 'PRODUCTION' : 'TEST', requestId: requestId || null, dataIdPresent: Boolean(dataId), signaturePresent: Boolean(signature), timestampUnit, credentialConfigured: Boolean(secret), processingMs: Date.now() - startedAt, httpStatus: status, ...metadata })); return response.status(status).json(payload) }
    const [[linked]] = await pool.execute('SELECT id, order_id, environment, external_order_id, external_payment_id, amount_cents FROM order_payments WHERE external_order_id = ? OR external_payment_id = ? ORDER BY created_at DESC LIMIT 1', [dataId, dataId])
    const environment = linked?.environment === 'PRODUCTION' ? 'PRODUCTION' : 'TEST'
    const secret = await resolveIntegrationCredential(`MERCADO_PAGO_WEBHOOK_SECRET_${environment}`, { pool }).catch(() => null)
    const signatureValid = Boolean(secret && verifyMercadoPagoSignature({ signature, requestId, dataId, secret })); if (!signatureValid) return finishWebhook(401, { error: 'INVALID_WEBHOOK_SIGNATURE' }, { signatureValid: false, linkedOrder: Boolean(linked?.order_id) })
    const eventId = String(request.body?.id || dataId || '').slice(0, 180); if (!eventId) return finishWebhook(400, { error: 'INVALID_WEBHOOK_EVENT' }, { signatureValid: true })
    const [insert] = await pool.execute(`INSERT IGNORE INTO payment_events (id, provider, environment, external_event_id, external_order_id, order_id, event_type, payload_snapshot)
      VALUES (?, 'MERCADO_PAGO', ?, ?, ?, ?, ?, ?)`, [randomUUID(), environment, eventId, linked?.external_order_id || dataId || null, linked?.order_id || null, String(request.body?.type || request.body?.action || 'ORDER_UPDATED').slice(0, 64), JSON.stringify({ id: request.body?.id, action: request.body?.action, data: request.body?.data })])
    if (!insert.affectedRows) {
      const previousResult = await pool.execute('SELECT status FROM payment_events WHERE provider = ? AND environment = ? AND external_event_id = ? LIMIT 1', ['MERCADO_PAGO', environment, eventId])
      const previous = Array.isArray(previousResult?.[0]) ? previousResult[0][0] : null
      if (!previous || (previous.status && previous.status !== 'PENDING')) return finishWebhook(200, { received: true, duplicate: true }, { signatureValid: true, duplicate: true, linkedOrder: Boolean(linked?.order_id) })
    }
    if (!linked?.external_order_id) return finishWebhook(200, { received: true, verificationPending: true }, { signatureValid: true, linkedOrder: false })
    if (environment === 'PRODUCTION' && !productionPaymentsAllowed()) return finishWebhook(200, { received: true, verificationPending: true, reason: 'PRODUCTION_PAYMENTS_NOT_HOMOLOGATED' }, { signatureValid: true, linkedOrder: true })
    const token = await resolveMercadoPagoAccessToken({ pool, environment }).catch(() => null)
    if (!token) return finishWebhook(200, { received: true, verificationPending: true }, { signatureValid: true, linkedOrder: true, providerCredentialConfigured: false })
    try {
      const provider = await fetchMercadoPagoOrder({ accessToken: token, externalOrderId: linked.external_order_id })
      const amountMatches = Math.round(provider.amount * 100) === Number(linked.amount_cents)
      const paidAmountMatches = Math.round((provider.paidAmount ?? 0) * 100) === Number(linked.amount_cents)
      const referenceMatches = provider.externalReference === linked.order_id
      if (!amountMatches || !paidAmountMatches || !referenceMatches) return finishWebhook(200, { received: true, verificationPending: true, mismatch: true }, { signatureValid: true, linkedOrder: true, providerCredentialConfigured: true })
      const status = String(provider.status || 'PENDING').toUpperCase(); const accredited = String(provider.statusDetail || '').toLowerCase() === 'accredited'; const paymentStatus = ['APPROVED', 'PROCESSED'].includes(status) && accredited ? 'APPROVED' : ['REJECTED', 'FAILED'].includes(status) ? 'REJECTED' : ['CANCELLED', 'CANCELED'].includes(status) ? 'CANCELLED' : ['REFUNDED'].includes(status) ? 'REFUNDED' : ['CHARGEBACK', 'DISPUTED', 'IN_DISPUTE'].includes(status) ? 'CHARGEBACK' : 'PENDING'
      await pool.execute('UPDATE order_payments SET status = ?, status_detail = ?, provider_snapshot = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?', [paymentStatus, provider.statusDetail, JSON.stringify({ id: provider.id, status: provider.status, status_detail: provider.statusDetail }), linked.id])
      await pool.execute('UPDATE payment_events SET status = ?, status_detail = ? WHERE provider = ? AND environment = ? AND external_event_id = ?', [paymentStatus, provider.statusDetail, 'MERCADO_PAGO', environment, eventId])
      if (paymentStatus === 'APPROVED') await withTransaction(async (connection) => {
        await connection.execute("UPDATE service_orders SET financial_status = 'PAID', financial_snapshot = CASE WHEN contracting_mode = 'PARTNER_NET_PAYMENT' THEN JSON_SET(COALESCE(financial_snapshot, JSON_OBJECT()), '$.platformReceivedCents', total_cents) ELSE financial_snapshot END, updated_at = UTC_TIMESTAMP() WHERE id = ? AND total_cents = ?", [linked.order_id, linked.amount_cents])
        await reconcilePaidOperationalStatus(connection, { orderId: linked.order_id })
        await settlePartnerExternalHonoraria({ connection, orderId: linked.order_id, source: 'AUTOMATIC_PAYMENT' })
      })
      if (['CANCELLED', 'REFUNDED', 'CHARGEBACK'].includes(paymentStatus)) {
        const [[order]] = await pool.execute('SELECT * FROM service_orders WHERE id = ? LIMIT 1', [linked.order_id]); let wallet = { reversed: false, pending: false, amountCents: 0 }
        if (order?.contracting_mode === 'PARTNER_NET_PAYMENT') await pool.execute("UPDATE order_external_settlements SET status = 'EXTERNAL_REVIEW_REQUIRED' WHERE order_id = ? AND status = 'EXTERNAL_SETTLED'", [linked.order_id])
        if (order?.contracting_mode === 'PARTNER_NET_PAYMENT') await pool.execute("UPDATE service_orders SET partner_remuneration_status = 'EXTERNAL_REVIEW_REQUIRED', updated_at = UTC_TIMESTAMP() WHERE id = ?", [linked.order_id])
        if (order && ['REFUNDED', 'CHARGEBACK'].includes(paymentStatus)) wallet = await withTransaction(async (connection) => ({ partner: await reversePartnerCommissionForOrder(connection, { order, actorUserId: null, reason: paymentStatus }), representative: await reverseRepresentativeCommissionForOrder(connection, { order, actorUserId: null, reason: paymentStatus }) }))
        await pool.execute("UPDATE service_orders SET financial_status = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?", [paymentStatus, linked.order_id])
        await pool.execute('INSERT INTO order_events (id, order_id, event_type, actor_user_id, metadata) VALUES (?, ?, ?, NULL, ?)', [randomUUID(), linked.order_id, paymentStatus === 'CANCELLED' ? 'PAYMENT_CANCELLED' : paymentStatus === 'REFUNDED' ? 'PAYMENT_REFUNDED' : 'PAYMENT_CHARGEBACK', JSON.stringify({ paymentStatus, wallet })])
      }
      return finishWebhook(200, { received: true, verified: true, status: paymentStatus }, { signatureValid: true, linkedOrder: true, providerCredentialConfigured: true, paymentStatus })
    } catch {
      return finishWebhook(200, { received: true, verificationPending: true }, { signatureValid: true, linkedOrder: true, providerCredentialConfigured: true, providerStatusUncertain: true })
    }
  }))
  return router
}

