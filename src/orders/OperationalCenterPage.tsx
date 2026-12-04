import { useEffect, useState } from 'react'
import { DashboardFrame, type User } from '../auth/AuthPages'

type Task = { id: string; order_id: string; title: string; description?: string; status: string; priority: string; commercial_number: string; service_name: string }
type Notification = { id: string; title: string; body: string; read_at?: string | null; created_at: string }
type Metrics = { paidWaiting?: number; documentsPending?: number; documentsAwaitingReview?: number; signaturesPending?: number; processes?: number; stalled?: number; averageProcessingHours?: number | null; open?: number; inProgress?: number; done?: number }
type Responsible = { id: string; name: string }
const labels: Record<string, string> = { OPEN: 'Aberta', IN_PROGRESS: 'Em andamento', DONE: 'Concluída', URGENT: 'Urgente', HIGH: 'Alta', NORMAL: 'Normal', LOW: 'Baixa' }
const csrf = () => { const headers = new Headers({ 'Content-Type': 'application/json' }); const value = sessionStorage.getItem('doc_motor_csrf'); if (value) headers.set('X-CSRF-Token', value); return headers }

export function OperationalCenterPage({ user }: { user: User }) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [metrics, setMetrics] = useState<Metrics>({})
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [serviceCode, setServiceCode] = useState('')
  const [assignedUserId, setAssignedUserId] = useState('')
  const [responsibles, setResponsibles] = useState<Responsible[]>([])
  const [message, setMessage] = useState('Carregando tarefas…')
  const load = () => {
    setMessage('Carregando tarefas…')
    void Promise.all([
      fetch(`/api/admin/operational-center?${new URLSearchParams({ ...(status ? { status } : {}), ...(priority ? { priority } : {}), ...(serviceCode ? { serviceCode } : {}), ...(assignedUserId ? { assignedUserId } : {}) }).toString()}`, { credentials: 'include' }).then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(String(body.error || 'Não foi possível carregar a central.')); return body }),
      fetch('/api/notifications', { credentials: 'include' }).then((response) => response.ok ? response.json() : { items: [] })
    ]).then(([center, inbox]) => { setTasks(center.tasks || []); setMetrics(center.metrics || {}); setResponsibles(center.responsibles || []); setNotifications(inbox.items || []); setUnreadNotifications(Number(inbox.unread || 0)); setMessage('') }).catch((error) => setMessage(error instanceof Error ? error.message : 'Não foi possível carregar a central.'))
  }
  useEffect(load, [status])
  const update = async (id: string, nextStatus: string) => { const response = await fetch(`/api/admin/operational-center/tasks/${encodeURIComponent(id)}`, { method: 'PATCH', headers: csrf(), credentials: 'include', body: JSON.stringify({ status: nextStatus }) }); if (response.ok) load(); else setMessage('Não foi possível atualizar a tarefa.') }
  const markRead = async (id: string) => { const response = await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH', headers: csrf(), credentials: 'include' }); if (response.ok) { setNotifications((current) => current.map((item) => item.id === id ? { ...item, read_at: new Date().toISOString() } : item)); setUnreadNotifications((current) => Math.max(0, current - 1)) } }
  return <DashboardFrame user={user} title="CENTRAL OPERACIONAL">
    <p className="auth-muted">Tarefas, documentos, notificações e andamento dos pedidos em um único lugar.</p>
    <div className="metric-grid">
      <div><strong>{metrics.paidWaiting ?? '—'}</strong><span>Pagamentos aguardando atendimento</span></div>
      <div><strong>{metrics.documentsPending ?? '—'}</strong><span>Documentos pendentes</span></div>
      <div><strong>{metrics.documentsAwaitingReview ?? '—'}</strong><span>Documentos para revisar</span></div>
      <div><strong>{metrics.signaturesPending ?? '—'}</strong><span>Assinaturas pendentes</span></div>
      <div><strong>{metrics.processes ?? '—'}</strong><span>Processos em andamento</span></div>
      <div><strong>{metrics.stalled ?? '—'}</strong><span>Pedidos parados há mais de 7 dias</span></div>
      <div><strong>{metrics.averageProcessingHours == null ? '—' : `${metrics.averageProcessingHours}h`}</strong><span>Tempo médio até conclusão</span></div>
    </div>
    <div className="admin-filters"><select aria-label="Filtrar tarefas" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">Todas as tarefas</option><option value="OPEN">Abertas</option><option value="IN_PROGRESS">Em andamento</option><option value="DONE">Concluídas</option></select><select aria-label="Filtrar por prioridade" value={priority} onChange={(event) => setPriority(event.target.value)}><option value="">Todas as prioridades</option><option value="URGENT">Urgente</option><option value="HIGH">Alta</option><option value="NORMAL">Normal</option><option value="LOW">Baixa</option></select><input aria-label="Filtrar por serviço" placeholder="Código do serviço" value={serviceCode} onChange={(event) => setServiceCode(event.target.value)} /><select aria-label="Filtrar por responsável" value={assignedUserId} onChange={(event) => setAssignedUserId(event.target.value)}><option value="">Todos os responsáveis</option>{responsibles.map((responsible) => <option key={responsible.id} value={responsible.id}>{responsible.name}</option>)}</select><button className="auth-button auth-button-small" type="button" onClick={load}>Atualizar</button></div>
    {message && <p role="status" className="auth-muted">{message}</p>}
    <section className="dashboard-notice"><h2>Notificações {unreadNotifications > 0 && <small>({unreadNotifications} não lida(s))</small>}</h2>{notifications.length === 0 ? <p className="auth-muted">Nenhuma notificação.</p> : notifications.slice(0, 8).map((item) => <button className="notification-item" key={item.id} type="button" onClick={() => void markRead(item.id)}><strong>{item.title}</strong><span>{item.body}</span><small>{new Date(item.created_at).toLocaleString('pt-BR')}{item.read_at ? ' · lida' : ' · não lida'}</small></button>)}</section>
    <div className="admin-table">{tasks.map((task) => <article className="admin-row" key={task.id}><div><strong>{task.title}</strong><span>Pedido {task.commercial_number} · {task.service_name}</span><small>{labels[task.priority] || task.priority} · {task.description || 'Sem descrição'}</small></div><div className="admin-actions"><a className="auth-button auth-button-small auth-button-link" href={`/admin/servicos-solicitados?order=${encodeURIComponent(task.order_id)}`}>Abrir pedido</a>{task.status === 'OPEN' && <button className="auth-button auth-button-small" type="button" onClick={() => void update(task.id, 'IN_PROGRESS')}>Assumir</button>}{task.status === 'IN_PROGRESS' && <button className="auth-button auth-button-small" type="button" onClick={() => void update(task.id, 'DONE')}>Concluir</button>}</div></article>)}</div>
    {!message && tasks.length === 0 && <p className="auth-muted">Nenhuma tarefa encontrada.</p>}
  </DashboardFrame>
}
