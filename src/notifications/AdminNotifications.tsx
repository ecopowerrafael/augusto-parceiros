import { useEffect, useRef, useState } from 'react'
import { Bell, Inbox, Mail, Plus, X } from 'lucide-react'
import { api } from '../auth/api'
import './admin-notifications.css'

type Tab = 'Nova comunicação' | 'Histórico de disparos' | 'Notificações automáticas' | 'Templates de e-mail' | 'Configurações'
type Settings = { live: boolean; smtpConfigured: boolean; vapidConfigured: boolean; metrics: { devices: number; queue: number; accepted: number; simulated: number; failed: number; unknown: number }; vapid: { configured: boolean; source: string | null; subject: string | null; partial: boolean; canGenerate: boolean; unsubscribeConfigured: boolean }; retentionDays: number; paths: string[]; events: Array<{ id: string; label: string; channels: string[] }>; categories: Record<string, string>; emailVariables: string[] }
type Template = { id: string; label: string; subject: string; message: string }
type Campaign = { id: string; author: string; title: string; message: string; audience: string; channels: string[]; created_at: string; accepted: number; failed: number; unknown: number; simulated: number; recipients: number }
type Delivery = { id: string; title: string; recipient: string; channel: string; status: string; attempts: number; error_code?: string }
type User = { id: string; name: string; email: string; role: string }
const channelLabels: Record<string, string> = { INTERNAL: 'Central interna', EMAIL: 'E-mail', PUSH: 'Push' }
const channelOptions = [
  { id: 'PUSH', label: 'Push', Icon: Bell },
  { id: 'EMAIL', label: 'E-mail', Icon: Mail },
  { id: 'INTERNAL', label: 'Central', Icon: Inbox },
] as const
const audiences: Record<string, string> = { ALL: 'Todos os usuários', CLIENT: 'Clientes', PARTNER: 'Parceiros', REPRESENTATIVE: 'Representantes', ADMINISTRATOR: 'Administradores', SPECIFIC: 'Usuários específicos' }
const describe = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível concluir a operação.'

export function AdminNotifications() {
  const [tab, setTab] = useState<Tab>('Nova comunicação')
  const [settings, setSettings] = useState<Settings | null>(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ audience: 'CLIENT', userIds: [] as string[], channels: ['PUSH', 'EMAIL', 'INTERNAL'], category: 'ACCOUNT', title: '', message: '', destination: '/', testOnly: false })
  const [preview, setPreview] = useState<{ html: string; eligible?: number } | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [requestId, setRequestId] = useState<string>(() => crypto.randomUUID())
  const [history, setHistory] = useState<Campaign[]>([])
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [page, setPage] = useState(1)
  const [more, setMore] = useState(false)
  const [templates, setTemplates] = useState<Template[]>([])
  const [templateId, setTemplateId] = useState('')
  const [search, setSearch] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [vapidSubject, setVapidSubject] = useState('')
  const [testChannel, setTestChannel] = useState<'EMAIL' | 'PUSH'>('EMAIL')
  const [composerOpen, setComposerOpen] = useState(false)
  useEffect(() => {
    void api<Settings>('/api/admin/notifications/settings').then((value) => { setSettings(value); setVapidSubject(value.vapid.subject || '') }).catch((error) => setStatus(describe(error)))
    void api<{ templates: Template[] }>('/api/admin/notifications/templates').then((body) => setTemplates(body.templates)).catch((error) => setStatus(describe(error)))
  }, [])
  useEffect(() => {
    if (tab !== 'Histórico de disparos') return
    const controller = new AbortController()
    const load = () => void api<{ items: Campaign[]; hasMore: boolean }>('/api/admin/notifications/campaigns?page=' + page, { signal: controller.signal })
      .then((body) => { if (!controller.signal.aborted) { setHistory(body.items); setMore(body.hasMore) } })
      .catch((error) => { if (!controller.signal.aborted) setStatus(describe(error)) })
    void api<{ items: Delivery[] }>('/api/admin/notifications/deliveries?page=' + page, { signal: controller.signal })
      .then((body) => { if (!controller.signal.aborted) setDeliveries(body.items) })
      .catch((error) => { if (!controller.signal.aborted) setStatus(describe(error)) })
    load()
    const timer = setInterval(load, 10000)
    return () => { controller.abort(); clearInterval(timer) }
  }, [tab, page])
  const dialog = useRef<HTMLDialogElement>(null)
  const closeComposer = () => {
    setComposerOpen(false)
    setPreview(null)
    setConfirmed(false)
  }
  useEffect(() => {
    if (!composerOpen) return
    const editor = dialog.current
    const previousOverflow = document.body.style.overflow
    editor?.showModal()
    document.body.style.overflow = 'hidden'
    return () => { editor?.close(); document.body.style.overflow = previousOverflow }
  }, [composerOpen])
  useEffect(() => {
    if (composerOpen && preview) dialog.current?.querySelector('.notification-review')?.scrollIntoView({ block: 'nearest' })
  }, [composerOpen, preview])
  const action = async (execute: () => Promise<void>) => {
    setBusy(true); setStatus('')
    try { await execute() } catch (error) { setStatus(describe(error)) } finally { setBusy(false) }
  }
  const change = (patch: Partial<typeof form>) => { setForm({ ...form, ...patch }); setPreview(null); setConfirmed(false); setRequestId(crypto.randomUUID()) }
  const template = templates.find((item) => item.id === templateId) || templates[0]
  const updateTemplate = (patch: Partial<Template>) => {
    if (template) setTemplates(templates.map((item) => item.id === template.id ? { ...item, ...patch } : item))
    setPreview(null)
  }
  return <section className="notification-admin">
    {settings && <div className="notification-metrics" aria-label="Indicadores da central"><div><span>Dispositivos</span><strong>{settings.metrics.devices}</strong></div><div><span>Na fila</span><strong>{settings.metrics.queue}</strong></div><div><span>Aceitas</span><strong>{settings.metrics.accepted}</strong></div><div><span>Falhas</span><strong>{settings.metrics.failed}</strong></div><div><span>Indeterminadas</span><strong>{settings.metrics.unknown}</strong></div></div>}
    <nav className="notification-tabs" aria-label="Gestão de notificações">{(['Nova comunicação', 'Histórico de disparos', 'Notificações automáticas', 'Templates de e-mail', 'Configurações'] as Tab[]).map((name) =>
      <button type="button" aria-pressed={tab === name} key={name} onClick={() => { setTab(name); setPreview(null); setStatus('') }}>{name === 'Nova comunicação' ? 'Comunicação' : name}</button>,
    )}</nav>
    {tab === 'Nova comunicação' && <>
      <button className="notification-new-button" type="button" onClick={() => { setStatus(''); setComposerOpen(true) }}><Plus size={17} />Nova comunicação</button>
      {composerOpen && <dialog ref={dialog} className="notification-composer-dialog" aria-labelledby="notification-composer-title"
        onCancel={event => { event.preventDefault(); if (!busy) closeComposer() }}
        onClick={event => { if (!busy && event.target === event.currentTarget) closeComposer() }}>
      <fieldset className="notification-composer" disabled={busy}>
      <div className="notification-composer-heading">
        <div><p>Central de comunicação</p><h2 id="notification-composer-title">Nova comunicação</h2></div>
        <button className="notification-close-button" type="button" aria-label="Fechar editor" onClick={closeComposer}><X size={18} /></button>
      </div>
      <div className="notification-composer-grid">
      <label>Público<select value={form.audience} onChange={(event) => change({ audience: event.target.value, userIds: [] })}>{Object.entries(audiences).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>Categoria<select value={form.category} onChange={(event) => change({ category: event.target.value })}>{Object.entries(settings?.categories || {}).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label></div>
      {form.audience === 'SPECIFIC' && <><label>Buscar usuários<input value={search} onChange={(event) => setSearch(event.target.value)} /></label><button onClick={() => void action(async () => { const body = await api<{ items: User[] }>('/api/admin/notifications/users?q=' + encodeURIComponent(search)); setUsers(body.items) })}>Buscar</button>
        {users.map((user) => <label className="notification-check" key={user.id}><input type="checkbox" checked={form.userIds.includes(user.id)} onChange={(event) => change({ userIds: event.target.checked ? [...form.userIds, user.id] : form.userIds.filter((id) => id !== user.id) })} />{user.name} · {user.email}</label>)}</>}
      <fieldset className="notification-channel-fieldset"><legend>Canais de envio</legend><div className="notification-channel-options">{channelOptions.map(({ id, label, Icon }) => <label className="notification-channel-option" key={id}><input type="checkbox" checked={form.channels.includes(id)} onChange={(event) => change({ channels: event.target.checked ? [...form.channels, id] : form.channels.filter((channel) => channel !== id) })} /><span className="notification-channel-content"><Icon aria-hidden="true" size={17} strokeWidth={2} /><span>{label}</span></span></label>)}</div></fieldset>
      <label>Título<input maxLength={140} value={form.title} onChange={(event) => change({ title: event.target.value })} /></label>
      <label>Mensagem<textarea maxLength={1500} rows={4} value={form.message} onChange={(event) => change({ message: event.target.value })} /></label>
      <div className="notification-composer-grid">
        <label>Destino interno<select value={form.destination} onChange={(event) => change({ destination: event.target.value })}>{(settings?.paths || ['/']).map((path) => <option key={path}>{path}</option>)}</select></label>
        <label className="notification-check"><input type="checkbox" checked={form.testOnly} onChange={(event) => change({ testOnly: event.target.checked, destination: '/' })} />Simular envio apenas para minha conta</label>
      </div>
      <p>Mensagens promocionais exigem autorização na categoria Novidades e ofertas.</p>
      {preview && <div className="notification-review">
        <strong>Prévia · {preview.eligible} destinatários elegíveis</strong>
        <p>O envio revalida as preferências.</p>
        {channelOptions.filter(({ id }) => form.channels.includes(id)).map(({ id, label, Icon }) =>
          <details key={id} open={id === (form.channels.includes('EMAIL') ? 'EMAIL' : form.channels[0])}>
            <summary><Icon size={16} /> {label}</summary>
            {id === 'EMAIL' ? <iframe title="Prévia do e-mail" sandbox="" srcDoc={preview.html} /> :
              <div><strong>{form.title}</strong><p>{form.message}</p></div>}
          </details>
        )}
        <label className="notification-check"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />Conferi conteúdo, público e canais. Confirmo o envio agora.</label>
      </div>}
      <p role="status">{status}</p>
      <div className="notification-composer-actions">
        <button type="button" onClick={closeComposer}>Cancelar</button>
        <button type="button" disabled={!form.channels.length} onClick={() => void action(async () => {
          setConfirmed(false)
          setPreview(await api<{ html: string; eligible: number }>('/api/admin/notifications/preview', { method: 'POST', body: JSON.stringify(form) }))
        })}>Visualizar</button>
        <button className="notification-primary" disabled={!confirmed || !preview?.eligible} onClick={() => void action(async () => {
          const result = await api<{ id: string }>('/api/admin/notifications/campaigns', { method: 'POST', body: JSON.stringify({ ...form, requestId, confirm: true }) })
          setStatus('Comunicação enviada para processamento. Acompanhe o progresso no histórico.'); setPreview(null); setConfirmed(false); setComposerOpen(false); setRequestId(result.id)
        })}>Enviar agora</button>
      </div>
    </fieldset></dialog>}</>}
    {tab === 'Histórico de disparos' && <><p>Aceitação pelo provedor não comprova entrega ou leitura. Resultado indeterminado requer conferência antes de qualquer reenvio.</p>
      {history.map((item) => <article key={item.id}><h3>{item.title}</h3><p>{item.message}</p><p>{item.author} · {audiences[item.audience]} · {new Date(item.created_at).toLocaleString('pt-BR')}</p><p>{item.channels.map((channel) => channelLabels[channel]).join(' · ')} · {item.recipients} destinatários</p><p>{item.accepted} aceitos · {item.failed} falhas · {item.unknown} indeterminados · {item.simulated} simulados</p></article>)}
      {!history.length && <p>Nenhuma comunicação registrada.</p>}<button disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</button><span> Página {page} </span><button disabled={!more} onClick={() => setPage(page + 1)}>Próxima</button>
      <h3>Processamento por canal</h3>{deliveries.map((item) => <article key={item.id}><strong>{item.title}</strong><p>{item.recipient} · {channelLabels[item.channel]} · {({ QUEUED: 'Na fila', CLAIMED: 'Em preparação', SENDING: 'Em envio', AVAILABLE: 'Disponível na central', ACCEPTED: 'Aceito pelo provedor', SIMULATED: 'Simulado', FAILED: 'Falha', SKIPPED: 'Ignorado por elegibilidade', UNKNOWN: 'Resultado indeterminado' } as Record<string, string>)[item.status] || 'Em acompanhamento'} · {item.attempts} tentativas</p>{item.error_code && <small>Referência técnica {item.error_code}</small>}</article>)}
    </>}
    {tab === 'Notificações automáticas' && <>{settings?.events.map((item) => <fieldset disabled={busy} key={item.id}><legend>{item.label}</legend>{Object.entries(channelLabels).map(([id, label]) =>
      <label className="notification-check" key={id}><input type="checkbox" checked={item.channels.includes(id)} onChange={(event) => void action(async () => {
        const next = event.target.checked ? [...item.channels, id] : item.channels.filter((channel) => channel !== id)
        await api('/api/admin/notifications/automatic/' + item.id, { method: 'PUT', body: JSON.stringify({ channels: next }) })
        setSettings((current) => current && { ...current, events: current.events.map((value) => value.id === item.id ? { ...value, channels: next } : value) })
        setStatus('Canais atualizados.')
      })} />{label}</label>,
    )}</fieldset>)}</>}
    {tab === 'Templates de e-mail' && template && <fieldset disabled={busy}><legend>Template</legend>
      <label>Evento<select value={template.id} onChange={(event) => { setTemplateId(event.target.value); setPreview(null) }}>{templates.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <p>Variáveis permitidas — {settings?.emailVariables.map((name) => '{{' + name + '}}').join(', ')}</p>
      <label>Assunto<input value={template.subject} maxLength={180} onChange={(event) => updateTemplate({ subject: event.target.value })} /></label>
      <label>Mensagem<textarea rows={6} maxLength={3000} value={template.message} onChange={(event) => updateTemplate({ message: event.target.value })} /></label>
      <div className="notification-composer-actions"><button onClick={() => void action(async () => setPreview(await api<{ html: string }>('/api/admin/notifications/templates/' + template.id, { method: 'POST', body: JSON.stringify({ subject: template.subject, message: template.message }) })))}>Visualizar</button>
        <button className="notification-primary" onClick={() => void action(async () => { await api('/api/admin/notifications/templates/' + template.id, { method: 'PUT', body: JSON.stringify({ subject: template.subject, message: template.message }) }); setStatus('Template salvo.') })}>Salvar template</button></div>
      {preview && <iframe sandbox="" title="Prévia do template" srcDoc={preview.html} />}
    </fieldset>}
    {tab === 'Configurações' && settings && <div className="notification-settings">
      <p>Transporte externo — {settings.live ? 'Habilitado para produção' : 'Simulado / desativado'}</p><p>SMTP — {settings.smtpConfigured ? 'Configurado' : 'Configuração pendente'}</p>
      <fieldset><legend>Web Push (VAPID)</legend><p>{settings.vapid.configured ? `Configurado via ${settings.vapid.source === 'database' ? 'cofre da instalação' : 'variáveis protegidas'}.` : settings.vapid.partial ? 'Configuração parcial detectada; nenhuma chave será substituída automaticamente.' : 'Ainda não configurado.'}</p>{settings.vapid.configured && <><label>E-mail institucional<input type="email" value={vapidSubject} disabled={settings.vapid.source !== 'database'} onChange={(event) => setVapidSubject(event.target.value)} /></label>{settings.vapid.source === 'database' && <button className="notification-primary" disabled={busy} onClick={() => void action(async () => { await api('/api/admin/notifications/vapid/subject', { method: 'PUT', body: JSON.stringify({ subject: vapidSubject }) }); setStatus('E-mail institucional atualizado.') })}>Salvar e-mail VAPID</button>}</>}{settings.vapid.canGenerate && <><label>E-mail institucional<input type="email" placeholder="notificacoes@empresa.com" value={vapidSubject} onChange={(event) => setVapidSubject(event.target.value)} /></label><button className="notification-primary" disabled={busy} onClick={() => void action(async () => { const result = await api<{ subject: string }>('/api/admin/notifications/vapid/generate', { method: 'POST', body: JSON.stringify({ subject: vapidSubject }) }); setSettings((current) => current && { ...current, vapidConfigured: true, vapid: { ...current.vapid, configured: true, source: 'database', subject: result.subject, canGenerate: false, partial: false, unsubscribeConfigured: true } }); setStatus('Chaves VAPID geradas e protegidas. Dispositivos existentes precisarão ser inscritos novamente.') })}>Gerar chaves VAPID</button></>}</fieldset>
      <fieldset><legend>Teste controlado</legend><p>Testa apenas sua própria conta. O envio em massa permanece desligado.</p><label>Canal<select value={testChannel} onChange={(event) => setTestChannel(event.target.value as 'EMAIL' | 'PUSH')}><option value="EMAIL">SMTP</option><option value="PUSH">Meu dispositivo Push</option></select></label><button className="notification-primary" disabled={busy} onClick={() => void action(async () => { await api('/api/admin/notifications/self-test', { method: 'POST', body: JSON.stringify({ channel: testChannel, requestId: crypto.randomUUID(), confirm: true }) }); setStatus(settings.live ? 'Teste agendado para sua própria conta.' : 'Teste agendado em modo simulado.') })}>Confirmar teste</button></fieldset>
      <p>Segredo de descadastro — {settings.vapid.unsubscribeConfigured ? 'protegido e persistente' : 'pendente'}</p><p>Service Worker — registro sob ação explícita do usuário; Push exige permissão do navegador.</p><p>Histórico interno — {settings.retentionDays} dias.</p><p>As chaves privadas e o segredo permanecem no cofre criptografado da instalação. Substituí-las exige nova inscrição dos dispositivos. Eventos TEST e envios de teste continuam simulados.</p></div>}
    {!composerOpen && <p role="status">{status}</p>}
  </section>
}
