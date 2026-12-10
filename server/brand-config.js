/* global process, Buffer */
import express from 'express'
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { getDatabasePool, withTransaction } from './database.js'
import { requireAuth, requireCsrf, requireRole, writeAuditWithExecutor } from './auth.js'

export const DEFAULT_BRAND_CONFIG = Object.freeze({
  siteName: 'Doc Motor',
  shortName: 'Doc Motor',
  slogan: 'Documentação Veicular',
  description: 'Análise e orientação para regularização veicular.',
  logoPrimary: '/assets/brand/doc-motor-logo-retangular.png',
  logoDark: '/assets/brand/doc-motor-logo-retangular.png',
  logoFooter: '/assets/brand/doc-motor-logo-retangular.png',
  favicon: '/icons/favicon-32x32.png',
  pwaIcon: '/icons/icon-192x192.png',
  colors: { primary: '#1942E8', secondary: '#102A72', accent: '#7AA7FF', background: '#F4F4F1' },
  fontFamily: 'system',
  home: { title: 'Regularize seu veículo com segurança.', subtitle: 'Consulte valores, contrate online e acompanhe sua regularização.', ctaLabel: 'Conheça nossos serviços', ctaPath: '/servicos', featuredServiceCodes: [], visibleSections: { services: true, faq: true, contact: true } },
  contact: { companyName: 'Doc Motor', whatsapp: '', email: '' },
  seo: { title: 'Doc Motor — Documentação Veicular', description: 'Análise e orientação para regularização veicular.' },
  pwa: { name: 'Doc Motor — Documentação Veicular', shortName: 'Doc Motor', themeColor: '#1942E8', backgroundColor: '#F4F4F1' },
})

const PUBLIC_PATH = /^(?:\/assets\/brand(?:-config)?\/|\/icons\/|\/api\/brand-assets\/)[A-Za-z0-9._/-]+$/
const HEX = /^#[0-9A-Fa-f]{6}$/
const INTERNAL_PATH = /^\/(?!\/)[A-Za-z0-9_/?=&%.-]*$/
const text = (value, fallback, max = 180) => typeof value === 'string' ? value.trim().slice(0, max) || fallback : fallback
const publicPath = (value, fallback) => typeof value === 'string' && PUBLIC_PATH.test(value) ? value : fallback
const color = (value, fallback) => typeof value === 'string' && HEX.test(value) ? value.toUpperCase() : fallback

export function normalizeBrandConfig(input = {}) {
  const source = input && typeof input === 'object' ? input : {}
  const colors = source.colors && typeof source.colors === 'object' ? source.colors : {}
  const home = source.home && typeof source.home === 'object' ? source.home : {}
  const contact = source.contact && typeof source.contact === 'object' ? source.contact : {}
  const seo = source.seo && typeof source.seo === 'object' ? source.seo : {}
  const pwa = source.pwa && typeof source.pwa === 'object' ? source.pwa : {}
  const ctaPath = typeof home.ctaPath === 'string' && INTERNAL_PATH.test(home.ctaPath) ? home.ctaPath : DEFAULT_BRAND_CONFIG.home.ctaPath
  return {
    siteName: text(source.siteName, DEFAULT_BRAND_CONFIG.siteName), shortName: text(source.shortName, DEFAULT_BRAND_CONFIG.shortName, 60),
    slogan: text(source.slogan, DEFAULT_BRAND_CONFIG.slogan), description: text(source.description, DEFAULT_BRAND_CONFIG.description, 300),
    logoPrimary: publicPath(source.logoPrimary, DEFAULT_BRAND_CONFIG.logoPrimary), logoDark: publicPath(source.logoDark, DEFAULT_BRAND_CONFIG.logoDark), logoFooter: publicPath(source.logoFooter, DEFAULT_BRAND_CONFIG.logoFooter), favicon: publicPath(source.favicon, DEFAULT_BRAND_CONFIG.favicon), pwaIcon: publicPath(source.pwaIcon, DEFAULT_BRAND_CONFIG.pwaIcon),
    colors: { primary: color(colors.primary, DEFAULT_BRAND_CONFIG.colors.primary), secondary: color(colors.secondary, DEFAULT_BRAND_CONFIG.colors.secondary), accent: color(colors.accent, DEFAULT_BRAND_CONFIG.colors.accent), background: color(colors.background, DEFAULT_BRAND_CONFIG.colors.background) },
    fontFamily: ['system', 'serif', 'sans'].includes(source.fontFamily) ? source.fontFamily : DEFAULT_BRAND_CONFIG.fontFamily,
    home: { title: text(home.title, DEFAULT_BRAND_CONFIG.home.title, 180), subtitle: text(home.subtitle, DEFAULT_BRAND_CONFIG.home.subtitle, 300), ctaLabel: text(home.ctaLabel, DEFAULT_BRAND_CONFIG.home.ctaLabel, 80), ctaPath, featuredServiceCodes: Array.isArray(home.featuredServiceCodes) ? home.featuredServiceCodes.filter((item) => typeof item === 'string' && /^[A-Z0-9_:-]{1,80}$/.test(item)).slice(0, 12) : [], visibleSections: { services: home.visibleSections?.services !== false, faq: home.visibleSections?.faq !== false, contact: home.visibleSections?.contact !== false } },
    contact: { companyName: text(contact.companyName, DEFAULT_BRAND_CONFIG.contact.companyName), whatsapp: text(contact.whatsapp, '', 30), email: text(contact.email, '', 180) },
    seo: { title: text(seo.title, DEFAULT_BRAND_CONFIG.seo.title, 180), description: text(seo.description, DEFAULT_BRAND_CONFIG.seo.description, 300) },
    pwa: { name: text(pwa.name, DEFAULT_BRAND_CONFIG.pwa.name, 180), shortName: text(pwa.shortName, DEFAULT_BRAND_CONFIG.pwa.shortName, 60), themeColor: color(pwa.themeColor, DEFAULT_BRAND_CONFIG.pwa.themeColor), backgroundColor: color(pwa.backgroundColor, DEFAULT_BRAND_CONFIG.pwa.backgroundColor) },
  }
}

export async function readPublishedBrandConfig(pool = getDatabasePool()) {
  try {
    const [rows] = await pool.execute("SELECT config_json FROM brand_configurations WHERE status = 'PUBLISHED' ORDER BY version_no DESC LIMIT 1")
    const row = rows[0]
    return row?.config_json ? normalizeBrandConfig(typeof row.config_json === 'string' ? JSON.parse(row.config_json) : row.config_json) : normalizeBrandConfig(DEFAULT_BRAND_CONFIG)
  } catch (error) {
    if (['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR'].includes(error.code)) return normalizeBrandConfig(DEFAULT_BRAND_CONFIG)
    throw error
  }
}

export function createBrandConfigRouter({ databaseRequired, activeAccount }) {
  const router = express.Router()
  const admin = [databaseRequired, requireAuth, requireRole('ADMINISTRATOR'), activeAccount]
  router.get('/api/admin/brand-config', ...admin, async (request, response) => {
    try {
      const [rows] = await getDatabasePool().execute('SELECT id, version_no, status, config_json, created_at, updated_at, published_at FROM brand_configurations ORDER BY version_no DESC LIMIT 10')
      const published = rows.find((row) => row.status === 'PUBLISHED') || null
      response.json({ published: published ? { ...published, config_json: typeof published.config_json === 'string' ? JSON.parse(published.config_json) : published.config_json } : null, drafts: rows.filter((row) => row.status === 'DRAFT').map((row) => ({ ...row, config_json: typeof row.config_json === 'string' ? JSON.parse(row.config_json) : row.config_json })) })
    } catch (error) { if (['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR'].includes(error.code)) return response.status(503).json({ error: 'BRAND_CONFIG_MIGRATION_REQUIRED' }); throw error }
  })
  router.put('/api/admin/brand-config/draft', ...admin, requireCsrf, async (request, response) => {
    const config = normalizeBrandConfig(request.body?.config)
    const id = randomUUID()
    await withTransaction(async (connection) => {
      const [[version]] = await connection.execute('SELECT COALESCE(MAX(version_no), 0) + 1 AS next_version FROM brand_configurations FOR UPDATE')
      await connection.execute("INSERT INTO brand_configurations (id, version_no, status, config_json, created_by) VALUES (?, ?, 'DRAFT', ?, ?)", [id, version.next_version, JSON.stringify(config), request.auth.user.id])
      await writeAuditWithExecutor(connection, request.auth.user.id, 'BRAND_CONFIG_DRAFT_SAVED', 'brand_configuration', id, { versionNo: version.next_version })
    })
    response.status(201).json({ id, config })
  })
  router.post('/api/admin/brand-config/assets', ...admin, requireCsrf, express.raw({ type: ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'], limit: '5mb' }), async (request, response) => {
    const type = String(request.headers['content-type'] || '').split(';')[0].toLowerCase()
    const body = Buffer.isBuffer(request.body) ? request.body : Buffer.alloc(0)
    const signature = body.subarray(0, 12)
    const validBinary = (type === 'image/png' && signature.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) || (type === 'image/jpeg' && signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff) || (type === 'image/webp' && body.subarray(0, 4).toString() === 'RIFF' && body.subarray(8, 12).toString() === 'WEBP')
    const svgText = type === 'image/svg+xml' ? body.toString('utf8') : ''
    if (!body.length || (type === 'image/svg+xml' ? /<script|on[a-z]+\s*=|javascript:/i.test(svgText) : !validBinary)) return response.status(400).json({ error: 'BRAND_ASSET_INVALID' })
    const filename = `${randomUUID()}.${type === 'image/png' ? 'png' : type === 'image/jpeg' ? 'jpg' : type === 'image/webp' ? 'webp' : 'svg'}`
    const directory = process.env.BRAND_ASSETS_DIR || path.resolve(process.cwd(), '.brand-assets')
    await fs.mkdir(directory, { recursive: true }); await fs.writeFile(path.join(directory, filename), body, { flag: 'wx', mode: 0o640 })
    await writeAuditWithExecutor(getDatabasePool(), request.auth.user.id, 'BRAND_ASSET_UPLOADED', 'brand_asset', filename, { contentType: type, size: body.length })
    response.status(201).json({ path: `/api/brand-assets/${filename}`, contentType: type })
  })
  router.get('/api/brand-assets/:filename', async (request, response) => {
    const filename = path.basename(String(request.params.filename || ''))
    if (!filename || filename !== request.params.filename || !/^[A-Za-z0-9._-]+$/.test(filename)) return response.status(404).end()
    const directory = process.env.BRAND_ASSETS_DIR || path.resolve(process.cwd(), '.brand-assets')
    response.set('Cache-Control', 'public, max-age=31536000, immutable')
    return response.sendFile(path.join(directory, filename), (error) => { if (error && !response.headersSent) response.status(error.statusCode === 404 ? 404 : 500).end() })
  })
  router.post('/api/admin/brand-config/:id/publish', ...admin, requireCsrf, async (request, response) => {
    await withTransaction(async (connection) => {
      const [[draft]] = await connection.execute("SELECT id, status FROM brand_configurations WHERE id = ? FOR UPDATE", [request.params.id])
      if (!draft || draft.status !== 'DRAFT') throw Object.assign(new Error('BRAND_DRAFT_NOT_FOUND'), { code: 'BRAND_DRAFT_NOT_FOUND' })
      await connection.execute("UPDATE brand_configurations SET status = 'ARCHIVED' WHERE status = 'PUBLISHED'")
      await connection.execute("UPDATE brand_configurations SET status = 'PUBLISHED', published_by = ?, published_at = UTC_TIMESTAMP(), updated_at = UTC_TIMESTAMP() WHERE id = ?", [request.auth.user.id, request.params.id])
      await writeAuditWithExecutor(connection, request.auth.user.id, 'BRAND_CONFIG_PUBLISHED', 'brand_configuration', request.params.id, {})
    })
    response.json({ status: 'PUBLISHED' })
  })
  return router
}

export async function serveBrandAsset(request, response) {
  const filename = path.basename(String(request.params.filename || ''))
  if (!filename || filename !== request.params.filename || !/^[A-Za-z0-9._-]+$/.test(filename)) return response.status(404).end()
  const directory = process.env.BRAND_ASSETS_DIR || path.resolve(process.cwd(), '.brand-assets')
  try { response.set('Cache-Control', 'public, max-age=31536000, immutable'); return response.sendFile(path.join(directory, filename)) } catch { return response.status(404).end() }
}
