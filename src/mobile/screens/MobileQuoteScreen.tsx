import type { ReactNode } from 'react'
import { MobileScreen } from '../components/MobileScreen'
import { MobileHeader } from '../components/MobileHeader'

export function MobileQuoteScreen({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  const compactTitle = /motor/i.test(title) ? 'Cadastro de motor' : /suspens/i.test(title) ? 'Regularizar suspensão' : /modifica/i.test(title) ? 'Modificações veiculares' : title
  return <MobileScreen className="m-quote-screen"><MobileHeader title="Novo orçamento" backHref="/servicos" /><section className="m-content"><div className="m-quote-progress"><span>ETAPA 1 DE 3</span><strong>Orçamento</strong><div aria-hidden="true"><i /><i /><i /></div></div><div className="m-quote-compact-title"><strong>{compactTitle}</strong><small>{description}</small></div><section className="m-quote-form-surface">{children}</section></section></MobileScreen>
}
