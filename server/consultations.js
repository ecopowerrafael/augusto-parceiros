import express from 'express'
import { getDatabasePool } from './database.js'
import { requireCsrf, requireRole, writeAudit } from './auth.js'

const router = express.Router()
const EDITABLE = {
  title: 'title', description: 'description', category: 'category', clientPriceCents: 'client_price_cents',
  priceMode: 'price_mode', requiredInputs: 'required_inputs_json', status: 'status', displayOrder: 'display_order',
  highlighted: 'highlighted', partnerDiscountPercent: 'partner_discount_percent', privacyReviewed: 'privacy_reviewed',
}
const inputLabels = { PLACA: 'placa', RENAVAM: 'RENAVAM', CHASSI: 'chassi', CNPJ: 'CNPJ', CPF: 'CPF', MOTOR: 'identificação do motor', CNH: 'CNH', TELEFONE: 'telefone', EMAIL: 'e-mail', CODIGO_IMOVEL_RURAL: 'código do imóvel rural', CHAVE_NFE: 'chave da NF-e' }

export function consultationPriceFromOrigin(sourceCostCents) {
  const cents = Number(sourceCostCents)
  if (!Number.isFinite(cents) || cents >= 2000) return null
  if (cents < 50) return 2000
  if (cents < 100) return 4900
  if (cents < 150) return 7900
  if (cents < 200) return 12000
  return 16000
}

export function partnerPriceFromClient(clientPriceCents, discountPercent = 30) {
  if (clientPriceCents == null) return null
  const cents = Number(clientPriceCents)
  const discount = Number(discountPercent)
  if (!Number.isInteger(cents) || !Number.isFinite(discount) || discount < 0 || discount > 100) return null
  return Math.round(cents * (100 - discount) / 100)
}

function decodeJson(value, fallback) {
  if (Array.isArray(value) || (value && typeof value === 'object')) return value
  try { return JSON.parse(value || '') } catch { return fallback }
}

function publicRow(row, audience) {
  const clientPriceCents = row.price_mode === 'QUOTE' ? null : row.client_price_cents == null ? null : Number(row.client_price_cents)
  const result = {
    code: row.code, title: row.title, description: row.description, category: row.category,
    inputTypes: decodeJson(row.input_types_json, []), requiredInputs: decodeJson(row.required_inputs_json, []),
    clientPriceCents, priceMode: row.price_mode, isCrlv: Boolean(row.is_crlv), highlighted: Boolean(row.highlighted),
    priceLabel: clientPriceCents == null ? 'Consultar valor pelo WhatsApp' : `R$ ${(clientPriceCents / 100).toFixed(2).replace('.', ',')}`,
  }
  if (audience === 'PARTNER') {
    result.partnerDiscountPercent = Number(row.partner_discount_percent)
    result.partnerPriceCents = partnerPriceFromClient(clientPriceCents, row.partner_discount_percent)
    result.partnerMarginCents = clientPriceCents == null ? null : clientPriceCents - result.partnerPriceCents
  }
  return result
}

async function approvedPartner(request, response, next) {
  if (request.auth?.user.role !== 'PARTNER') return next()
  const [rows] = await getDatabasePool().execute('SELECT pc.status FROM company_members cm JOIN partner_companies pc ON pc.id = cm.company_id WHERE cm.user_id = ? AND cm.status = \'ACTIVE\' LIMIT 1', [request.auth.user.id])
  if (String(rows[0]?.status || '').toUpperCase() !== 'APPROVED') return response.status(403).json({ error: 'PARTNER_COMPANY_NOT_APPROVED' })
  return next()
}

export function createConsultationRouter({ databaseRequired, activeAccount }) {
  const catalog = express.Router()
  catalog.use(databaseRequired, requireRole('CLIENT', 'PARTNER'), activeAccount, approvedPartner)
  catalog.get('/catalog', async (request, response) => {
    const search = String(request.query.q || '').trim()
    const category = String(request.query.category || '').trim()
    const conditions = ['status = \'PUBLISHED\'']
    const values = []
    if (search) { conditions.push('(title LIKE ? OR description LIKE ? OR category LIKE ?)'); values.push(`%${search}%`, `%${search}%`, `%${search}%`) }
    if (category) { conditions.push('category = ?'); values.push(category) }
    const [rows] = await getDatabasePool().execute(`SELECT code, title, description, category, input_types_json, required_inputs_json, client_price_cents, price_mode, partner_discount_percent, is_crlv, highlighted FROM consultation_catalog WHERE ${conditions.join(' AND ')} ORDER BY highlighted DESC, display_order, title`, values)
    const items = rows.map((row) => publicRow(row, request.auth.user.role))
    const crlv = items.filter((item) => item.isCrlv).map((item) => item.code)
    let ufPrices = []
    if (crlv.length) {
      const [prices] = await getDatabasePool().execute('SELECT service_code, uf, uf_name, client_price_cents, price_mode FROM consultation_uf_prices WHERE service_code IN (?) ORDER BY uf', [crlv])
      ufPrices = prices.map((row) => ({ ...row, clientPriceCents: row.client_price_cents == null ? null : Number(row.client_price_cents), priceMode: row.price_mode, partnerPriceCents: request.auth.user.role === 'PARTNER' ? partnerPriceFromClient(row.client_price_cents) : undefined }))
    }
    response.json({ items, crlvUfPrices: ufPrices })
  })
  router.use('/api/consultations', catalog)

  const admin = express.Router()
  admin.use(databaseRequired, requireRole('ADMINISTRATOR'), activeAccount)
  admin.get('/', async (_request, response) => {
    const [rows] = await getDatabasePool().execute('SELECT * FROM consultation_catalog ORDER BY display_order, title')
    response.json({ items: rows.map((row) => ({ code: row.code, title: row.title, description: row.description, category: row.category, inputTypes: decodeJson(row.input_types_json, []), requiredInputs: decodeJson(row.required_inputs_json, []), clientPriceCents: row.client_price_cents == null ? null : Number(row.client_price_cents), priceMode: row.price_mode, status: row.status, highlighted: Boolean(row.highlighted), isCrlv: Boolean(row.is_crlv), requiresPrivacyReview: Boolean(row.requires_privacy_review), privacyReviewed: Boolean(row.privacy_reviewed), priceConfirmationRequired: Boolean(row.price_confirmation_required), partnerDiscountPercent: Number(row.partner_discount_percent) })) })
  })
  admin.post('/', requireCsrf, async (request, response) => {
    const body = request.body || {}
    const code = String(body.code || '').trim().toUpperCase().replace(/[^A-Z0-9_]+/g, '_')
    const title = String(body.title || '').trim(); const description = String(body.description || '').trim(); const category = String(body.category || '').trim()
    if (!code || !title || !description || !category || !Array.isArray(body.requiredInputs)) return response.status(400).json({ error: 'INVALID_CONSULTATION_DATA' })
    const priceMode = ['FIXED', 'QUOTE', 'UF_TABLE'].includes(String(body.priceMode)) ? String(body.priceMode) : 'QUOTE'
    const price = body.clientPriceCents == null || body.clientPriceCents === '' ? null : Number(body.clientPriceCents)
    if (priceMode === 'FIXED' && (!Number.isInteger(price) || price < 0)) return response.status(400).json({ error: 'INVALID_CONSULTATION_PRICE' })
    try {
      await getDatabasePool().execute('INSERT INTO consultation_catalog (code, title, description, category, input_types_json, required_inputs_json, client_price_cents, price_mode, partner_discount_percent, status, display_order, highlighted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, \'DRAFT\', ?, ?)', [code, title, description, category, JSON.stringify(body.inputTypes || body.requiredInputs), JSON.stringify(body.requiredInputs), priceMode === 'FIXED' ? price : null, priceMode, Number(body.partnerDiscountPercent ?? 30), Number(body.displayOrder || 0), body.highlighted ? 1 : 0])
    } catch (error) { if (error?.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'CONSULTATION_CODE_ALREADY_EXISTS' }); throw error }
    await writeAudit(request.auth.user.id, 'CONSULTATION_CATALOG_CREATED', 'consultation_catalog', code, { status: 'DRAFT' })
    response.status(201).json({ code, status: 'DRAFT' })
  })
  admin.get('/crlv-prices', async (_request, response) => {
    const [rows] = await getDatabasePool().execute('SELECT service_code, uf, uf_name, client_price_cents, price_mode FROM consultation_uf_prices ORDER BY uf')
    response.json({ items: rows.map((row) => ({ ...row, clientPriceCents: row.client_price_cents == null ? null : Number(row.client_price_cents) })) })
  })
  admin.patch('/:code', requireCsrf, async (request, response) => {
    const entries = Object.entries(request.body || {}).filter(([key]) => Object.hasOwn(EDITABLE, key))
    if (!entries.length) return response.status(400).json({ error: 'NO_EDITABLE_FIELDS' })
    const [currentRows] = await getDatabasePool().execute('SELECT * FROM consultation_catalog WHERE code = ?', [request.params.code])
    const current = currentRows[0]
    if (!current) return response.status(404).json({ error: 'CONSULTATION_NOT_FOUND' })
    const sets = []; const values = []
    for (const [key, value] of entries) {
      const column = EDITABLE[key]
      if (key === 'status' && !['DRAFT', 'PUBLISHED', 'INACTIVE'].includes(String(value))) return response.status(400).json({ error: 'INVALID_CONSULTATION_STATUS' })
      if (key === 'priceMode' && !['FIXED', 'QUOTE', 'UF_TABLE'].includes(String(value))) return response.status(400).json({ error: 'INVALID_CONSULTATION_PRICE_MODE' })
      if (key === 'requiredInputs') { if (!Array.isArray(value)) return response.status(400).json({ error: 'INVALID_REQUIRED_INPUTS' }); values.push(JSON.stringify(value)) } else if (key === 'clientPriceCents') values.push(value == null ? null : Number(value))
      else if (key === 'privacyReviewed' || key === 'highlighted') values.push(value ? 1 : 0)
      else values.push(value)
      sets.push(`${column} = ?`)
    }
    const nextStatus = Object.hasOwn(request.body, 'status') ? request.body.status : current.status
    if (nextStatus === 'PUBLISHED' && current.requires_privacy_review && !(request.body.privacyReviewed || current.privacy_reviewed)) return response.status(409).json({ error: 'PRIVACY_REVIEW_REQUIRED' })
    if (nextStatus === 'PUBLISHED' && current.price_confirmation_required && request.body.priceConfirmed !== true) return response.status(409).json({ error: 'PRICE_CONFIRMATION_REQUIRED' })
    sets.push('updated_at = UTC_TIMESTAMP()'); await getDatabasePool().execute(`UPDATE consultation_catalog SET ${sets.join(', ')} WHERE code = ?`, [...values, request.params.code])
    await writeAudit(request.auth.user.id, 'CONSULTATION_CATALOG_UPDATED', 'consultation_catalog', request.params.code, { fields: entries.map(([key]) => key) })
    response.json({ status: 'updated' })
  })
  admin.patch('/crlv-prices/:uf', requireCsrf, async (request, response) => {
    const priceMode = String(request.body?.priceMode || 'FIXED'); const cents = request.body?.clientPriceCents == null ? null : Number(request.body.clientPriceCents)
    if (!['FIXED', 'QUOTE'].includes(priceMode) || (priceMode === 'FIXED' && (!Number.isInteger(cents) || cents < 0))) return response.status(400).json({ error: 'INVALID_CRLV_PRICE' })
    const [result] = await getDatabasePool().execute('UPDATE consultation_uf_prices SET client_price_cents = ?, price_mode = ?, updated_at = UTC_TIMESTAMP() WHERE service_code = \'CRLV_E\' AND uf = ?', [priceMode === 'QUOTE' ? null : cents, priceMode, String(request.params.uf).toUpperCase()])
    if (!result.affectedRows) return response.status(404).json({ error: 'CRLV_UF_NOT_FOUND' })
    await writeAudit(request.auth.user.id, 'CRLV_UF_PRICE_UPDATED', 'consultation_uf_price', request.params.uf, { priceMode })
    response.json({ status: 'updated' })
  })
  router.use('/api/admin/consultations', admin)
  return router
}

export const consultationInputLabels = inputLabels
