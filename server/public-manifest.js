import path from 'node:path'
import { imageSizeFromFile } from 'image-size/fromFile'
import { DEFAULT_BRAND_CONFIG, resolveBrandAssetTarget } from './brand-config.js'

const mimeTypes = new Map([['png', 'image/png'], ['jpg', 'image/jpeg'], ['webp', 'image/webp']])

export async function inspectPublicBrandImage(src, dist) {
  if (!src) return null
  const filename = /^\/media\/brand\/([A-Za-z0-9._-]+)$/.exec(src)?.[1]
  try {
    const target = filename ? await resolveBrandAssetTarget(filename) : path.resolve(dist, src.slice(1))
    if (!target || (!filename && !target.startsWith(dist + path.sep))) return null
    const { width, height, type } = await imageSizeFromFile(target)
    if (!mimeTypes.has(type) || !width || !height) return null
    return { src, width, height, type: mimeTypes.get(type) }
  } catch {
    // An unavailable image cannot prevent a manifest or HTML response.
    return null
  }
}

async function readIcon(src, purpose, dist) {
  const image = await inspectPublicBrandImage(src, dist)
  return image && { src, sizes: `${image.width}x${image.height}`, type: image.type, purpose }
}

export async function buildPublicManifest(brand, version, dist) {
  const primaryIcon = brand.pwaIcon || DEFAULT_BRAND_CONFIG.pwaIcon
  const icons = primaryIcon === DEFAULT_BRAND_CONFIG.pwaIcon
    ? [
        { src: primaryIcon, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      ]
    : [await readIcon(primaryIcon, 'any', dist)].filter(Boolean)
  const maskable = await readIcon(brand.pwaIconMaskable, 'maskable', dist)
  if (maskable) icons.push(maskable)
  return {
    version,
    name: brand.pwa.name,
    short_name: brand.pwa.shortName,
    description: brand.description,
    // Browsers previously derived the installed app identity from start_url.
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: brand.pwa.backgroundColor,
    theme_color: brand.pwa.themeColor,
    lang: 'pt-BR',
    icons,
  }
}
