import type { ReactNode } from 'react'
import { MobileCard } from './MobileCard'

export function MobileServiceHero({ serviceName, plate, orderNumber, status, amount, validity, children }: { serviceName: string; plate?: string; orderNumber?: string; status?: ReactNode; amount?: ReactNode; validity?: string; children?: ReactNode }) {
  return <section className="m-hero"><div className="m-caption">{orderNumber || 'REGULARIZAÇÃO VEICULAR'}</div><h1 className="m-title">{serviceName}</h1>{plate && <div className="m-vehicle-pill">Placa {plate}</div>}{validity && <p className="m-caption">Válido até {validity}</p>}{status && <div className="m-hero-status">{status}</div>}{amount !== undefined && <MobileCard className="m-hero-price"><span>Valor total</span><strong className="m-money">{amount}</strong></MobileCard>}{children}</section>
}
