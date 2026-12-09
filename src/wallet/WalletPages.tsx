import { useEffect, useMemo, useState } from 'react'
import { DashboardFrame, type User } from '../auth/AuthPages'
import { api } from '../auth/api'
import { Button, Card, FieldInput, Pagination, StatusBadge } from '../components/ui/DesignSystem'
import { PartnerFinancialDashboard } from './PartnerFinancialDashboard'

const money = (value: unknown) => `R$ ${(Number(value || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
const statusLabel: Record<string, string> = { REQUESTED: 'Aguardando aprovação', APPROVED: 'Em processamento — solicitação legada', PAID: 'Saque concluído', REJECTED: 'Saque recusado', CANCELLED: 'Saque cancelado' }
const environmentLabel = (environment: Withdrawal['financial_environment']) => environment === 'TEST' ? 'TEST' : 'PRODUÇÃO'
const tabs = [['ACTIVE', 'Pendentes'], ['PAID', 'Concluídos'], ['REJECTED', 'Recusados'], ['CANCELLED', 'Cancelados'], ['', 'Todos']] as const

type Withdrawal = { id: string; legal_name?: string; trade_name?: string; amount_cents: number; status: string; financial_environment: 'TEST' | 'PRODUCTION'; pix_key?: string; pix_key_type?: string; beneficiary_name?: string; beneficiary_user_name?: string; beneficiary_user_id?: string; proof_storage_key?: string; payment_reference?: string; created_at: string }
type Summary = { total: number; requested: number; approved: number; paid: number; released: number; reserved_cents: number; paid_cents: number }
type Action = 'REJECTED' | 'PAID' | 'CANCELLED'

const maskPix = (value?: string) => { if (!value) return 'Chave não informada'; if (value.includes('@')) { const [name, domain] = value.split('@'); return `${name.slice(0, 2)}***@${domain}` }; return value.length > 8 ? `${value.slice(0, 3)}***${value.slice(-3)}` : '***' }
const typeLabel = (value?: string) => ({ CPF: 'CPF', CNPJ: 'CNPJ', EMAIL: 'E-mail', PHONE: 'Telefone celular', RANDOM: 'Chave aleatória' }[String(value || '').toUpperCase()] || 'Não informado')

function ActionModal({ item, action, busy, onClose, onConfirm }: { item: Withdrawal; action: Action; busy: boolean; onClose: () => void; onConfirm: (reason: string, paymentReference: string) => void }) {
  const [reason, setReason] = useState('')
  const [paymentReference, setPaymentReference] = useState('')
  const [manualSettlementConfirmed, setManualSettlementConfirmed] = useState(false)
  const needsReason = action === 'REJECTED' || action === 'CANCELLED'
  const isCompletion = action === 'PAID'
  const title = isCompletion ? item.status === 'APPROVED' ? 'Concluir saque' : 'Aprovar e concluir saque' : action === 'REJECTED' ? 'Recusar saque' : 'Cancelar saque'
  const confirmLabel = isCompletion ? item.status === 'APPROVED' ? 'Concluir saque' : 'Aprovar e concluir saque' : 'Confirmar decisão'
  return <div className="withdrawal-action-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}>
    <section className="withdrawal-action-modal" role="dialog" aria-modal="true" aria-labelledby="withdrawal-action-title">
      <button type="button" className="withdrawal-modal-close" aria-label="Fechar" onClick={onClose} disabled={busy}>×</button>
      <span className="dm-eyebrow">CENTRAL DE SAQUES</span>
      <h2 id="withdrawal-action-title">{title}</h2>
      <p><strong>{money(item.amount_cents)}</strong> para {item.beneficiary_name || item.beneficiary_user_name || 'beneficiário'}.</p>
      <p className="auth-muted">Chave {typeLabel(item.pix_key_type)}: {item.pix_key || 'não informada'} · {environmentLabel(item.financial_environment)}</p>
      {isCompletion && <>
        <p>Confirme que o Pix será realizado manualmente fora da plataforma e que esta ação deve liquidar o saque definitivamente.</p>
        {item.financial_environment === 'TEST' && <p className="withdrawal-test-note">Este saque TEST não deve gerar transferência bancária real. Registre apenas a confirmação administrativa.</p>}
        <label className="withdrawal-manual-confirm"><input type="checkbox" checked={manualSettlementConfirmed} onChange={(event) => setManualSettlementConfirmed(event.target.checked)} /> Confirmo a liquidação manual deste saque.</label>
      </>}
      {needsReason && <FieldInput label="Justificativa" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} required autoFocus />}
      {isCompletion && <FieldInput label="Referência do pagamento (opcional)" value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} maxLength={180} autoFocus />}
      {item.proof_storage_key && <p className="auth-muted">Comprovante registrado no armazenamento privado.</p>}
      <div className="admin-actions"><Button variant="secondary" type="button" onClick={onClose} disabled={busy}>Voltar</Button><Button variant={needsReason ? 'danger' : 'primary'} type="button" disabled={busy || (needsReason && !reason.trim()) || (isCompletion && !manualSettlementConfirmed)} onClick={() => onConfirm(reason.trim(), paymentReference.trim())}>{busy ? 'Processando…' : confirmLabel}</Button></div>
    </section>
  </div>
}

export function PartnerWalletPage({ user }: { user: User }) { return <PartnerFinancialDashboard user={user} view="wallet" /> }

export function AdminWithdrawalsPage({ user }: { user: User }) {
  const [items, setItems] = useState<Withdrawal[]>([])
  const [summary, setSummary] = useState<Summary>({ total: 0, requested: 0, approved: 0, paid: 0, released: 0, reserved_cents: 0, paid_cents: 0 })
  const [status, setStatus] = useState('ACTIVE')
  const [environment, setEnvironment] = useState('')
  const [search, setSearch] = useState('')
  const [company, setCompany] = useState('')
  const [beneficiaryType, setBeneficiaryType] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [message, setMessage] = useState('Carregando solicitações…')
  const [action, setAction] = useState<{ item: Withdrawal; status: Action } | null>(null)
  const [busy, setBusy] = useState(false)
  const load = async (clearMessage = true) => { const query = new URLSearchParams(); if (environment) query.set('environment', environment); try { const result = await api<{ items: Withdrawal[]; summary: Summary }>('/api/wallet/admin/withdrawals' + (query.toString() ? '?' + query.toString() : '')); setItems(result.items || []); setSummary(result.summary || { total: 0, requested: 0, approved: 0, paid: 0, released: 0, reserved_cents: 0, paid_cents: 0 }); if (clearMessage) setMessage('') } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível carregar os saques.') } }
  useEffect(() => { void load() }, [environment])
  useEffect(() => setPage(1), [search, company, beneficiaryType, from, to, status, environment])
  const filteredItems = useMemo(() => items.filter((item) => { const haystack = [item.beneficiary_name, item.beneficiary_user_name, item.trade_name, item.legal_name, item.pix_key].filter(Boolean).join(' ').toLowerCase(); const date = item.created_at.slice(0, 10); const matchesStatus = status === 'ACTIVE' ? ['REQUESTED', 'APPROVED'].includes(item.status) : !status || item.status === status; const matchesSearch = !search.trim() || haystack.includes(search.trim().toLowerCase()); const matchesCompany = !company.trim() || [item.trade_name, item.legal_name].filter(Boolean).join(' ').toLowerCase().includes(company.trim().toLowerCase()); const matchesType = !beneficiaryType || beneficiaryType === (item.beneficiary_user_id ? 'REPRESENTATIVE' : 'PARTNER'); return matchesStatus && matchesSearch && matchesCompany && matchesType && (!from || date >= from) && (!to || date <= to) }), [items, status, search, company, beneficiaryType, from, to])
  const pageSize = 10
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize))
  const visibleItems = filteredItems.slice((page - 1) * pageSize, page * pageSize)
  const statusTotals = useMemo(() => ({ requested: items.filter((item) => item.status === 'REQUESTED').reduce((total, item) => total + Number(item.amount_cents || 0), 0), approved: items.filter((item) => item.status === 'APPROVED').reduce((total, item) => total + Number(item.amount_cents || 0), 0) }), [items])
  const countFor = (value: string) => value === 'ACTIVE' ? summary.requested + summary.approved : value === 'PAID' ? summary.paid : value ? summary.released : summary.total
  const change = async (nextStatus: Action, item: Withdrawal, reason: string, paymentReference: string) => { setBusy(true); try { await api(`/api/wallet/admin/withdrawals/${encodeURIComponent(item.id)}`, { method: 'PATCH', body: JSON.stringify({ status: nextStatus, reason, paymentReference }) }); setAction(null); await load(false); setStatus(nextStatus); setMessage(nextStatus === 'PAID' ? 'Saque concluído e saldo atualizado.' : nextStatus === 'REJECTED' ? 'Saque recusado e reserva devolvida.' : 'Saque cancelado e reserva devolvida.') } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível atualizar a solicitação.') } finally { setBusy(false) } }
  return <DashboardFrame user={user} title="SAQUES"><div className="withdrawal-admin-page">
    <header className="withdrawal-admin-header"><div><span className="dm-eyebrow">FINANCEIRO OPERACIONAL</span><h1>Central de saques</h1><p className="auth-muted">Aprovação e pagamento manuais, com origem financeira preservada para a administração.</p></div></header>
    {message && <p role="status" className="auth-muted">{message}</p>}
    <div className="withdrawal-admin-metrics"><button className="withdrawal-admin-metric" type="button" onClick={() => setStatus('ACTIVE')}><span>Valor pendente</span><strong>{money(statusTotals.requested + statusTotals.approved)}</strong></button><button className="withdrawal-admin-metric" type="button" onClick={() => setStatus('ACTIVE')}><span>Total reservado</span><strong>{money(summary.reserved_cents)}</strong></button><button className="withdrawal-admin-metric" type="button" onClick={() => setStatus('PAID')}><span>Total de saques concluídos</span><strong>{money(summary.paid_cents)}</strong></button><button className="withdrawal-admin-metric" type="button" onClick={() => setStatus('')}><span>Solicitações</span><strong>{summary.total}</strong></button></div>
    <nav className="withdrawal-tabs" aria-label="Status dos saques">{tabs.map(([value, label]) => <button type="button" className={status === value ? 'is-active' : ''} onClick={() => setStatus(value)} key={value || 'all'}>{label} <b>{countFor(value)}</b></button>)}</nav>
    <div className="withdrawal-admin-filters"><FieldInput label="Pesquisar" placeholder="Beneficiário, chave ou empresa" value={search} onChange={(event) => setSearch(event.target.value)} /><FieldInput label="Empresa" placeholder="Nome da empresa" value={company} onChange={(event) => setCompany(event.target.value)} /><label className="dm-field"><span>Tipo de beneficiário</span><select value={beneficiaryType} onChange={(event) => setBeneficiaryType(event.target.value)}><option value="">Todos</option><option value="PARTNER">Parceiro</option><option value="REPRESENTATIVE">Representante</option></select></label><label className="dm-field"><span>Ambiente financeiro</span><select value={environment} onChange={(event) => setEnvironment(event.target.value)}><option value="">Todos</option><option value="TEST">TEST</option><option value="PRODUCTION">Produção</option></select></label><FieldInput label="De" type="date" value={from} onChange={(event) => setFrom(event.target.value)} /><FieldInput label="Até" type="date" value={to} onChange={(event) => setTo(event.target.value)} /></div>
    <div className="withdrawal-admin-list">{visibleItems.length === 0 ? <Card><p className="auth-muted">Nenhuma solicitação corresponde aos filtros.</p></Card> : visibleItems.map((item) => <Card className="withdrawal-admin-row" id={`withdrawal-${item.id}`} key={item.id}><div className="withdrawal-admin-main"><div><strong>{item.beneficiary_name || item.beneficiary_user_name || 'Beneficiário'}</strong><span>{item.beneficiary_user_id ? 'Representante' : 'Parceiro'}{item.trade_name || item.legal_name ? ` · ${item.trade_name || item.legal_name}` : ''}</span><small>{new Date(item.created_at).toLocaleString('pt-BR')} · {environmentLabel(item.financial_environment)}</small></div><div className="withdrawal-admin-amount"><strong>{money(item.amount_cents)}</strong><StatusBadge tone={item.status === 'PAID' ? 'success' : item.status === 'REJECTED' || item.status === 'CANCELLED' ? 'error' : 'warning'}>{statusLabel[item.status] || item.status}</StatusBadge></div></div><div className="withdrawal-admin-details"><span>Tipo: {typeLabel(item.pix_key_type)}</span><span>Chave: <strong>{maskPix(item.pix_key)}</strong></span><span>Titular: {item.beneficiary_name || 'Não informado'}</span>{item.proof_storage_key && <span>Comprovante registrado</span>}{item.payment_reference && <span>Referência: {item.payment_reference}</span>}<button className="admin-copy-pix" type="button" disabled={!item.pix_key} onClick={() => { if (item.pix_key) void navigator.clipboard?.writeText(item.pix_key) }}>Copiar chave completa</button></div><div className="admin-actions">{item.status === 'REQUESTED' && <><Button type="button" onClick={() => setAction({ item, status: 'PAID' })}>Aprovar e concluir saque</Button><Button variant="secondary" type="button" onClick={() => setAction({ item, status: 'REJECTED' })}>Recusar saque</Button></>}{item.status === 'APPROVED' && <><Button type="button" onClick={() => setAction({ item, status: 'PAID' })}>Concluir saque</Button><Button variant="secondary" type="button" onClick={() => setAction({ item, status: 'CANCELLED' })}>Cancelar saque</Button></>}</div></Card>)}</div>
    <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    {action && <ActionModal item={action.item} action={action.status} busy={busy} onClose={() => { if (!busy) setAction(null) }} onConfirm={(reason, paymentReference) => void change(action.status, action.item, reason, paymentReference)} />}
  </div></DashboardFrame>
}
