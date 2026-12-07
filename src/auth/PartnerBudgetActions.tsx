import { useState, type FormEvent } from 'react'

async function api<T>(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  const csrf = sessionStorage.getItem('doc_motor_csrf')
  if (csrf) headers.set('X-CSRF-Token', csrf)
  const response = await fetch(path, { ...options, headers, credentials: 'include' })
  const body = await response.json().catch(() => ({}))
  if (body.csrfToken) sessionStorage.setItem('doc_motor_csrf', body.csrfToken)
  if (!response.ok) throw new Error(String(body.message || body.error || 'Não foi possível criar a contratação.'))
  return body as T
}

export function PartnerBudgetActions({ budgetId }: { budgetId: string }) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<'PARTNER_CUSTOMER_PAYMENT_LINK' | 'PARTNER_NET_PAYMENT'>('PARTNER_CUSTOMER_PAYMENT_LINK')
  const [customer, setCustomer] = useState({ name: '', document: '', whatsapp: '', email: '' })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [paymentUrl, setPaymentUrl] = useState('')
  const [orderId, setOrderId] = useState('')
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage(''); setPaymentUrl('')
    try {
      const [terms, privacy] = await Promise.all([api<{ version: string }>('/api/legal/terms'), api<{ version: string }>('/api/legal/privacy')])
      const result = await api<{ order?: { id?: string }; paymentUrl?: string }>('/api/orders/partner/from-budget/' + encodeURIComponent(budgetId), { method: 'POST', body: JSON.stringify({ acceptTerms: true, termsVersion: terms.version, privacyVersion: privacy.version, idempotencyKey: crypto.randomUUID(), contractingMode: mode, customer }) })
      setOrderId(String(result.order?.id || ''))
      const absolute = result.paymentUrl ? new URL(result.paymentUrl, window.location.origin).toString() : ''
      setPaymentUrl(absolute)
      if (absolute) { try { await navigator.clipboard?.writeText(absolute) } catch { /* sharing remains available below */ } }
      setMessage(absolute ? 'Link seguro criado e copiado.' : 'Pedido criado. O pagamento líquido pode ser concluído pelo parceiro.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível criar a contratação.') } finally { setBusy(false) }
  }
  return <div className="partner-budget-actions"><button className="auth-button auth-button-small" type="button" onClick={() => setOpen((value) => !value)}>{open ? 'Fechar contratação' : 'Contratar pelo parceiro'}</button>{open && <form className="partner-budget-checkout-form" onSubmit={submit}><label className="auth-field"><span>Forma de contratação</span><select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}><option value="PARTNER_CUSTOMER_PAYMENT_LINK">Cliente paga pelo link</option><option value="PARTNER_NET_PAYMENT">Eu vou pagar o pedido</option></select></label><label className="auth-field"><span>Nome do cliente</span><input required value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} /></label><label className="auth-field"><span>CPF/CNPJ (opcional)</span><input value={customer.document} onChange={(event) => setCustomer({ ...customer, document: event.target.value })} /></label><label className="auth-field"><span>WhatsApp (opcional)</span><input value={customer.whatsapp} onChange={(event) => setCustomer({ ...customer, whatsapp: event.target.value })} /></label><label className="auth-field"><span>E-mail do cliente (opcional)</span><input type="email" value={customer.email} onChange={(event) => setCustomer({ ...customer, email: event.target.value })} /></label><p className="auth-muted">O cliente não é associado automaticamente a uma conta apenas pelo CPF. A ativação da conta ocorre por fluxo próprio.</p><button className="auth-button" type="submit" disabled={busy}>{busy ? 'Criando pedido…' : 'Confirmar contratação'}</button>{message && <p className="auth-muted" role="status">{message}</p>}{paymentUrl && <div className="builder-inline"><a className="auth-button auth-button-small auth-button-link" href={paymentUrl} target="_blank" rel="noreferrer">Abrir pagamento</a><a className="auth-button auth-button-small auth-button-link" href={`https://wa.me/?text=${encodeURIComponent(`Olá! Seu orçamento de regularização veicular está pronto. Confira os detalhes e realize o pagamento com segurança pelo link abaixo: ${paymentUrl}`)}`} target="_blank" rel="noreferrer">WhatsApp</a><button className="auth-button auth-button-small" type="button" onClick={() => void navigator.clipboard?.writeText(paymentUrl)}>Copiar link</button></div>}{mode === 'PARTNER_NET_PAYMENT' && orderId && <a className="auth-button auth-button-small auth-button-link" href={`/parceiro/pedido/${encodeURIComponent(orderId)}/pagamento`}>Pagar valor líquido</a>}</form>}</div>
}
