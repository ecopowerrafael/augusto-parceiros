import { useBrand } from '../brand/BrandProvider'

type BrandLogoProps = {
  className?: string
  variant?: 'primary' | 'dark' | 'footer'
}

export function BrandLogo({ className = '', variant = 'primary' }: BrandLogoProps) {
  const { brand } = useBrand()
  const src = variant === 'dark' ? brand.logoDark : variant === 'footer' ? brand.logoFooter : brand.logoPrimary
  if (!src) return <span className={`brand-logo brand-logo-fallback${className ? ` ${className}` : ''}`} aria-label={brand.siteName}>{brand.shortName || brand.siteName}</span>
  return <img className={`brand-logo${className ? ` ${className}` : ''}`} src={src} alt={brand.siteName} />
}
