import { useEffect, useRef, useState } from 'react'
import { Bell, X } from 'lucide-react'
import { api } from '../auth/api'
import { useBrand } from '../brand/BrandProvider'
import './notifications.css'

type Notice = { id: string; title: string; message: string; destination: string; createdAt: string; readAt?: string }
type Preference = { id: string; label: string; email: boolean; push: boolean; internal: boolean }
const message = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível carregar as notificações.'

type NotificationRole = 'CLIENT' | 'PARTNER' | 'REPRESENTATIVE' | 'ADMINISTRATOR'

const pushUnavailableMessage = 'Neste navegador, use a central interna ou os e-mails. No iPhone, instale o aplicativo na Tela de Início pelo menu Compartilhar do Safari.'

async function registerPushSubscription(vapidPublicKey: string) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) throw new Error(pushUnavailableMessage)
  const registration = await navigator.serviceWorker.register('/notifications-sw.js', { scope: '/' })
  await navigator.serviceWorker.ready
  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    const decoded = atob(vapidPublicKey.replace(/-/g, '+').replace(/_/g, '/'))
    const applicationServerKey = Uint8Array.from(decoded, (character) => character.charCodeAt(0))
    subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })
  }
  await api('/api/notifications/device', { method: 'PUT', body: JSON.stringify(subscription.toJSON()) })
}

const promptCopy: Record<NotificationRole, string> = {
  CLIENT: 'Receba atualizações dos seus pedidos, documentos e pagamentos.',
  PARTNER: 'Receba atualizações dos seus clientes, pedidos e carteira.',
  REPRESENTATIVE: 'Receba atualizações das suas indicações e comissões.',
  ADMINISTRATOR: 'Receba alertas operacionais e acompanhe a central administrativa.',
}

export function PushActivationPrompt({ role: suppliedRole }: { role?: NotificationRole }) {
  const { brand } = useBrand()
  const [accountRole, setAccountRole] = useState<NotificationRole | null>(suppliedRole || null)
  const [vapidKey, setVapidKey] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const role = suppliedRole || accountRole
  const dismissedKey = `docmotor.push.prompt.dismissed.${role || 'unknown'}`
  useEffect(() => {
    let active = true
    const identity = suppliedRole ? Promise.resolve({ user: { role: suppliedRole } }) : api<{ user?: { id: string; role: NotificationRole; status: string; name: string; email: string } }>('/api/auth/me')
    void Promise.all([api<{ vapidPublicKey: string | null }>('/api/notifications/preferences'), identity]).then(async ([body, result]) => {
      const nextRole = result.user?.role
      if (!suppliedRole && nextRole) setAccountRole(nextRole)
      if (!active || !body.vapidPublicKey || !('Notification' in window) || !nextRole && !suppliedRole) return
      setVapidKey(body.vapidPublicKey)
      if (Notification.permission === 'granted') {
        const registration = await navigator.serviceWorker?.getRegistration('/notifications-sw.js')
        const subscription = await registration?.pushManager.getSubscription()
        if (!subscription) await registerPushSubscription(body.vapidPublicKey)
        return
      }
      if (Notification.permission === 'default' && !localStorage.getItem(`docmotor.push.prompt.dismissed.${nextRole || suppliedRole}`)) setOpen(true)
    }).catch(() => undefined)
    return () => { active = false }
  }, [dismissedKey, suppliedRole])
  if (!open || !vapidKey || !role) return null
  const activate = async () => {
    setBusy(true); setError('')
    try {
      if (await Notification.requestPermission() !== 'granted') throw new Error('Permissão não concedida. Você pode reativar pelas preferências da conta.')
      await registerPushSubscription(vapidKey)
      localStorage.setItem(dismissedKey, 'true'); setOpen(false)
    } catch (cause) { setError(message(cause)) } finally { setBusy(false) }
  }
  const defer = () => { localStorage.setItem(dismissedKey, 'true'); setOpen(false) }
  return <div className="push-activation-backdrop"><section className="push-activation-modal" role="dialog" aria-modal="true" aria-labelledby="push-activation-title"><button className="push-activation-close" type="button" aria-label="Fechar" onClick={defer}><X size={19} /></button><span className="push-activation-kicker">{brand.siteName}</span><h2 id="push-activation-title">Ative as notificações</h2><p>{promptCopy[role]}</p>{error && <p className="auth-error" role="alert">{error}</p>}<div className="push-activation-actions"><button className="auth-button" type="button" disabled={busy} onClick={() => void activate()}>{busy ? 'Ativando…' : 'Ativar notificações'}</button><button className="auth-button auth-secondary" type="button" disabled={busy} onClick={defer}>Agora não</button></div></section></div>
}

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const [items, setItems] = useState<Notice[]>([])
  const [page, setPage] = useState(1)
  const [more, setMore] = useState(false)
  const [error, setError] = useState('')
  const toggle = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const controller = new AbortController()
    const refresh = () => {
      if (document.visibilityState !== 'visible' || !toggle.current?.getClientRects().length) return
      void api<{ unread: number; items?: Notice[]; hasMore?: boolean }>(open ? '/api/notifications?page=' + page : '/api/notifications?summary=1', { signal: controller.signal })
        .then((body) => { if (!controller.signal.aborted) { setUnread(body.unread); if (body.items) setItems(body.items); setMore(Boolean(body.hasMore)); setError('') } })
        .catch((err) => { if (!controller.signal.aborted && open) setError(message(err)) })
    }
    refresh()
    const timer = setInterval(refresh, 45000)
    return () => { clearInterval(timer); controller.abort() }
  }, [open, page])
  useEffect(() => {
    if (!open) return
    panel.current?.focus()
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); toggle.current?.focus() } }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [open])
  const read = async (id?: string) => {
    try {
      await api('/api/notifications/read', { method: 'PATCH', body: JSON.stringify(id ? { id } : { all: true }) })
      setItems((current) => current.map((item) => !id || id === item.id ? { ...item, readAt: new Date().toISOString() } : item))
      setUnread((current) => id ? Math.max(0, current - 1) : 0)
    } catch (err) { setError(message(err)) }
  }
  return <div className="notification-center"><PushActivationPrompt /><button ref={toggle} className="notification-bell" aria-label={`Notificações, ${unread} não lidas`} aria-expanded={open} onClick={() => setOpen(!open)}>
    <Bell size={21} />{unread > 0 && <span>{unread > 99 ? '99+' : unread}</span>}
  </button>{open && <div className="notification-panel" ref={panel} tabIndex={-1} role="region" aria-label="Central de notificações">
    <header><h2>Notificações</h2><button aria-label="Fechar notificações" onClick={() => { setOpen(false); toggle.current?.focus() }}><X size={19} /></button></header>
    <button className="auth-button auth-button-small" onClick={() => void read()}>Marcar todas como lidas</button>
    {error && <p role="alert">{error}</p>}
    {!error && !items.length && <p>Nenhuma notificação por aqui.</p>}
    <ul>{items.map((item) => <li key={item.id} className={item.readAt ? '' : 'is-unread'}>
      <strong>{item.title}</strong><p>{item.message}</p><time>{new Date(item.createdAt).toLocaleString('pt-BR')}</time>
      <div><a href={item.destination} onClick={() => { if (!item.readAt) void read(item.id) }}>Ver detalhes</a>{!item.readAt && <button onClick={() => void read(item.id)}>Marcar como lida</button>}</div>
    </li>)}</ul><nav aria-label="Histórico de notificações"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</button><span>Página {page}</span><button disabled={!more} onClick={() => setPage(page + 1)}>Próxima</button></nav>
  </div>}</div>
}

export function NotificationPreferences() {
  const [items, setItems] = useState<Preference[]>([])
  const [key, setKey] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    void api<{ categories: Preference[]; vapidPublicKey: string | null }>('/api/notifications/preferences', { signal: controller.signal })
      .then((body) => { if (!controller.signal.aborted) { setItems(body.categories); setKey(body.vapidPublicKey) } })
      .catch((error) => { if (!controller.signal.aborted) setStatus(message(error)) })
    return () => controller.abort()
  }, [])
  const save = async (item: Preference) => {
    setBusy(true)
    try {
      await api('/api/notifications/preferences/' + item.id, { method: 'PUT', body: JSON.stringify({ email: item.email, push: item.push, internal: item.internal }) })
      setItems((values) => values.map((value) => value.id === item.id ? item : value))
      setStatus('Preferência salva.')
    } catch (error) { setStatus(message(error)) } finally { setBusy(false) }
  }
  const push = async (enable: boolean) => {
    setBusy(true)
    try {
      if (enable && (!key || await Notification.requestPermission() !== 'granted')) throw new Error(key ? 'Permissão de notificações não concedida.' : 'As notificações Push ainda precisam ser configuradas pela equipe.')
      if (enable) {
        await registerPushSubscription(key!)
        setStatus('Dispositivo ativado. Selecione abaixo as categorias que deseja receber por Push.')
      } else if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration('/notifications-sw.js')
        const subscription = await registration?.pushManager.getSubscription()
        if (!subscription) return
        await api('/api/notifications/device', { method: 'DELETE', body: JSON.stringify({ endpoint: subscription.endpoint }) })
        await subscription.unsubscribe()
        setStatus('Notificações desativadas neste dispositivo.')
      }
    } catch (error) { setStatus(message(error)) } finally { setBusy(false) }
  }
  return <section id="notificacoes" className="notification-preferences"><h2>Notificações</h2><p>Escolha os avisos por categoria. Mensagens de recuperação de senha continuam disponíveis.</p>
    <div className="builder-inline"><button className="auth-button" disabled={busy} onClick={() => void push(true)}>Ativar neste dispositivo</button><button className="auth-button auth-button-small" disabled={busy} onClick={() => void push(false)}>Desativar neste dispositivo</button></div>
    <p>No iPhone compatível, abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início. Depois abra o aplicativo instalado para ativar os avisos.</p>
    {items.map((item) => <fieldset disabled={busy} key={item.id}><legend>{item.label}</legend>{(['email', 'push', 'internal'] as const).map((channel) =>
      <label key={channel}><input type="checkbox" checked={item[channel]} onChange={(event) => void save({ ...item, [channel]: event.target.checked })} />{channel === 'email' ? 'E-mail' : channel === 'push' ? 'Push' : 'Central interna'}</label>,
    )}</fieldset>)}<p role="status">{status}</p>
  </section>
}
