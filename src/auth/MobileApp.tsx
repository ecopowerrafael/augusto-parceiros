import { useEffect, useState, type ReactNode } from 'react'
import { Activity, BriefcaseBusiness, CarFront, ClipboardList, FileCheck2, FileText, Home, LogOut, Menu, MoreHorizontal, Search, Settings2, SlidersHorizontal, UserRound, WalletCards, Wrench, X } from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'

export type MobileRole = 'ADMINISTRATOR' | 'PARTNER' | 'CLIENT'
export type MobileUser = { name: string; role: string }

type NavItem = { href?: string; label: string; icon: typeof Home; disabled?: boolean }

const profileLabel = (role: MobileRole) => role === 'ADMINISTRATOR' ? 'Admin' : role === 'PARTNER' ? 'Parceiro' : 'Cliente'

function roleItems(role: MobileRole): NavItem[] {
  if (role === 'ADMINISTRATOR') return [
    { href: '/admin', label: 'Início', icon: Home }, { href: '/admin/servicos-solicitados', label: 'Pedidos', icon: ClipboardList },
    { href: '/admin/orcamentos', label: 'Orçamentos', icon: FileText }, { href: '/admin/parceiros', label: 'Parceiros', icon: BriefcaseBusiness },
    { href: '/admin/clientes', label: 'Clientes', icon: UserRound }, { href: '/admin/documentos-operacionais', label: 'Documentos operacionais', icon: FileCheck2 },
    { href: '/admin/saques', label: 'Saques', icon: WalletCards }, { href: '/admin/servicos-e-precos', label: 'Serviços e preços', icon: Settings2 },
    { href: '/admin/servicos/regularizacao-motor', label: 'Cadastro de motor', icon: CarFront }, { href: '/admin/servicos/suspensao', label: 'Regularizar suspensão', icon: Wrench },
    { href: '/admin/servicos/outras-modificacoes', label: 'Outras modificações', icon: Settings2 }, { href: '/admin/minha-conta', label: 'Minha conta', icon: UserRound },
  ]
  if (role === 'PARTNER') return [
    { href: '/parceiro', label: 'Início', icon: Home }, { href: '/parceiro/orcamentos', label: 'Orçamentos', icon: ClipboardList },
    { href: '/parceiro/carteira', label: 'Carteira e saques', icon: WalletCards }, { label: 'Meus serviços', icon: BriefcaseBusiness, disabled: true },
    { href: '/parceiro/servicos/regularizacao-motor', label: 'Cadastro de motor', icon: CarFront }, { href: '/parceiro/servicos/suspensao', label: 'Regularizar suspensão', icon: Wrench },
    { href: '/parceiro/servicos/outras-modificacoes', label: 'Outras modificações', icon: Settings2 }, { href: '/parceiro/servicos/emissor-crlv', label: 'Emissor de CRLV', icon: FileText },
    { href: '/parceiro/servicos/consultas', label: 'Consultas', icon: Search }, { href: '/parceiro/minha-conta', label: 'Minha conta', icon: UserRound },
  ]
  return [
    { href: '/cliente', label: 'Início', icon: Home }, { href: '/cliente/orcamentos', label: 'Pedidos', icon: ClipboardList },
    { href: '/servicos', label: 'Serviços', icon: BriefcaseBusiness }, { href: '/cliente/minha-conta', label: 'Minha conta', icon: UserRound },
    { href: '/cliente/regularizacoes', label: 'Minhas regularizações', icon: Activity, disabled: true }, { href: '/cliente/pagamentos', label: 'Pagamentos', icon: WalletCards, disabled: true },
    { href: '/cliente/suporte', label: 'Suporte', icon: Search, disabled: true },
  ]
}

export function MobileAppHeader({ user, open, onToggle }: { user: MobileUser; open: boolean; onToggle: () => void }) {
  const filterPage = ['/cliente/orcamentos', '/parceiro/orcamentos', '/admin/orcamentos', '/admin/servicos-solicitados'].includes(window.location.pathname)
  return <header className="mobile-app-header"><a href="/" aria-label="Doc Motor, início"><BrandLogo /></a><span className="mobile-app-profile">{profileLabel(user.role as MobileRole)}</span>{filterPage && <ResponsiveFilterToggle />}<button className="mobile-app-menu-button" type="button" aria-expanded={open} aria-controls="mobile-app-drawer" aria-label={open ? 'Fechar menu' : 'Abrir menu'} onClick={onToggle}>{open ? <X size={21} /> : <Menu size={21} />}</button></header>
}

export function ResponsiveFilterToggle() {
  const [open, setOpen] = useState(false)
  const toggle = () => {
    const form = document.querySelector('form.premium-filter-bar, form.builder-inline')
    if (!form) return
    const nextOpen = !open
    form.classList.add('mobile-filter-form')
    form.id = 'mobile-filter-panel'
    form.classList.toggle('is-filter-open', nextOpen)
    setOpen(nextOpen)
  }
  return <button className="mobile-filter-toggle" type="button" aria-expanded={open} aria-controls="mobile-filter-panel" onClick={toggle}><SlidersHorizontal size={17} /> Filtros</button>
}

export function MobileNavigationDrawer({ role, open, onClose, onLogout }: { role: MobileRole; open: boolean; onClose: () => void; onLogout: () => void }) {
  useEffect(() => { if (!open) return; const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }; document.addEventListener('keydown', onKey); const previous = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previous } }, [open, onClose])
  if (!open) return null
  return <div className="mobile-app-drawer-layer" role="presentation" onClick={onClose}><aside className="mobile-app-drawer" id="mobile-app-drawer" role="dialog" aria-modal="true" aria-label="Menu principal" onClick={(event) => event.stopPropagation()}><div className="mobile-app-drawer-heading"><BrandLogo /><button type="button" aria-label="Fechar menu" onClick={onClose}><X size={20} /></button></div><nav className="mobile-app-drawer-nav">{roleItems(role).map(({ href, label, icon: Icon, disabled }) => disabled ? <span className="mobile-app-drawer-item is-disabled" key={label}><Icon size={18} /><span>{label}<small>Em breve</small></span></span> : <a className={`mobile-app-drawer-item${window.location.pathname === href ? ' is-active' : ''}`} href={href} key={label} onClick={onClose}><Icon size={18} /><span>{label}</span></a>)}</nav><button className="mobile-app-logout" type="button" onClick={onLogout}><LogOut size={17} /> Sair</button></aside></div>
}

export function MobileBottomNavigation({ role, onMore }: { role: MobileRole; onMore: () => void }) {
  const items = role === 'ADMINISTRATOR' ? roleItems(role).slice(0, 3) : roleItems(role).slice(0, 4)
  return <nav className="mobile-app-bottom-nav" aria-label="Navegação inferior">{items.map(({ href, label, icon: Icon }) => <a className={window.location.pathname === href ? 'is-active' : ''} href={href} key={label}><Icon size={19} /><span>{label}</span></a>)}{role === 'ADMINISTRATOR' && <button type="button" onClick={onMore}><MoreHorizontal size={19} /><span>Mais</span></button>}</nav>
}

export function DashboardShortcutGrid({ children }: { children: ReactNode }) { return <div className="mobile-shortcut-grid">{children}</div> }

export function DashboardShortcutCard({ href, label, icon: Icon, disabled = false }: { href?: string; label: string; icon: typeof Home; disabled?: boolean }) {
  const content = <><Icon size={21} /><span>{label}</span>{disabled && <small>Em breve</small>}</>
  return disabled || !href ? <span className="mobile-shortcut-card is-disabled">{content}</span> : <a className="mobile-shortcut-card" href={href}>{content}</a>
}

export function DashboardMetricCard({ label, value }: { label: string; value: string | number }) { return <div className="mobile-metric-card"><span>{label}</span><strong>{value}</strong></div> }

export function DashboardEmptyState({ title, text, href, label }: { title: string; text: string; href?: string; label?: string }) { return <div className="mobile-empty-state"><FileText size={24} /><strong>{title}</strong><p>{text}</p>{href && label && <a href={href}>{label}</a>}</div> }
