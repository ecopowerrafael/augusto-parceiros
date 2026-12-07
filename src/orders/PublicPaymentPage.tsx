import { useEffect, useState } from 'react'
import { BrandLogo } from '../components/BrandLogo'
import { MercadoPagoCardBrick } from './OrderPages'
import '../checkout.css'

type PublicOrder = { id: string; commercialNumber: string; serviceName: string; vehiclePlate?: string | null; totalCents: number; financialStatus: string; environment: string }
type PaymentData = { method: 'PIX' | 'CARD'; idempotencyKey: string; payerEmail?: string; cardToken?: string; paymentMethodId?: string; paymentMethodType?: string; installments?: number; payerIdentification?: { type: string; number: string } }
const money = (cents: number) => `R$ ${(Number(cents) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) } })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(String(body.message || body.error || 'Não foi possível continuar o pagamento.'))
  return body as T
}

export function PublicPaymentPage({ token }: { token: string }) {
  const [order, setOrder] = useState<PublicOrder | null>(null)
  const [methods, setMethods] = useState<string[]>([])
  const [publicKey, setPublicKey] = useState<string | null>(null)
  const [selectedMethod, setSelectedMethod] = useState<'PIX' | 'CARD'>('PIX')
  const [payerEmail, setPayerEmail] = useState('')
  const [payment, setPayment] = useState<Record<string, unknown> | null>(null)
  const [message, setMessage] = useState('Carregando pagamento…')
  const [busy, setBusy] = useState(false)
  const [idempotencyKey] = useState(() => crypto.randomUUID())

  useEffect(() => {
    void request<{ order: PublicOrder; paymentMethods: string[]; mercadoPagoPublicKey?: string | null }>(`/api/orders/public-payment/${encodeURIComponent(token)}`).then((result) => {
      setOrder(result.order)
      setMethods(result.paymentMethods || [])
      setPublicKey(result.mercadoPagoPublicKey || null)
      setSelectedMethod((result.paymentMethods || []).includes('PIX') ? 'PIX' : 'CARD')
      setMessage('')
    }).catch((error) => setMessage(error instanceof Error ? error.message : 'Link de pagamento indisponível.'))
  }, [token])

  const pay = async (data: Partial<PaymentData> = {}) => {
    if (!order || !payerEmail) { setMessage('Informe o e-mail do pagador para continuar.'); return }
    setBusy(true); setMessage('Preparando pagamento seguro…')
    try {
      const result = await request<{ payment?: Record<string, unknown>; message?: string }>(`/api/orders/public-payment/${encodeURIComponent(token)}/payment`, { method: 'POST', body: JSON.stringify({ method: selectedMethod, idempotencyKey, payerEmail, ...data }) })
      setPayment(result.payment || null)
      setMessage(result.message || 'Pagamento preparado no ambiente de teste.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível preparar o pagamento.') } finally { setBusy(false) }
  }

  if (!order) return <main className="checkout-shell"><section className="checkout-card"><BrandLogo /><p className="auth-muted" role="status">{message}</p></section></main>
  const paid = String(order.financialStatus).toUpperCase() === 'PAID'
  return <main className="checkout-shell"><section className="checkout-card"><header className="checkout-header"><BrandLogo /><span>Pagamento seguro · ambiente {order.environment === 'PRODUCTION' ? 'de produção' : 'de teste'}</span></header><p className="auth-kicker">PAGAMENTO DO PEDIDO</p><h1>{order.serviceName}</h1><div className="checkout-meta"><span>Pedido <strong>{order.commercialNumber}</strong></span>{order.vehiclePlate && <span>Veículo <strong>{order.vehiclePlate}</strong></span>}</div><div className="checkout-total"><span>Valor a pagar</span><strong>{money(order.totalCents)}</strong></div>{paid ? <div className="payment-confirmation"><h2>Pagamento confirmado</h2><p>Este pedido já possui pagamento confirmado. O acompanhamento será liberado pela equipe.</p></div> : <><p className="test-environment-banner">Ambiente de teste. Nenhuma transferência bancária real deve ser realizada.</p><label className="auth-field"><span>E-mail do pagador</span><input type="email" value={payerEmail} onChange={(event) => setPayerEmail(event.target.value)} autoComplete="email" required /></label>{methods.length > 0 && <div className="payment-method-selector" role="tablist">{methods.includes('PIX') && <button type="button" className={selectedMethod === 'PIX' ? 'is-active' : ''} onClick={() => setSelectedMethod('PIX')}>Pix</button>}{methods.includes('CARD') && <button type="button" className={selectedMethod === 'CARD' ? 'is-active' : ''} onClick={() => setSelectedMethod('CARD')}>Cartão</button>}</div>}{selectedMethod === 'PIX' && <button className="auth-button checkout-primary" type="button" disabled={busy || Boolean(payment)} onClick={() => void pay()}>{busy ? 'Preparando…' : payment ? 'Pagamento preparado' : 'Gerar Pix de teste'}</button>}{selectedMethod === 'CARD' && publicKey && !payment && <MercadoPagoCardBrick publicKey={publicKey} amountCents={order.totalCents} onSubmit={async (data) => { await pay(data) }} />}{selectedMethod === 'CARD' && !publicKey && <p className="auth-muted">O cartão de teste ainda não está configurado para este ambiente.</p>}{payment && <div className="dashboard-notice" role="status"><strong>Pagamento preparado</strong><p>Conclua a etapa exibida pelo Mercado Pago. O status será confirmado somente pelo retorno autenticado do provedor.</p>{typeof payment.pixQrCode === 'string' && <code>{payment.pixQrCode}</code>}</div>}</>}{message && <p className="auth-muted" role="status">{message}</p>}<p className="checkout-legal">Os valores e condições são os registrados no pedido. Este link não permite alterar o orçamento nem acessar documentos privados.</p></section></main>
}
