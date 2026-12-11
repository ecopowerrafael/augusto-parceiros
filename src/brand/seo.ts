import editorial from '../../shared/seo-editorial-despachante.json'
import routes from '../../shared/seo-routes.json'
import type { BrandConfig } from './BrandProvider'

export type SeoPage = {
  title?: string
  description?: string
  h1?: string
  subtitle?: string
  body?: string
  faq?: Array<{ question: string; answer: string }>
  indexable?: boolean
  source?: string
}

export const seoRoutes = routes.pages
export const guidanceRoutes = Object.keys(seoRoutes).filter((path) => path.startsWith('/guia/'))
export const landingRoutes = routes.landingPages
export const despachanteOnlyRoutes = new Set(routes.despachanteOnlyPages)
export const allowsEditorial = (path: string) => !routes.metadataOnlyPages.includes(path)
const editorialPages: Readonly<Record<string, SeoPage>> = editorial

export function seoInstallation() {
  return (window as Window & {
    __DOC_MOTOR_CONFIG__?: { seo?: { preset: 'default' | 'despachante'; publicBaseUrl: string }; notFound?: boolean; allowIndexing?: boolean }
  }).__DOC_MOTOR_CONFIG__
}

export function isDespachanteSeo() {
  return seoInstallation()?.seo?.preset === 'despachante'
}

export function seoPage(brand: BrandConfig, path = window.location.pathname.replace(/\/+$/, '') || '/'): SeoPage {
  const overrides = Object.entries(brand.seo.pages?.[path] || {}).filter(([key, value]) => value !== '' || key === 'body')
  return { ...(isDespachanteSeo() ? editorialPages[path] : undefined), ...Object.fromEntries(overrides) }
}
