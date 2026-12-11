import { useEffect, useRef, useState } from 'react'
import { DashboardFrame, type User } from '../auth/AuthPages'
import { AdminOrderDocumentPanel } from './AdminOrderDocumentPanel'
import { DocumentExtractionPanel } from './DocumentExtractionPanel'
import { DocumentGenerationPanel } from './DocumentGenerationPanel'
import { financialStatusLabel, operationalStatusLabel, orderEventLabel } from './statuses'
import { AdminOrderFinancialPanel } from './AdminOrderFinancialPanel'
import { AdminOrderProcessPanel } from './AdminOrderProcessPanel'
import { vehicleIdentificationLabel } from '../shared/vehicle-identification'

import { adminOrderApi, adminOrderDate, contractingModeLabels, orderRecord, parseOrderRecord, type AdminOrderDetail, type OrderRow } from './admin-order'
export type { AdminOrderDetail } from './admin-order'

const requestStatusLabels: Record<string, string> = { PENDING: 'Aguardando envio ou geração', RECEIVED: 'Em análise', APPROVED: 'Aprovado', PARTIALLY_RECEIVED: 'Recebido parcialmente', REPLACEMENT_REQUIRED: 'Correção necessária', REJECTED: 'Reprovado' }

export function AdminOrderDetailPage({ user, orderId }: { user: User; orderId: string }) {
  const [detail, setDetail] = useState<AdminOrderDetail | null>(null); const [tab, setTab] = useState('summary'); const [message, setMessage] = useState('Carregando pedido…'); const [busy, setBusy] = useState(false)
  const [statusOpen, setStatusOpen] = useState(false); const [status, setStatus] = useState(''); const [notes, setNotes] = useState(''); const [internalNotes, setInternalNotes] = useState('')
  const [confirmCompletion, setConfirmCompletion] = useState(false)
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  useEffect(() => {
    if (!statusOpen) return
    const previousFocus = document.activeElement
    const dialog = dialogRef.current
    if (dialog?.showModal) dialog.showModal()
    else dialog?.setAttribute('open', '')
    return () => { if (dialog?.open && dialog.close) dialog.close(); if (previousFocus instanceof HTMLElement) previousFocus.focus() }
  }, [statusOpen])
  const load = async () => { const result = await adminOrderApi<AdminOrderDetail>(`/api/orders/admin/${encodeURIComponent(orderId)}`); setDetail(result); return result }
  useEffect(() => { let current = true; void adminOrderApi<AdminOrderDetail>(`/api/orders/admin/${encodeURIComponent(orderId)}`).then((result) => { if (current) { setDetail(result); setMessage('') } }).catch((error) => { if (current) setMessage(error.message) }); return () => { current = false } }, [orderId])
  const updateStatus = async () => { setBusy(true); try { await adminOrderApi(`/api/orders/${encodeURIComponent(orderId)}/status`, { method: 'PATCH', body: JSON.stringify({ status, notes, internalNotes, confirmCompletion }) }); await load(); setStatusOpen(false); setNotes(''); setInternalNotes(''); setMessage('Andamento atualizado com sucesso.') } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível atualizar.'); void load().catch(() => setMessage('Não foi possível atualizar as pendências. Abra o pedido novamente.')) } finally { setBusy(false) } }
  const order = detail?.order || {}; const label = (key: string) => key === 'vehiclePlate' ? vehicleIdentificationLabel({ category: order.vehicleCategory, model: order.vehicleModel, plate: order.vehiclePlate }) : String(order[key] || 'Não informado')
  const tabs = [['summary', 'Resumo'], ['documents', 'Documentos'], ['process', 'Dados do processo'], ['financial', 'Financeiro'], ['history', 'Histórico']]
  const logicalRequests = new Map<string, OrderRow>()
  for (const item of detail?.requests || []) {
    const code = String(item.documentCode).replace(/_SIGNED$/, '')
    if (!logicalRequests.has(code) || String(item.documentCode).endsWith('_SIGNED')) logicalRequests.set(code, item)
  }
  const requests = [...logicalRequests.values()]; const approved = requests.filter((item) => item.status === 'APPROVED').length; const received = requests.filter((item) => ['RECEIVED', 'APPROVED'].includes(String(item.status))).length
  return <DashboardFrame user={user} title="GESTÃO DO PEDIDO" hideHeading><div className="admin-order-management"><a className="auth-button auth-secondary auth-button-small" href="/admin/servicos-solicitados">← Voltar aos pedidos</a>{message && <p role="status" className="auth-muted">{message}</p>}{detail && <>
    <header className="admin-order-overview"><div><span className="auth-kicker">{label('commercialNumber')}</span><h1>{label('serviceName')}</h1><p>Placa {label('vehiclePlate')} · {String(orderRecord(order.customerSnapshot).name || order.clientName || 'Cliente não vinculado')}</p></div><button type="button" className="auth-button auth-button-small" disabled={!detail.transitions.length} onClick={() => { setStatus(detail.transitions[0] || ''); setConfirmCompletion(false); setMessage(''); setStatusOpen(true); void load().catch(() => setMessage('Não foi possível atualizar os requisitos. Tente novamente.')) }}>Atualizar status</button>
      <dl className="admin-order-facts"><div><dt>Financeiro</dt><dd>{financialStatusLabel(order.financialStatus)}</dd></div><div><dt>Operacional</dt><dd>{operationalStatusLabel(order.operationalStatus)}</dd></div><div><dt>Parceiro</dt><dd>{String(orderRecord(order.partner).trade_name || 'Sem parceiro')}</dd></div><div><dt>Representante contratado</dt><dd>{String(orderRecord(order.representative).name || 'Sem representante')}</dd></div><div><dt>Origem da contratação</dt><dd>{contractingModeLabels[label('contractingMode')] || 'Não informada'}</dd></div><div><dt>Próxima ação</dt><dd>{detail.nextAction.label}</dd></div></dl>
    </header>
    {statusOpen && <dialog ref={dialogRef} className="admin-order-status-dialog" aria-labelledby="status-dialog-title" onCancel={(event) => { if (busy) event.preventDefault(); else setStatusOpen(false) }} onClick={(event) => { if (event.target === event.currentTarget && !busy) setStatusOpen(false) }}>
      <div className="admin-order-status-editor"><header><h2 id="status-dialog-title">Atualizar status</h2><p>Atual: <strong>{operationalStatusLabel(order.operationalStatus)}</strong></p></header>
      <label className="auth-field"><span>Próximo andamento</span><select value={status} onChange={(event) => { setStatus(event.target.value); setConfirmCompletion(false) }}>{detail.transitions.map((value) => <option key={value} value={value}>{operationalStatusLabel(value)}</option>)}</select></label>
      <p>O andamento será atualizado diretamente para <strong>{operationalStatusLabel(status)}</strong>. A situação financeira permanece sob confirmação do pagamento.</p>
      <label className="auth-field"><span>Observação interna</span><textarea value={internalNotes} onChange={(event) => setInternalNotes(event.target.value)} maxLength={1000} /></label>
      <label className="auth-field"><span>Orientação visível ao cliente/parceiro (opcional)</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} /></label>
      {status === 'COMPLETED' && <section aria-label="Requisitos para conclusão"><h3>Checklist de conclusão</h3>{detail.completion ? <ul className="admin-completion-checklist">{detail.completion.requirements.map((item) => <li key={item.code}><span>{item.satisfied ? '✓ Atendido: ' : 'Pendente: '}{item.label}</span>{!item.satisfied && (item.section === 'tasks' ? <a href="/admin/central-operacional">Abrir tarefas operacionais</a> : <button type="button" className="text-link" onClick={() => { setTab(item.section); setStatusOpen(false) }}>{item.section === 'documents' ? 'Conferir documentos ou recebimento externo' : 'Abrir financeiro'}</button>)}</li>)}</ul> : <p role="status">Atualizando requisitos de conclusão…</p>}<p>A conclusão libera as comissões elegíveis conforme o contrato, de forma única. Documentos recebidos externamente e aprovados também são considerados.</p><label className="auth-consent"><input type="checkbox" checked={confirmCompletion} onChange={(event) => setConfirmCompletion(event.target.checked)} /> Confirmo a conclusão operacional deste pedido.</label></section>}
      {message && <p role="alert" className="auth-error">{message}</p>}
      <div className="admin-actions"><button className="auth-button auth-button-small" disabled={busy || !status || (status === 'COMPLETED' && (!confirmCompletion || !detail.completion?.ready))} onClick={() => void updateStatus()}>{status === 'COMPLETED' ? 'Confirmar conclusão' : 'Confirmar atualização'}</button><button className="auth-button auth-secondary auth-button-small" disabled={busy} onClick={() => setStatusOpen(false)}>Cancelar</button></div></div>
    </dialog>}
    <nav className="detail-tabs" role="tablist" aria-label="Detalhes do pedido">{tabs.map(([value, name]) => <button id={`tab-${value}`} aria-controls={`panel-${value}`} type="button" role="tab" aria-selected={tab === value} className={tab === value ? 'is-active' : ''} key={value} onClick={() => { setTab(value); if (value === 'summary') void load().catch(() => setMessage('Não foi possível atualizar o resumo.')) }}>{name}</button>)}</nav>
    <section role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
    {tab === 'summary' && <><section className="dm-card"><h2>{detail.nextAction.label}</h2><p>{detail.nextAction.detail}</p><div className="admin-order-facts"><div>Recebimento<progress max={requests.length || 1} value={received} /><span>{received} de {requests.length}</span></div><div>Aprovação<progress max={requests.length || 1} value={approved} /><span>{approved} de {requests.length}</span></div></div><p>{detail.checklist.pendingCount || 0} pendências acionáveis · {detail.checklist.futurePendingCount || 0} exigências futuras</p></section><div className="admin-table">{requests.map((item) => <article className="admin-row" key={String(item.id)}><strong>{String(item.documentName)}</strong><span>{detail.journey.blockedRequestCodes?.includes(String(item.documentCode)) ? 'Etapa futura — aguardando dependências' : requestStatusLabels[String(item.status)] || 'Em acompanhamento'}{item.requiresSignature ? ' · Assinatura exigida' : ''}</span></article>)}</div><h2>Tarefas operacionais</h2>{detail.tasks.length ? detail.tasks.map((task) => <article className="admin-row" key={String(task.id)}><strong>{String(task.title)}</strong><span>{({ OPEN: 'Aberta', IN_PROGRESS: 'Em andamento', DONE: 'Concluída', CANCELLED: 'Cancelada' } as Record<string, string>)[String(task.status)] || 'Em acompanhamento'}</span><a className="text-link" href="/admin/central-operacional">Gerenciar tarefas</a></article>) : <p>Nenhuma tarefa registrada.</p>}</>}
    {tab === 'documents' && <><AdminOrderDocumentPanel orderId={orderId} orderNumber={label('commercialNumber')} /><details className="dm-card"><summary>Reconhecimento e conferência dos documentos</summary><DocumentExtractionPanel orderId={orderId} /></details><details className="dm-card"><summary>Documentos gerados — procuração e declaração</summary><DocumentGenerationPanel orderId={orderId} /></details></>}
    {tab === 'process' && <AdminOrderProcessPanel orderId={orderId} operationalData={detail.operationalData} onSaved={load} />}
    {tab === 'financial' && <AdminOrderFinancialPanel detail={detail} />}
    {tab === 'history' && <div className="client-order-timeline">{detail.events.map((event) => { const metadata = parseOrderRecord(event.metadata); return <article className="client-order-timeline-item" key={String(event.id)}><strong>{orderEventLabel(event.event_type)}</strong><time>{adminOrderDate(event.created_at)} · {String(event.actor_name || event.actor_user_id || 'Sistema')}</time>{metadata.from && metadata.to ? <p>{operationalStatusLabel(metadata.from)} → {operationalStatusLabel(metadata.to)}</p> : null}{metadata.documentCode ? <p>Documento: {String(metadata.documentCode)}</p> : null}{metadata.notes || metadata.reason ? <p>{String(metadata.notes || metadata.reason)}</p> : null}</article> })}</div>}
    </section></>}</div></DashboardFrame>
}
