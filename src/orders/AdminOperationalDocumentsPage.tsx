import { useEffect, useState } from 'react'
import { DashboardFrame, type User } from '../auth/AuthPages'
import { AdminOrderDocumentPanel } from './AdminOrderDocumentPanel'
import { DocumentExtractionPanel } from './DocumentExtractionPanel'
import { DocumentGenerationPanel } from './DocumentGenerationPanel'
import { OcrDiagnosticPanel } from './OcrDiagnosticPanel'
import { financialStatusLabel, operationalStatusLabel } from './statuses'

const api = async <T,>(path: string) => {
  const response = await fetch(path, { credentials: 'include' }); const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(String(body.error || 'Não foi possível carregar os pedidos.'))
  return body as T
}

type Row = { id: string; commercial_number: string; service_name: string; operational_status: string; financial_status: string; client_name?: string }

export function AdminOperationalDocumentsPage({ user }: { user: User }) {
  const [orders, setOrders] = useState<Row[]>([]); const [selected, setSelected] = useState<Row | null>(null); const [message, setMessage] = useState('Carregando pedidos…')
  useEffect(() => { void api<{ items: Row[] }>('/api/orders/admin/list?page=1&pageSize=100').then((result) => { setOrders(result.items || []); setMessage('') }).catch((error) => setMessage(error instanceof Error ? error.message : 'Não foi possível carregar os pedidos.')) }, [])
  return <DashboardFrame user={user} title="DOCUMENTOS OPERACIONAIS"><p className="auth-muted">Solicite documentos, envie arquivos ao responsável e revise o histórico sem expor o armazenamento privado.</p><OcrDiagnosticPanel orderId={selected?.id} />{message && <p role="status" className="auth-muted">{message}</p>}<div className="admin-table">{orders.map((order) => <article className="admin-row" key={order.id}><div><strong>{order.commercial_number}</strong><span>{order.service_name} · {order.client_name || 'Cliente não vinculado'}</span><small>{operationalStatusLabel(order.operational_status)} · {financialStatusLabel(order.financial_status)}</small></div><button className="auth-button auth-button-small" type="button" onClick={() => setSelected(order)}>Gerenciar documentos</button></article>)}</div>{selected && <section className="dashboard-notice"><button className="auth-button auth-button-small" type="button" onClick={() => setSelected(null)}>Fechar</button><AdminOrderDocumentPanel orderId={selected.id} orderNumber={selected.commercial_number} /><DocumentExtractionPanel orderId={selected.id} /><DocumentGenerationPanel orderId={selected.id} /></section>}</DashboardFrame>
}
