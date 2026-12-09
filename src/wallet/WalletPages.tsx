import { useEffect, useState } from 'react'
import { DashboardFrame, type User } from '../auth/AuthPages'
import { PartnerFinancialDashboard } from './PartnerFinancialDashboard'

const money = (value: unknown) => `R$ ${(Number(value || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
const api = async <T,>(path: string, options: RequestInit = {}) => { const headers = new Headers(options.headers); headers.set('Content-Type', 'application/json'); const csrf = sessionStorage.getItem('doc_motor_csrf'); if (csrf) headers.set('X-CSRF-Token', csrf); const response = await fetch(path, { ...options, headers, credentials: 'include' }); const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(String(body.error || 'Não foi possível concluir a operação.')); if (body.csrfToken) sessionStorage.setItem('doc_motor_csrf', body.csrfToken); return body as T }

type Withdrawal = { id: string; legal_name?: string; trade_name?: string; amount_cents: number; status: string; pix_key?: string; beneficiary_name?: string; rejection_reason?: string; created_at: string }

export function PartnerWalletPage({ user }: { user: User }) { return <PartnerFinancialDashboard user={user} view="wallet" /> }

export function AdminWithdrawalsPage({ user }: { user: User }) {
  const [items, setItems] = useState<Withdrawal[]>([]); const [message, setMessage] = useState('Carregando solicitações…')
  const load = () => { void api<{ items: Withdrawal[] }>('/api/wallet/admin/withdrawals').then((result) => { setItems(result.items || []); setMessage('') }).catch((error) => setMessage(error instanceof Error ? error.message : 'Não foi possível carregar os saques.')) }
  useEffect(load, [])
  const change = async (item: Withdrawal, status: string) => { const reason = status === 'REJECTED' ? window.prompt('Informe o motivo da recusa:') || '' : ''; try { await api(`/api/wallet/admin/withdrawals/${encodeURIComponent(item.id)}`, { method: 'PATCH', body: JSON.stringify({ status, reason }) }); setMessage('Solicitação atualizada.'); load() } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível atualizar a solicitação.') } }
  return <DashboardFrame user={user} title="SAQUES"><p className="auth-muted">Aprovação e pagamento são manuais. Nenhuma transferência bancária é executada automaticamente.</p>{message && <p role="status" className="auth-muted">{message}</p>}<div className="admin-table">{items.length === 0 ? <p className="auth-muted">Nenhuma solicitação de saque.</p> : items.map((item) => <article className="admin-row" key={item.id}><div><strong>{item.trade_name || item.legal_name || 'Parceiro'}</strong><span>{money(item.amount_cents)} · {item.status}</span><span>{item.beneficiary_name} · {item.pix_key}</span><small>{new Date(item.created_at).toLocaleString('pt-BR')}</small></div><div className="admin-actions">{item.status === 'REQUESTED' && <><button type="button" onClick={() => void change(item, 'APPROVED')}>Aprovar</button><button type="button" onClick={() => void change(item, 'REJECTED')}>Recusar</button></>}{item.status === 'APPROVED' && <button type="button" onClick={() => void change(item, 'PAID')}>Marcar como pago</button>}</div></article>)}</div></DashboardFrame>
}
