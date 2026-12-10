import type { ReactNode } from 'react'
import { MobileCard } from './MobileCard'

export function MobilePriceCard({ amount, label = 'Valor total', children }: { amount: ReactNode; label?: string; children?: ReactNode }) {
  return <MobileCard className="m-price-card"><span className="m-caption">{label}</span><strong className="m-money">{amount}</strong>{children}</MobileCard>
}
