import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { SeoPage } from './seo'

export type BrandConfig = {
  siteName: string; shortName: string; slogan: string; description: string; logoPrimary: string; logoDark: string; logoFooter: string; heroDesktop: string; heroMobile: string; footerBanner: string; favicon: string; pwaIcon: string; pwaIconMaskable: string; socialImage: string;
  colors: { primary: string; secondary: string; accent: string; background: string }; fontFamily: 'system' | 'serif' | 'sans';
  home: { title: string; highlightText: string; subtitle: string; ctaLabel: string; ctaPath: string; featuredServiceCodes: string[]; visibleSections: { services: boolean; faq: boolean; contact: boolean } };
  contact: { companyName: string; whatsapp: string; email: string }; seo: { title: string; description: string; shareTitle?: string; shareDescription?: string; pages?: Record<string, SeoPage> }; pwa: { name: string; shortName: string; themeColor: string; backgroundColor: string };
}

export const DEFAULT_BRAND: BrandConfig = {
  siteName: 'Doc Motor', shortName: 'Doc Motor', slogan: 'Documentação Veicular', description: 'Análise e orientação para regularização veicular.', logoPrimary: '/assets/brand/doc-motor-logo-retangular.png', logoDark: '/assets/brand/doc-motor-logo-retangular.png', logoFooter: '/assets/brand/doc-motor-logo-retangular.png', heroDesktop: '', heroMobile: '', footerBanner: '', favicon: '/icons/favicon-32x32.png', pwaIcon: '/icons/icon-192x192.png', pwaIconMaskable: '', socialImage: '', colors: { primary: '#1942E8', secondary: '#102A72', accent: '#7AA7FF', background: '#F4F4F1' }, fontFamily: 'system', home: { title: 'Regularize seu veículo com segurança.', highlightText: '', subtitle: 'Consulte valores, contrate online e acompanhe sua regularização.', ctaLabel: 'Conheça nossos serviços', ctaPath: '/servicos', featuredServiceCodes: [], visibleSections: { services: true, faq: true, contact: true } }, contact: { companyName: 'Doc Motor', whatsapp: '', email: '' }, seo: { title: 'Doc Motor — Documentação Veicular', description: 'Análise e orientação para regularização veicular.' }, pwa: { name: 'Doc Motor — Documentação Veicular', shortName: 'Doc Motor', themeColor: '#1942E8', backgroundColor: '#F4F4F1' },
}

type BrandContextValue = { brand: BrandConfig; loading: boolean; refresh: () => Promise<void> }
const BrandContext = createContext<BrandContextValue>({ brand: DEFAULT_BRAND, loading: false, refresh: async () => undefined })

function applyBrandTokens(brand: BrandConfig) {
  const root = document.documentElement
  root.style.setProperty('--dm-primary', brand.colors.primary)
  root.style.setProperty('--dm-secondary', brand.colors.secondary)
  root.style.setProperty('--dm-blue', brand.colors.primary)
  root.style.setProperty('--dm-royal-blue', brand.colors.primary)
  root.style.setProperty('--dm-deep-navy', brand.colors.secondary)
  root.style.setProperty('--dm-accent', brand.colors.accent)
  root.style.setProperty('--dm-background', brand.colors.background)
  root.style.setProperty('--dm-font-family', brand.fontFamily === 'serif' ? 'Georgia, serif' : brand.fontFamily === 'sans' ? 'Arial, sans-serif' : 'Inter, system-ui, sans-serif')
  document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]').forEach((link) => { link.href = brand.favicon })
}

export function BrandProvider({ initialBrand, children }: { initialBrand?: BrandConfig; children: ReactNode }) {
  const embeddedBrand = typeof window !== 'undefined' ? (window as Window & { __DOC_MOTOR_CONFIG__?: { brand?: BrandConfig } }).__DOC_MOTOR_CONFIG__?.brand : undefined
  const [brand, setBrand] = useState<BrandConfig>(initialBrand || embeddedBrand || DEFAULT_BRAND)
  const [loading, setLoading] = useState(!initialBrand && !embeddedBrand)
  const refresh = async () => {
    setLoading(true)
    try { const response = await fetch('/api/runtime-config', { credentials: 'same-origin', cache: 'no-store' }); if (response.ok) { const payload = await response.json() as { brand?: BrandConfig }; if (payload.brand) setBrand(payload.brand) } } catch { /* defaults are a safe offline fallback */ } finally { setLoading(false) }
  }
  useEffect(() => { void refresh() }, [])
  useEffect(() => { applyBrandTokens(brand) }, [brand])
  const value = useMemo(() => ({ brand, loading, refresh }), [brand, loading])
  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>
}

export function useBrand() { return useContext(BrandContext) }
