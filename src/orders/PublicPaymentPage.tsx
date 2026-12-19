import { useEffect, useState } from 'react'
import { BrandLogo } from '../components/BrandLogo'
import { getPaymentPresentation, type PaymentPresentation } from './payment-messages'
import { paymentCreatedMessage, PaymentMethodPanel, PaymentStatusNotice, type CardSubmitData, type PaymentRecord } from './OrderPages'
import { useSuccessCelebration } from '../components/SuccessCelebration'
import '../checkout.css'
import { vehicleIdentificationLabel } from '../shared/vehicle-identification'

type PublicOrder = { id: string; commercialNumber: string; serviceCode?: string; serviceName: string; vehiclePlate?: string; vehicleCategory?: string; vehicleModel?: string; totalCents: number; financialStatus: string; environment: string; payment?: PaymentRecord | null }

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) } })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) { const error = new Error(String(body.message || body.error || 'Não foi possível continuar o pagamento.')) as Error & { code?: string; payment?: PaymentRecord }; error.code = typeof body.error === 'string' ? body.error : undefined; error.payment = body.payment; throw error }
  return body as T
}
export function PublicPaymentPage({ token }: { token: string }) {
  const [order, setOrder] = useState<PublicOrder | null>(null)
  const [methods, setMethods] = useState<string[]>([])
  const [publicKey, setPublicKey] = useState<string | null>(null)
  const [selectedMethod, setSelectedMethod] = useState<'PIX' | 'CARD'>('PIX')
  const [payerEmail, setPayerEmail] = useState('')
  const [payment, setPayment] = useState<PaymentRecord | null>(null)
  const [paymentFeedback, setPaymentFeedback] = useState<PaymentPresentation | null>(null)
  const [message, setMessage] = useState('Carregando pagamento…')
  const [busy, setBusy] = useState(false)
  const [idempotencyKeys, setIdempotencyKeys] = useState(() => ({ PIX: crypto.randomUUID(), CARD: crypto.randomUUID() }))
  const load = () => {
    void request<{ order: PublicOrder; paymentMethods: string[]; mercadoPagoPublicKey?: string | null }>(`/api/orders/public-payment/${encodeURIComponent(token)}`).then((result) => {
      const currentPayment = result.order.payment || null
      setOrder({ ...result.order, vehiclePlate: vehicleIdentificationLabel({ category: result.order.vehicleCategory, model: result.order.vehicleModel, plate: result.order.vehiclePlate }) }); setPayment(currentPayment); setPaymentFeedback(currentPayment ? getPaymentPresentation({ status: currentPayment.status, statusDetail: currentPayment.statusDetail || currentPayment.status_detail, financialStatus: result.order.financialStatus }) : null)
      setMethods(result.paymentMethods || []); setPublicKey(result.mercadoPagoPublicKey || null); setSelectedMethod((result.paymentMethods || []).includes('PIX') ? 'PIX' : 'CARD'); setMessage('')
    }).catch((error) => setMessage(error instanceof Error ? error.message : 'Link de pagamento indisponível.'))
  }
  useEffect(() => { load() }, [token])
  const reconcile = async () => {
    if (!payment?.id) return
    setBusy(true); setMessage('Verificando pagamento com o Mercado Pago…')
    try { const result = await request<{ reconciliation?: { confirmed?: boolean } }>(`/api/orders/public-payment/${encodeURIComponent(token)}/reconcile`, { method: 'POST', body: JSON.stringify({ paymentId: payment.id }) }); setMessage(result.reconciliation?.confirmed ? 'Pagamento confirmado.' : 'O Mercado Pago ainda não confirmou o pagamento.'); load() } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível verificar o pagamento.') } finally { setBusy(false) }
  }
  const pay = async (method: 'PIX' | 'CARD', card?: CardSubmitData) => {
    if (!payerEmail) { setMessage('Informe o e-mail do pagador para continuar.'); return }
    setBusy(true); setPaymentFeedback(null); setMessage(method === 'PIX' ? `Gerando Pix${order?.environment === 'PRODUCTION' ? '' : ' em ambiente de teste'}…` : `Enviando cartão tokenizado${order?.environment === 'PRODUCTION' ? '' : ' em ambiente de teste'}…`)
    try {
      const result = await request<{ payment?: PaymentRecord; message?: string }>(`/api/orders/public-payment/${encodeURIComponent(token)}/payment`, { method: 'POST', body: JSON.stringify({ method, idempotencyKey: idempotencyKeys[method], payerEmail, ...(card ? { cardToken: card.token, paymentMethodId: card.payment_method_id, paymentMethodType: card.paymentMethodType, installments: card.installments || 1, payerIdentification: card.payer?.identification } : {}) }) })
      const currentPayment = result.payment || null; setPayment(currentPayment); setPaymentFeedback(currentPayment ? getPaymentPresentation({ status: currentPayment.status, statusDetail: currentPayment.statusDetail || currentPayment.status_detail, financialStatus: order?.financialStatus }) : null); setMessage(result.message || paymentCreatedMessage(order?.environment === 'PRODUCTION' ? 'PRODUCTION' : 'TEST'))
    } catch (error) { const typed = error as Error & { code?: string; payment?: PaymentRecord }; setIdempotencyKeys((current) => ({ ...current, [method]: crypto.randomUUID() })); if (typed.payment) setPayment(typed.payment); setPaymentFeedback(getPaymentPresentation({ errorCode: typed.code, status: typed.payment?.status, statusDetail: typed.payment?.statusDetail || typed.payment?.status_detail })); setMessage(typed.code === 'PAYMENT_ATTEMPT_REQUIRES_RECONCILIATION' ? 'Já existe uma tentativa em andamento. Verifique o pagamento antes de tentar novamente.' : ''); if (typed.code !== 'PAYMENT_ATTEMPT_REQUIRES_RECONCILIATION') throw error } finally { setBusy(false) }
  }
  const paid = order?.financialStatus === 'PAID'
  useSuccessCelebration(paid ? `payment:public:${token}:${payment?.id || 'confirmed'}` : undefined, Boolean(paid))
  if (!order) return <main className="checkout-shell"><section className="checkout-card"><BrandLogo /><p className="auth-muted" role="status">{message}</p></section></main>
  const presentation = paid ? getPaymentPresentation({ status: payment?.status, statusDetail: payment?.statusDetail || payment?.status_detail, financialStatus: order.financialStatus }) : paymentFeedback
  return <main className="checkout-shell"><section className="checkout-card"><header className="checkout-header"><BrandLogo /><span>Pagamento seguro · ambiente {order.environment === 'PRODUCTION' ? 'de produção' : 'de teste'}</span></header><p className="auth-kicker">PAGAMENTO DO PEDIDO</p><h1>{order.serviceName}</h1><div className="checkout-meta"><span>Pedido <strong>{order.commercialNumber}</strong></span>{order.vehiclePlate && <span>Veículo <strong>{order.vehiclePlate}</strong></span>}</div><div className="checkout-total"><span>Valor a pagar</span><strong>R$ {(Number(order.totalCents) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></div>{!paid && <>{order.environment === 'TEST' && <p className="test-environment-banner">Ambiente de teste. Nenhuma transferência bancária real deve ser realizada.</p>}<label className="auth-field"><span>E-mail do pagador</span><input type="email" value={payerEmail} onChange={(event) => setPayerEmail(event.target.value)} autoComplete="email" required /></label>{presentation && <PaymentStatusNotice presentation={presentation} amountCents={order.totalCents} method={payment?.method} onReconcile={reconcile} />}</>}{paid ? <div className="payment-confirmation"><h2>Pagamento confirmado!</h2><p>{order.serviceCode === 'VEHICLE_TRANSFER' ? 'Para iniciarmos seu atendimento, autorize nossa procuração digital e informe os dados do comprador.' : 'Sua solicitação foi recebida. A equipe seguirá com a próxima etapa da regularização.'}</p><p>Pedido <strong>{order.commercialNumber}</strong></p><p>Guarde esta referência para falar com o atendimento. O acompanhamento não exige uma conta criada previamente.</p></div> : <PaymentMethodPanel environment={order.environment === 'PRODUCTION' ? 'PRODUCTION' : 'TEST'} methods={methods} selectedMethod={selectedMethod} onSelectMethod={setSelectedMethod} payment={payment} publicKey={publicKey} amountCents={order.totalCents} busy={busy} paid={paid} financialStatus={order.financialStatus} onCreatePayment={pay} onReconcile={reconcile} />}{!paid && methods.length === 0 && <div className="payment-empty-state"><h2>Pagamento indisponível</h2><p>Não há formas de pagamento habilitadas para este pedido. Fale com a equipe para continuar sua regularização.</p></div>}{message && <p className="auth-muted" role="status">{message}</p>}<p className="checkout-legal">Os valores e condições são os registrados no pedido. Este link não permite alterar o orçamento nem acessar documentos privados.</p></section></main>
}
