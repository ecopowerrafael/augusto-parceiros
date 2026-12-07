import { useEffect, useState, type FormEvent } from 'react'

export type PartnerFinancialSummary = { grossCommercialCents?: number; partnerHonorariaCents?: number; platformDueCents?: number; externallyRetainedCents?: number }
type ContractingMode = 'PARTNER_CUSTOMER_PAYMENT_LINK' | 'PARTNER_NET_PAYMENT'
type ExistingOrder = { id: string; contractingMode?: ContractingMode; financialStatus?: string }
type CustomerForm = { name: string; document: string; whatsapp: string; email: string }
type ContractError = Error & { fieldErrors?: Record<string, string> }
const technicalErrorMessages: Record<string, string> = {
  PARTNER_CONTRACT_DATA_INVALID: 'Confira os dados da contratação.',
  CUSTOMER_IDENTIFICATION_REQUIRED: 'Informe o nome do cliente.',
  PARTNER_NET_MODE_UNAVAILABLE: 'O pagamento líquido não está disponível para este orçamento.',
  BUDGET_NOT_CONTRACTABLE: 'Este orçamento não está disponível para contratação.',
  BUDGET_EXPIRED: 'Este orçamento expirou. Gere uma nova avaliação para continuar.',
  ORDER_ALREADY_CONTRACTED: 'Este orçamento já possui uma contratação em andamento.',
  SERVICE_NOT_AVAILABLE: 'Este serviço não está disponível para contratação no momento.',
}

async function api<T>(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  const csrf = sessionStorage.getItem('doc_motor_csrf')
  if (csrf) headers.set('X-CSRF-Token', csrf)
  const response = await fetch(path, { ...options, headers, credentials: 'include' })
  const body = await response.json().catch(() => ({})) as Record<string, unknown>
  if (body.csrfToken) sessionStorage.setItem('doc_motor_csrf', String(body.csrfToken))
  if (!response.ok) {
    const errorCode = typeof body.error === 'string' ? body.error : ''
    const error = new Error(String(body.message || technicalErrorMessages[errorCode] || 'Não foi possível criar a contratação.')) as ContractError
    if (body.fieldErrors && typeof body.fieldErrors === 'object' && !Array.isArray(body.fieldErrors)) {
      error.fieldErrors = Object.fromEntries(Object.entries(body.fieldErrors).filter(([, value]) => typeof value === 'string')) as Record<string, string>
    }
    throw error
  }
  return body as T
}

const money = (value: unknown) => 'R$ ' + (Number(value || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
const copyText = async (value: string) => {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(value); return true }
    const input = document.createElement('textarea'); input.value = value; input.setAttribute('readonly', ''); input.style.position = 'fixed'; input.style.opacity = '0'; document.body.appendChild(input); input.select(); const copied = document.execCommand('copy'); input.remove(); return copied
  } catch { return false }
}

function normalizeCustomer(customer: CustomerForm) {
  return { name: customer.name.trim(), document: customer.document.trim(), whatsapp: customer.whatsapp.trim(), email: customer.email.trim() }
}

function validateCustomer(customer: CustomerForm) {
  const normalized = normalizeCustomer(customer)
  const fieldErrors: Record<string, string> = {}
  if (normalized.name.length < 2) fieldErrors.name = 'Informe o nome do cliente.'
  if (normalized.document && (normalized.document.length < 3 || normalized.document.length > 32)) fieldErrors.document = 'Confira o CPF/CNPJ informado.'
  if (normalized.whatsapp && (normalized.whatsapp.length < 8 || normalized.whatsapp.length > 32)) fieldErrors.whatsapp = 'Informe um WhatsApp válido.'
  if (normalized.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.email)) fieldErrors.email = 'Informe um e-mail válido.'
  return { normalized, fieldErrors }
}

function customerPayload(customer: CustomerForm) {
  const normalized = normalizeCustomer(customer)
  return {
    name: normalized.name,
    ...(normalized.document ? { document: normalized.document } : {}),
    ...(normalized.whatsapp ? { whatsapp: normalized.whatsapp } : {}),
    ...(normalized.email ? { email: normalized.email } : {}),
  }
}

export function PartnerBudgetActions({ budgetId, financialSummary, existingOrder }: { budgetId: string; financialSummary?: PartnerFinancialSummary | null; existingOrder?: ExistingOrder | null }) {
  const [open, setOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [mode, setMode] = useState<ContractingMode>(existingOrder?.contractingMode || 'PARTNER_CUSTOMER_PAYMENT_LINK')
  const [customer, setCustomer] = useState<CustomerForm>({ name: '', document: '', whatsapp: '', email: '' })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [paymentUrl, setPaymentUrl] = useState('')
  const [orderId, setOrderId] = useState('')

  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) setOpen(false) }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', closeOnEscape)
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', closeOnEscape) }
  }, [busy, open])

  const choose = (nextMode: ContractingMode) => { setMode(nextMode); setMessage(''); setFieldErrors({}); setPaymentUrl('') }
  const openContract = () => { choose(existingOrder?.contractingMode || 'PARTNER_CUSTOMER_PAYMENT_LINK'); setDetailsOpen(false); setOpen(true) }
  const closeContract = () => { if (!busy) setOpen(false) }
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setMessage(''); setFieldErrors({})
    if (!existingOrder) {
      const validation = validateCustomer(customer)
      if (Object.keys(validation.fieldErrors).length > 0) { setFieldErrors(validation.fieldErrors); setDetailsOpen(true); return }
    }
    setBusy(true); setPaymentUrl('')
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
      const result = await api<{ order?: { id?: string }; paymentUrl?: string }>('/api/orders/partner/from-budget/' + encodeURIComponent(budgetId), { method: 'POST', body: JSON.stringify({ acceptTerms: true, termsVersion: terms.version, privacyVersion: privacy.version, idempotencyKey: crypto.randomUUID(), contractingMode: mode, customer: customerPayload(customer) }) })
      const createdOrderId = String(result.order?.id || '')
      setOrderId(createdOrderId)
      if (mode === 'PARTNER_NET_PAYMENT' && createdOrderId) { window.location.assign(`/parceiro/pedido/${encodeURIComponent(createdOrderId)}/pagamento`); return }
      const absolute = result.paymentUrl ? new URL(result.paymentUrl, window.location.origin).toString() : ''
      setPaymentUrl(absolute)
      const copied = absolute ? await copyText(absolute) : false
      setMessage(absolute ? (copied ? 'Link seguro criado e copiado.' : 'Link seguro criado. Copie ou compartilhe abaixo.') : 'Pedido criado. O link de pagamento ficará disponível para o cliente.')
    } catch (error) {
      const contractError = error as ContractError
      setFieldErrors(contractError.fieldErrors || {})
      if (contractError.fieldErrors && Object.keys(contractError.fieldErrors).length > 0) setDetailsOpen(true)
      setMessage(error instanceof Error ? error.message : 'Não foi possível criar a contratação.')
    } finally { setBusy(false) }
  }

  const errorFor = (field: string) => fieldErrors[field] ? <small className="field-error" role="alert">{fieldErrors[field]}</small> : null
  const triggerLabel = existingOrder ? 'Retomar contratação' : 'Contratar serviço'
  return <div className="partner-budget-actions">
    <button className="auth-button auth-button-small partner-contract-trigger" type="button" onClick={openContract}>{triggerLabel}</button>
    {open && <div className="partner-contract-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeContract() }}>
      <section className="partner-contract-modal" role="dialog" aria-modal="true" aria-labelledby={`partner-contract-title-${budgetId}`} onMouseDown={(event) => event.stopPropagation()}>
        <header className="partner-contract-modal-header"><div><p className="auth-kicker">CONTRATAÇÃO</p><h2 id={`partner-contract-title-${budgetId}`}>Contratar serviço</h2><p className="auth-muted">Escolha quem fará o pagamento deste pedido.</p></div><button className="partner-contract-modal-close" type="button" aria-label="Fechar contratação" onClick={closeContract}>×</button></header>
        {!existingOrder && <div className="partner-contract-options" aria-label="Escolha como contratar">
          <button className={'partner-contract-option' + (mode === 'PARTNER_CUSTOMER_PAYMENT_LINK' ? ' is-selected' : '')} type="button" aria-pressed={mode === 'PARTNER_CUSTOMER_PAYMENT_LINK'} onClick={() => choose('PARTNER_CUSTOMER_PAYMENT_LINK')}><strong>Meu cliente vai pagar</strong><span>Gere um link para pagamento integral.</span></button>
          <button className={'partner-contract-option' + (mode === 'PARTNER_NET_PAYMENT' ? ' is-selected' : '')} type="button" aria-pressed={mode === 'PARTNER_NET_PAYMENT'} onClick={() => choose('PARTNER_NET_PAYMENT')}><strong>Eu vou pagar</strong><span>Pague somente o valor líquido, sem seus honorários.</span></button>
        </div>}
        {mode === 'PARTNER_NET_PAYMENT' && financialSummary && <div className="partner-financial-summary" aria-label="Resumo financeiro do pagamento líquido"><span>Valor integral <strong>{money(financialSummary.grossCommercialCents)}</strong></span><span>Honorários próprios <strong>{money(financialSummary.partnerHonorariaCents)}</strong></span><span>Valor líquido a pagar <strong>{money(financialSummary.platformDueCents)}</strong></span><small>Honorários externos não entram na carteira ou no saldo sacável.</small></div>}
        {existingOrder?.contractingMode === 'PARTNER_NET_PAYMENT' ? <div className="partner-contract-modal-actions"><p className="auth-muted">Este pedido já foi criado e aguarda o pagamento líquido.</p><a className="auth-button" href={'/parceiro/pedido/' + encodeURIComponent(existingOrder.id) + '/pagamento'}>Ir para o checkout</a></div> : <form className="partner-budget-checkout-form" onSubmit={submit}>
          {!existingOrder && <label className="auth-field"><span>Nome do cliente</span><input required minLength={2} value={customer.name} onChange={(event) => setCustomer((current) => ({ ...current, name: event.target.value }))} />{errorFor('name')}</label>}
          {!existingOrder && <details className="partner-contract-complementary" open={detailsOpen} onToggle={(event) => setDetailsOpen(event.currentTarget.open)}><summary>Dados complementares (opcionais)</summary><div className="partner-contract-complementary-fields"><label className="auth-field"><span>CPF/CNPJ</span><input value={customer.document} onChange={(event) => setCustomer((current) => ({ ...current, document: event.target.value }))} />{errorFor('document')}</label><label className="auth-field"><span>WhatsApp</span><input value={customer.whatsapp} onChange={(event) => setCustomer((current) => ({ ...current, whatsapp: event.target.value }))} />{errorFor('whatsapp')}</label><label className="auth-field"><span>E-mail do cliente</span><input type="email" value={customer.email} onChange={(event) => setCustomer((current) => ({ ...current, email: event.target.value }))} />{errorFor('email')}</label></div></details>}
          <p className="auth-muted">O cliente é mantido no snapshot do pedido. Os termos e suas versões serão registrados antes da contratação.</p>
          <button className="auth-button" type="submit" disabled={busy}>{busy ? 'Processando…' : existingOrder ? 'Gerar novo link' : mode === 'PARTNER_NET_PAYMENT' ? 'Confirmar e ir para pagamento' : 'Confirmar e gerar link'}</button>
          {message && <p className="auth-muted" role="status">{message}</p>}
          {paymentUrl && <div className="builder-inline partner-payment-link-actions"><a className="auth-button auth-button-small auth-button-link" href={paymentUrl} target="_blank" rel="noreferrer">Abrir pagamento</a><a className="auth-button auth-button-small auth-button-link" href={'https://wa.me/?text=' + encodeURIComponent('Olá! Seu orçamento de regularização veicular está pronto. Confira os detalhes e realize o pagamento com segurança pelo link abaixo: ' + paymentUrl)} target="_blank" rel="noreferrer">Compartilhar pelo WhatsApp</a><button className="auth-button auth-button-small" type="button" onClick={() => { void copyText(paymentUrl).then((copied) => setMessage(copied ? 'Link copiado.' : 'Não foi possível copiar automaticamente. Selecione e copie o link manualmente.')) }}>Copiar link</button></div>}
          {mode === 'PARTNER_NET_PAYMENT' && orderId && <a className="auth-button auth-button-small auth-button-link" href={'/parceiro/pedido/' + encodeURIComponent(orderId) + '/pagamento'}>Abrir checkout</a>}
        </form>}
      </section>
    </div>}
  </div>
}
