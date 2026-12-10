import { useState } from 'react'
import { MobileScreen } from '../components/MobileScreen'
import { MobileHeader } from '../components/MobileHeader'
import { OperationalDocumentsClientPanel, ClientOrderAddressPanel } from '../../orders/OperationalDocumentsClientPanel'

export function MobileDocumentsScreen({ orderId, partnerMode = false }: { orderId: string; partnerMode?: boolean }) {
  const [addressOpen, setAddressOpen] = useState(false)
  return <MobileScreen className="m-documents-screen"><MobileHeader title="Regularização" backHref={partnerMode ? '/parceiro' : '/cliente/regularizacoes'} /><section className="m-content"><OperationalDocumentsClientPanel orderId={orderId} partnerMode={partnerMode} presentation="mobile" onRequestAddress={() => setAddressOpen(true)} onDataRefresh={() => undefined} />{addressOpen && <ClientOrderAddressPanel orderId={orderId} onSaved={() => setAddressOpen(false)} />}</section><nav className="m-mobile-nav" aria-label="Navegação principal"><a href={partnerMode ? '/parceiro' : '/cliente'}>Início</a><a className="is-active" href={partnerMode ? '/parceiro/servicos-contratados' : '/cliente/regularizacoes'}>Serviços</a><a href={partnerMode ? '/parceiro/carteira' : '/cliente/conta'}>Conta</a></nav></MobileScreen>
}
