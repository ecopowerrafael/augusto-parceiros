import { useEffect, useState } from 'react'
import { PowerOfAttorneyClientCard } from './OperationalDocumentsClientPanel'

type Payload = { order: { financialStatus: string; operationalStatus: string; vehiclePlate?: string }; operationalRequests?: Array<{ id: string; documentCode: string; documentName: string; status: string }>; documents: Array<{ id: string; documentCode: string; documentName: string; status: string; direction?: string; contentType?: string }>; operationalData?: { data?: Record<string, unknown> } }

const loadOrder = async (orderId: string) => {
  const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { credentials: 'include' })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(String(body.error || 'Não foi possível carregar a procuração.'))
  return body as Payload
}

export function PowerOfAttorneyClientPanel({ orderId }: { orderId: string }) {
  const [data, setData] = useState<Payload | null>(null)
  const [message, setMessage] = useState('Carregando procuração…')
  useEffect(() => { void loadOrder(orderId).then((result) => { setData(result); setMessage('') }).catch((error) => setMessage(error instanceof Error ? error.message : 'Não foi possível carregar a procuração.')) }, [orderId])
  if (!data) return <section className="checkout-card"><p className="auth-muted" role="status">{message}</p></section>
  if (data.order.financialStatus !== 'PAID' || ['COMPLETED', 'CANCELLED'].includes(data.order.operationalStatus)) return null
  const address = (data.operationalData?.data?.endereco as Record<string, string> | undefined) || {}
  const addressReady = Boolean(address.cep && address.logradouro && address.numero && address.bairro && address.municipio && address.uf)
  return <PowerOfAttorneyClientCard orderId={orderId} documents={data.documents} requests={data.operationalRequests || []} addressReady={addressReady} vehiclePlate={data.order.vehiclePlate} existingData={data.operationalData?.data || {}} onGenerated={() => { void loadOrder(orderId).then(setData) }} />
}
