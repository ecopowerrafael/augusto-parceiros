import express from 'express'
import { getDatabasePool } from './database.js'
import { requireCsrf, requireRole, writeAudit } from './auth.js'
import { canAccessPartnerOperations } from './partner-flow.js'

const router = express.Router()
const EDITABLE = {
  title: 'title', description: 'description', category: 'category', inputTypes: 'input_types_json', requiredInputs: 'required_inputs_json', clientPriceCents: 'client_price_cents',
  priceMode: 'price_mode', status: 'status', displayOrder: 'display_order',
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

function normalizeInputs(value) {
  return Array.isArray(value) ? [...new Set(value.map((item) => String(item).trim().toUpperCase()).filter((item) => Object.hasOwn(inputLabels, item)))] : null
}

function normalizePrice(value, mode) {
  if (mode === 'QUOTE' || mode === 'UF_TABLE') return null
  if (value == null || value === '') return undefined
  const cents = Number(value)
  return Number.isInteger(cents) && cents >= 0 ? cents : undefined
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
    result.partnerMarginCents = clientPriceCents == null || result.partnerPriceCents == null ? null : clientPriceCents - result.partnerPriceCents
  }
  return result
}

async function approvedPartner(request, response, next) {
  if (request.auth?.user.role !== 'PARTNER') return next()
  if (!canAccessPartnerOperations(request.auth.user.status)) return response.status(403).json({ error: 'ACCOUNT_NOT_ACTIVE' })
  const [rows] = await getDatabasePool().execute('SELECT pc.status FROM company_members cm JOIN partner_companies pc ON pc.id = cm.company_id WHERE cm.user_id = ? AND pc.status = \'ACTIVE\' LIMIT 1', [request.auth.user.id])
  if (String(rows[0]?.status || '').toUpperCase() !== 'ACTIVE') return response.status(403).json({ error: 'PARTNER_COMPANY_NOT_ACTIVE' })
  return next()
}

export function createConsultationRouter({ databaseRequired, activeAccount }) {
  const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
  const loadCatalog = async (request, response, audience) => {
    const search = String(request.query.q || '').trim()
    const category = String(request.query.category || '').trim()
    const conditions = ['status = \'PUBLISHED\'']
    const values = []
    if (search) { conditions.push('(title LIKE ? OR description LIKE ? OR category LIKE ?)'); values.push(`%${search}%`, `%${search}%`, `%${search}%`) }
    if (category) { conditions.push('category = ?'); values.push(category) }
    const [rows] = await getDatabasePool().execute(`SELECT code, title, description, category, input_types_json, required_inputs_json, client_price_cents, price_mode, partner_discount_percent, is_crlv, highlighted FROM consultation_catalog WHERE ${conditions.join(' AND ')} ORDER BY highlighted DESC, display_order, title`, values)
    const [categoryRows] = await getDatabasePool().execute("SELECT DISTINCT category FROM consultation_catalog WHERE status = 'PUBLISHED' AND category IS NOT NULL AND category <> '' ORDER BY category")
    const items = rows.map((row) => publicRow(row, audience))
    const crlv = items.filter((item) => item.isCrlv).map((item) => item.code)
    let ufPrices = []
    if (crlv.length) {
      const placeholders = crlv.map(() => '?').join(', ')
      const [prices] = await getDatabasePool().execute(`SELECT p.service_code, p.uf, p.uf_name, p.client_price_cents, p.price_mode, c.partner_discount_percent FROM consultation_uf_prices p JOIN consultation_catalog c ON c.code = p.service_code WHERE p.service_code IN (${placeholders}) ORDER BY p.uf`, crlv)
      ufPrices = prices.map((row) => {
        const publicPrice = { service_code: row.service_code, uf: row.uf, uf_name: row.uf_name, clientPriceCents: row.client_price_cents == null ? null : Number(row.client_price_cents), priceMode: row.price_mode }
        if (audience === 'PARTNER') publicPrice.partnerPriceCents = partnerPriceFromClient(row.client_price_cents, row.partner_discount_percent)
        return publicPrice
      })
    }
    let partnerCompanyName
    if (audience === 'PARTNER') {
      const [[company]] = await getDatabasePool().execute('SELECT COALESCE(NULLIF(trade_name, \'\'), legal_name) AS company_name FROM partner_companies pc JOIN company_members cm ON cm.company_id = pc.id WHERE cm.user_id = ? AND pc.status = \'ACTIVE\' LIMIT 1', [request.auth.user.id])
      partnerCompanyName = company?.company_name || undefined
    }
    const payload = { items, categories: categoryRows.map((row) => row.category), crlvUfPrices: ufPrices }
    if (audience === 'PARTNER') payload.partnerCompanyName = partnerCompanyName
    response.json(payload)
  }
  const publicCatalog = express.Router()
  publicCatalog.use(databaseRequired)
  publicCatalog.get('/public-catalog', asyncRoute((request, response) => loadCatalog(request, response, 'CLIENT')))
  router.use('/api/consultations', publicCatalog)

  const catalog = express.Router()
  catalog.use(databaseRequired, requireRole('CLIENT', 'PARTNER'), activeAccount, asyncRoute(approvedPartner))
  catalog.get('/catalog', asyncRoute((request, response) => loadCatalog(request, response, request.auth.user.role)))
  router.use('/api/consultations', catalog)

  const admin = express.Router()
  admin.use(databaseRequired, requireRole('ADMINISTRATOR'), activeAccount)
  admin.get('/', async (_request, response) => {
    const [rows] = await getDatabasePool().execute('SELECT * FROM consultation_catalog ORDER BY display_order, title')
    response.json({ items: rows.map((row) => ({ code: row.code, title: row.title, description: row.description, category: row.category, inputTypes: decodeJson(row.input_types_json, []), requiredInputs: decodeJson(row.required_inputs_json, []), displayOrder: Number(row.display_order), clientPriceCents: row.client_price_cents == null ? null : Number(row.client_price_cents), priceMode: row.price_mode, status: row.status, highlighted: Boolean(row.highlighted), isCrlv: Boolean(row.is_crlv), requiresPrivacyReview: Boolean(row.requires_privacy_review), privacyReviewed: Boolean(row.privacy_reviewed), priceConfirmationRequired: Boolean(row.price_confirmation_required), partnerDiscountPercent: Number(row.partner_discount_percent) })) })
  })
  admin.post('/', requireCsrf, async (request, response) => {
    const body = request.body || {}
    const code = String(body.code || '').trim().toUpperCase().replace(/[^A-Z0-9_]+/g, '_')
    const title = String(body.title || '').trim(); const description = String(body.description || '').trim(); const category = String(body.category || '').trim()
    if (!code || !title || !description || !category || !Array.isArray(body.requiredInputs)) return response.status(400).json({ error: 'INVALID_CONSULTATION_DATA' })
    const priceMode = ['FIXED', 'QUOTE', 'UF_TABLE'].includes(String(body.priceMode)) ? String(body.priceMode) : 'QUOTE'
    const price = body.clientPriceCents == null || body.clientPriceCents === '' ? null : Number(body.clientPriceCents)
    const discount = Number(body.partnerDiscountPercent ?? 30)
    if (priceMode === 'FIXED' && (!Number.isInteger(price) || price < 0)) return response.status(400).json({ error: 'INVALID_CONSULTATION_PRICE' })
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) return response.status(400).json({ error: 'INVALID_PARTNER_DISCOUNT' })
    try {
      const inputTypes = normalizeInputs(body.inputTypes || body.requiredInputs)
      const requiredInputs = normalizeInputs(body.requiredInputs)
      if (!inputTypes?.length || !requiredInputs || requiredInputs.some((item) => !inputTypes.includes(item))) return response.status(400).json({ error: 'INVALID_CONSULTATION_INPUTS' })
      await getDatabasePool().execute('INSERT INTO consultation_catalog (code, title, description, category, input_types_json, required_inputs_json, client_price_cents, price_mode, partner_discount_percent, status, display_order, highlighted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, \'DRAFT\', ?, ?)', [code, title, description, category, JSON.stringify(inputTypes), JSON.stringify(requiredInputs), priceMode === 'FIXED' ? price : null, priceMode, discount, Number(body.displayOrder || 0), body.highlighted ? 1 : 0])
    } catch (error) { if (error?.code === 'ER_DUP_ENTRY') return response.status(409).json({ error: 'CONSULTATION_CODE_ALREADY_EXISTS' }); throw error }
    await writeAudit(request.auth.user.id, 'CONSULTATION_CATALOG_CREATED', 'consultation_catalog', code, { status: 'DRAFT' })
    response.status(201).json({ code, status: 'DRAFT' })
  })
  admin.get('/crlv-prices', async (_request, response) => {
    const [rows] = await getDatabasePool().execute('SELECT p.service_code, p.uf, p.uf_name, p.client_price_cents, p.price_mode, c.partner_discount_percent FROM consultation_uf_prices p JOIN consultation_catalog c ON c.code = p.service_code ORDER BY p.uf')
    response.json({ items: rows.map((row) => ({ service_code: row.service_code, uf: row.uf, uf_name: row.uf_name, clientPriceCents: row.client_price_cents == null ? null : Number(row.client_price_cents), priceMode: row.price_mode, partnerDiscountPercent: Number(row.partner_discount_percent) })) })
  })
  admin.patch('/:code', requireCsrf, async (request, response) => {
    const entries = Object.entries(request.body || {}).filter(([key]) => Object.hasOwn(EDITABLE, key))
    if (!entries.length) return response.status(400).json({ error: 'NO_EDITABLE_FIELDS' })
    const [currentRows] = await getDatabasePool().execute('SELECT * FROM consultation_catalog WHERE code = ?', [request.params.code])
    const current = currentRows[0]
    if (!current) return response.status(404).json({ error: 'CONSULTATION_NOT_FOUND' })
    const sets = []; const values = []
    let nextPrice = current.client_price_cents == null ? null : Number(current.client_price_cents)
    let nextPriceMode = current.price_mode
    let nextInputTypes = decodeJson(current.input_types_json, [])
    let nextRequiredInputs = decodeJson(current.required_inputs_json, [])
    for (const [key, value] of entries) {
      const column = EDITABLE[key]
      if (key === 'status' && !['DRAFT', 'PUBLISHED', 'INACTIVE'].includes(String(value))) return response.status(400).json({ error: 'INVALID_CONSULTATION_STATUS' })
      if (key === 'priceMode' && !['FIXED', 'QUOTE', 'UF_TABLE'].includes(String(value))) return response.status(400).json({ error: 'INVALID_CONSULTATION_PRICE_MODE' })
      if (key === 'inputTypes' || key === 'requiredInputs') { const normalized = normalizeInputs(value); if (!normalized) return response.status(400).json({ error: 'INVALID_CONSULTATION_INPUTS' }); if (key === 'inputTypes') nextInputTypes = normalized; else nextRequiredInputs = normalized; values.push(JSON.stringify(normalized)) }
      else if (key === 'clientPriceCents') { const price = normalizePrice(value, request.body.priceMode || current.price_mode); if (price === undefined) return response.status(400).json({ error: 'INVALID_CONSULTATION_PRICE' }); nextPrice = price; values.push(price) }
      else if (key === 'priceMode') { nextPriceMode = value; if (value !== 'FIXED') nextPrice = null; values.push(value) }
      else if (key === 'partnerDiscountPercent') { const discount = Number(value); if (!Number.isFinite(discount) || discount < 0 || discount > 100) return response.status(400).json({ error: 'INVALID_PARTNER_DISCOUNT' }); values.push(discount) }
      else if (key === 'displayOrder') { const order = Number(value); if (!Number.isInteger(order) || order < 0) return response.status(400).json({ error: 'INVALID_DISPLAY_ORDER' }); values.push(order) }
      else if (key === 'privacyReviewed' || key === 'highlighted') values.push(value ? 1 : 0)
      else values.push(value)
      sets.push(`${column} = ?`)
    }
    if (nextRequiredInputs.some((item) => !nextInputTypes.includes(item))) return response.status(400).json({ error: 'INVALID_CONSULTATION_INPUTS' })
    const nextStatus = Object.hasOwn(request.body, 'status') ? request.body.status : current.status
    const publishing = nextStatus === 'PUBLISHED' && current.status !== 'PUBLISHED'
    const priceChanged = Object.hasOwn(request.body, 'clientPriceCents') || Object.hasOwn(request.body, 'priceMode')
    if ((publishing || priceChanged) && current.price_confirmation_required && request.body.priceConfirmed !== true && (nextPrice !== Number(current.client_price_cents) || nextPriceMode !== current.price_mode)) return response.status(409).json({ error: 'PRICE_CONFIRMATION_REQUIRED' })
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
