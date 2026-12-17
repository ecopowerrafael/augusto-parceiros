import { useEffect, useState } from 'react'
import { DashboardFrame, type User } from '../auth/AuthPages'
import './vehicle-transfer-settings.css'

type Step = { id: string; title: string; description?: string | null; sort_order: number; mime_type: string; width: number; height: number; imageUrl: string }
type Settings = { procuratorId?: string | null; procuratorName?: string | null; procuratorDocument?: string | null; officialLink?: string | null; validity?: string | null; powers?: string | null; instructions?: string | null }
const csrf = () => sessionStorage.getItem('doc_motor_csrf') || ''
async function request<T>(path: string, options: RequestInit = {}) { const headers = new Headers(options.headers); headers.set('Content-Type', 'application/json'); if (csrf()) headers.set('X-CSRF-Token', csrf()); const response = await fetch(path, { ...options, headers, credentials: 'include' }); const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(String(body.error || 'Não foi possível concluir a operação.')); return body as T }

export function VehicleTransferSettingsPage({ user }: { user: User }) {
  return <DashboardFrame user={user} title="TRANSFERÊNCIA DE VEÍCULO" hideHeading><div className="sc-center"><VehicleTransferSettings/><DebtSettings/></div></DashboardFrame>
}

type WorkflowStep = {step_code:string; name:string; description:string}
export function DebtSettings(){
  const [steps,setSteps] = useState<WorkflowStep[]>([])
  const [message,setMessage] = useState('')
  useEffect(()=>{void request<{steps:WorkflowStep[]}>('/api/admin/vehicle-transfer/workflow').then(data=>setSteps(data.steps)).catch(()=>setMessage('Não foi possível carregar as etapas.'))},[])
  return <section className="sc-workflow"><h3>Etapas da comunicação de venda</h3>
    {steps.map(step=><details key={step.step_code} open={step.step_code==='DEBT_REVIEW'}>
      <summary>{step.name}</summary>
      {step.step_code==='DEBT_REVIEW' ? <form onSubmit={async event=>{
        event.preventDefault()
        const instructions=new FormData(event.currentTarget).get('instructions')
        try{await request('/api/admin/vehicle-transfer/debt',{method:'PUT',body:JSON.stringify({instructions})});setMessage('Orientações salvas para novas tarefas.')}
        catch{setMessage('Falha ao salvar as orientações.')}
      }}><p>Consulta manual somente a pedido do cliente, sem cobrança automática.</p>
      <label>Orientações para a equipe<textarea required name="instructions" maxLength={1000} defaultValue={step.description}/></label>
      <button className="auth-button">Salvar orientações</button></form> : <p>{step.description}</p>}
    </details>)}<p role="status">{message}</p></section>
}

export function VehicleTransferSettings() {
  const [configured,setConfigured]=useState(false)
  const [preview,setPreview]=useState(false)
  const [form, setForm] = useState<Settings>({ officialLink: 'https://servicos.sp.gov.br/fcarta/E1D0F0ED-684A-4496-B716-F56FFE1D253A' }); const [steps, setSteps] = useState<Step[]>([]); const [message, setMessage] = useState('Carregando configuração…'); const [busy, setBusy] = useState(false)
  const load = () => { void request<{ settings: Settings | null; steps: Step[] }>('/api/admin/vehicle-transfer/settings').then((body) => { if (body.settings) { setForm(body.settings); setConfigured(true) } setSteps(body.steps || []); setMessage(current=>current.startsWith('Carregando')?'':current) }).catch((error) => setMessage(error instanceof Error ? error.message : 'Não foi possível carregar a configuração.')) }
  useEffect(load, [])
  const save = async (event: React.FormEvent) => { event.preventDefault(); setBusy(true); try { await request('/api/admin/vehicle-transfer/settings', { method: 'PUT', body: JSON.stringify(form) }); setMessage('Configuração salva.'); load() } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível salvar.') } finally { setBusy(false) } }
  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (!file) return; const query = new URLSearchParams({ title: 'Etapa da procuração', sortOrder: String(steps.length) }); setBusy(true); try { const headers = new Headers({ 'X-CSRF-Token': csrf(), 'Content-Type': file.type }); const response = await fetch(`/api/admin/vehicle-transfer/tutorial?${query}`, { method: 'POST', headers, credentials: 'include', body: await file.arrayBuffer() }); const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(String(body.error || 'Não foi possível enviar a imagem.')); setMessage('Etapa adicionada. Edite título e ordem abaixo.'); load() } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível enviar a imagem.') } finally { setBusy(false); event.target.value = '' } }
  const updateStep = async (step:Step, event:React.FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setBusy(true)
    try {
      await request('/api/admin/vehicle-transfer/tutorial/'+step.id,{method:'PATCH',body:JSON.stringify({title:data.get('title'),description:data.get('description'),sortOrder:Number(data.get('sortOrder'))})})
      setMessage('Etapa atualizada.'); load()
    } catch {setMessage('Falha ao salvar a etapa.')} finally {setBusy(false)}
  }
  const removeStep = async (step: Step) => { if (!window.confirm('Remover esta etapa do tutorial?')) return; try { await request(`/api/admin/vehicle-transfer/tutorial/${step.id}`, { method: 'DELETE' }); load() } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível remover a etapa.') } }
  return <div className="vehicle-transfer-settings"><header><div><span className="dashboard-label">CONFIGURAÇÕES OPERACIONAIS</span><h1>Procuração eletrônica</h1><p className="auth-muted">Configure o tutorial utilizado somente após o pagamento confirmado da transferência. A equipe confere a realização antes de aceitar.</p></div><a className="auth-button auth-button-link" href="/admin/servicos/transferencia">Voltar ao serviço</a></header><form className="vehicle-transfer-settings-form" onSubmit={(event) => void save(event)}><label className="auth-field"><span>Procurador cadastrado</span><input value={form.procuratorName || ''} onChange={(event) => setForm({ ...form, procuratorName: event.target.value })} placeholder="Nome do procurador" /></label><label className="auth-field"><span>CPF/CNPJ do procurador</span><input value={form.procuratorDocument || ''} onChange={(event) => setForm({ ...form, procuratorDocument: event.target.value })} /></label><label className="auth-field vehicle-transfer-wide"><span>Link oficial da procuração eletrônica (HTTPS gov.br)</span><input type="url" required value={form.officialLink || ''} onChange={(event) => setForm({ ...form, officialLink: event.target.value })} /></label><label className="auth-field"><span>Validade</span><input value={form.validity || ''} onChange={(event) => setForm({ ...form, validity: event.target.value })} /></label><label className="auth-field"><span>Poderes necessários</span><textarea value={form.powers || ''} onChange={(event) => setForm({ ...form, powers: event.target.value })} /></label><label className="auth-field vehicle-transfer-wide"><span>Instruções personalizadas</span><textarea value={form.instructions || ''} onChange={(event) => setForm({ ...form, instructions: event.target.value })} /></label><button className="auth-button vehicle-transfer-submit" disabled={busy} type="submit">{busy ? 'Salvando…' : 'Salvar configurações'}</button></form><button className="auth-button auth-secondary" onClick={()=>setPreview(!preview)}>{preview?'Fechar prévia':'Prévia pós-pagamento'}</button>
    {preview && <section className="sc-preview"><h3>Procuração eletrônica</h3><strong>{form.procuratorName} · {form.procuratorDocument}</strong><p>{form.powers} · {form.validity}</p><p>{form.instructions}</p><p>{form.officialLink}</p>{steps.map(step=><article key={step.id}><h4>{step.title}</h4><p>{step.description}</p><img src={step.imageUrl} alt={step.title}/></article>)}<button disabled>Já realizei a procuração</button></section>}
    <section className="vehicle-transfer-tutorial"><div className="vehicle-transfer-section-heading"><div><span className="dashboard-label">TUTORIAL ILUSTRADO</span><h2>Etapas para o cliente</h2><p className="auth-muted">PNG, JPG ou WebP. A prévia abaixo preserva a proporção em desktop e mobile.</p></div><label className="auth-button auth-button-small">{configured?"Adicionar imagem":"Salve a configuração primeiro"}<input disabled={!configured || busy} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => void upload(event)} /></label></div><div className="vehicle-transfer-step-grid">{steps.map((step) => <article className="vehicle-transfer-step" key={step.id}><img src={step.imageUrl} alt={step.title} /><form onSubmit={event=>void updateStep(step,event)}><strong>{step.width}×{step.height}px</strong><label className="auth-field"><span>Título</span><input required maxLength={180} name="title" defaultValue={step.title}/></label>
    <label>Descrição<textarea name="description" maxLength={1000} defaultValue={step.description || ''}/></label>
    <label>Ordem<input type="number" name="sortOrder" required min="0" max="9999" defaultValue={step.sort_order}/></label>
    <button className="auth-button" disabled={busy}>Salvar etapa</button><button className="auth-button auth-button-small" type="button" onClick={() => void removeStep(step)}>Remover etapa</button></form></article>)}</div></section><p className="auth-muted" role="status">{message}</p></div>
}
