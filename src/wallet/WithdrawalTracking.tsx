import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, Copy, WalletCards } from 'lucide-react'
import { api } from '../auth/api'
import { Button, Card, EmptyState, LoadingState, Pagination, SectionHeader, StatusBadge } from '../components/ui/DesignSystem'
import './withdrawal-status.css'

export type WithdrawalTrackingItem = {
  id: string
  amount_cents: number
  status: string
  financial_environment: 'TEST' | 'PRODUCTION'
  pix_key?: string
  pix_key_type?: string
  beneficiary_name?: string
  created_at: string
  reviewed_at?: string
  paid_at?: string
  rejection_reason?: string
}

type HistoryResponse = { items?: WithdrawalTrackingItem[]; page?: number; totalPages?: number; total?: number; hasActive?: boolean }
type Filter = 'ACTIVE' | 'PAID' | 'REJECTED' | 'CANCELLED' | ''

const filters: Array<[Filter, string]> = [['ACTIVE', 'Em andamento'], ['PAID', 'Pagos'], ['REJECTED', 'Recusados'], ['CANCELLED', 'Cancelados'], ['', 'Todos']]
const statusLabels: Record<string, string> = { REQUESTED: 'Aguardando aprovação', APPROVED: 'Aprovado — aguardando pagamento', PAID: 'Pagamento confirmado', REJECTED: 'Saque recusado', CANCELLED: 'Saque cancelado' }
const typeLabels: Record<string, string> = { CPF: 'CPF', CNPJ: 'CNPJ', EMAIL: 'E-mail', PHONE: 'Telefone celular', RANDOM: 'Chave aleatória' }

const money = (value: number) => `R$ ${(Number(value || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
const date = (value?: string) => value ? new Date(value.endsWith('Z') || /[+-]\d\d:\d\d$/.test(value) ? value : `${value.replace(' ', 'T')}Z`).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }) : 'Ainda não registrado'
const maskPix = (value?: string) => { if (!value) return 'Chave não informada'; if (value.includes('@')) { const [name, domain] = value.split('@'); return `${name.slice(0, 2)}***@${domain}` }; return value.length > 8 ? `${value.slice(0, 3)}***${value.slice(-3)}` : '***' }
const statusTone = (status: string) => status === 'PAID' ? 'success' as const : ['REJECTED', 'CANCELLED'].includes(status) ? 'error' as const : status === 'APPROVED' ? 'info' as const : 'warning' as const

function Flow({ status }: { status: string }) {
  const finished = status === 'PAID'
  const rejected = ['REJECTED', 'CANCELLED'].includes(status)
  return <div className="withdrawal-tracking-flow" aria-label={`Andamento: ${statusLabels[status] || status}`}>
    <span className={status !== 'REQUESTED' ? 'is-done' : 'is-current'}><CheckCircle2 size={14} />Solicitado</span>
    {!rejected && <><ArrowRight size={13} aria-hidden="true" /><span className={status === 'APPROVED' || finished ? 'is-done' : 'is-pending'}><CheckCircle2 size={14} />Aprovado</span><ArrowRight size={13} aria-hidden="true" /><span className={finished ? 'is-done' : 'is-pending'}><CheckCircle2 size={14} />Pago</span></>}
    {rejected && <><ArrowRight size={13} aria-hidden="true" /><span className="is-final"><CheckCircle2 size={14} />{status === 'REJECTED' ? 'Recusado' : 'Cancelado'}</span></>}
  </div>
}

function WithdrawalRow({ item }: { item: WithdrawalTrackingItem }) {
  const copy = () => { if (item.pix_key) void navigator.clipboard?.writeText(item.pix_key) }
  return <article className="withdrawal-tracking-row">
    <div className="withdrawal-tracking-row-head"><div><strong>{money(item.amount_cents)}</strong><small>Solicitado em {date(item.created_at)}</small></div><StatusBadge tone={statusTone(item.status)}>{statusLabels[item.status] || item.status}</StatusBadge></div>
    <Flow status={item.status} />
    <div className="withdrawal-tracking-details"><span><b>Chave Pix</b>{typeLabels[item.pix_key_type || ''] || 'Não informado'} · {maskPix(item.pix_key)}</span><span><b>Beneficiário</b>{item.beneficiary_name || 'Não informado'}</span>{item.reviewed_at && <span><b>Atualizado em</b>{date(item.reviewed_at)}</span>}{item.paid_at && <span><b>Pago em</b>{date(item.paid_at)}</span>}{item.rejection_reason && <span className="withdrawal-tracking-reason"><b>Motivo</b>{item.rejection_reason}</span>}<Button className="withdrawal-tracking-copy" variant="secondary" type="button" disabled={!item.pix_key} onClick={copy}><Copy size={14} /> Copiar chave</Button></div>
  </article>
}

export function WithdrawalTracking({ endpoint, compact = false, refreshKey = 0, href }: { endpoint: string; compact?: boolean; refreshKey?: number; href: string }) {
  const [filter, setFilter] = useState<Filter>('ACTIVE')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<HistoryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    try { const params = new URLSearchParams({ status: filter, page: String(page), pageSize: compact ? '3' : '10' }); setData(await api<HistoryResponse>(`${endpoint}?${params}`)); setError('') } catch (failure) { setError(failure instanceof Error ? failure.message : 'Não foi possível carregar os saques.') } finally { setLoading(false) }
  }, [compact, endpoint, filter, page])
  useEffect(() => { void load() }, [load, refreshKey])
  useEffect(() => { if (filter !== 'ACTIVE' || !data?.hasActive) return; const timer = window.setInterval(() => void load(), 30000); return () => window.clearInterval(timer) }, [data?.hasActive, filter, load])
  useEffect(() => setPage(1), [filter])
  const items = data?.items || []
  if (compact) {
    if (loading && !data) return <Card className="withdrawal-tracking-compact"><LoadingState label="Atualizando saques…" /></Card>
    if (!items.length) return null
    const item = items[0]
    return <Card className="withdrawal-tracking-compact"><div className="withdrawal-tracking-compact-head"><span className="pf-eyebrow"><WalletCards size={16} /> Meus saques</span><StatusBadge tone={statusTone(item.status)}>{statusLabels[item.status] || item.status}</StatusBadge></div><strong>{items.length > 1 ? `${items.length} saques em andamento` : `${statusLabels[item.status] || 'Saque em andamento'} — ${money(item.amount_cents)}`}</strong><small>Última atualização: {date(item.reviewed_at || item.created_at)}</small><a className="dm-button dm-button-secondary" href={href}>Acompanhar saques <ArrowRight size={15} /></a></Card>
  }
  return <Card className="withdrawal-tracking-card" id="meus-saques"><SectionHeader title="Meus saques" description="Acompanhe cada solicitação diretamente pelo status financeiro." />
    <nav className="withdrawal-tracking-tabs" aria-label="Filtro do histórico de saques">{filters.map(([value, label]) => <button type="button" className={filter === value ? 'is-active' : ''} onClick={() => { setFilter(value); setPage(1) }} key={value || 'all'}>{label}</button>)}</nav>
    {error ? <p className="withdrawal-tracking-error" role="alert">{error}</p> : loading && !data ? <LoadingState label="Carregando histórico de saques…" /> : items.length ? <div className="withdrawal-tracking-list">{items.map((item) => <WithdrawalRow item={item} key={item.id} />)}</div> : <EmptyState title="Nenhum saque neste filtro" description="Solicitações novas e atualizações aparecerão aqui automaticamente." />}
    <Pagination page={data?.page || page} totalPages={data?.totalPages || 1} onChange={setPage} />
  </Card>
}
