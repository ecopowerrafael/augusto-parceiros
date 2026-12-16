import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Activity, BriefcaseBusiness, CarFront, ClipboardList, FileCheck2, FileText, Home, Image, Link2, LogOut, Menu, MoreHorizontal, Search, Settings2, SlidersHorizontal, UserRound, Users, WalletCards, Wrench, X, type LucideIcon } from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { NotificationBell } from '../notifications/NotificationCenter'
import { isDespachanteSeo } from '../brand/seo'
import { useBrand } from '../brand/BrandProvider'

export type MobileRole = 'ADMINISTRATOR' | 'PARTNER' | 'CLIENT' | 'REPRESENTATIVE'
export type MobileUser = { name: string; role: string }

export type SharedNavItem = { href?: string; label: string; icon: LucideIcon; disabled?: boolean; action?: 'open-drawer' }

const profileLabel = (role: MobileRole) => role === 'ADMINISTRATOR' ? 'Admin' : role === 'PARTNER' ? 'Parceiro' : role === 'REPRESENTATIVE' ? 'Representante' : 'Cliente'

const navigationByRole: Record<MobileRole, SharedNavItem[]> = {
  ADMINISTRATOR: [
    { href: '/admin', label: 'Início', icon: Home }, { href: '/admin/servicos-solicitados', label: 'Pedidos', icon: ClipboardList },
    { href: '/admin/orcamentos', label: 'Orçamentos', icon: FileText }, { href: '/admin/usuarios', label: 'Gestão de usuários', icon: Users }, { href: '/admin/parceiros', label: 'Parceiros', icon: BriefcaseBusiness },
    { href: '/admin/clientes', label: 'Clientes', icon: UserRound }, { href: '/admin/documentos-operacionais', label: 'Documentos operacionais', icon: FileCheck2 }, { href: '/admin/central-operacional', label: 'Central operacional', icon: ClipboardList }, { href: '/admin/modelos-documentos', label: 'Modelos de documentos', icon: FileText },
    { href: '/admin/saques', label: 'Saques', icon: WalletCards }, { href: '/admin/servicos-e-precos', label: 'Serviços e preços', icon: Settings2 },
    { href: '/admin/servicos/regularizacao-motor', label: 'Cadastro de motor', icon: CarFront }, { href: '/admin/servicos/suspensao', label: 'Regularizar suspensão', icon: Wrench },
    { href: '/admin/servicos/outras-modificacoes', label: 'Outras modificações', icon: Settings2 }, { href: '/admin/servicos/transferencia', label: 'Transferência de veículo', icon: CarFront }, { href: '/admin/catalogo-modificacoes', label: 'Catálogo de modificações', icon: Settings2 },
    { href: '/admin/comissoes', label: 'Comissões', icon: WalletCards }, { href: '/admin/representantes', label: 'Representantes comerciais', icon: BriefcaseBusiness }, { href: '/admin/chaves-api', label: 'Integrações e APIs', icon: Settings2 },
    { href: '/admin/configuracoes', label: 'Configurações gerais', icon: Settings2 }, { href: '/admin/personalizacao', label: 'Personalização do site', icon: Settings2 }, { href: '/admin/documentos-legais', label: 'Documentos legais', icon: FileCheck2 },
    { href: '/admin/servicos/emissor-crlv', label: 'Emissor de CRLV', icon: FileText }, { href: '/admin/consultas', label: 'Consultas', icon: Search },
    { href: '/admin/minha-conta', label: 'Minha conta', icon: UserRound }, { href: '/admin/notificacoes', label: 'Notificações', icon: Activity }, { href: '/admin/midias-divulgacao', label: 'Mídias de divulgação', icon: Image },
  ],
  PARTNER: [
    { href: '/parceiro', label: 'Início', icon: Home }, { href: '/parceiro/servicos/regularizacao-motor', label: 'Cadastro de motor', icon: CarFront },
    { href: '/parceiro/servicos/suspensao', label: 'Regularizar suspensão', icon: Wrench }, { href: '/parceiro/servicos/outras-modificacoes', label: 'Outras modificações', icon: Settings2 }, { href: '/parceiro/servicos/transferencia', label: 'Transferência de veículo', icon: CarFront },
    { href: '/parceiro/orcamentos', label: 'Orçamentos', icon: ClipboardList }, { href: '/parceiro/servicos-contratados', label: 'Meus serviços', icon: ClipboardList }, { href: '/parceiro/carteira', label: 'Carteira e saques', icon: WalletCards }, { href: '/parceiro/indicacoes', label: 'Meu link e indicações', icon: BriefcaseBusiness }, { href: '/parceiro/divulgacao', label: 'Divulgar', icon: Link2 }, { href: '/parceiro/midias-divulgacao', label: 'Mídias de divulgação', icon: Image }, { href: '/parceiro/colaboradores', label: 'Colaboradores', icon: BriefcaseBusiness },
    { href: '/parceiro/servicos/emissor-crlv', label: 'Emissor de CRLV', icon: FileText },
    { href: '/parceiro/consultas', label: 'Consultas', icon: Search }, { href: '/parceiro/minha-conta', label: 'Minha conta', icon: UserRound },
  ],
  REPRESENTATIVE: [
    { href: '/representante', label: 'Início', icon: Home }, { href: '/representante/parceiros', label: 'Parceiros', icon: BriefcaseBusiness }, { href: '/representante/divulgacao', label: 'Divulgar', icon: Link2 },
    { href: '/representante/carteira', label: 'Carteira', icon: WalletCards }, { href: '/representante/minha-conta', label: 'Minha conta', icon: UserRound },
  ],
  CLIENT: [
    { href: '/cliente', label: 'Início', icon: Home }, { href: '/cliente/orcamentos', label: 'Orçamentos', icon: ClipboardList },
    { href: '/servicos', label: 'Serviços', icon: BriefcaseBusiness }, { href: '/cliente/consultas', label: 'Consultas', icon: Search }, { href: '/cliente/minha-conta', label: 'Minha conta', icon: UserRound },
    { href: '/cliente/regularizacoes', label: 'Minhas regularizações', icon: Activity }, { href: '/cliente/pagamentos', label: 'Pagamentos', icon: WalletCards },
    { href: '/cliente/suporte', label: 'Suporte', icon: Search },
  ],
}

export const roleNavigation = (role: MobileRole) => role === 'ADMINISTRATOR'
  ? [...navigationByRole[role], ...(isDespachanteSeo() ? [{ href: '/admin/conteudo-seo', label: 'Conteúdo e SEO', icon: FileText }] : []), { href: '/admin/dados-procurador', label: 'Dados do procurador', icon: FileText }]
  : navigationByRole[role]
export type NavigationGroup = { label: string; items: SharedNavItem[] }
const ADMIN_GROUPS: Array<[string, string[]]> = [
  ['Início', ['Início']],
  ['Pedidos', ['Pedidos']],
  ['Orçamentos', ['Orçamentos']],
  ['Parceiros', ['Parceiros', 'Representantes comerciais']],
  ['Clientes', ['Clientes', 'Gestão de usuários']],
  ['Comunicação', ['Notificações', 'Mídias de divulgação', 'Conteúdo e SEO']],
  ['Documentos', ['Documentos operacionais', 'Modelos de documentos', 'Dados do procurador']],
  ['Configuração de serviços', ['Serviços e preços', 'Catálogo de modificações', 'Consultas']],
  ['Financeiro', ['Saques', 'Comissões']],
    ['Configurações gerais', ['Configurações gerais', 'Personalização do site', 'Integrações e APIs', 'Documentos legais', 'Central operacional', 'Minha conta']],
  ['Ferramentas', ['Cadastro de motor', 'Regularizar suspensão', 'Outras modificações', 'Transferência de veículo', 'Emissor de CRLV']],
]
export const adminNavigationGroups = (): NavigationGroup[] => { const items = roleNavigation('ADMINISTRATOR'); return ADMIN_GROUPS.map(([label, labels]) => ({ label, items: items.filter((item) => labels.includes(item.label)) })).filter((group) => group.items.length > 0) }
export const bottomNavigation = (role: MobileRole): SharedNavItem[] => role === 'ADMINISTRATOR'
  ? [{ href: '/admin', label: 'Início', icon: Home }, { href: '/admin/servicos-solicitados', label: 'Pedidos', icon: ClipboardList }, { href: '/admin/documentos-operacionais', label: 'Documentos', icon: FileCheck2 }, { label: 'Mais', icon: MoreHorizontal, action: 'open-drawer' }]
  : role === 'PARTNER'
    ? [{ href: '/parceiro', label: 'Início', icon: Home }, { href: '/parceiro/orcamentos', label: 'Orçamentos', icon: ClipboardList }, { href: '/parceiro/carteira', label: 'Carteira', icon: WalletCards }, { label: 'Serviços', icon: BriefcaseBusiness, action: 'open-drawer' }]
    : role === 'REPRESENTATIVE'
      ? [{ href: '/representante', label: 'Início', icon: Home }, { href: '/representante/parceiros', label: 'Parceiros', icon: BriefcaseBusiness }, { href: '/representante/carteira', label: 'Carteira', icon: WalletCards }, { href: '/representante/minha-conta', label: 'Conta', icon: UserRound }]
    : [{ href: '/cliente', label: 'Início', icon: Home }, { href: '/cliente/orcamentos', label: 'Orçamentos', icon: ClipboardList }, { href: '/servicos', label: 'Serviços', icon: BriefcaseBusiness }, { href: '/cliente/minha-conta', label: 'Conta', icon: UserRound }]

export function MobileAppHeader({ user, open, onToggle }: { user: MobileUser; open: boolean; onToggle: () => void }) {
  const { brand } = useBrand()
  const filterPage = ['/cliente/orcamentos', '/parceiro/orcamentos', '/admin/orcamentos', '/admin/servicos-solicitados'].includes(window.location.pathname)
  return <header className="mobile-app-header"><a href="/" aria-label={`${brand.siteName}, início`}><BrandLogo variant="dark" /></a><span className="mobile-app-profile">{profileLabel(user.role as MobileRole)}</span><NotificationBell />{filterPage && <ResponsiveFilterToggle />}<button className="mobile-app-menu-button" type="button" aria-expanded={open} aria-controls="mobile-app-drawer" aria-label={open ? 'Fechar menu' : 'Abrir menu'} onClick={onToggle}>{open ? <X size={21} /> : <Menu size={21} />}</button></header>
}

export function ResponsiveFilterToggle() {
  const [open, setOpen] = useState(false)
  return <button className="mobile-filter-toggle" type="button" aria-expanded={open} aria-controls="mobile-filter-panel" onClick={() => setOpen((value) => !value)}><SlidersHorizontal size={17} /> Filtros</button>
}

export function MobileNavigationDrawer({ role, open, onClose, onLogout }: { role: MobileRole; open: boolean; onClose: () => void; onLogout: () => void }) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeButtonRef.current?.focus()
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previous; previousFocusRef.current?.focus() }
  }, [open, onClose])
  if (!open) return null
  const groups = role === 'ADMINISTRATOR' ? adminNavigationGroups() : [{ label: '', items: roleNavigation(role) }]
  return <div className="mobile-app-drawer-layer" role="presentation" onClick={onClose}><aside className="mobile-app-drawer" id="mobile-app-drawer" role="dialog" aria-modal="true" aria-label="Menu principal" onClick={(event) => event.stopPropagation()}><div className="mobile-app-drawer-heading"><BrandLogo variant="dark" /><button ref={closeButtonRef} type="button" aria-label="Fechar menu" onClick={onClose}><X size={20} /></button></div><nav className="mobile-app-drawer-nav">{groups.map((group) => <div className="mobile-app-nav-group" key={group.label || 'navigation'}>{group.label && <strong>{group.label}</strong>}{group.items.map(({ href, label, icon: Icon, disabled }) => disabled ? <span className="mobile-app-drawer-item is-disabled" key={label}><Icon size={18} /><span>{label}<small>Em breve</small></span></span> : <a className={`mobile-app-drawer-item${window.location.pathname === href ? ' is-active' : ''}`} href={href} key={label} onClick={onClose}><Icon size={18} /><span>{label}</span></a>)}</div>)}</nav><button className="mobile-app-logout" type="button" onClick={onLogout}><LogOut size={17} /> Sair</button></aside></div>
}

export function MobileBottomNavigation({ role, onMore }: { role: MobileRole; onMore: () => void }) {
  const clientServiceRoute = role === 'CLIENT' && (window.location.pathname.startsWith('/cliente/pedido/') || window.location.pathname === '/cliente/regularizacoes')
  return <nav className="mobile-app-bottom-nav" aria-label="Navegação inferior">{bottomNavigation(role).map(({ href, label, icon: Icon, action }) => action === 'open-drawer' ? <button type="button" onClick={onMore} key={label}><Icon size={19} /><span>{label}</span></button> : <a className={href === '/servicos' && clientServiceRoute || window.location.pathname === href ? 'is-active' : ''} href={href} key={label}><Icon size={19} /><span>{label}</span></a>)}</nav>
}

export function DashboardShortcutGrid({ children }: { children: ReactNode }) {
  const partnerDashboard = window.location.pathname === '/parceiro' && Array.isArray(children) && children.length === 3
  return <div className="mobile-shortcut-grid">{children}{partnerDashboard && <DashboardShortcutCard href="/parceiro/divulgacao" label="Divulgar" icon={Link2} />}</div>
}

export function DashboardShortcutCard({ href, label, icon: Icon, disabled = false }: { href?: string; label: string; icon: LucideIcon; disabled?: boolean }) {
  const fallbackHrefs: Record<string, string> = { 'Meus serviços': '/parceiro/servicos-contratados', 'Minhas regularizações': '/cliente/regularizacoes', Pagamentos: '/cliente/pagamentos', Suporte: '/cliente/suporte' }
  const effectiveHref = href || fallbackHrefs[label]
  const effectiveDisabled = disabled && !effectiveHref
  const content = <><Icon size={21} /><span>{label}</span>{effectiveDisabled && <small>Em breve</small>}</>
  return effectiveDisabled || !effectiveHref ? <span className="mobile-shortcut-card is-disabled">{content}</span> : <a className="mobile-shortcut-card" href={effectiveHref}>{content}</a>
}

export function DashboardMetricCard({ label, value }: { label: string; value: string | number }) { return <div className="mobile-metric-card"><span>{label}</span><strong>{value}</strong></div> }

export function DashboardEmptyState({ title, text, href, label }: { title: string; text: string; href?: string; label?: string }) { return <div className="mobile-empty-state"><FileText size={24} /><strong>{title}</strong><p>{text}</p>{href && label && <a href={href}>{label}</a>}</div> }
