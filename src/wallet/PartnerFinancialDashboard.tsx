import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDownLeft, ArrowUpRight, Banknote, BriefcaseBusiness, CarFront, CircleDollarSign, ClipboardList, Clock3, FileText, LockKeyhole, Search, Settings2, TrendingUp, UserRound, WalletCards, Wrench } from 'lucide-react'
import { DashboardFrame, type User } from '../auth/AuthPages'
import { api } from '../auth/api'
import { DashboardShortcutCard, DashboardShortcutGrid } from '../auth/MobileApp'
import { Button, Card, EmptyState, FieldInput, FieldSelect, LoadingState, MetricCard, PageHeader, Pagination, SectionHeader, StatusBadge, Toast } from '../components/ui/DesignSystem'
import './partner-financial.css'

export type FinancialItem = { id: string; type: string; title: string; description: string | null; amountCents: number; walletImpact: boolean; occurredAt: string; orderId: string | null; commercialNumber: string | null; serviceName: string | null; contractingMode: string | null }
export type FinancialReport = {
  environment: string; period: { key: string; from: string | null; to: string | null; timeZone: string }
  company: { name: string; role: string }
  wallet: { balanceCents: number; reservedCents: number; spendableCents: number }
  metrics: { earnedCents: number; walletCents: number; externalCents: number; withdrawnCents: number; expectedCents: number; contracted: number; completed: number; averageCents: number }
  monthly: { month: string; walletCents: number; externalCents: number }[]
  history: { items: FinancialItem[]; page: number; totalPages: number; total: number; kind: string }
  orders: { id: string; number: string; service: string; plate: string; operationalStatus: string; financialStatus: string }[]
}
export const partnerMoney = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const date = (value: string) => new Date(value.endsWith('Z') || /[+-]\d\d:\d\d$/.test(value) ? value : `${value.replace(' ', 'T')}Z`).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })
const modes: Record<string, string> = { CLIENT_CHECKOUT: 'Contratação pelo cliente', PARTNER_CUSTOMER_PAYMENT_LINK: 'Link de pagamento', PARTNER_NET_PAYMENT: 'Pagamento líquido pelo parceiro' }
const orderStatuses: Record<string, string> = { AWAITING_PAYMENT: 'Aguardando pagamento', DOCUMENTATION_PENDING: 'Documentação pendente', DOCUMENTATION_UNDER_REVIEW: 'Documentos em análise', IN_PROGRESS: 'Em andamento', DETRAN_PROCESSING: 'Em análise no Detran', COMPLETED: 'Concluído', CANCELLED: 'Cancelado' }
const periodOptions = [['month', 'Este mês'], ['previousMonth', 'Mês anterior'], ['30days', 'Últimos 30 dias'], ['90days', 'Últimos 90 dias'], ['year', 'Este ano'], ['custom', 'Período personalizado'], ['all', 'Todo o período']]

function EarningsCharts({ report }: { report: FinancialReport }) {
  const rows = report.monthly
  const max = Math.max(1, ...rows.map((row) => Math.abs(row.walletCents) + Math.abs(row.externalCents)))
  const positiveWallet = Math.max(0, report.metrics.walletCents); const positiveExternal = Math.max(0, report.metrics.externalCents)
  const total = positiveWallet + positiveExternal; const share = total ? Math.round(positiveWallet / total * 100) : 0
  return <div className="pf-chart-grid"><Card><SectionHeader title="Evolução mensal" description="Honorários líquidos de estornos no período" />{rows.length === 0 ? <EmptyState title="Os ganhos aparecerão aqui" description="Quando houver recebimentos confirmados, acompanhe a evolução mensal." /> : <div className="pf-chart" role="img" aria-label={`Evolução mensal: ${rows.map((row) => `${row.month}: carteira ${partnerMoney(row.walletCents)}, externos ${partnerMoney(row.externalCents)}`).join('; ')}`}>
    {rows.map((row) => <div className="pf-chart-column" key={row.month}><div className="pf-chart-bars"><span title={`Carteira: ${partnerMoney(row.walletCents)}`} className={row.walletCents < 0 ? 'is-reversal' : ''} style={{ height: `${Math.abs(row.walletCents) / max * 100}%` }} /><span title={`Externos: ${partnerMoney(row.externalCents)}`} style={{ height: `${Math.abs(row.externalCents) / max * 100}%` }} /></div><small>{row.month.slice(5)}/{row.month.slice(2, 4)}</small></div>)}
  </div>}<div className="pf-legend"><span><i />Carteira</span><span><i />Externos</span></div></Card>
  <Card><SectionHeader title="Composição dos ganhos" description="Duas formas de receber, um resultado" /><div className="pf-composition"><div className="pf-donut" role="img" aria-label={`Carteira ${share}%, externos ${total ? 100 - share : 0}%`} style={{ background: total ? `conic-gradient(var(--dm-primary, #1942E8) 0% ${share}%, #0f8b79 ${share}% 100%)` : '#e5e9f2' }}><span>{total ? `${share}%` : '—'}<small>via carteira</small></span></div><dl><div><dt>Carteira</dt><dd>{partnerMoney(report.metrics.walletCents)}</dd></div><div><dt>Externos</dt><dd>{partnerMoney(report.metrics.externalCents)}</dd></div></dl></div><p className="pf-muted">Recebimentos externos compõem seus ganhos, sem aumentar o saldo sacável.</p></Card></div>
}

function FinancialHistory({ report, onKind, onPage }: { report: FinancialReport; onKind: (kind: string) => void; onPage: (page: number) => void }) {
  return <Card><SectionHeader title="Movimentações financeiras" description="Ganhos e movimentações de carteira apresentados separadamente" actions={<FieldSelect label="Tipo de movimentação" value={report.history.kind} onChange={(event) => onKind(event.target.value)}><option value="all">Todas</option><option value="earnings">Honorários</option><option value="ledger">Extrato da carteira</option><option value="withdrawals">Histórico de saques</option></FieldSelect>} />
    <div className="pf-history">{report.history.items.length === 0 ? <EmptyState title="Nenhuma movimentação no período" description="Tente outro período ou acompanhe seus próximos serviços." /> : report.history.items.map((item) => <article className="pf-history-row" key={item.id}>
      <span className={`pf-movement-icon ${item.type === 'EXTERNAL_SETTLED' ? 'is-external' : ''}`}>{item.amountCents < 0 || item.type.startsWith('WITHDRAWAL') ? <ArrowUpRight size={18} aria-hidden="true" /> : <ArrowDownLeft size={18} aria-hidden="true" />}</span>
      <div className="pf-history-content"><strong>{item.title}</strong>{item.description && <p>{item.description}</p>}{item.orderId && <a href={`/parceiro/servico/${encodeURIComponent(item.orderId)}`}>{item.commercialNumber} · {item.serviceName}</a>}
        <small>{date(item.occurredAt)}{item.contractingMode ? ` · ${modes[item.contractingMode] || 'Contratação de serviço'}` : ''}</small>
        <small>{item.walletImpact ? 'Movimentação da carteira' : item.type === 'WITHDRAWAL_RESERVED' ? 'Reserva de saldo, sem novo ganho' : 'Impacto no saldo da carteira: nenhum'}</small></div><strong className={`pf-amount ${item.amountCents < 0 ? 'is-negative' : ''}`}>{partnerMoney(item.amountCents)}</strong>
    </article>)}</div><Pagination page={report.history.page} totalPages={report.history.totalPages} onChange={onPage} />
  </Card>
}

function WithdrawalForm({ report, onRequested }: { report: FinancialReport; onRequested: () => void }) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [failed, setFailed] = useState(false)
  const canWithdraw = report.wallet.spendableCents > 0
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (busy || !canWithdraw) return
    const form = event.currentTarget; const data = new FormData(form)
    setBusy(true); setMessage(''); setFailed(false)
    try {
      await api('/api/wallet/withdrawals', { method: 'POST', body: JSON.stringify({ amountCents: Math.round(Number(data.get('amount')) * 100), pixKey: data.get('pixKey'), beneficiaryName: data.get('beneficiary') }) })
      form.reset(); setMessage(report.environment === 'TEST' ? 'Solicitação de saque de teste registrada para análise e pagamento simulado.' : 'Solicitação registrada para análise e pagamento manual.'); onRequested()
    } catch (error) { setFailed(true); setMessage(error instanceof Error ? error.message : 'Não foi possível solicitar o saque.') }
    finally { setBusy(false) }
  }
  return <Card><SectionHeader title="Solicitar saque" description="Somente o saldo disponível da carteira pode ser solicitado." />{report.environment === 'TEST' && <Toast>Ambiente TEST: você pode simular solicitações de saque. Nenhum pagamento bancário real será realizado.</Toast>}
    <details className="pf-withdrawal"><summary>Dados da solicitação</summary><form onSubmit={(event) => void submit(event)}>
      <FieldInput label="Valor (R$)" name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" max={report.wallet.spendableCents / 100} required disabled={!canWithdraw || busy} />
      <FieldInput label="Chave Pix" name="pixKey" maxLength={180} required disabled={!canWithdraw || busy} />
      <FieldInput label="Beneficiário" name="beneficiary" maxLength={180} required disabled={!canWithdraw || busy} />
      <Button type="submit" disabled={!canWithdraw || busy}>{busy ? 'Solicitando…' : report.environment === 'TEST' ? 'Solicitar saque de teste' : 'Solicitar saque'}</Button>
    </form></details>{message && <Toast tone={failed ? 'error' : 'success'}>{message}</Toast>}</Card>
}

export function PartnerFinancialDashboard({ user, view = 'dashboard' }: { user: User; view?: 'dashboard' | 'wallet' }) {
  const [filter, setFilter] = useState({ period: 'month', from: '', to: '', page: 1, kind: 'all' })
  const [report, setReport] = useState<FinancialReport | null>(null); const [error, setError] = useState(''); const [loading, setLoading] = useState(true); const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError('')
    const params = new URLSearchParams({ ...filter, page: String(filter.page) })
    void api<FinancialReport>(`/api/wallet/report?${params}`, { signal: controller.signal }).then((data) => { if (!controller.signal.aborted) setReport(data) }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Não foi possível carregar o financeiro.')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [filter, refresh])
  const choosePeriod = (period: string) => {
    if (period === 'custom') return setFilter((current) => ({ ...current, period, from: report?.period.from || new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()), to: report?.period.to || new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()), page: 1 }))
    setFilter((current) => ({ ...current, period, page: 1 }))
  }
  const customPeriod = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const data = new FormData(event.currentTarget); setFilter((current) => ({ ...current, from: String(data.get('from')), to: String(data.get('to')), page: 1 })) }
  return <DashboardFrame user={user} title={view === 'wallet' ? 'CARTEIRA' : 'VISÃO GERAL'} hideHeading><div className="pf-dashboard">
    <PageHeader eyebrow={view === 'wallet' ? 'Seu financeiro' : 'Painel do parceiro'} title={view === 'wallet' ? 'Carteira e honorários' : `Olá, ${user.name.trim().split(/\s+/)[0]}!`} description={view === 'wallet' ? 'Seus resultados, saldo e movimentações em um só lugar.' : 'Acompanhe seus ganhos e continue suas regularizações.'} actions={<FieldSelect label="Período dos resultados" value={filter.period} onChange={(event) => choosePeriod(event.target.value)}>{periodOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</FieldSelect>} />
    {filter.period === 'custom' && <form className="pf-period-form" onSubmit={customPeriod} key={`${filter.from}:${filter.to}`}><FieldInput label="De" name="from" type="date" required defaultValue={filter.from} min="2020-01-01" max="2099-12-31" /><FieldInput label="Até" name="to" type="date" required defaultValue={filter.to} min="2020-01-01" max="2099-12-31" /><Button variant="secondary" type="submit">Aplicar período</Button></form>}
    {error ? <Toast tone="error">{error}<Button variant="secondary" onClick={() => setRefresh((value) => value + 1)}>Tentar novamente</Button></Toast> : loading || !report ? <LoadingState label="Carregando seu financeiro…" /> : <>
      <div className="pf-overview"><Card className="pf-hero"><div className="pf-hero-heading"><span>Honorários ganhos no período</span><TrendingUp aria-hidden="true" size={24} /></div><strong className="pf-total" data-testid="earned-total">{partnerMoney(report.metrics.earnedCents)}</strong><p>{report.company.name} · {periodOptions.find(([key]) => key === report.period.key)?.[1]}</p><div className="pf-hero-split"><div><span>Via carteira</span><strong>{partnerMoney(report.metrics.walletCents)}</strong></div><div><span>Recebidos externamente</span><strong>{partnerMoney(report.metrics.externalCents)}</strong></div></div><small>Ganhos líquidos de estornos registrados. Saques não reduzem seus ganhos.</small></Card>
      <Card className="pf-wallet-summary"><span className="pf-eyebrow"><WalletCards size={18} aria-hidden="true" />Sua carteira agora</span><span className="pf-muted">Saldo disponível para saque</span><strong className="pf-balance" data-testid="spendable-balance">{partnerMoney(report.wallet.spendableCents)}</strong><div className="pf-reserved"><LockKeyhole size={15} aria-hidden="true" /><span>Reservado para saques</span><strong>{partnerMoney(report.wallet.reservedCents)}</strong></div><p className="pf-muted">Saldo atual, independente do período selecionado. Honorários externos não são sacáveis.</p>{view === 'dashboard' && <a className="dm-button dm-button-secondary" href="/parceiro/carteira">Acessar carteira <ArrowUpRight size={16} aria-hidden="true" /></a>}{report.environment === 'TEST' && <StatusBadge tone="warning">Ambiente TEST · valores de teste</StatusBadge>}</Card></div>
      {view === 'dashboard' && <section className="pf-shortcuts"><SectionHeader title="Acesso rápido" /><DashboardShortcutGrid><DashboardShortcutCard href="/parceiro/orcamentos" label="Orçamentos" icon={ClipboardList} /><DashboardShortcutCard href="/parceiro/servicos-contratados" label="Meus serviços" icon={BriefcaseBusiness} /><DashboardShortcutCard href="/parceiro/servicos/regularizacao-motor" label="Cadastro de motor" icon={CarFront} /><DashboardShortcutCard href="/parceiro/servicos/suspensao" label="Regularizar suspensão" icon={Wrench} /><DashboardShortcutCard href="/parceiro/servicos/outras-modificacoes" label="Modificações" icon={Settings2} /><DashboardShortcutCard href="/parceiro/servicos/consultas" label="Consultas" icon={Search} /><DashboardShortcutCard href="/parceiro/servicos/emissor-crlv" label="Emissor de CRLV" icon={FileText} /><DashboardShortcutCard href="/parceiro/minha-conta" label="Minha conta" icon={UserRound} /></DashboardShortcutGrid></section>}
      <div className="pf-metrics"><MetricCard icon={BriefcaseBusiness} label="Serviços contratados" value={report.metrics.contracted} context="Contratados no período" /><MetricCard icon={CircleDollarSign} label="Serviços concluídos" value={report.metrics.completed} tone="green" context="Dos pedidos contratados no período" /><MetricCard icon={Clock3} label="Honorários a receber" value={partnerMoney(report.metrics.expectedCents)} tone="amber" context="Pedidos pagos, ainda sem recebimento" /><MetricCard icon={Banknote} label="Ticket médio" value={partnerMoney(report.metrics.averageCents)} context="Ganhos por pedido com recebimento no período" /><MetricCard icon={WalletCards} label="Saques realizados" value={partnerMoney(report.metrics.withdrawnCents)} context="Pagos no período selecionado" /></div>
      <EarningsCharts report={report} />
      {view === 'wallet' && <WithdrawalForm report={report} onRequested={() => setRefresh((value) => value + 1)} />}
      <FinancialHistory report={report} onKind={(kind) => setFilter((current) => ({ ...current, kind, page: 1 }))} onPage={(page) => setFilter((current) => ({ ...current, page }))} />
      {view === 'dashboard' && <Card><SectionHeader title="Pedidos recentes e pendências" actions={<a href="/parceiro/servicos-contratados">Ver meus serviços</a>} />{report.orders.length === 0 ? <EmptyState title="Seus próximos serviços aparecerão aqui" /> : <div className="pf-orders">{report.orders.map((order) => <a key={order.id} href={`/parceiro/servico/${encodeURIComponent(order.id)}`}><div><strong>{order.service}</strong><span>{order.number} · {order.plate || 'Sem placa informada'}</span></div><StatusBadge tone={order.operationalStatus === 'COMPLETED' ? 'success' : 'info'}>{orderStatuses[order.operationalStatus] || 'Em acompanhamento'}</StatusBadge></a>)}</div>}</Card>}
      <details className="pf-company"><summary>Minha empresa e equipe · {report.company.role === 'OWNER' ? 'Responsável principal' : 'Colaborador'}</summary><p>{report.company.name}</p><a href="/parceiro/minha-conta">Dados cadastrais</a>{report.company.role === 'OWNER' && <a href="/parceiro/colaboradores">Gerenciar colaboradores</a>}<a href="/parceiro/divulgacao">Compartilhar indicação</a></details><small className="pf-muted">Datas em America/Sao_Paulo. O demonstrativo não altera lançamentos, pagamentos ou comissões.</small>
    </>}
  </div></DashboardFrame>
}
