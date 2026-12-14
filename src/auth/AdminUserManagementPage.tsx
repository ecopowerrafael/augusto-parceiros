import { useEffect, useState } from 'react'
import { BriefcaseBusiness, Building2, ChevronRight, CircleUserRound, Edit3, History, KeyRound, Mail, Plus, Search, ShieldCheck, UserRound, Users, WalletCards, X } from 'lucide-react'
import { DashboardFrame, type User } from './AuthPages'
import { api, type ApiResult } from './api'
import './admin-user-management.css'

type Role = 'CLIENT' | 'PARTNER' | 'REPRESENTATIVE'
type Status = 'ACTIVE' | 'PENDING' | 'SUSPENDED' | 'DISABLED'
type UserRow = { id: string; role: Role; status: Status; name: string; email: string; cpf?: string | null; whatsapp?: string | null; created_at: string; last_login_at?: string | null; company_name?: string | null; company_status?: string | null; referral_code?: string | null; public_referral_number?: number | null; linked_partners?: number }
type ListResult = ApiResult & { items: UserRow[]; page: number; pageSize: number; total: number; metrics: Record<string, number> }
type DetailResult = ApiResult & { user: UserRow & { google_linked: boolean; approved_at?: string | null; terms_accepted_at?: string | null; privacy_acknowledged_at?: string | null }; companies: Array<Record<string, string | number | null>>; representative: Record<string, string | number | null> | null; links: Array<Record<string, string | number | null>>; wallets: Array<Record<string, string | number | null>>; ledger: Array<Record<string, string | number | null>>; withdrawals: Array<Record<string, string | number | null>>; counts: Record<string, number>; audit: Array<Record<string, string | number | null>> }
type ImpactResult = ApiResult & { currentRole: Role; targetRole: Role; currentStatus: Status; impacts: { activeRepresentativeLinks: number; companyMemberships: number; ownedCompanies: number; companiesWithoutAlternativeResponsible: number; pendingWithdrawals: number; financialEnvironments: string[] }; requiresRepresentativeLinkPolicy: boolean; requiresPartnerResponsibilityPolicy: boolean; preserved: string[] }

const roleLabels: Record<Role, string> = { CLIENT: 'Cliente', PARTNER: 'Parceiro', REPRESENTATIVE: 'Representante' }
const statusLabels: Record<Status, string> = { ACTIVE: 'Ativo', PENDING: 'Pendente', SUSPENDED: 'Suspenso', DISABLED: 'Desativado' }
const roleIcons: Record<Role, typeof UserRound> = { CLIENT: UserRound, PARTNER: BriefcaseBusiness, REPRESENTATIVE: CircleUserRound }
const money = (value: unknown) => `R$ ${(Number(value || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
const date = (value: unknown) => value ? new Date(String(value)).toLocaleDateString('pt-BR') : '—'
const describe = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível concluir a operação.'

function Metric({ label, value, tone = '' }: { label: string; value: number | string; tone?: string }) {
  return <article className={`um-metric ${tone}`}><span>{label}</span><strong>{value}</strong></article>
}

function DetailLine({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="um-detail-line"><span>{label}</span><strong>{value}</strong></div>
}

export function AdminUserManagementPage({ user, initialRole }: { user: User; initialRole?: Role }) {
  const [role, setRole] = useState<Role | ''>(initialRole || '')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status | ''>('')
  const [sort, setSort] = useState('newest')
  const [createdFrom, setCreatedFrom] = useState('')
  const [createdTo, setCreatedTo] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<ListResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [detail, setDetail] = useState<DetailResult | null>(null)
  const [conversionOpen, setConversionOpen] = useState(false)
  const [createRole, setCreateRole] = useState<Role | null>(null)
  const load = () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), pageSize: '20', sort })
    if (role) params.set('role', role)
    if (query.trim()) params.set('q', query.trim())
    if (status) params.set('status', status)
    if (createdFrom) params.set('createdFrom', createdFrom)
    if (createdTo) params.set('createdTo', createdTo)
    void api<ListResult>(`/api/admin/user-management?${params.toString()}`).then(setResult).catch((error) => setMessage(describe(error))).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [role, status, sort, page, createdFrom, createdTo])
  const filteredLabel = role ? `Lista filtrada: ${roleLabels[role]}` : 'Todos os perfis comerciais'
  const openDetail = async (id: string) => { setMessage(''); try { setDetail(await api<DetailResult>(`/api/admin/user-management/users/${encodeURIComponent(id)}`)) } catch (error) { setMessage(describe(error)) } }
  const updateStatus = async (id: string, next: 'ACTIVE' | 'SUSPENDED' | 'DISABLED') => {
    if (!window.confirm(`${next === 'ACTIVE' ? 'Reativar' : next === 'SUSPENDED' ? 'Suspender' : 'Desativar'} este usuário?`)) return
    try { await api(`/api/admin/user-management/users/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) }); setMessage('Status atualizado com auditoria.'); load(); if (detail?.user.id === id) void openDetail(id) } catch (error) { setMessage(describe(error)) }
  }
  return <DashboardFrame user={user} title="GESTÃO DE USUÁRIOS" hideHeading>
    <section className="um-page" aria-label="Gestão de usuários">
      <header className="um-header"><div><span className="um-eyebrow">CRM COMERCIAL</span><h1>Gestão de usuários</h1><p>Uma visão segura de clientes, parceiros e representantes, com histórico e vínculos preservados.</p></div><div className="um-header-actions"><button className="um-primary" type="button" onClick={() => setCreateRole(initialRole || 'CLIENT')}><Plus size={16} /> Novo {initialRole ? roleLabels[initialRole].toLowerCase() : 'usuário'}</button><a className="um-header-link" href="/admin/audit"><History size={16} /> Ver auditoria</a></div></header>
      <div className="um-metrics" aria-label="Indicadores de usuários"><Metric label="Total" value={result?.metrics.total || 0} /><Metric label="Clientes" value={result?.metrics.clients || 0} tone="blue" /><Metric label="Parceiros" value={result?.metrics.partners || 0} tone="violet" /><Metric label="Representantes" value={result?.metrics.representatives || 0} tone="amber" /><Metric label="Ativos" value={result?.metrics.active || 0} tone="green" /><Metric label="Pendentes" value={result?.metrics.pending || 0} /></div>
      <nav className="um-role-tabs" aria-label="Filtrar perfis"><button className={!role ? 'is-active' : ''} type="button" onClick={() => { setRole(''); setPage(1) }}><Users size={16} /> Todos</button>{(Object.keys(roleLabels) as Role[]).map((value) => { const Icon = roleIcons[value]; return <button className={role === value ? 'is-active' : ''} type="button" key={value} onClick={() => { setRole(value); setPage(1) }}><Icon size={16} /> {roleLabels[value]}</button> })}</nav>
      <section className="um-filter-card" aria-label="Filtros de usuários"><div className="um-search-field"><Search size={17} /><input aria-label="Pesquisar usuários" placeholder="Nome, e-mail, CPF, CNPJ ou telefone" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} onKeyDown={(event) => { if (event.key === 'Enter') load() }} /></div><select aria-label="Filtrar por status" value={status} onChange={(event) => { setStatus(event.target.value as Status | ''); setPage(1) }}><option value="">Todos os status</option><option value="ACTIVE">Ativos</option><option value="PENDING">Pendentes</option><option value="SUSPENDED">Suspensos</option><option value="DISABLED">Desativados</option></select><label><span>De</span><input type="date" aria-label="Criado a partir de" value={createdFrom} onChange={(event) => { setCreatedFrom(event.target.value); setPage(1) }} /></label><label><span>Até</span><input type="date" aria-label="Criado até" value={createdTo} onChange={(event) => { setCreatedTo(event.target.value); setPage(1) }} /></label><select aria-label="Ordenar usuários" value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">Mais recentes</option><option value="oldest">Mais antigos</option><option value="name">Nome</option><option value="email">E-mail</option><option value="status">Status</option></select><button className="um-filter-button" type="button" onClick={() => { setPage(1); load() }}>Aplicar</button></section>
      <div className="um-list-heading"><div><span className="um-eyebrow">USUÁRIOS</span><h2>{filteredLabel}</h2></div><span>{result?.total || 0} registros</span></div>
      {message && <p className="um-feedback" role="status">{message}</p>}
      <section className="um-table-wrap" aria-label="Lista de usuários"><div className="um-table-head"><span>Usuário</span><span>Perfil e vínculo</span><span>Status</span><span>Entrada</span><span>Ações</span></div>{loading ? <div className="um-empty">Carregando usuários…</div> : !result?.items.length ? <div className="um-empty"><Users size={28} /><strong>Nenhum usuário encontrado</strong><span>Ajuste os filtros ou tente outro termo.</span></div> : result.items.map((item) => <UserRowCard key={item.id} item={item} onDetail={() => void openDetail(item.id)} onStatus={(next) => void updateStatus(item.id, next)} />)}</section>
      {result && result.total > result.pageSize && <div className="um-pagination"><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Anterior</button><span>Página {page} de {Math.max(1, Math.ceil(result.total / result.pageSize))}</span><button type="button" disabled={page * result.pageSize >= result.total} onClick={() => setPage((value) => value + 1)}>Próxima</button></div>}
    </section>
    {detail && <UserDetailDrawer detail={detail} onClose={() => { setDetail(null); setConversionOpen(false) }} onRefresh={() => void openDetail(detail.user.id)} onStatus={(next) => void updateStatus(detail.user.id, next)} conversionOpen={conversionOpen} onConversion={() => setConversionOpen(true)} onConversionClose={() => setConversionOpen(false)} />}
    {createRole && <CreateUserDialog role={createRole} allowRoleChoice={!initialRole} onClose={() => setCreateRole(null)} onDone={() => { setCreateRole(null); load() }} />}
  </DashboardFrame>
}

function CreateUserDialog({ role, allowRoleChoice = false, onClose, onDone }: { role: Role; allowRoleChoice?: boolean; onClose: () => void; onDone: () => void }) {
  const [selectedRole, setSelectedRole] = useState<Role>(role); const activeRole = allowRoleChoice ? selectedRole : role
  const [form, setForm] = useState({ name: '', email: '', whatsapp: '', cpfCnpj: '', password: '', commissionAmountCents: '', status: 'PENDING', companyName: '', companyCpfCnpj: '', segment: '', state: '' }); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (event: React.FormEvent) => { event.preventDefault(); setBusy(true); setMessage(''); try { const body = { ...form, role: activeRole, commissionAmountCents: form.commissionAmountCents ? Math.round(Number(form.commissionAmountCents) * 100) : undefined, ...(activeRole === 'PARTNER' ? { company: { personType: 'PJ', legalName: form.companyName, cpfCnpj: form.companyCpfCnpj, responsibleName: form.name, email: form.email, whatsapp: form.whatsapp, segment: form.segment, state: form.state, status: form.status } } : {}) }; await api('/api/admin/user-management/users', { method: 'POST', body: JSON.stringify(body) }); onDone() } catch (error) { setMessage(describe(error)) } finally { setBusy(false) } }
  return <div className="um-modal-layer" role="presentation"><form className="um-modal" role="dialog" aria-modal="true" onSubmit={submit}><header><div><span className="um-eyebrow">NOVO CADASTRO</span><h3>Novo {roleLabels[activeRole].toLowerCase()}</h3></div><button type="button" className="um-close" onClick={onClose}><X size={18} /></button></header>{allowRoleChoice && <label>Perfil<select value={activeRole} onChange={(event) => setSelectedRole(event.target.value as Role)}>{(Object.keys(roleLabels) as Role[]).map((value) => <option value={value} key={value}>{roleLabels[value]}</option>)}</select></label>}<label>Nome completo<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>E-mail<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label><label>WhatsApp<input required={activeRole !== 'CLIENT'} value={form.whatsapp} onChange={(event) => setForm({ ...form, whatsapp: event.target.value })} /></label>{activeRole !== 'CLIENT' && <label>CPF/CNPJ (opcional)<input value={form.cpfCnpj} onChange={(event) => setForm({ ...form, cpfCnpj: event.target.value })} /></label>}{activeRole === 'PARTNER' && <><label>Razão social<input required value={form.companyName} onChange={(event) => setForm({ ...form, companyName: event.target.value })} /></label><label>CNPJ<input required value={form.companyCpfCnpj} onChange={(event) => setForm({ ...form, companyCpfCnpj: event.target.value })} /></label><label>Segmento<input required value={form.segment} onChange={(event) => setForm({ ...form, segment: event.target.value })} /></label><label>UF<input required maxLength={2} value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value.toUpperCase() })} /></label></>}{activeRole === 'REPRESENTATIVE' && <label>Comissão personalizada (R$)<input type="number" min="0" step="0.01" value={form.commissionAmountCents} onChange={(event) => setForm({ ...form, commissionAmountCents: event.target.value })} placeholder="Usa a configuração vigente" /></label>}<label>Senha inicial (opcional)<input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Vazio: enviar recuperação" /></label><label>Status inicial<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="PENDING">Pendente</option><option value="ACTIVE">Ativo</option></select></label>{message && <p className="um-feedback" role="alert">{message}</p>}<footer className="um-inline-actions"><button type="button" onClick={onClose}>Cancelar</button><button className="um-primary" disabled={busy} type="submit">{busy ? 'Salvando…' : 'Criar cadastro'}</button></footer></form></div>
}

function UserRowCard({ item, onDetail, onStatus }: { item: UserRow; onDetail: () => void; onStatus: (next: 'ACTIVE' | 'SUSPENDED' | 'DISABLED') => void }) {
  const Icon = roleIcons[item.role]
  return <article className="um-table-row"><div className="um-user-cell"><span className="um-avatar"><Icon size={18} /></span><div><strong>{item.name}</strong><span>{item.email}</span><small>{item.whatsapp || 'Telefone não informado'}</small></div></div><div className="um-profile-cell"><strong>{roleLabels[item.role]}</strong><span>{item.company_name || (item.referral_code ? `Link ${item.public_referral_number ? `/rep${item.public_referral_number}` : item.referral_code}` : 'Sem vínculo comercial')}</span></div><span className={`um-status um-status-${item.status.toLowerCase()}`}>{statusLabels[item.status]}</span><span className="um-created">{date(item.created_at)}</span><div className="um-actions"><button className="um-icon-button" type="button" aria-label={`Abrir detalhes de ${item.name}`} onClick={onDetail}><ChevronRight size={17} /></button>{item.status === 'PENDING' && <button type="button" onClick={() => onStatus('ACTIVE')}>Aprovar</button>}{item.status === 'ACTIVE' && <button type="button" onClick={() => onStatus('SUSPENDED')}>Suspender</button>}{item.status === 'SUSPENDED' && <button type="button" onClick={() => onStatus('ACTIVE')}>Reativar</button>}</div></article>
}

function UserDetailDrawer({ detail, onClose, onRefresh, onStatus, conversionOpen, onConversion, onConversionClose }: { detail: DetailResult; onClose: () => void; onRefresh: () => void; onStatus: (next: 'ACTIVE' | 'SUSPENDED' | 'DISABLED') => void; conversionOpen: boolean; onConversion: () => void; onConversionClose: () => void }) {
  const { user } = detail
  const [editOpen, setEditOpen] = useState(false)
  const [form, setForm] = useState({ name: user.name, email: user.email, cpf: user.cpf || '', whatsapp: user.whatsapp || '' })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { const previous = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = previous } }, [])
  const save = async (event: React.FormEvent) => { event.preventDefault(); setBusy(true); try { await api(`/api/admin/user-management/users/${user.id}`, { method: 'PATCH', body: JSON.stringify(form) }); setMessage('Cadastro atualizado.'); setEditOpen(false); onRefresh() } catch (error) { setMessage(describe(error)) } finally { setBusy(false) } }
  const recovery = async () => { setBusy(true); try { const result = await api<{ message?: string }>(`/api/admin/user-management/users/${user.id}/password-recovery`, { method: 'POST', body: '{}' }); setMessage(result.message || 'Solicitação de recuperação registrada.') } catch (error) { setMessage(describe(error)) } finally { setBusy(false) } }
  const RoleIcon = roleIcons[user.role]
  return <div className="um-drawer-layer" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}><aside className="um-drawer" role="dialog" aria-modal="true" aria-labelledby="um-detail-title"><header className="um-drawer-header"><div><span className="um-eyebrow">FICHA ADMINISTRATIVA</span><h2 id="um-detail-title">{user.name}</h2><p>{user.email}</p></div><button className="um-close" type="button" aria-label="Fechar detalhes" onClick={onClose}><X size={19} /></button></header><div className="um-drawer-scroll"><div className="um-detail-identity"><span className="um-avatar um-avatar-large"><RoleIcon size={26} /></span><div><strong>{roleLabels[user.role]}</strong><span className={`um-status um-status-${user.status.toLowerCase()}`}>{statusLabels[user.status]}</span></div><div className="um-detail-actions"><button type="button" onClick={() => setEditOpen((value) => !value)}><Edit3 size={15} /> Editar cadastro</button><button type="button" onClick={onConversion}><ShieldCheck size={15} /> Alterar função</button><button type="button" onClick={() => window.location.assign('/admin/notificacoes')}><Mail size={15} /> Enviar comunicação</button></div></div>
      {message && <p className="um-feedback" role="status">{message}</p>}
      {editOpen && <form className="um-edit-form" onSubmit={save}><h3>Dados cadastrais</h3><label>Nome<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>E-mail<input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label><label>CPF/CNPJ<input value={form.cpf} onChange={(event) => setForm({ ...form, cpf: event.target.value })} /></label><label>Telefone<input value={form.whatsapp} onChange={(event) => setForm({ ...form, whatsapp: event.target.value })} /></label><div className="um-inline-actions"><button type="button" onClick={() => setEditOpen(false)}>Cancelar</button><button className="um-primary" type="submit" disabled={busy}>Salvar cadastro</button></div></form>}
      <section className="um-detail-grid"><article className="um-detail-card"><h3><CircleUserRound size={16} /> Visão geral</h3><DetailLine label="Perfil" value={roleLabels[user.role]} /><DetailLine label="Status" value={statusLabels[user.status]} /><DetailLine label="Cadastro" value={date(user.created_at)} /><DetailLine label="Último acesso" value={date(user.last_login_at)} /><DetailLine label="Login Google" value={user.google_linked ? 'Vinculado' : 'Não vinculado'} /><DetailLine label="CPF/CNPJ" value={user.cpf || 'Pendente'} /></article><article className="um-detail-card"><h3><WalletCards size={16} /> Financeiro</h3>{detail.wallets.length ? detail.wallets.map((wallet, index) => <div className="um-wallet-line" key={`${wallet.financial_environment}-${index}`}><strong>{String(wallet.financial_environment || '—')}</strong><span>Disponível {money(wallet.available_cents)}</span><span>Reservado {money(wallet.reserved_cents)}</span></div>) : <p className="um-muted">Nenhuma carteira registrada.</p>}<p className="um-muted">{detail.ledger.length} lançamento(s) e {detail.withdrawals.length} saque(s) no histórico.</p></article><article className="um-detail-card"><h3><Building2 size={16} /> Vínculos comerciais</h3>{detail.companies.length ? detail.companies.map((company) => <div className="um-related-item" key={String(company.id)}><strong>{String(company.trade_name || company.legal_name)}</strong><span>{String(company.company_role || 'Membro')} · {String(company.status || '—')}</span></div>) : <p className="um-muted">Nenhuma empresa vinculada.</p>}{detail.representative && <div className="um-related-item"><strong>Representante</strong><span>{String(detail.representative.referral_code || 'Sem código')} · {detail.representative.public_referral_number ? `/rep${detail.representative.public_referral_number}` : 'Número curto pendente'}</span></div>}</article><article className="um-detail-card"><h3><Users size={16} /> Atividade</h3><DetailLine label="Orçamentos" value={detail.counts.budgets || 0} /><DetailLine label="Pedidos" value={detail.counts.orders || 0} /><DetailLine label="Indicações diretas" value={detail.counts.direct_referrals || 0} /><DetailLine label="Parceiros vinculados" value={detail.links.filter((link) => link.status === 'ACTIVE').length} /></article></section>
      <section className="um-detail-card um-audit-card"><h3><History size={16} /> Histórico administrativo</h3>{detail.audit.length ? detail.audit.slice(0, 8).map((item, index) => <div className="um-audit-line" key={`${item.created_at}-${index}`}><strong>{String(item.action)}</strong><span>{date(item.created_at)}</span></div>) : <p className="um-muted">Nenhuma alteração administrativa registrada.</p>}</section>
      <div className="um-drawer-footer"><button type="button" onClick={recovery} disabled={busy}><KeyRound size={15} /> Enviar recuperação de senha</button>{user.status === 'ACTIVE' && <button type="button" onClick={() => onStatus('SUSPENDED')}>Suspender acesso</button>}{user.status === 'SUSPENDED' && <button type="button" onClick={() => onStatus('ACTIVE')}>Reativar acesso</button>}</div>
      {conversionOpen && <RoleConversionDialog detail={detail} onClose={onConversionClose} onDone={() => { onConversionClose(); onRefresh() }} />}
    </div></aside></div>
}

function RoleConversionDialog({ detail, onClose, onDone }: { detail: DetailResult; onClose: () => void; onDone: () => void }) {
  const [targetRole, setTargetRole] = useState<Role>(detail.user.role)
  const [impact, setImpact] = useState<ImpactResult | null>(null)
  const [reason, setReason] = useState('')
  const [linkPolicy, setLinkPolicy] = useState('')
  const [partnerPolicy, setPartnerPolicy] = useState('')
  const [replacementRepresentativeUserId, setReplacementRepresentativeUserId] = useState('')
  const [replacementPartnerUserId, setReplacementPartnerUserId] = useState('')
  const [candidates, setCandidates] = useState<UserRow[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [company, setCompany] = useState({ personType: 'PJ', legalName: '', tradeName: '', cpfCnpj: '', responsibleName: detail.user.name, email: detail.user.email, whatsapp: detail.user.whatsapp || '', segment: '', status: 'PENDING' })
  const [commissionAmount, setCommissionAmount] = useState(() => detail.representative?.commission_amount_cents ? (Number(detail.representative.commission_amount_cents) / 100).toFixed(2) : '')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    void api<ImpactResult>(`/api/admin/user-management/users/${detail.user.id}/role-impact?targetRole=${targetRole}`)
      .then((value) => {
        setImpact(value)
        setLinkPolicy(value.requiresRepresentativeLinkPolicy ? '' : 'KEEP')
        setPartnerPolicy(value.requiresPartnerResponsibilityPolicy ? '' : 'KEEP')
      })
      .catch((error) => setMessage(describe(error)))
  }, [targetRole, detail.user.id])
  useEffect(() => {
    if (!impact?.requiresRepresentativeLinkPolicy && !impact?.requiresPartnerResponsibilityPolicy) {
      setCandidates([])
      return
    }
    const role = impact.requiresRepresentativeLinkPolicy ? 'REPRESENTATIVE' : 'PARTNER'
    void api<ListResult>(`/api/admin/user-management?role=${role}&status=ACTIVE&page=1&pageSize=50&sort=name`)
      .then((value) => setCandidates(value.items.filter((item) => item.id !== detail.user.id)))
      .catch((error) => setMessage(describe(error)))
  }, [impact, detail.user.id])
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const body: Record<string, unknown> = { expectedRole: detail.user.role, targetRole, reason, confirm: confirmed, linkPolicy, partnerPolicy }
      if (replacementRepresentativeUserId) body.replacementRepresentativeUserId = replacementRepresentativeUserId
      if (replacementPartnerUserId) body.replacementPartnerUserId = replacementPartnerUserId
      if (targetRole === 'PARTNER' && !detail.companies.length) body.company = company
      if (targetRole === 'REPRESENTATIVE' && commissionAmount.trim()) {
        const parsed = Math.round(Number(commissionAmount.replace(',', '.')) * 100)
        if (!Number.isSafeInteger(parsed) || parsed < 0) {
          setMessage('Informe uma comissão válida.')
          setBusy(false)
          return
        }
        body.commissionAmountCents = parsed
      }
      await api(`/api/admin/user-management/users/${detail.user.id}/role`, { method: 'POST', body: JSON.stringify(body) })
      onDone()
    } catch (error) {
      setMessage(describe(error))
    } finally {
      setBusy(false)
    }
  }
  const representativeCandidates = candidates.filter((item) => item.role === 'REPRESENTATIVE')
  const partnerCandidates = candidates.filter((item) => item.role === 'PARTNER')
  return <div className="um-modal-layer" role="presentation" onClick={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}><form className="um-modal" role="dialog" aria-modal="true" aria-labelledby="um-role-title" onSubmit={submit}><header><div><span className="um-eyebrow">AÇÃO SENSÍVEL</span><h3 id="um-role-title">Alterar função</h3></div><button type="button" className="um-close" onClick={onClose} disabled={busy}><X size={18} /></button></header><p>O mesmo usuário será preservado. Pedidos, carteiras, indicações e snapshots não serão recriados.</p><label>Nova função<select value={targetRole} onChange={(event) => setTargetRole(event.target.value as Role)}>{(Object.keys(roleLabels) as Role[]).map((value) => <option value={value} key={value}>{roleLabels[value]}</option>)}</select></label>{impact && <div className="um-impact"><strong>Impacto identificado</strong><span>{impact.impacts.activeRepresentativeLinks} vínculo(s) ativo(s) de representante</span><span>{impact.impacts.companyMemberships} empresa(s) vinculada(s) · {impact.impacts.ownedCompanies} sob responsabilidade · {impact.impacts.pendingWithdrawals} saque(s) pendente(s)</span>{impact.impacts.companiesWithoutAlternativeResponsible > 0 && <span>Sem outro responsável parceiro ativo: {impact.impacts.companiesWithoutAlternativeResponsible}</span>}<span>Ambientes financeiros preservados: {impact.impacts.financialEnvironments.join(', ') || 'nenhum lançamento'}</span></div>}{impact?.requiresRepresentativeLinkPolicy && <fieldset className="um-company-fields"><legend>Parceiros vinculados ao representante</legend><label>Destino dos vínculos<select required value={linkPolicy} onChange={(event) => setLinkPolicy(event.target.value)}><option value="">Selecione uma decisão</option><option value="END">Encerrar vínculos atuais, preservando histórico</option><option value="TRANSFER">Transferir para outro representante</option></select></label>{linkPolicy === 'TRANSFER' && <label>Representante de destino<select required value={replacementRepresentativeUserId} onChange={(event) => setReplacementRepresentativeUserId(event.target.value)}><option value="">Selecione um representante ativo</option>{representativeCandidates.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.email}</option>)}</select></label>}</fieldset>}{impact?.requiresPartnerResponsibilityPolicy && <fieldset className="um-company-fields"><legend>Responsabilidade pelas empresas</legend><label>Destino da responsabilidade<select required value={partnerPolicy} onChange={(event) => setPartnerPolicy(event.target.value)}><option value="">Selecione uma decisão</option><option value="END">Encerrar somente com outro responsável ativo</option><option value="TRANSFER">Transferir para outro parceiro</option></select></label>{partnerPolicy === 'TRANSFER' && <label>Parceiro responsável<select required value={replacementPartnerUserId} onChange={(event) => setReplacementPartnerUserId(event.target.value)}><option value="">Selecione um parceiro ativo</option>{partnerCandidates.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.email}</option>)}</select></label>}</fieldset>}{targetRole === 'PARTNER' && !detail.companies.length && <fieldset className="um-company-fields"><legend>Nova empresa parceira</legend><div className="um-two-fields"><label>Tipo<select value={company.personType} onChange={(event) => setCompany({ ...company, personType: event.target.value })}><option value="PJ">Pessoa jurídica</option><option value="PF">Pessoa física</option></select></label><label>CPF/CNPJ<input required value={company.cpfCnpj} onChange={(event) => setCompany({ ...company, cpfCnpj: event.target.value })} /></label></div><label>Razão social / nome<input required value={company.legalName} onChange={(event) => setCompany({ ...company, legalName: event.target.value })} /></label><div className="um-two-fields"><label>WhatsApp<input required value={company.whatsapp} onChange={(event) => setCompany({ ...company, whatsapp: event.target.value })} /></label><label>Segmento<input required value={company.segment} onChange={(event) => setCompany({ ...company, segment: event.target.value})} /></label></div><label>Aprovação comercial<select value={company.status} onChange={(event) => setCompany({ ...company, status: event.target.value })}><option value="PENDING">Pendente</option><option value="ACTIVE">Aprovar agora</option></select></label></fieldset>}{targetRole === 'REPRESENTATIVE' && <label>Comissão do representante (R$)<input type="number" min="0" step="0.01" value={commissionAmount} onChange={(event) => setCommissionAmount(event.target.value)} placeholder="Vazio usa o padrão vigente" /></label>}{targetRole === 'REPRESENTATIVE' && !detail.representative && <p className="um-info">O código de indicação e o número curto serão gerados usando a sequência persistida e a comissão padrão vigente.</p>}<label className="um-reason">Motivo da alteração<textarea required minLength={10} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Descreva a autorização administrativa e o motivo." /></label><label className="um-confirm"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /> Confirmo os impactos exibidos e autorizo a alteração transacional.</label>{message && <p className="um-feedback" role="alert">{message}</p>}<footer className="um-inline-actions"><button type="button" onClick={onClose} disabled={busy}>Cancelar</button><button className="um-primary" type="submit" disabled={busy || !confirmed || !impact}>Confirmar alteração</button></footer></form></div>
}
