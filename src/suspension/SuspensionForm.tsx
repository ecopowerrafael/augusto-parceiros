import { FormEvent, useEffect, useState } from 'react'
import { ServiceResultView } from '../simulator/ServiceResultView'
import { normalizePlateInput } from '../simulator/normalizers'
import { friendlyApiDetails, friendlyApiMessage } from '../error-messages'
import { ModificationEntry, ModificationIssue, ModificationList } from './ModificationList'
import { ColorChangeFields } from '../modifications/ColorChangeFields'
import { WheelsTiresFields } from '../modifications/WheelsTiresFields'
import { WheelsTiresChecklist } from '../modifications/WheelsTiresChecklist'
import { GnvFields } from '../modifications/GnvFields'
import { FuelChangeFields } from '../modifications/FuelChangeFields'
import { ArmorFields } from '../modifications/ArmorFields'
import { EnginePerformanceFields } from '../modifications/EnginePerformanceFields'
import { CollectionFields } from '../modifications/CollectionFields'
import { CompetitionFields } from '../modifications/CompetitionFields'

type Option = { value: string; label: string }
type Field = { field_key: string; label: string; description?: string; is_required?: boolean }
type CatalogItem = { code: string; name: string; category?: string; description?: string; requires_description?: number; vehicle_category_codes?: string[]; ufs?: string[] }
type Definition = { fields: Field[]; options: Record<string, Option[]>; service: { name: string }; modificationCatalog: CatalogItem[] }
type Issue = ModificationIssue
type Props = { apiBase: '/api/admin/suspension' | '/api/partner/suspension'; title?: string }

const csrf = () => sessionStorage.getItem('doc_motor_csrf') || ''
const request = async <T,>(path: string, options: RequestInit = {}) => {
  const response = await fetch(path, { ...options, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(csrf() ? { 'X-CSRF-Token': csrf() } : {}) } })
  const body = await response.json().catch(() => ({})) as T & { error?: string; details?: unknown }
  if (!response.ok) {
    const error = new Error(friendlyApiMessage(body.error, response.status)) as Error & { details?: unknown; code?: string }
    error.code = body.error
    error.details = body.details
    throw error
  }
  return body
}

export function SuspensionForm({ apiBase, title = 'Regularização de suspensão' }: Props) {
  const [definition, setDefinition] = useState<Definition | null>(null)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [result, setResult] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState('')
  const [issues, setIssues] = useState<Issue[]>([])
  useEffect(() => { void request<Definition>(`${apiBase}/definition`).then(setDefinition).catch((err) => setError(err instanceof Error ? err.message : 'Não foi possível carregar o formulário.')) }, [apiBase])
  useEffect(() => { if (!issues.length) return; const first = document.querySelector<HTMLElement>('[data-field-error="true"]'); first?.scrollIntoView({ behavior: 'smooth', block: 'center' }); first?.focus() }, [issues])
  const set = (key: string, value: unknown) => { setAnswers((current) => ({ ...current, [key]: value })); setResult(null); setIssues((current) => current.filter((issue) => issue.field !== key)) }
  const category = String(answers['vehicle_target.category'] || '').toUpperCase()
  const state = String(answers['vehicle_target.state'] || '').toUpperCase()
  const includeAdditional = answers['modifications.include'] === 'YES'
  const selected: ModificationEntry[] = Array.isArray(answers['modifications.additional']) ? answers['modifications.additional'] as ModificationEntry[] : []
  const issueFor = (field: string) => issues.find((issue) => issue.field === field)
  const select = (key: string, label: string, options: Option[], required = true) => { const issue = issueFor(key); return <label className={`builder-field${issue ? ' has-error' : ''}`} data-field-key={key}><span>{label}{required ? ' *' : ''}</span><select aria-invalid={Boolean(issue)} data-field-error={issue ? 'true' : undefined} required={false} value={String(answers[key] ?? '')} onChange={(event) => set(key, event.target.value)}><option value="">Selecione</option>{options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select>{issue && <small className="builder-field-error" role="alert">{issue.message}</small>}</label> }
  const text = (key: string, label: string, plate = false, required = true) => { const issue = issueFor(key); return <label className={`builder-field${issue ? ' has-error' : ''}`} data-field-key={key}><span>{label}{required ? ' *' : ''}</span><input aria-invalid={Boolean(issue)} data-field-error={issue ? 'true' : undefined} required={false} value={String(answers[key] ?? '')} maxLength={plate ? 7 : undefined} onChange={(event) => set(key, plate ? normalizePlateInput(event.target.value) : event.target.value)} />{issue && <small className="builder-field-error" role="alert">{issue.message}</small>}</label> }
  const submit = async (event: FormEvent) => { event.preventDefault(); setError(''); setIssues([]); const payload = { ...answers }; if (!includeAdditional) delete payload['modifications.additional']; try { const response = await request<{ result: Record<string, unknown> }>(`${apiBase}/simulate`, { method: 'POST', body: JSON.stringify({ answers: payload }) }); setResult(response.result) } catch (err) { const typed = err as Error & { details?: unknown; code?: string }; setIssues(Array.isArray(typed.details) ? typed.details as Issue[] : []); setError(friendlyApiDetails(typed.code, typed.details) || typed.message || 'Não foi possível simular.') } }
  if (!definition) return <section className="service-builder"><p className="auth-muted" role="status">{error || 'Carregando formulário…'}</p></section>
  const options = definition.options
  const warning = answers['suspension.already_done'] === 'YES' && answers['suspension.installation_invoice'] === 'NOT_PERFORMED' ? 'A modificação foi marcada como realizada, mas a instalação foi informada como ainda não realizada. Confirme essas respostas.' : ''
  const renderDetails = (entry: ModificationEntry, _index: number, onChange: (value: Partial<ModificationEntry>) => void) => entry.code === 'COLOR_CHANGE' || entry.code === 'WRAPPING' ? <ColorChangeFields entry={entry} onChange={onChange} /> : entry.code === 'WHEELS_TIRES' ? <WheelsTiresFields entry={entry} onChange={onChange} /> : entry.code === 'GNV_INSTALLATION' || entry.code === 'GNV_REMOVAL' ? <GnvFields entry={entry} onChange={onChange} /> : entry.code === 'FUEL_CHANGE' ? <FuelChangeFields entry={entry} onChange={onChange} /> : entry.code === 'SECURITY_ARMOR_INSTALLATION' || entry.code === 'SECURITY_ARMOR_REMOVAL' ? <ArmorFields entry={entry} onChange={onChange} /> : entry.code === 'POWER_CHANGE' || entry.code === 'CYLINDER_CHANGE' ? <EnginePerformanceFields entry={entry} onChange={onChange} /> : entry.code === 'SPECIES_COLLECTION' ? <CollectionFields entry={entry} onChange={onChange} /> : entry.code === 'SPECIES_COMPETITION' ? <CompetitionFields entry={entry} onChange={onChange} /> : null
  return <section className="service-builder suspension-form"><div className="builder-heading"><div><p className="auth-kicker">FORMULÁRIO OPERACIONAL</p><h2>{title}</h2><p className="auth-muted">A análise é orientativa e não representa garantia de aprovação pelo Detran.</p></div></div>{error && <p className="builder-error-summary" role="alert">{error}</p>}<form className="builder-simulator" noValidate onSubmit={submit}><section className="suspension-section"><h3>1. Identificação do veículo</h3>{text('vehicle_target.plate', 'Placa do veículo', true)}{select('vehicle_target.category', 'Categoria veicular', options['vehicle_target.category'])}{select('vehicle_target.state', 'UF do veículo', options['vehicle_target.state'])}</section><section className="suspension-section"><h3>2. Alteração da suspensão</h3>{select('suspension.change_type', 'Tipo de alteração', options['suspension.change_type'])}{select('suspension.type', 'Tipo de suspensão', options['suspension.type'])}{select('suspension.already_done', 'A modificação já foi realizada?', options['suspension.already_done'])}{select('suspension.prior_authorization', 'Já possui autorização prévia do Detran?', options['suspension.prior_authorization'])}{select('suspension.compliance', 'A instalação da suspensão respeita as regras do Detran?', options['suspension.compliance'])}</section>{answers['suspension.compliance'] === 'UNKNOWN' && <section className="suspension-section"><h3>3. Checklist da suspensão</h3>{select('suspension.clearance_check', 'O veículo possui a altura mínima exigida?', options['suspension.clearance_check'])}{select('suspension.contact_check', 'Durante o funcionamento, as rodas ou pneus encostam em alguma parte do veículo?', options['suspension.contact_check'])}</section>}<section className="suspension-section"><h3>4. Documentação da modificação</h3>{select('suspension.parts_invoice', 'Nota fiscal das peças', options['suspension.parts_invoice'])}{select('suspension.installation_invoice', 'Nota fiscal do serviço de instalação', options['suspension.installation_invoice'])}{warning && <p className="builder-error-summary" role="status">{warning}</p>}<p className="auth-muted">Essas respostas são informativas e não alteram sozinhas a viabilidade ou o valor.</p></section><section className="suspension-section"><h3>5. Rodas e pneus</h3>{select('wheels.include', 'Também deseja regularizar rodas e pneus?', options['wheels.include'])}{answers['wheels.include'] === 'YES' && <>{select('wheels.compliance', 'A instalação das rodas e pneus respeita as regras do Detran?', options['wheels.compliance'])}{answers['wheels.compliance'] === 'UNKNOWN' && <WheelsTiresChecklist values={{ fender_check: answers['wheels.fender_check'], contact_check: answers['wheels.contact_check'], diameter_check: answers['wheels.diameter_check'] }} onChange={(key, value) => set(`wheels.${key}`, value)} />}</>}</section><section className="suspension-section"><h3>6. Outras modificações</h3>{select('modifications.include', 'Deseja regularizar outras modificações no veículo?', options['modifications.include'])}{includeAdditional && <ModificationList catalog={definition.modificationCatalog} selected={selected} category={category} state={state} issues={issues} onChange={(entries) => set('modifications.additional', entries)} renderDetails={renderDetails} emptyMessage={category && state ? 'Nenhuma modificação do catálogo está disponível para esta categoria e UF.' : 'Selecione a categoria e a UF para filtrar o catálogo.'} />}</section><button className="auth-button" type="submit">Executar análise</button></form>{result && <ServiceResultView serviceName={definition.service.name} simulation={result} fields={definition.fields as Array<Record<string, unknown>>} />}</section>
}
