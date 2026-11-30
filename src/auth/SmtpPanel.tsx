import { FormEvent, useEffect, useState } from 'react'

type Api = { [key: string]: unknown }
const api = async <T extends Api = Api>(path: string, options: RequestInit = {}) => {
  const headers = new Headers(options.headers); headers.set('Content-Type', 'application/json')
  const csrf = sessionStorage.getItem('doc_motor_csrf'); if (csrf) headers.set('X-CSRF-Token', csrf)
  const response = await fetch(path, { ...options, headers, credentials: 'include' }); const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(String(body.error || 'Não foi possível concluir a operação.'))
  if (body.csrfToken) sessionStorage.setItem('doc_motor_csrf', String(body.csrfToken))
  return body as T
}

function Field({ label, name, type = 'text', required = true, value, onChange }: { label: string; name: string; type?: string; required?: boolean; value: string; onChange: (value: string) => void }) {
  return <label className="auth-field"><span>{label}</span><input name={name} type={type} required={required} value={value} onChange={(event) => onChange(event.target.value)} /></label>
}

export function SmtpPanel() {
  const [form, setForm] = useState({ host: '', port: '587', secure: false, user: '', from: '', fromName: '', password: '' })
  const [recipient, setRecipient] = useState(''); const [message, setMessage] = useState('Carregando configuração SMTP…')
  useEffect(() => { void api('/api/admin/integrations/smtp').then((result) => { setForm((current) => ({ ...current, host: String(result.host || ''), port: String(result.port || 587), secure: Boolean(result.secure), user: String(result.user || ''), from: String(result.from || ''), fromName: String(result.fromName || '') })); setMessage('') }).catch((error) => setMessage(error instanceof Error ? error.message : 'Não foi possível carregar o SMTP.')) }, [])
  const update = (key: string, value: string | boolean) => setForm((current) => ({ ...current, [key]: value }))
  const save = async (event: FormEvent) => { event.preventDefault(); try { await api('/api/admin/integrations/smtp', { method: 'PUT', body: JSON.stringify({ ...form, port: Number(form.port) }) }); setForm((current) => ({ ...current, password: '' })); setMessage('Configuração SMTP salva com segurança.') } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível salvar o SMTP.') } }
  const test = async () => { try { await api('/api/admin/integrations/smtp/test', { method: 'POST', body: JSON.stringify({ recipient }) }); setMessage('E-mail de teste enviado.') } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível enviar o teste.') } }
  return <section className="auth-card"><p className="auth-kicker">SMTP</p><h3>Recuperação de senha por e-mail</h3><p className="auth-muted">A senha nunca é exibida novamente. Deixe o campo em branco para preservar a credencial atual.</p>{message && <p className="auth-muted" role="status">{message}</p>}<form className="auth-grid" onSubmit={save}><Field label="Servidor SMTP" name="smtpHost" value={form.host} onChange={(value) => update('host', value)} /><Field label="Porta" name="smtpPort" type="number" value={form.port} onChange={(value) => update('port', value)} /><label className="auth-consent"><input type="checkbox" checked={form.secure} onChange={(event) => update('secure', event.target.checked)} /> Usar TLS seguro</label><Field label="Usuário" name="smtpUser" value={form.user} onChange={(value) => update('user', value)} /><Field label="Senha SMTP" name="smtpPassword" type="password" required={false} value={form.password} onChange={(value) => update('password', value)} /><Field label="E-mail remetente" name="smtpFrom" type="email" value={form.from} onChange={(value) => update('from', value)} /><Field label="Nome remetente" name="smtpFromName" required={false} value={form.fromName} onChange={(value) => update('fromName', value)} /><button className="auth-button" type="submit">Salvar SMTP</button></form><div className="auth-grid"><Field label="Enviar teste para" name="smtpRecipient" type="email" value={recipient} onChange={setRecipient} /><button className="auth-button auth-secondary" type="button" disabled={!recipient} onClick={() => void test()}>Testar envio</button></div></section>
}
