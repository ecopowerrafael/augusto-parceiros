import { useState, type FormEvent } from 'react'

export type PartnerFinancialSummary = { grossCommercialCents?: number; partnerHonorariaCents?: number; platformDueCents?: number; externallyRetainedCents?: number }
type ExistingOrder = { id: string; contractingMode?: 'PARTNER_CUSTOMER_PAYMENT_LINK' | 'PARTNER_NET_PAYMENT'; financialStatus?: string }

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

const money = (value: unknown) => 'R$ ' + (Number(value || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
const copyText = async (value: string) => {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(value); return true }
    const input = document.createElement('textarea'); input.value = value; input.setAttribute('readonly', ''); input.style.position = 'fixed'; input.style.opacity = '0'; document.body.appendChild(input); input.select(); const copied = document.execCommand('copy'); input.remove(); return copied
  } catch { return false }
}

export function PartnerBudgetActions({ budgetId, financialSummary, existingOrder }: { budgetId: string; financialSummary?: PartnerFinancialSummary | null; existingOrder?: ExistingOrder | null }) {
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
      if (existingOrder?.id) {
        if (existingOrder.contractingMode === 'PARTNER_NET_PAYMENT') {
          window.location.assign(`/parceiro/pedido/${encodeURIComponent(existingOrder.id)}/pagamento`)
          return
        }
        const existing = await api<{ paymentUrl?: string }>(`/api/orders/partner/${encodeURIComponent(existingOrder.id)}/payment-link`, { method: 'POST', body: JSON.stringify({}) })
        const existingUrl = existing.paymentUrl ? new URL(existing.paymentUrl, window.location.origin).toString() : ''
        setPaymentUrl(existingUrl)
        setMessage(existingUrl ? 'Novo link seguro criado. Copie ou compartilhe abaixo.' : 'Não foi possível gerar o link.')
        return
      }
      const [terms, privacy] = await Promise.all([api<{ version: string }>('/api/legal/terms'), api<{ version: string }>('/api/legal/privacy')])
      const result = await api<{ order?: { id?: string }; paymentUrl?: string }>('/api/orders/partner/from-budget/' + encodeURIComponent(budgetId), { method: 'POST', body: JSON.stringify({ acceptTerms: true, termsVersion: terms.version, privacyVersion: privacy.version, idempotencyKey: crypto.randomUUID(), contractingMode: mode, customer }) })
      setOrderId(String(result.order?.id || ''))
      const absolute = result.paymentUrl ? new URL(result.paymentUrl, window.location.origin).toString() : ''
      setPaymentUrl(absolute)
      const copied = absolute ? await copyText(absolute) : false
      setMessage(absolute ? (copied ? 'Link seguro criado e copiado.' : 'Link seguro criado. Copie ou compartilhe abaixo.') : 'Pedido criado. O pagamento líquido pode ser concluído pelo parceiro.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível criar a contratação.') } finally { setBusy(false) }
  }
  const choose = (nextMode: 'PARTNER_CUSTOMER_PAYMENT_LINK' | 'PARTNER_NET_PAYMENT') => { setMode(nextMode); setOpen(true); setMessage(''); setPaymentUrl('') }
  return <div className="partner-budget-actions">
     {existingOrder ? <div className="partner-existing-order-actions" aria-label="Retomar pedido pendente"><p className="auth-muted">Este orçamento já possui um pedido aguardando pagamento.</p><button className="partner-contract-option is-selected" type="button" onClick={() => choose(existingOrder.contractingMode || 'PARTNER_CUSTOMER_PAYMENT_LINK')}>{existingOrder.contractingMode === 'PARTNER_NET_PAYMENT' ? 'Continuar pagamento líquido' : 'Gerar novo link para o cliente'}</button></div> : <div className="partner-contract-options" aria-label="Escolha como contratar">
      <button className={'partner-contract-option' + (mode === 'PARTNER_CUSTOMER_PAYMENT_LINK' && open ? ' is-selected' : '')} type="button" onClick={() => choose('PARTNER_CUSTOMER_PAYMENT_LINK')}><strong>Meu cliente vai pagar</strong><span>Gere um link seguro para pagamento sem login.</span></button>
      <button className={'partner-contract-option' + (mode === 'PARTNER_NET_PAYMENT' && open ? ' is-selected' : '')} type="button" onClick={() => choose('PARTNER_NET_PAYMENT')}><strong>Eu vou pagar o pedido</strong><span>Pague o valor líquido pela sua sessão.</span></button>
     </div>}
    {open && <form className="partner-budget-checkout-form" onSubmit={submit}>
      <p className="auth-kicker">CONFIRME A CONTRATAÇÃO</p>
      {mode === 'PARTNER_NET_PAYMENT' && financialSummary && <div className="partner-financial-summary" aria-label="Resumo financeiro do pagamento líquido"><span>Valor comercial integral <strong>{money(financialSummary.grossCommercialCents)}</strong></span><span>Honorários próprios <strong>{money(financialSummary.partnerHonorariaCents)}</strong></span><span>Valor líquido a pagar <strong>{money(financialSummary.platformDueCents)}</strong></span><small>Honorários retidos externamente não entram no saldo sacável.</small></div>}
      {!existingOrder && <label className="auth-field"><span>Nome do cliente</span><input required value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} /></label>}
      <label className="auth-field"><span>CPF/CNPJ (opcional)</span><input value={customer.document} onChange={(event) => setCustomer({ ...customer, document: event.target.value })} /></label>
      <label className="auth-field"><span>WhatsApp (opcional)</span><input value={customer.whatsapp} onChange={(event) => setCustomer({ ...customer, whatsapp: event.target.value })} /></label>
      <label className="auth-field"><span>E-mail do cliente (opcional)</span><input type="email" value={customer.email} onChange={(event) => setCustomer({ ...customer, email: event.target.value })} /></label>
      <p className="auth-muted">O cliente é mantido no snapshot do pedido; não é associado automaticamente a uma conta pelo CPF/CNPJ.</p>
      {existingOrder?.contractingMode === 'PARTNER_NET_PAYMENT' ? <a className="auth-button auth-button-link" href={'/parceiro/pedido/' + encodeURIComponent(existingOrder.id) + '/pagamento'}>Continuar para pagamento</a> : <button className="auth-button" type="submit" disabled={busy}>{busy ? 'Processando…' : existingOrder ? 'Gerar novo link' : mode === 'PARTNER_NET_PAYMENT' ? 'Confirmar e pagar valor líquido' : 'Confirmar e gerar link'}</button>}
      {message && <p className="auth-muted" role="status">{message}</p>}
      {paymentUrl && <div className="builder-inline"><a className="auth-button auth-button-small auth-button-link" href={paymentUrl} target="_blank" rel="noreferrer">Abrir pagamento</a><a className="auth-button auth-button-small auth-button-link" href={'https://wa.me/?text=' + encodeURIComponent('Olá! Seu orçamento de regularização veicular está pronto. Confira os detalhes e realize o pagamento com segurança pelo link abaixo: ' + paymentUrl)} target="_blank" rel="noreferrer">WhatsApp</a><button className="auth-button auth-button-small" type="button" onClick={() => { void copyText(paymentUrl).then((copied) => setMessage(copied ? 'Link copiado.' : 'Não foi possível copiar automaticamente. Selecione e copie o link manualmente.')) }}>Copiar link</button></div>}
      {mode === 'PARTNER_NET_PAYMENT' && orderId && <a className="auth-button auth-button-small auth-button-link" href={'/parceiro/pedido/' + encodeURIComponent(orderId) + '/pagamento'}>Pagar valor líquido</a>}
    </form>}
  </div>
}
