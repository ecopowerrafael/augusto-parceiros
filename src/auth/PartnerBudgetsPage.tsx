import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Activity, BarChart3, CheckCircle2, ClipboardList, Clock3, ExternalLink, Link2, MoreHorizontal, Search, X } from 'lucide-react'
import { PartnerBudgetActions } from './PartnerBudgetActions'
import { api } from './api'
import { commercialOperationalStatusLabel, financialStatusLabel } from '../orders/statuses'
import { friendlyVehicleCategory, vehicleIdentificationLabel } from '../shared/vehicle-identification'

type PartnerBudgetUser = { role: string }
type LinkedOrder = {
  id?: string
  commercialNumber?: string
  financialStatus?: string
  operationalStatus?: string
  contractingMode?: 'PARTNER_CUSTOMER_PAYMENT_LINK' | 'PARTNER_NET_PAYMENT'
  partnerFinancial?: { grossCommercialCents?: number; partnerHonorariaCents?: number; platformDueCents?: number; externallyRetainedCents?: number }
}
type BudgetItem = Record<string, unknown> & { linkedOrder?: LinkedOrder }
type Frame = (props: { children: ReactNode }) => ReactNode

const serviceRoutes = [
  { code: 'ENGINE_REGISTRATION', label: 'Cadastro de motor', description: 'Informe os dados do veículo e consulte a regularização.', href: '/parceiro/servicos/regularizacao-motor' },
  { code: 'LOWERED_SUSPENSION', label: 'Regularizar suspensão', description: 'Avalie suspensão rebaixada, elevada ou modificada.', href: '/parceiro/servicos/suspensao' },
  { code: 'OTHER_MODIFICATIONS', label: 'Outras modificações', description: 'Registre outras alterações veiculares para análise.', href: '/parceiro/servicos/outras-modificacoes' },
]

const statusLabels: Record<string, string> = { AVAILABLE: 'Disponível', ANALYSIS_REQUIRED: 'Aguardando análise', EXPIRED: 'Expirado', CANCELLED: 'Cancelado', CONVERTED: 'Contratado' }
const statusClass: Record<string, string> = { AVAILABLE: 'is-available', ANALYSIS_REQUIRED: 'is-analysis', EXPIRED: 'is-expired', CANCELLED: 'is-cancelled', CONVERTED: 'is-converted' }
const formatMoney = (value: unknown) => value === null || value === undefined ? 'A confirmar' : (Number(value) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const formatDate = (value: unknown) => value ? new Date(String(value)).toLocaleDateString('pt-BR') : 'Data não disponível'
const serviceName = (item: BudgetItem) => String(item.serviceName || 'Serviço não identificado')
const budgetStatus = (item: BudgetItem) => String(statusLabels[String(item.status)] || 'Em acompanhamento')
const orderStatus = (item: BudgetItem) => {
  const order = item.linkedOrder
  return order?.id ? `${financialStatusLabel(order.financialStatus)} · ${commercialOperationalStatusLabel(order.financialStatus, order.operationalStatus)}` : 'Ainda não contratado'
}

function Metric({ icon: Icon, label, value, detail, tone }: { icon: typeof ClipboardList; label: string; value: string; detail: string; tone: string }) {
  return <article className={`partner-budget-metric ${tone}`}><div className="partner-budget-metric-head"><span>{label}</span><span className="partner-budget-metric-icon"><Icon size={17} aria-hidden="true" /></span></div><strong>{value}</strong><small>{detail}</small></article>
}

function StatusPill({ children, status }: { children: ReactNode; status: string }) {
  return <span className={`partner-budget-pill ${statusClass[status] || 'is-neutral'}`}><span aria-hidden="true" />{children}</span>
}

function DetailsDrawer({ item, onClose, onShare, userRole }: { item: BudgetItem; onClose: () => void; onShare: (id: string) => void; userRole: string }) {
  const linkedOrder = item.linkedOrder || {}
  const budgetId = String(item.id)
  const budgetHref = userRole === 'PARTNER' ? `/parceiro/orcamento/${encodeURIComponent(budgetId)}` : `/cliente/orcamento/${encodeURIComponent(budgetId)}`
  const orderHref = linkedOrder.id ? (userRole === 'PARTNER' ? `/parceiro/pedido/${encodeURIComponent(linkedOrder.id)}` : `/cliente/pedido/${encodeURIComponent(linkedOrder.id)}`) : ''
  const vehicle = vehicleIdentificationLabel({ category: item.vehicleCategory, model: item.vehicleModel, plate: item.vehiclePlate })
  return <div className="partner-budget-drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <aside className="partner-budget-drawer" role="dialog" aria-modal="true" aria-labelledby="partner-budget-drawer-title">
      <header className="partner-budget-drawer-head"><div><span className="partner-budget-eyebrow">DETALHES DO ORÇAMENTO</span><h2 id="partner-budget-drawer-title">{String(item.commercialNumber || 'Orçamento')}</h2></div><button className="partner-budget-icon-button" type="button" onClick={onClose} aria-label="Fechar detalhes"><X size={18} aria-hidden="true" /></button></header>
      <div className="partner-budget-drawer-service"><span>{serviceName(item)}</span><StatusPill status={String(item.status)}>{budgetStatus(item)}</StatusPill></div>
      <div className="partner-budget-drawer-total"><span>Valor total registrado</span><strong>{formatMoney(item.totalCents)}</strong><small>Emitido em {formatDate(item.issuedAt)}</small></div>
      <section className="partner-budget-detail-box"><h3>Veículo</h3><div><span>Identificação</span><strong>{vehicle}</strong></div><div><span>Placa</span><strong>{String(item.vehiclePlate || 'Não informada')}</strong></div></section>
      <section className="partner-budget-detail-box"><h3>Situação comercial</h3><div><span>Financeiro e operacional</span><strong>{orderStatus(item)}</strong></div><div><span>Pedido vinculado</span><strong>{linkedOrder.id ? String(linkedOrder.commercialNumber || linkedOrder.id) : 'Ainda não contratado'}</strong></div></section>
      <div className="partner-budget-drawer-actions"><a className="partner-budget-primary-action" href={budgetHref}>Ver orçamento completo <ExternalLink size={15} aria-hidden="true" /></a>{orderHref && <a className="partner-budget-secondary-action" href={orderHref}>Ver pedido <ExternalLink size={15} aria-hidden="true" /></a>}<button className="partner-budget-secondary-action" type="button" onClick={() => onShare(budgetId)}>Compartilhar orçamento <Link2 size={15} aria-hidden="true" /></button>{userRole === 'PARTNER' && (!linkedOrder.id || (linkedOrder.financialStatus === 'PENDING' && linkedOrder.contractingMode)) && <PartnerBudgetActions budgetId={budgetId} financialSummary={item.partnerFinancial as { grossCommercialCents?: number; partnerHonorariaCents?: number; platformDueCents?: number; externallyRetainedCents?: number } | undefined} existingOrder={linkedOrder.id ? { id: linkedOrder.id, contractingMode: linkedOrder.contractingMode, financialStatus: linkedOrder.financialStatus } : undefined} />}</div>
    </aside>
  </div>
}

export function PartnerBudgetsPage({ user, frame }: { user: PartnerBudgetUser; frame: Frame }) {
  const [items, setItems] = useState<BudgetItem[]>([])
  const [message, setMessage] = useState('Carregando orçamentos…')
  const [links, setLinks] = useState<Record<string, string>>({})
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [serviceCode, setServiceCode] = useState('')
  const [financialStatus, setFinancialStatus] = useState('')
  const [sort, setSort] = useState('recent')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [selected, setSelected] = useState<BudgetItem | null>(null)
  const [newQuoteOpen, setNewQuoteOpen] = useState(false)
  const pageSize = 25

  const load = (targetPage = page, overrides: { status?: string } = {}) => {
    const params = new URLSearchParams({ page: String(targetPage), pageSize: String(pageSize) })
    if (search.trim()) params.set('q', search.trim())
    if (overrides.status !== undefined ? overrides.status : status) params.set('status', overrides.status !== undefined ? overrides.status : status)
    if (serviceCode) params.set('serviceCode', serviceCode)
    if (financialStatus) params.set('financialStatus', financialStatus)
    setMessage('Carregando orçamentos…')
    void api<{ items?: BudgetItem[]; total?: number; page?: number }>(`/api/budgets?${params.toString()}`).then((result) => {
      setItems(result.items || [])
      setTotal(Number(result.total || 0))
      setPage(Number(result.page || targetPage))
      setMessage(result.items?.length ? '' : 'Nenhum orçamento encontrado com esses filtros.')
    }).catch((error) => setMessage(error instanceof Error ? error.message : 'Não foi possível carregar os orçamentos.'))
  }

  useEffect(() => { load(1) }, [])

  const metrics = useMemo(() => {
    const available = items.filter((item) => String(item.status) === 'AVAILABLE')
    const pending = items.filter((item) => String(item.linkedOrder?.financialStatus) === 'PENDING')
    const paid = items.filter((item) => String(item.linkedOrder?.financialStatus) === 'PAID')
    const sum = (values: BudgetItem[]) => values.reduce((totalValue, item) => totalValue + (Number(item.totalCents) || 0), 0)
    return { available, pending, paid, availableValue: sum(available), pendingValue: sum(pending), paidValue: sum(paid) }
  }, [items])

  const share = async (id: string) => {
    try {
      const result = await api<{ recoveryUrl?: string }>(`/api/budgets/id/${encodeURIComponent(id)}/share`, { method: 'POST', body: JSON.stringify({}) })
      const url = `${window.location.origin}${result.recoveryUrl || ''}`
      setLinks((current) => ({ ...current, [id]: url }))
      await navigator.clipboard?.writeText(url)
      setMessage('Novo link seguro copiado. Links anteriores continuam válidos até revogação ou expiração.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível gerar o link.') }
  }

  const tabs = [{ value: '', label: 'Todos' }, { value: 'AVAILABLE', label: 'Disponíveis' }, { value: 'CONVERTED', label: 'Contratados' }, { value: 'ANALYSIS_REQUIRED', label: 'Em análise' }, { value: 'EXPIRED', label: 'Expirados' }]
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const vehicle = (item: BudgetItem) => vehicleIdentificationLabel({ category: item.vehicleCategory, model: item.vehicleModel, plate: item.vehiclePlate })
  const displayItems = useMemo(() => [...items].sort((left, right) => {
    if (sort === 'oldest') return new Date(String(left.issuedAt || 0)).getTime() - new Date(String(right.issuedAt || 0)).getTime()
    if (sort === 'highest') return (Number(right.totalCents) || 0) - (Number(left.totalCents) || 0)
    if (sort === 'lowest') return (Number(left.totalCents) || 0) - (Number(right.totalCents) || 0)
    return new Date(String(right.issuedAt || 0)).getTime() - new Date(String(left.issuedAt || 0)).getTime()
  }), [items, sort])
  const isPartner = user.role === 'PARTNER'
  const budgetPath = (id: string) => `/${isPartner ? 'parceiro' : 'cliente'}/orcamento/${encodeURIComponent(id)}`
  const orderPath = (id: string) => `/${isPartner ? 'parceiro' : 'cliente'}/pedido/${encodeURIComponent(id)}`
  const frameContent = <section className="partner-budgets-page" aria-label={isPartner ? 'Central de orçamentos do parceiro' : 'Central de orçamentos do cliente'}>
    <header className="partner-budgets-hero"><div><span className="partner-budget-eyebrow">CENTRAL COMERCIAL / ORÇAMENTOS</span><h2>Seus orçamentos</h2><p>Organize oportunidades, acompanhe contratações e avance suas regularizações.</p></div>{isPartner && <button className="partner-budget-gold-button" type="button" onClick={() => setNewQuoteOpen(true)}>+ Novo orçamento</button>}</header>
    <div className="partner-budget-metrics"><Metric icon={ClipboardList} label="Orçamentos emitidos" value={String(total)} detail="Total da carteira" tone="is-blue" /><Metric icon={BarChart3} label="Oportunidades abertas" value={formatMoney(metrics.availableValue)} detail={`${metrics.available.length} orçamento(s) disponível(is) nesta visão`} tone="is-gold" /><Metric icon={Clock3} label="Aguardando pagamento" value={formatMoney(metrics.pendingValue)} detail={`${metrics.pending.length} contratação(ões) pendente(s) nesta visão`} tone="is-amber" /><Metric icon={CheckCircle2} label="Pagamentos confirmados" value={formatMoney(metrics.paidValue)} detail={`${metrics.paid.length} serviço(s) contratado(s) nesta visão`} tone="is-green" /></div>
    <section className="partner-budget-panel"><header className="partner-budget-panel-head"><div><h3>Carteira de orçamentos</h3><p>Valores e condições preservados no momento da emissão.</p></div><button className="partner-budget-clear-button" type="button" onClick={() => { setSearch(''); setStatus(''); setServiceCode(''); setFinancialStatus(''); setSort('recent'); setPage(1); void api<{ items?: BudgetItem[]; total?: number; page?: number }>('/api/budgets?page=1&pageSize=25').then((result) => { setItems(result.items || []); setTotal(Number(result.total || 0)); setMessage(result.items?.length ? '' : 'Nenhum orçamento encontrado com esses filtros.') }).catch(() => setMessage('Não foi possível carregar os orçamentos.')) }}>Limpar filtros</button></header>
      <div className="partner-budget-tabs" role="tablist" aria-label="Status dos orçamentos">{tabs.map((tab) => <button type="button" role="tab" aria-selected={status === tab.value} className={status === tab.value ? 'is-active' : ''} key={tab.value} onClick={() => { setStatus(tab.value); setPage(1); load(1, { status: tab.value }) }}>{tab.label}<span>{tab.value === '' ? total : items.filter((item) => String(item.status) === tab.value).length}</span></button>)}</div>
      <form className="partner-budget-filters" onSubmit={(event: FormEvent) => { event.preventDefault(); setPage(1); load(1) }}><label className="partner-budget-search"><Search size={17} aria-hidden="true" /><input aria-label="Pesquisar orçamentos" placeholder="Buscar número, placa ou serviço" value={search} onChange={(event) => setSearch(event.target.value)} /></label><select aria-label="Filtrar por serviço" value={serviceCode} onChange={(event) => setServiceCode(event.target.value)}><option value="">Todos os serviços</option><option value="ENGINE_REGISTRATION">Cadastro de motor</option><option value="LOWERED_SUSPENSION">Suspensão</option><option value="OTHER_MODIFICATIONS">Outras modificações</option></select><select aria-label="Filtrar situação financeira" value={financialStatus} onChange={(event) => setFinancialStatus(event.target.value)}><option value="">Todas as situações financeiras</option><option value="PENDING">Pagamento pendente</option><option value="PAID">Pagamento confirmado</option><option value="REFUNDED">Pagamento estornado</option><option value="CHARGEBACK">Pagamento contestado</option></select><select aria-label="Ordenar orçamentos" value={sort} onChange={(event) => setSort(event.target.value)}><option value="recent">Mais recentes</option><option value="oldest">Mais antigos</option><option value="highest">Maior valor</option><option value="lowest">Menor valor</option></select><button className="partner-budget-filter-button" type="submit">Aplicar filtros</button></form>
      {message && <p className="partner-budget-message" role="status">{message}</p>}
      {items.length > 0 && <><div className="partner-budget-table-wrap"><table className="partner-budget-table"><thead><tr><th>Orçamento / Serviço</th><th>Veículo</th><th>Valor total</th><th>Situação financeira</th><th>Operacional</th><th><span className="sr-only">Ações</span></th></tr></thead><tbody>{displayItems.map((item) => { const linkedOrder = item.linkedOrder || {}; const budgetId = String(item.id); return <tr key={budgetId}><td><button className="partner-budget-id" type="button" onClick={() => setSelected(item)}>{String(item.commercialNumber || 'Orçamento')}</button><span>{serviceName(item)} · {formatDate(item.issuedAt)}</span></td><td><strong>{friendlyVehicleCategory(item.vehicleCategory) || String(item.vehicleModel || 'Veículo')}</strong><span>{String(item.vehiclePlate || 'Placa não informada')}</span></td><td><strong className="partner-budget-money">{formatMoney(item.totalCents)}</strong><span>{budgetStatus(item)}</span></td><td>{linkedOrder.id ? <StatusPill status={String(linkedOrder.financialStatus)}>{financialStatusLabel(linkedOrder.financialStatus)}</StatusPill> : <StatusPill status="NONE">Não contratado</StatusPill>}</td><td>{linkedOrder.id ? <span className="partner-budget-operational">{commercialOperationalStatusLabel(linkedOrder.financialStatus, linkedOrder.operationalStatus)}</span> : <span className="partner-budget-operational">Não iniciado</span>}</td><td><div className="partner-budget-actions"><button className="partner-budget-icon-button" type="button" aria-label={`Abrir detalhes de ${String(item.commercialNumber || 'orçamento')}`} onClick={() => setSelected(item)}><MoreHorizontal size={17} aria-hidden="true" /></button><a className="partner-budget-secondary-action compact" href={budgetPath(budgetId)}>Ver orçamento</a>{linkedOrder.id && <a className="partner-budget-secondary-action compact" href={orderPath(linkedOrder.id)}>Ver pedido</a>}{isPartner && <><button className="partner-budget-secondary-action compact" type="button" onClick={() => void share(budgetId)}>Compartilhar</button>{(!linkedOrder.id || (linkedOrder.financialStatus === 'PENDING' && linkedOrder.contractingMode)) && <PartnerBudgetActions budgetId={budgetId} financialSummary={item.partnerFinancial as { grossCommercialCents?: number; partnerHonorariaCents?: number; platformDueCents?: number; externallyRetainedCents?: number } | undefined} existingOrder={linkedOrder.id ? { id: linkedOrder.id, contractingMode: linkedOrder.contractingMode, financialStatus: linkedOrder.financialStatus } : undefined} />}</>}</div>{links[budgetId] && <a className="partner-budget-shared-link" href={links[budgetId]}>Abrir link compartilhado</a>}</td></tr> })}</tbody></table></div><div className="partner-budget-mobile-cards">{displayItems.map((item) => { const linkedOrder = item.linkedOrder || {}; const budgetId = String(item.id); return <article className="partner-budget-mobile-card" key={budgetId}><header><div><button className="partner-budget-id" type="button" onClick={() => setSelected(item)}>{String(item.commercialNumber || 'Orçamento')}</button><span>{serviceName(item)} · {formatDate(item.issuedAt)}</span></div><strong className="partner-budget-money">{formatMoney(item.totalCents)}</strong></header><div className="partner-budget-mobile-row"><span>{vehicle(item)}</span><span>{budgetStatus(item)}</span></div><div className="partner-budget-mobile-row"><StatusPill status={String(linkedOrder.financialStatus || 'NONE')}>{linkedOrder.id ? financialStatusLabel(linkedOrder.financialStatus) : 'Não contratado'}</StatusPill><span className="partner-budget-operational">{linkedOrder.id ? commercialOperationalStatusLabel(linkedOrder.financialStatus, linkedOrder.operationalStatus) : 'Não iniciado'}</span></div><div className="partner-budget-mobile-actions"><button className="partner-budget-primary-action compact" type="button" onClick={() => setSelected(item)}>Detalhes</button><a className="partner-budget-secondary-action compact" href={budgetPath(budgetId)}>Ver orçamento</a>{isPartner && <button className="partner-budget-secondary-action compact" type="button" onClick={() => void share(budgetId)}>Compartilhar</button>}</div></article> })}</div></>}
      <footer className="partner-budget-footer"><span>{total ? `Exibindo ${items.length} de ${total} orçamento(s)` : '0 orçamentos'}</span><div><button type="button" disabled={page <= 1} onClick={() => load(page - 1)}>Anterior</button><span>Página {page} de {pageCount}</span><button type="button" disabled={page >= pageCount} onClick={() => load(page + 1)}>Próxima</button></div></footer>
    </section>
    <p className="partner-budget-note"><Activity size={14} aria-hidden="true" /> Dados carregados da carteira do parceiro. Valores e snapshots são mantidos pelo servidor.</p>
    {selected && <DetailsDrawer item={selected} userRole={user.role} onClose={() => setSelected(null)} onShare={(id) => void share(id)} />}
    {newQuoteOpen && <div className="partner-budget-new-quote-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setNewQuoteOpen(false) }}><section className="partner-budget-new-quote" role="dialog" aria-modal="true" aria-labelledby="new-quote-title"><header><div><span className="partner-budget-eyebrow">NOVA OPORTUNIDADE</span><h2 id="new-quote-title">Escolha um serviço</h2><p>Abra o formulário real de orçamento para o seu cliente.</p></div><button className="partner-budget-icon-button" type="button" aria-label="Fechar seleção de serviço" onClick={() => setNewQuoteOpen(false)}><X size={18} aria-hidden="true" /></button></header><div className="partner-budget-service-options">{serviceRoutes.map((service) => <a href={service.href} key={service.code}><strong>{service.label}</strong><span>{service.description}</span><ExternalLink size={16} aria-hidden="true" /></a>)}</div></section></div>}
  </section>
  return frame({ children: frameContent })
}
