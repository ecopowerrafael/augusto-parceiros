import { useEffect, useState } from 'react'

type Api = { referral?: { referralCode?: string; status?: string; indications?: number; budgetsGenerated?: number; servicesContracted?: number; servicesCompleted?: number } }

const csrf = () => sessionStorage.getItem('doc_motor_csrf') || ''

async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  const token = csrf()
  if (token) headers.set('X-CSRF-Token', token)
  const response = await fetch(path, { ...options, headers, credentials: 'include' })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(String(body.error || 'Não foi possível atualizar o link de indicação.'))
  return body as T
}

export function PartnerReferralAdminPanel({ partnerId }: { partnerId: string }) {
  const [data, setData] = useState<Api['referral'] | null>(null)
  const [message, setMessage] = useState('Carregando indicações…')
  const load = () => { void api<Api>(`/api/admin/partners/${encodeURIComponent(partnerId)}/referral`).then((result) => { setData(result.referral || null); setMessage('') }).catch((error) => setMessage(error instanceof Error ? error.message : 'Não foi possível carregar as indicações.')) }
  useEffect(load, [partnerId])
  const toggle = async () => { if (!data) return; try { const result = await api<{ status: string }>(`/api/admin/partners/${encodeURIComponent(partnerId)}/referral`, { method: 'PATCH', body: JSON.stringify({ status: data.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' }) }); setData({ ...data, status: result.status }); setMessage(result.status === 'ACTIVE' ? 'Novas indicações habilitadas.' : 'Novas indicações desabilitadas; o histórico foi preservado.') } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível atualizar as indicações.') } }
  return <section className="dashboard-notice"><h3>Indicações e link comercial</h3>{message && <p className="auth-muted" role="status">{message}</p>}{data && <><p><strong>Link:</strong> https://docmotor.online/ref{data.referralCode}</p><p><strong>Situação:</strong> {data.status === 'ACTIVE' ? 'Habilitado' : 'Desabilitado'}</p><p>Indicações: {Number(data.indications || 0)} · Orçamentos: {Number(data.budgetsGenerated || 0)} · Contratações: {Number(data.servicesContracted || 0)} · Concluídos: {Number(data.servicesCompleted || 0)}</p><button className="auth-button auth-button-small" type="button" onClick={() => void toggle()}>{data.status === 'ACTIVE' ? 'Desabilitar novas indicações' : 'Habilitar novas indicações'}</button></>}</section>
}
