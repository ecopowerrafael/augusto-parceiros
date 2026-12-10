import type { ReactNode } from 'react'
import { MobileScreen } from '../components/MobileScreen'
import { MobileHeader } from '../components/MobileHeader'
import { MobileServiceHero } from '../components/MobileServiceHero'
import { MobileCard } from '../components/MobileCard'
import { MobileAccordion } from '../components/MobileAccordion'

export function MobileQuoteResultScreen({ serviceName, plate, budgetNumber, validity, amount, status, onContract, onEdit, onPreview, onDownload, onShare, details, children }: { serviceName: string; plate?: string; budgetNumber?: string; validity?: string; amount: ReactNode; status: ReactNode; onContract?: () => void; onEdit?: () => void; onPreview: () => void; onDownload: () => void; onShare: () => void; details: ReactNode; children?: ReactNode }) {
  return <MobileScreen className="m-result-screen"><MobileHeader title="Seu orçamento" backHref="/servicos" /><section className="m-content"><MobileServiceHero serviceName={serviceName} plate={plate} orderNumber={budgetNumber} validity={validity} status={status} amount={amount} /><MobileCard className="m-status-card"><span className="m-section-title">Situação da regularização</span><div>{status}</div></MobileCard>{onContract && <button className="m-primary-button" type="button" onClick={onContract}>Contratar serviço</button>}<MobileAccordion title="Detalhes do orçamento" open>{details}</MobileAccordion>{children}<div className="m-secondary-actions"><button className="m-secondary-button" type="button" onClick={onEdit}>Editar respostas</button><button className="m-secondary-button" type="button" onClick={onPreview}>Visualizar PDF</button><button className="m-secondary-button" type="button" onClick={onDownload}>Baixar PDF</button><button className="m-secondary-button" type="button" onClick={onShare}>Compartilhar</button></div></section></MobileScreen>
}
