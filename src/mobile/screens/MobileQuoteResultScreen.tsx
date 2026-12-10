import type { ReactNode } from 'react'
import { Download, Edit3, Eye, Share2 } from 'lucide-react'
import { MobileScreen } from '../components/MobileScreen'
import { MobileHeader } from '../components/MobileHeader'
import { MobileServiceHero } from '../components/MobileServiceHero'
import { MobileAccordion } from '../components/MobileAccordion'

export function MobileQuoteResultScreen({ serviceName, plate, budgetNumber, validity, amount, status, onContract, onEdit, onPreview, onDownload, onShare, details, children }: { serviceName: string; plate?: string; budgetNumber?: string; validity?: string; amount: ReactNode; status: ReactNode; onContract?: () => void; onEdit?: () => void; onPreview: () => void; onDownload: () => void; onShare: () => void; details: ReactNode; children?: ReactNode }) {
  return <MobileScreen className="m-result-screen"><MobileHeader title="Seu orçamento" backHref="/servicos" /><section className="m-content"><MobileServiceHero serviceName={serviceName} plate={plate} orderNumber={budgetNumber} validity={validity} status={status} amount={amount} />{onContract && <button className="m-primary-button" type="button" onClick={onContract}>Contratar serviço</button>}<MobileAccordion title="Detalhes do orçamento">{details}</MobileAccordion>{children}<div className="m-secondary-actions">{onEdit && <button className="m-secondary-button" type="button" onClick={onEdit}><Edit3 aria-hidden="true" size={16} />Editar respostas</button>}<button className="m-secondary-button" type="button" onClick={onPreview}><Eye aria-hidden="true" size={16} />Visualizar PDF</button><button className="m-secondary-button" type="button" onClick={onDownload}><Download aria-hidden="true" size={16} />Baixar PDF</button><button className="m-secondary-button" type="button" onClick={onShare}><Share2 aria-hidden="true" size={16} />Compartilhar</button></div></section></MobileScreen>
}
