import type { ReactNode } from 'react'
import { MobileScreen } from '../components/MobileScreen'
import { MobileHeader } from '../components/MobileHeader'

export function MobileQuoteScreen({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <MobileScreen className="m-quote-screen"><MobileHeader title="Novo orçamento" backHref="/servicos" /><section className="m-content"><div className="m-quote-progress"><span>ETAPA 1 DE 3</span><strong>Orçamento</strong><div aria-hidden="true"><i /><i /><i /></div></div><header className="m-hero"><span className="m-caption">ORÇAMENTO DE SERVIÇO</span><h1 className="m-title">{title}</h1><p className="m-caption m-on-blue">{description}</p></header><section className="m-quote-form-surface">{children}</section></section></MobileScreen>
}
