/* global process, Buffer */
import express from 'express'
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { getDatabasePool, withTransaction } from './database.js'
import { requireAuth, requireCsrf, requireRole, writeAuditWithExecutor } from './auth.js'
import { assertPrivateStoragePath, ensurePrivateDocumentsStorage, privateDocumentsRoot } from './private-storage.js'
import routes from '../shared/seo-routes.json' with { type: 'json' }

export const DEFAULT_BRAND_CONFIG = Object.freeze({
  siteName: 'Doc Motor',
  shortName: 'Doc Motor',
  slogan: 'Documentação Veicular',
  description: 'Análise e orientação para regularização veicular.',
  logoPrimary: '/assets/brand/doc-motor-logo-retangular.png',
  logoDark: '/assets/brand/doc-motor-logo-retangular.png',
  logoFooter: '/assets/brand/doc-motor-logo-retangular.png',
  heroDesktop: '',
  heroMobile: '',
  footerBanner: '',
  favicon: '/icons/favicon-32x32.png',
  pwaIcon: '/icons/icon-192x192.png',
  pwaIconMaskable: '',
  socialImage: '',
  colors: { primary: '#1942E8', secondary: '#102A72', accent: '#7AA7FF', background: '#F4F4F1' },
  fontFamily: 'system',
  home: { title: 'Regularize seu veículo com segurança.', highlightText: '', subtitle: 'Consulte valores, contrate online e acompanhe sua regularização.', ctaLabel: 'Conheça nossos serviços', ctaPath: '/servicos', featuredServiceCodes: [], visibleSections: { services: true, faq: true, contact: true } },
  contact: { companyName: 'Doc Motor', whatsapp: '', email: '' },
  seo: { title: 'Doc Motor — Documentação Veicular', description: 'Análise e orientação para regularização veicular.', shareTitle: 'Doc Motor — Documentação Veicular', shareDescription: 'Análise e orientação para regularização veicular.', pages: {} },
  pwa: { name: 'Doc Motor — Documentação Veicular', shortName: 'Doc Motor', themeColor: '#1942E8', backgroundColor: '#F4F4F1' },
})

const PUBLIC_PATH = /^(?:\/assets\/brand(?:-config)?\/|\/icons\/)[A-Za-z0-9._/-]+$/
const BRAND_ASSET_PATH = /^\/media\/brand\/([A-Za-z0-9._-]+)$/
const LEGACY_BRAND_ASSET_PATH = /^\/api\/brand-assets\/([A-Za-z0-9._-]+)$/
const HEX = /^#[0-9A-Fa-f]{6}$/
const INTERNAL_PATH = /^\/(?!\/)[A-Za-z0-9_/?=&%.-]*$/
const ASSET_SLOTS = Object.freeze({
  logoPrimary: { field: 'logoPrimary', label: 'Logo principal' },
  logoDark: { field: 'logoDark', label: 'Logo para fundo escuro' },
  logoFooter: { field: 'logoFooter', label: 'Logo de rodapé' },
  heroDesktop: { field: 'heroDesktop', label: 'Banner Hero desktop' },
  heroMobile: { field: 'heroMobile', label: 'Banner Hero mobile' },
  footerBanner: { field: 'footerBanner', label: 'Banner de rodapé' },
  favicon: { field: 'favicon', label: 'Favicon' },
  pwaIcon: { field: 'pwaIcon', label: 'Ícone PWA' },
  pwaIconMaskable: { field: 'pwaIconMaskable', label: 'Ícone PWA adaptável' },
  socialImage: { field: 'socialImage', label: 'Imagem de compartilhamento SEO' },
})
const IMAGE_TYPES = Object.freeze({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' })
const text = (value, fallback, max = 180) => typeof value === 'string' ? value.trim().slice(0, max) || fallback : fallback
function publicPath(value, fallback) {
  if (value === '') return ''
  if (typeof value !== 'string') return fallback
  const normalized = value.trim()
  const legacyMatch = normalized.match(LEGACY_BRAND_ASSET_PATH)
  if (legacyMatch) return `/media/brand/${legacyMatch[1]}`
  if (BRAND_ASSET_PATH.test(normalized) || PUBLIC_PATH.test(normalized)) return normalized
  return fallback
}
const color = (value, fallback) => typeof value === 'string' && HEX.test(value) ? value.toUpperCase() : fallback

function invalidBrandAsset(code = 'BRAND_ASSET_STORAGE_INVALID') { return Object.assign(new Error(code), { code }) }

function safeAssetRoot(root) {
  const resolved = path.resolve(root)
  const forbidden = [path.resolve(process.cwd(), 'dist'), path.resolve(process.cwd(), 'public'), path.resolve(process.cwd(), 'public_html')]
  if (forbidden.some((item) => resolved === item || resolved.startsWith(`${item}${path.sep}`))) throw invalidBrandAsset('BRAND_ASSET_STORAGE_INVALID')
  const segments = resolved.split(/[\\/]+/).filter(Boolean).map((segment) => segment.toLowerCase())
  if (segments.some((segment) => ['dist', 'public', 'public_html'].includes(segment))) throw invalidBrandAsset('BRAND_ASSET_STORAGE_INVALID')
  return resolved
}

export function resolveBrandAssetsDirectory(environment = process.env) {
  const privateRoot = String(environment.PRIVATE_DOCUMENTS_DIR || '').trim()
  if (privateRoot) return safeAssetRoot(path.join(privateDocumentsRoot(environment), 'brand-assets'))
  if (['staging', 'production'].includes(String(environment.APP_ENV || '').toLowerCase())) return safeAssetRoot(path.join(privateDocumentsRoot(environment), 'brand-assets'))
  return safeAssetRoot(path.resolve(process.cwd(), '.brand-assets'))
}

export function resolveLegacyBrandAssetsDirectory(environment = process.env) {
  const explicit = String(environment.BRAND_ASSETS_DIR || '').trim()
  if (!explicit) return null
  if (!path.isAbsolute(explicit)) throw invalidBrandAsset('BRAND_ASSET_STORAGE_PATH_INVALID')
  return safeAssetRoot(explicit)
}

export async function ensureBrandAssetsDirectory(environment = process.env) {
  const directory = resolveBrandAssetsDirectory(environment)
  await ensurePrivateDocumentsStorage({ root: directory })
  await assertPrivateStoragePath({ root: directory, storageKey: '.brand-assets-health' })
  return directory
}

export function validateBrandAsset({ slot, type, body }) {
  const normalizedType = String(type || '').split(';')[0].toLowerCase()
  const buffer = Buffer.isBuffer(body) ? body : Buffer.alloc(0)
  const signature = buffer.subarray(0, 8)
  const allowedType = slot === 'socialImage' ? ['image/png', 'image/jpeg'].includes(normalizedType) : Boolean(IMAGE_TYPES[normalizedType])
  const valid = allowedType && ((normalizedType === 'image/png' && signature.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
    (normalizedType === 'image/jpeg' && signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff) ||
    (normalizedType === 'image/webp' && buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP'))
  if (!buffer.length || !valid || !IMAGE_TYPES[normalizedType]) throw invalidBrandAsset('BRAND_ASSET_INVALID')
  return { type: normalizedType, extension: IMAGE_TYPES[normalizedType] }
}

function assetFilename(filename) {
  const value = String(filename || '')
  if (!value || path.basename(value) !== value || !/^[A-Za-z0-9._-]+$/.test(value)) throw invalidBrandAsset('BRAND_ASSET_NOT_FOUND')
  return value
}

export async function resolveBrandAssetTarget(filename, environment = process.env) {
  const key = assetFilename(filename)
  const directories = [resolveBrandAssetsDirectory(environment), resolveLegacyBrandAssetsDirectory(environment)].filter((directory, index, all) => directory && all.indexOf(directory) === index)
  for (const directory of directories) {
    const target = await assertPrivateStoragePath({ root: directory, storageKey: key })
    try {
      const information = await fs.stat(target)
      if (information.isFile()) return target
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
  return null
}

export async function diagnoseBrandAssetsStorage(environment = process.env) {
  try {
    await ensureBrandAssetsDirectory(environment)
    return { operational: true, canonical: true, legacyConfigured: Boolean(resolveLegacyBrandAssetsDirectory(environment)), legacyFallbackEnabled: true }
  } catch (error) {
    return { operational: false, canonical: false, legacyConfigured: Boolean(String(environment.BRAND_ASSETS_DIR || '').trim()), legacyFallbackEnabled: true, errorCode: error.code || 'BRAND_ASSETS_STORAGE_UNAVAILABLE' }
  }
}

const metadataOnlyPages = new Set(routes.metadataOnlyPages)

function normalizeSeoPages(pages) {
  return Object.fromEntries(Object.keys(routes.pages).flatMap((path) => {
    const page = pages?.[path]
    if (!page || typeof page !== 'object') return []
    const fields = {}
    const limits = metadataOnlyPages.has(path)
      ? { title: 180, description: 300 }
      : { title: 180, description: 300, h1: 180, subtitle: 300, body: 6000 }
    for (const [key, max] of Object.entries(limits)) {
      if (typeof page[key] === 'string') fields[key] = page[key].trim().slice(0, max)
    }
    if (!metadataOnlyPages.has(path) && Array.isArray(page.faq)) {
      fields.faq = page.faq.slice(0, 12).map((item) => ({
        question: text(item?.question, '', 200), answer: text(item?.answer, '', 1200),
      })).filter(({ question, answer }) => question && answer)
    }
    if (typeof page.indexable === 'boolean') fields.indexable = path !== '/cadastro-parceiro' && page.indexable
    return [[path, fields]]
  }))
}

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
    logoPrimary: publicPath(source.logoPrimary, DEFAULT_BRAND_CONFIG.logoPrimary), logoDark: publicPath(source.logoDark, DEFAULT_BRAND_CONFIG.logoDark), logoFooter: publicPath(source.logoFooter, DEFAULT_BRAND_CONFIG.logoFooter), heroDesktop: publicPath(source.heroDesktop, DEFAULT_BRAND_CONFIG.heroDesktop), heroMobile: publicPath(source.heroMobile, DEFAULT_BRAND_CONFIG.heroMobile), footerBanner: publicPath(source.footerBanner, DEFAULT_BRAND_CONFIG.footerBanner), favicon: publicPath(source.favicon, DEFAULT_BRAND_CONFIG.favicon), pwaIcon: publicPath(source.pwaIcon, DEFAULT_BRAND_CONFIG.pwaIcon), pwaIconMaskable: publicPath(source.pwaIconMaskable, DEFAULT_BRAND_CONFIG.pwaIconMaskable), socialImage: publicPath(source.socialImage, DEFAULT_BRAND_CONFIG.socialImage),
    colors: { primary: color(colors.primary, DEFAULT_BRAND_CONFIG.colors.primary), secondary: color(colors.secondary, DEFAULT_BRAND_CONFIG.colors.secondary), accent: color(colors.accent, DEFAULT_BRAND_CONFIG.colors.accent), background: color(colors.background, DEFAULT_BRAND_CONFIG.colors.background) },
    fontFamily: ['system', 'serif', 'sans'].includes(source.fontFamily) ? source.fontFamily : DEFAULT_BRAND_CONFIG.fontFamily,
    home: { title: text(home.title, DEFAULT_BRAND_CONFIG.home.title, 180), highlightText: text(home.highlightText, DEFAULT_BRAND_CONFIG.home.highlightText, 180), subtitle: text(home.subtitle, DEFAULT_BRAND_CONFIG.home.subtitle, 300), ctaLabel: text(home.ctaLabel, DEFAULT_BRAND_CONFIG.home.ctaLabel, 80), ctaPath, featuredServiceCodes: Array.isArray(home.featuredServiceCodes) ? home.featuredServiceCodes.filter((item) => typeof item === 'string' && /^[A-Z0-9_:-]{1,80}$/.test(item)).slice(0, 12) : [], visibleSections: { services: home.visibleSections?.services !== false, faq: home.visibleSections?.faq !== false, contact: home.visibleSections?.contact !== false } },
    contact: { companyName: text(contact.companyName, DEFAULT_BRAND_CONFIG.contact.companyName), whatsapp: text(contact.whatsapp, '', 30), email: text(contact.email, '', 180) },
    seo: { title: text(seo.title, DEFAULT_BRAND_CONFIG.seo.title, 180), description: text(seo.description, DEFAULT_BRAND_CONFIG.seo.description, 300), shareTitle: text(seo.shareTitle, text(seo.title, DEFAULT_BRAND_CONFIG.seo.shareTitle, 180), 180), shareDescription: text(seo.shareDescription, text(seo.description, DEFAULT_BRAND_CONFIG.seo.shareDescription, 300), 300), pages: normalizeSeoPages(seo.pages) },
    pwa: { name: text(pwa.name, DEFAULT_BRAND_CONFIG.pwa.name, 180), shortName: text(pwa.shortName, DEFAULT_BRAND_CONFIG.pwa.shortName, 60), themeColor: color(pwa.themeColor, DEFAULT_BRAND_CONFIG.pwa.themeColor), backgroundColor: color(pwa.backgroundColor, DEFAULT_BRAND_CONFIG.pwa.backgroundColor) },
  }
}

export async function readPublishedBrandConfig(pool = getDatabasePool()) {
  if (!pool) return normalizeBrandConfig(DEFAULT_BRAND_CONFIG)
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
  router.post('/api/admin/brand-config/assets', ...admin, requireCsrf, express.raw({ type: Object.keys(IMAGE_TYPES), limit: '5mb' }), async (request, response) => {
    const slot = ASSET_SLOTS[String(request.query.slot || '')]
    if (!slot) return response.status(400).json({ error: 'BRAND_ASSET_SLOT_INVALID' })
    let validated
    try { validated = validateBrandAsset({ slot: slot.field, type: request.headers['content-type'], body: request.body }) } catch (error) { return response.status(400).json({ error: error.code || 'BRAND_ASSET_INVALID' }) }
    const filename = `${randomUUID()}.${validated.extension}`
    const directory = await ensureBrandAssetsDirectory()
    const target = await assertPrivateStoragePath({ root: directory, storageKey: filename })
    await fs.writeFile(target, request.body, { flag: 'wx', mode: 0o640 })
    await writeAuditWithExecutor(getDatabasePool(), request.auth.user.id, 'BRAND_ASSET_UPLOADED', 'brand_asset', filename, { contentType: validated.type, size: request.body.length, slot: slot.field })
    response.status(201).json({ path: `/media/brand/${filename}`, slot: Object.entries(ASSET_SLOTS).find(([, value]) => value === slot)?.[0], contentType: validated.type })
  })
  router.get('/media/brand/:filename', serveBrandAsset)
  router.head('/media/brand/:filename', serveBrandAsset)
  router.get('/api/brand-assets/:filename', serveBrandAsset)
  router.head('/api/brand-assets/:filename', serveBrandAsset)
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
  try {
    await ensureBrandAssetsDirectory()
    const target = await resolveBrandAssetTarget(request.params.filename)
    if (!target) return response.status(404).end()
    response.set('Cache-Control', 'public, max-age=31536000, immutable')
    return response.sendFile(target, (error) => {
      if (error && !response.headersSent) response.status(error.statusCode === 404 ? 404 : 500).end()
    })
  } catch { return response.status(404).end() }
}

export { ASSET_SLOTS }
