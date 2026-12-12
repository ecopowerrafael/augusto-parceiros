/* global process, Buffer */
import express from 'express'
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import QRCode from 'qrcode'
import { imageSize } from 'image-size'
import { getDatabasePool, withTransaction } from './database.js'
import { requireAuth, requireCsrf, requireRole } from './auth.js'
import { assertPrivateStoragePath, ensurePrivateDocumentsStorage, privateDocumentsRoot } from './private-storage.js'
import { config } from './config.js'
import { ensureRepresentativePublicNumber, buildRepresentativeShortReferralUrl } from './representatives.js'
import { ensurePartnerReferral } from './referrals.js'

const asyncRoute = (handler) => (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next)
const MEDIA_TYPES = Object.freeze({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' })
const AUDIENCES = new Set(['PARTNERS', 'REPRESENTATIVES', 'BOTH'])
const QR_DESTINATIONS = new Set(['GENERAL', 'CLIENT', 'PARTNER'])
const STATUSES = new Set(['DRAFT', 'PUBLISHED', 'INACTIVE'])
const MAX_BYTES = 12 * 1024 * 1024
const MAX_PIXELS = 40_000_000

function mediaRoot(environment = process.env) { return path.join(privateDocumentsRoot(environment), 'marketing-media') }
async function ensureMediaStorage(environment = process.env) {
  const root = mediaRoot(environment)
  await ensurePrivateDocumentsStorage({ root })
  await ensurePrivateDocumentsStorage({ root: path.join(root, 'originals') })
  await ensurePrivateDocumentsStorage({ root: path.join(root, 'thumbnails') })
  return root
}
function fail(code, status = 400) { const error = Object.assign(new Error(code), { code, status }); throw error }
function mediaId(value) { if (!/^[0-9a-f-]{36}$/i.test(String(value || ''))) fail('MARKETING_MEDIA_NOT_FOUND', 404); return String(value) }
function safeFile(root, relative) { return assertPrivateStoragePath({ root, storageKey: relative }) }
function qrFromStored(value, width, height) {
  if (!value) return null
  let parsed = value
  if (typeof value === 'string') {
    try { parsed = JSON.parse(value) } catch { fail('MARKETING_MEDIA_QR_INVALID') }
  }
  return parseQr(parsed, width, height)
}
function mediaExtension(type) { return type === 'image/jpeg' ? 'jpg' : type === 'image/webp' ? 'webp' : 'png' }
function mediaFilename(item, composed = false) {
  const slug = String(item.title || 'arte').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'arte'
  return `${slug}.${composed ? 'png' : mediaExtension(item.mime_type)}`
}
function parseQr(value, width, height) {
  if (!value) return null
  if (typeof value === 'string') { try { value = JSON.parse(value) } catch { fail('MARKETING_MEDIA_QR_INVALID') } }
  if (typeof value !== 'object' || !Number.isSafeInteger(Number(value.x)) || !Number.isSafeInteger(Number(value.y)) || !Number.isSafeInteger(Number(value.width)) || !Number.isSafeInteger(Number(value.height))) fail('MARKETING_MEDIA_QR_INVALID')
  const qr = { x: Number(value.x), y: Number(value.y), width: Number(value.width), height: Number(value.height) }
  if (qr.width !== qr.height || qr.width < 96 || qr.x < 0 || qr.y < 0 || qr.x + qr.width > width || qr.y + qr.height > height) fail('MARKETING_MEDIA_QR_OUT_OF_BOUNDS')
  return qr
}
function readMetadata(body, contentType) {
  if (!Buffer.isBuffer(body) || !body.length || body.length > MAX_BYTES) fail('MARKETING_MEDIA_INVALID')
  const type = String(contentType || '').split(';')[0].toLowerCase()
  if (!MEDIA_TYPES[type]) fail('MARKETING_MEDIA_TYPE_INVALID')
  let dimensions
  try { dimensions = imageSize(body) } catch { fail('MARKETING_MEDIA_SIGNATURE_INVALID') }
  if (!dimensions?.width || !dimensions.height || Number(dimensions.width) * Number(dimensions.height) > MAX_PIXELS) fail('MARKETING_MEDIA_DIMENSIONS_INVALID')
  if ((type === 'image/png' && body.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) === false && type === 'image/png') fail('MARKETING_MEDIA_SIGNATURE_INVALID')
  if (type === 'image/jpeg' && !(body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff)) fail('MARKETING_MEDIA_SIGNATURE_INVALID')
  if (type === 'image/webp' && !(body.subarray(0, 4).toString() === 'RIFF' && body.subarray(8, 12).toString() === 'WEBP')) fail('MARKETING_MEDIA_SIGNATURE_INVALID')
  return { type, extension: MEDIA_TYPES[type], width: Number(dimensions.width), height: Number(dimensions.height) }
}
function normalizePayload(input, dimensions) {
  const value = input && typeof input === 'object' ? input : {}
  const title = String(value.title || '').trim().slice(0, 180)
  if (!title) fail('MARKETING_MEDIA_TITLE_REQUIRED')
  const audience = String(value.audience || 'BOTH').toUpperCase(); if (!AUDIENCES.has(audience)) fail('MARKETING_MEDIA_AUDIENCE_INVALID')
  const destination = String(value.qrDestination || 'GENERAL').toUpperCase(); if (!QR_DESTINATIONS.has(destination)) fail('MARKETING_MEDIA_QR_DESTINATION_INVALID')
  const status = String(value.status || 'DRAFT').toUpperCase(); if (!STATUSES.has(status)) fail('MARKETING_MEDIA_STATUS_INVALID')
  const includeQr = value.includeQr === true || value.includeQr === 1 || value.includeQr === 'true'
  return { title, description: String(value.description || '').trim().slice(0, 1000), category: String(value.category || 'GERAL').trim().slice(0, 80), format: String(value.format || 'ARTE').trim().slice(0, 40), audience, includeQr, qrDestination: destination, qrCode: includeQr ? parseQr(value.qrCode, dimensions.width, dimensions.height) : null, status, sortOrder: Number.isSafeInteger(Number(value.sortOrder)) ? Math.max(0, Math.min(9999, Number(value.sortOrder))) : 0 }
}
function canView(user, audience) { return user.role === 'ADMINISTRATOR' || (user.role === 'PARTNER' && ['PARTNERS', 'BOTH'].includes(audience)) || (user.role === 'REPRESENTATIVE' && ['REPRESENTATIVES', 'BOTH'].includes(audience)) }
async function publicReferralFor(request, destination) {
  const pool = getDatabasePool(); const user = request.auth.user
  if (user.role === 'REPRESENTATIVE') {
    const number = await withTransaction((connection) => ensureRepresentativePublicNumber(connection, user.id))
    const base = buildRepresentativeShortReferralUrl(config.publicBaseUrl, number)
    if (!base) fail('REFERRAL_NOT_AVAILABLE', 409)
    return `${base}${destination === 'CLIENT' ? '/cliente' : destination === 'PARTNER' ? '/parceiro' : ''}`
  }
  if (user.role === 'PARTNER') {
    const [[company]] = await pool.execute("SELECT c.id FROM partner_companies c JOIN company_members cm ON cm.company_id = c.id WHERE cm.user_id = ? AND cm.company_role = 'OWNER' AND c.status = 'ACTIVE' LIMIT 1", [user.id])
    if (!company) fail('PARTNER_COMPANY_REQUIRED', 403)
    const referral = await ensurePartnerReferral(pool, company.id)
    if (!referral?.referralCode) fail('REFERRAL_NOT_AVAILABLE', 409)
    return `${config.publicBaseUrl.replace(/\/+$/, '')}/ref${encodeURIComponent(referral.referralCode)}`
  }
  fail('ROLE_FORBIDDEN', 403)
}
async function composeMediaBuffer(item, request, { thumbnail = false } = {}) {
  let buffer = await fs.readFile(await safeFile(await ensureMediaStorage(), item.original_path))
  if (Number(item.include_qr)) {
    const target = await publicReferralFor(request, item.qr_destination)
    const qr = qrFromStored(item.qr_code, Number(item.width), Number(item.height)) || (() => { const size = Math.max(96, Math.floor(Math.min(Number(item.width), Number(item.height)) * 0.24)); return { x: Math.floor((Number(item.width) - size) / 2), y: Math.floor((Number(item.height) - size) / 2), width: size, height: size } })()
    const svg = await QRCode.toString(target, { type: 'svg', margin: 2, errorCorrectionLevel: 'H' })
    const qrBuffer = await sharp(Buffer.from(svg)).resize(qr.width, qr.height, { fit: 'fill' }).png().toBuffer()
    buffer = await sharp(buffer).composite([{ input: qrBuffer, left: qr.x, top: qr.y }]).png().toBuffer()
  }
  return thumbnail ? sharp(buffer).resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer() : buffer
}

export function createMarketingMediaRouter({ databaseRequired }) {
  const router = express.Router()
  const admin = [databaseRequired, requireAuth, requireRole('ADMINISTRATOR')]
  const catalog = [databaseRequired, requireAuth, requireRole('PARTNER', 'REPRESENTATIVE', 'ADMINISTRATOR')]
  router.get('/api/admin/marketing-media', ...admin, asyncRoute(async (_req, res) => { const [items] = await getDatabasePool().execute('SELECT id,title,description,category,format,audience,include_qr,qr_destination,original_path,thumbnail_path,mime_type,width,height,qr_code,status,sort_order,created_at,updated_at FROM marketing_media ORDER BY sort_order ASC, created_at DESC'); res.json({ items: items.map((item) => ({ ...item, thumbnailUrl: `/api/admin/marketing-media/${item.id}/thumbnail`, originalUrl: `/api/admin/marketing-media/${item.id}/original` })) }) }))
  router.post('/api/admin/marketing-media', ...admin, requireCsrf, express.raw({ type: Object.keys(MEDIA_TYPES), limit: `${MAX_BYTES}b` }), asyncRoute(async (req, res) => {
    const metadata = readMetadata(req.body, req.headers['content-type']); const payload = normalizePayload({ ...req.query, status: 'DRAFT' }, metadata); const root = await ensureMediaStorage(); const id = randomUUID(); const file = `${id}.${metadata.extension}`; const original = `originals/${file}`; const thumbnail = `thumbnails/${id}.webp`; await fs.writeFile(await safeFile(root, original), req.body, { flag: 'wx', mode: 0o600 }); await sharp(req.body).resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toFile(await safeFile(root, thumbnail)); await getDatabasePool().execute('INSERT INTO marketing_media (id,title,description,category,format,audience,include_qr,qr_destination,original_path,thumbnail_path,mime_type,width,height,qr_code,status,sort_order,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [id, payload.title, payload.description, payload.category, payload.format, payload.audience, payload.includeQr ? 1 : 0, payload.qrDestination, original, thumbnail, metadata.type, metadata.width, metadata.height, payload.qrCode ? JSON.stringify(payload.qrCode) : null, 'DRAFT', payload.sortOrder, req.auth.user.id]); res.status(201).json({ id, ...payload, ...metadata, originalPath: `/api/marketing-media/${id}/file`, thumbnailPath: `/api/marketing-media/${id}/thumbnail` })
  }))
  router.post('/api/admin/marketing-media/:id/duplicate', ...admin, requireCsrf, asyncRoute(async (req, res) => { const current = await getMedia(mediaId(req.params.id)); const root = await ensureMediaStorage(); const id = randomUUID(); const extension = mediaExtension(current.mime_type); const original = `originals/${id}.${extension}`; const thumbnail = `thumbnails/${id}.webp`; await fs.copyFile(await safeFile(root, current.original_path), await safeFile(root, original), fs.constants.COPYFILE_EXCL); await fs.copyFile(await safeFile(root, current.thumbnail_path), await safeFile(root, thumbnail), fs.constants.COPYFILE_EXCL); await getDatabasePool().execute('INSERT INTO marketing_media (id,title,description,category,format,audience,include_qr,qr_destination,original_path,thumbnail_path,mime_type,width,height,qr_code,status,sort_order,created_by) SELECT ?,CONCAT(title," (cópia)"),description,category,format,audience,include_qr,qr_destination,?,?,mime_type,width,height,qr_code,"DRAFT",sort_order,? FROM marketing_media WHERE id=?', [id, original, thumbnail, req.auth.user.id, current.id]); res.status(201).json({ id }) }))
  router.patch('/api/admin/marketing-media/:id', ...admin, requireCsrf, asyncRoute(async (req, res) => { const id = mediaId(req.params.id); const current = await getMedia(id); const dimensions = { width: Number(current.width), height: Number(current.height) }; const payload = normalizePayload(req.body, dimensions); const publishedBy = payload.status === 'PUBLISHED' ? req.auth.user.id : null; await getDatabasePool().execute('UPDATE marketing_media SET title=?,description=?,category=?,format=?,audience=?,include_qr=?,qr_destination=?,qr_code=?,status=?,sort_order=?,published_by=COALESCE(?,published_by),published_at=IF(?="PUBLISHED",CURRENT_TIMESTAMP,published_at),updated_at=CURRENT_TIMESTAMP WHERE id=?', [payload.title, payload.description, payload.category, payload.format, payload.audience, payload.includeQr ? 1 : 0, payload.qrDestination, payload.qrCode ? JSON.stringify(payload.qrCode) : null, payload.status, payload.sortOrder, publishedBy, payload.status, id]); res.json({ id, ...payload }) }))
  router.delete('/api/admin/marketing-media/:id', ...admin, requireCsrf, asyncRoute(async (req, res) => { const id = mediaId(req.params.id); await getDatabasePool().execute("UPDATE marketing_media SET status='INACTIVE',updated_at=CURRENT_TIMESTAMP WHERE id=?", [id]); res.json({ ok: true }) }))
  router.get('/api/admin/marketing-media/:id/thumbnail', ...admin, asyncRoute(async (req, res) => { const item = await getMedia(mediaId(req.params.id)); await sendPrivate(res, await safeFile(await ensureMediaStorage(), item.thumbnail_path), 'image/webp', `${mediaFilename(item, true).replace(/\.png$/, '-thumbnail.webp')}`) }))
  router.get('/api/admin/marketing-media/:id/original', ...admin, asyncRoute(async (req, res) => { const item = await getMedia(mediaId(req.params.id)); await sendPrivate(res, await safeFile(await ensureMediaStorage(), item.original_path), item.mime_type, mediaFilename(item)) }))
  router.get('/api/marketing-media', ...catalog, asyncRoute(async (req, res) => { const [items] = await getDatabasePool().execute("SELECT id,title,description,category,format,audience,include_qr,qr_destination,thumbnail_path,width,height,qr_code,status,sort_order FROM marketing_media WHERE status='PUBLISHED' ORDER BY sort_order ASC, created_at DESC"); res.json({ items: items.filter((item) => canView(req.auth.user, item.audience)).map((item) => ({ ...item, thumbnailUrl: `/api/marketing-media/${item.id}/thumbnail`, originalUrl: `/api/marketing-media/${item.id}/file` })) }) }))
  router.get('/api/marketing-media/:id/thumbnail', ...catalog, asyncRoute(async (req, res) => { const item = await getMedia(mediaId(req.params.id)); if (item.status !== 'PUBLISHED' || !canView(req.auth.user, item.audience)) return res.sendStatus(404); await sendPrivate(res, await composeMediaBuffer(item, req, { thumbnail: true }), 'image/webp', `${mediaFilename(item, true).replace(/\.png$/, '-thumbnail.webp')}`, true) }))
  router.get('/api/marketing-media/:id/file', ...catalog, asyncRoute(async (req, res) => { const item = await getMedia(mediaId(req.params.id)); if (!['PUBLISHED'].includes(item.status) || !canView(req.auth.user, item.audience)) return res.sendStatus(404); const buffer = await composeMediaBuffer(item, req); const type = Number(item.include_qr) ? 'image/png' : item.mime_type; await sendPrivate(res, buffer, type, mediaFilename(item, Number(item.include_qr) === 1), true) }))
  return router
}

async function getMedia(id) { const [[item]] = await getDatabasePool().execute('SELECT * FROM marketing_media WHERE id=? LIMIT 1', [id]); if (!item) fail('MARKETING_MEDIA_NOT_FOUND', 404); return item }
async function sendPrivate(response, fileOrBuffer, type, filename = 'arte', isBuffer = false) { const body = isBuffer ? fileOrBuffer : await fs.readFile(fileOrBuffer); response.set({ 'Cache-Control': 'private, no-store', 'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(filename)}` }).type(type).send(body) }

export { ensureMediaStorage, readMetadata, parseQr, qrFromStored, mediaFilename }
