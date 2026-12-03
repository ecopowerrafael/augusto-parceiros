import { FormEvent, useEffect, useMemo, useState } from 'react'
import { Edit3, Plus, Search, X } from 'lucide-react'

type Item = { id: string; code: string; name: string; category: string; description?: string | null; status: 'ACTIVE' | 'INACTIVE'; display_order: number; requires_description: number; requires_manual_review: number; requires_prior_authorization: number; requires_csv: number; requires_ecv: number; legal_status: string; official_reference_url?: string | null; guidance?: string | null; billing_item_id?: string | null; billing_name?: string | null }
type RefData = { categories: Array<{ id: string; code: string; name: string }>; states: Array<{ uf: string; name: string }>; billingItems: Array<{ id: string; code: string; name: string }> }
type Detail = { documents: Array<Record<string, unknown>>; messages: Array<Record<string, unknown>>; categories: Array<{ id: string }>; ufs: Array<{ uf: string }> }
type FormState = { code: string; name: string; category: string; description: string; status: 'ACTIVE' | 'INACTIVE'; billingItemId: string; requiresDescription: boolean; requiresManualReview: boolean; requiresPriorAuthorization: boolean; requiresCsv: boolean; requiresEcv: boolean; legalStatus: string; officialReferenceUrl: string; guidance: string }

const blank: FormState = { code: '', name: '', category: 'Outros', description: '', status: 'ACTIVE', billingItemId: '', requiresDescription: false, requiresManualReview: false, requiresPriorAuthorization: false, requiresCsv: false, requiresEcv: false, legalStatus: 'A_CONFIRMAR', officialReferenceUrl: '', guidance: '' }

async function request<T>(path: string, options: RequestInit = {}) {
  const csrf = sessionStorage.getItem('doc_motor_csrf') || ''
  const response = await fetch(path, { ...options, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...(options.headers || {}) } })
  const body = await response.json().catch(() => ({})) as T & { error?: string }
  if (!response.ok) throw new Error(body.error || 'Não foi possível atualizar o catálogo.')
  return body
}

const label = (value: string) => value === 'ACTIVE' ? 'Ativa' : value === 'INACTIVE' ? 'Inativa' : value === 'A_CONFIRMAR' ? 'A confirmar' : value === 'CONFIRMED' ? 'Confirmada' : value

export function ModificationCatalogAdminPage() {
  const [items, setItems] = useState<Item[]>([])
  const [references, setReferences] = useState<RefData>({ categories: [], states: [], billingItems: [] })
  const [selected, setSelected] = useState<Item | null>(null)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [form, setForm] = useState<FormState>(blank)
  const [categories, setCategories] = useState<string[]>([])
  const [ufs, setUfs] = useState<string[]>([])
  const [editing, setEditing] = useState(false)
  const [message, setMessage] = useState('Carregando catálogo…')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('ALL')

  const load = async () => {
    try {
      const [catalog, ref] = await Promise.all([request<{ items: Item[] }>('/api/admin/modification-catalog'), request<RefData>('/api/admin/modification-catalog-reference-data')])
      setItems(catalog.items || [])
      setReferences(ref)
      setMessage('')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível carregar o catálogo.') }
  }
  useEffect(() => { void load() }, [])
  const visible = useMemo(() => items.filter((item) => (status === 'ALL' || item.status === status) && `${item.name} ${item.category} ${item.code}`.toLowerCase().includes(query.toLowerCase())), [items, query, status])
  const toggleValue = (values: string[], value: string) => values.includes(value) ? values.filter((current) => current !== value) : [...values, value]
  const choose = async (item: Item) => {
    try {
      const loaded = await request<Detail>(`/api/admin/modification-catalog/${item.id}/details`)
      setSelected(item); setDetail(loaded); setCategories(loaded.categories.map((category) => category.id)); setUfs(loaded.ufs.map((state) => state.uf))
      setForm({ code: item.code, name: item.name, category: item.category, description: item.description || '', status: item.status, billingItemId: item.billing_item_id || '', requiresDescription: Boolean(item.requires_description), requiresManualReview: Boolean(item.requires_manual_review), requiresPriorAuthorization: Boolean(item.requires_prior_authorization), requiresCsv: Boolean(item.requires_csv), requiresEcv: Boolean(item.requires_ecv), legalStatus: item.legal_status, officialReferenceUrl: item.official_reference_url || '', guidance: item.guidance || '' })
      setEditing(true)
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível carregar os detalhes.') }
  }
  const save = async (event: FormEvent) => {
    event.preventDefault()
    try {
      const payload = { ...form, code: form.code.toUpperCase(), displayOrder: selected?.display_order || (items.length + 1) * 10, billingItemId: form.billingItemId || null }
      const id = selected ? selected.id : (await request<{ id: string }>('/api/admin/modification-catalog', { method: 'POST', body: JSON.stringify(payload) })).id
      if (selected) await request(`/api/admin/modification-catalog/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
      await request(`/api/admin/modification-catalog/${id}/scope`, { method: 'PUT', body: JSON.stringify({ vehicleCategoryIds: categories, ufs }) })
      setEditing(false); setSelected(null); setDetail(null); setMessage('Modificação salva e escopo atualizado.'); await load()
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível salvar a modificação.') }
  }
  const toggle = async (item: Item) => { try { await request(`/api/admin/modification-catalog/${item.id}`, { method: 'PATCH', body: JSON.stringify({ status: item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' }) }); await load() } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível alterar o status.') } }

  return <section className="service-builder">
    <div className="builder-heading"><div><p className="auth-kicker">CONFIGURAÇÕES</p><h2>Catálogo de modificações</h2><p className="auth-muted">Ajuste disponibilidade, preços, escopos, documentos, orientações e requisitos administrativos. A confirmação não representa aprovação oficial.</p></div><button className="auth-button" type="button" onClick={() => { setSelected(null); setDetail(null); setForm(blank); setCategories([]); setUfs([]); setEditing(true) }}><Plus size={16} /> Nova modificação</button></div>
    {message && <p className="auth-muted" role="status">{message}</p>}
    <div className="catalog-toolbar"><label className="auth-field"><span><Search size={14} /> Pesquisar</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nome, código ou categoria" /></label><label className="auth-field"><span>Status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="ALL">Todos</option><option value="ACTIVE">Ativas</option><option value="INACTIVE">Inativas</option></select></label></div>
    <div className="admin-table">{visible.map((item) => <article className="admin-row" key={item.id}><div><strong>{item.name}</strong><span>{item.category} · {item.code}</span><span>{label(item.status)} · {label(item.legal_status)}{item.requires_manual_review ? ' · análise manual' : ''}</span></div><button type="button" className="auth-button" onClick={() => void choose(item)}><Edit3 size={15} /> Editar</button><button type="button" className="auth-button" onClick={() => void toggle(item)}>{item.status === 'ACTIVE' ? 'Desativar' : 'Ativar'}</button></article>)}</div>
    {editing && <div className="catalog-editor" role="dialog" aria-modal="true" aria-label="Editar modificação"><div className="builder-heading"><h3>{selected ? 'Editar modificação' : 'Nova modificação'}</h3><button type="button" className="icon-button" aria-label="Fechar editor" onClick={() => setEditing(false)}><X size={18} /></button></div><form className="auth-grid" onSubmit={save}>
      <label className="auth-field"><span>Código interno</span><input value={form.code} disabled={Boolean(selected)} onChange={(event) => setForm({ ...form, code: event.target.value })} pattern="[A-Za-z0-9_]{3,80}" required /></label><label className="auth-field"><span>Nome</span><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label><label className="auth-field"><span>Categoria</span><input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required /></label><label className="auth-field"><span>Cobrança vinculada</span><select value={form.billingItemId} onChange={(event) => setForm({ ...form, billingItemId: event.target.value })}><option value="">Sem cobrança vinculada</option>{references.billingItems.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
      <label className="auth-field"><span>Descrição</span><textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={3} /></label><label className="auth-field"><span>Referência oficial</span><input type="url" value={form.officialReferenceUrl} onChange={(event) => setForm({ ...form, officialReferenceUrl: event.target.value })} /></label><label className="auth-field"><span>Orientações</span><textarea value={form.guidance} onChange={(event) => setForm({ ...form, guidance: event.target.value })} rows={3} /></label><label className="auth-field"><span>Status jurídico informativo</span><select value={form.legalStatus} onChange={(event) => setForm({ ...form, legalStatus: event.target.value })}><option value="A_CONFIRMAR">A confirmar</option><option value="CONFIRMED">Confirmado</option><option value="NOT_APPLICABLE">Não aplicável</option></select></label>
      <label className="auth-consent"><input type="checkbox" checked={form.requiresDescription} onChange={(event) => setForm({ ...form, requiresDescription: event.target.checked })} /> Exigir descrição complementar</label><label className="auth-consent"><input type="checkbox" checked={form.requiresManualReview} onChange={(event) => setForm({ ...form, requiresManualReview: event.target.checked })} /> Encaminhar para análise manual</label><label className="auth-consent"><input type="checkbox" checked={form.requiresPriorAuthorization} onChange={(event) => setForm({ ...form, requiresPriorAuthorization: event.target.checked })} /> Indicar autorização prévia</label><label className="auth-consent"><input type="checkbox" checked={form.requiresCsv} onChange={(event) => setForm({ ...form, requiresCsv: event.target.checked })} /> Indicar CSV</label><label className="auth-consent"><input type="checkbox" checked={form.requiresEcv} onChange={(event) => setForm({ ...form, requiresEcv: event.target.checked })} /> Indicar vistoria ECV</label>
      <fieldset className="auth-field"><legend>Categorias permitidas</legend>{references.categories.map((category) => <label className="auth-consent" key={category.id}><input type="checkbox" checked={categories.includes(category.id)} onChange={() => setCategories(toggleValue(categories, category.id))} /> {category.name}</label>)}</fieldset><fieldset className="auth-field"><legend>UFs permitidas</legend><div className="builder-columns">{references.states.map((state) => <label className="auth-consent" key={state.uf}><input type="checkbox" checked={ufs.includes(state.uf)} onChange={() => setUfs(toggleValue(ufs, state.uf))} /> {state.uf} — {state.name}</label>)}</div></fieldset><button className="auth-button" type="submit">Salvar alteração</button>
    </form>{detail && <p className="auth-muted">{detail.documents.length} documento(s) e {detail.messages.length} mensagem(ns) persistidos. Eles permanecem preservados durante a edição.</p>}</div>}
  </section>
}
