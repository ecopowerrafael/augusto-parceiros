import type { ReactNode } from 'react'
import { MobileScreen } from '../components/MobileScreen'
import { MobileHeader } from '../components/MobileHeader'
import { MobileCard } from '../components/MobileCard'

export function MobileQuoteScreen({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <MobileScreen className="m-quote-screen"><MobileHeader title="Novo orçamento" backHref="/servicos" /><section className="m-content"><header className="m-hero"><span className="m-caption">ORÇAMENTO DE SERVIÇO</span><h1 className="m-title">{title}</h1><p className="m-caption m-on-blue">{description}</p></header><MobileCard className="m-quote-form-card">{children}</MobileCard></section></MobileScreen>
}
