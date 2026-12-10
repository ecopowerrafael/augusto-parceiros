import { useEffect, useState, type ReactNode } from 'react'
import '../mobile.css'
import '../mobile-refinements.css'

export function useIsMobile() {
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 640px)').matches)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(max-width: 640px)')
    const update = () => setMobile(query.matches)
    update(); query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [])
  return mobile
}

export function MobileScreen({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`dm-native-mobile ${className}`.trim()}>{children}</div>
}
