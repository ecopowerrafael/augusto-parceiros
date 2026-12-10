import { FormEvent, useEffect, useState } from 'react'
import { ServiceResultView, PresentationMode } from '../simulator/ServiceResultView'
import { normalizePlateInput } from '../simulator/normalizers'
import { friendlyApiDetails, friendlyApiMessage } from '../error-messages'
import { ModificationEntry, ModificationIssue, ModificationList } from './ModificationList'
import { renderSpecificModificationFields } from '../modifications/SpecificModificationFields'
import { WheelsTiresConditionalFields } from '../modifications/WheelsTiresConditionalFields'
import { requestPublicBudget } from '../budgets/public-budget-api'

type Option = { value: string; label: string }
type Field = { field_key: string; label: string; description?: string; is_required?: boolean }
type CatalogItem = { code: string; name: string; category?: string; description?: string; requires_description?: number; vehicle_category_codes?: string[]; ufs?: string[] }
type Definition = { fields: Field[]; options: Record<string, Option[]>; service: { name: string }; modificationCatalog: CatalogItem[]; allowedAdditionalCodes?: string[] }
type Issue = ModificationIssue
type Props = { apiBase: '/api/admin/suspension' | '/api/partner/suspension' | '/api/public/suspension'; title?: string; presentationMode?: PresentationMode; mobilePresentation?: boolean }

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

export function SuspensionForm({ apiBase, title = 'Regularização de suspensão', presentationMode = 'budget', mobilePresentation = false }: Props) {
  void mobilePresentation
  const [definition, setDefinition] = useState<Definition | null>(null)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [result, setResult] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState('')
  const [issues, setIssues] = useState<Issue[]>([])
  const [processing, setProcessing] = useState(false)
  useEffect(() => { void request<Definition>(`${apiBase}/definition`).then(setDefinition).catch((err) => setError(err instanceof Error ? err.message : 'Não foi possível carregar o formulário.')) }, [apiBase])
  useEffect(() => { if (!issues.length) return; const first = document.querySelector<HTMLElement>('[data-field-error="true"]'); first?.scrollIntoView({ behavior: 'smooth', block: 'center' }); first?.focus() }, [issues])
  const set = (key: string, value: unknown) => { setAnswers((current) => ({ ...current, [key]: value })); setResult(null); setIssues((current) => current.filter((issue) => issue.field !== key)) }
  const category = String(answers['vehicle_target.category'] || '').toUpperCase()
  const state = String(answers['vehicle_target.state'] || '').toUpperCase()
  const includeAdditional = answers['modifications.include'] === 'YES'
  const selected: ModificationEntry[] = Array.isArray(answers['modifications.additional']) ? answers['modifications.additional'] as ModificationEntry[] : []
  const additionalCatalog = definition ? definition.modificationCatalog.filter((item) => !definition.allowedAdditionalCodes?.length || definition.allowedAdditionalCodes.includes(item.code)) : []
  const issueFor = (field: string) => issues.find((issue) => issue.field === field)
  const select = (key: string, label: string, options: Option[], required = true) => { const issue = issueFor(key); return <label className={`builder-field${issue ? ' has-error' : ''}`} data-field-key={key}><span>{label}{required ? ' *' : ''}</span><select aria-invalid={Boolean(issue)} data-field-error={issue ? 'true' : undefined} required={false} value={String(answers[key] ?? '')} onChange={(event) => set(key, event.target.value)}><option value="">Selecione</option>{options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select>{issue && <small className="builder-field-error" role="alert">{issue.message}</small>}</label> }
  const text = (key: string, label: string, plate = false, required = true) => { const issue = issueFor(key); return <label className={`builder-field${issue ? ' has-error' : ''}`} data-field-key={key}><span>{label}{required ? ' *' : ''}</span><input aria-invalid={Boolean(issue)} data-field-error={issue ? 'true' : undefined} required={false} value={String(answers[key] ?? '')} maxLength={plate ? 7 : undefined} onChange={(event) => set(key, plate ? normalizePlateInput(event.target.value) : event.target.value)} />{issue && <small className="builder-field-error" role="alert">{issue.message}</small>}</label> }
  const submit = async (event: FormEvent) => { event.preventDefault(); if (processing) return; setProcessing(true); setError(''); setIssues([]); const payload = { ...answers }; if (!includeAdditional) delete payload['modifications.additional']; try { const response = presentationMode === 'budget' ? await requestPublicBudget<{ result: Record<string, unknown>; budget?: Record<string, unknown> }>({ serviceCode: 'LOWERED_SUSPENSION', answers: payload }) : await request<{ result: Record<string, unknown> }>(`${apiBase}/simulate`, { method: 'POST', body: JSON.stringify({ answers: payload }) }); setResult({ ...response.result, __presentationMode: presentationMode, __budget: 'budget' in response ? response.budget : undefined }) } catch (err) { const typed = err as Error & { details?: unknown; code?: string }; setIssues(Array.isArray(typed.details) ? typed.details as Issue[] : []); setError(friendlyApiDetails(typed.code, typed.details) || friendlyApiMessage(typed.code) || typed.message || 'Não foi possível gerar o orçamento.') } finally { setProcessing(false) } }
  if (!definition) return <section className="service-builder"><p className="auth-muted" role="status">{error || 'Carregando formulário…'}</p></section>
  const options = definition.options
  const renderDetails = (entry: ModificationEntry, _index: number, onChange: (value: Partial<ModificationEntry>) => void, availableCodes: string[]) => renderSpecificModificationFields(entry, onChange, availableCodes)
  return <section className="service-builder suspension-form">{presentationMode !== 'budget' && <div className="builder-heading"><div><p className="auth-kicker">SEU ORÇAMENTO</p><h2>{title}</h2><p className="auth-muted">Consulte as taxas e serviços para regularizar seu veículo.</p></div></div>}{error && <p className="builder-error-summary" role="alert">{error}</p>}<form className="builder-simulator" noValidate onSubmit={submit}><section className="suspension-section"><h3>1. Identificação do veículo</h3>{text('vehicle_target.plate', 'Placa do veículo', true)}{select('vehicle_target.category', 'Categoria veicular', options['vehicle_target.category'])}{select('vehicle_target.state', 'UF do veículo', options['vehicle_target.state'])}</section><section className="suspension-section"><h3>2. Alteração da suspensão</h3>{select('suspension.change_type', 'Tipo de alteração', options['suspension.change_type'])}{answers['suspension.change_type'] === 'OTHER' && text('suspension.change_type_description', 'Descreva a outra alteração')}{select('suspension.type', 'Tipo de suspensão', options['suspension.type'])}{answers['suspension.type'] === 'OTHER' && text('suspension.type_description', 'Descreva o outro tipo de suspensão')}{select('suspension.compliance', 'A instalação da suspensão respeita as regras do Detran?', options['suspension.compliance'])}</section>{answers['suspension.compliance'] === 'UNKNOWN' && <section className="suspension-section"><h3>3. Checklist da suspensão</h3>{select('suspension.clearance_check', 'O veículo possui a altura mínima exigida?', options['suspension.clearance_check'])}{select('suspension.contact_check', 'Durante o funcionamento da suspensão, as rodas ou pneus encostam em alguma parte do veículo?', options['suspension.contact_check'])}</section>}<section className="suspension-section"><h3>4. Documentação da modificação</h3>{select('suspension.parts_invoice', 'Nota fiscal das peças', options['suspension.parts_invoice'])}{select('suspension.installation_invoice', 'Nota fiscal da instalação', options['suspension.installation_invoice'])}<p className="auth-muted">Essas respostas ajudam a compor o orçamento e podem exigir conferência documental.</p></section><section className="suspension-section"><h3>5. Rodas e pneus</h3>{select('wheels.include', 'Também deseja regularizar rodas e pneus?', options['wheels.include'])}{answers['wheels.include'] === 'YES' && <WheelsTiresConditionalFields details={{ compliance: answers['wheels.compliance'], original_tire_measure: answers['wheels.original_tire_measure'], intended_tire_measure: answers['wheels.intended_tire_measure'], original_width_mm: answers['wheels.original_width_mm'], original_aspect_ratio: answers['wheels.original_aspect_ratio'], original_rim_inches: answers['wheels.original_rim_inches'], intended_width_mm: answers['wheels.intended_width_mm'], intended_aspect_ratio: answers['wheels.intended_aspect_ratio'], intended_rim_inches: answers['wheels.intended_rim_inches'], fender_check: answers['wheels.fender_check'], contact_check: answers['wheels.contact_check'] }} onChange={(key, value) => set(`wheels.${key}`, value)} />}</section><section className="suspension-section"><h3>6. Outras modificações</h3>{select('modifications.include', 'Deseja regularizar outras modificações no veículo?', options['modifications.include'])}{includeAdditional && <ModificationList catalog={additionalCatalog} selected={selected} category={category} state={state} issues={issues} onChange={(entries) => set('modifications.additional', entries)} renderDetails={renderDetails} emptyMessage={category && state ? 'Nenhuma modificação do catálogo está disponível para esta categoria e UF.' : 'Selecione a categoria e a UF para filtrar o catálogo.'} />}</section><button className="auth-button" type="submit" disabled={processing}>{processing ? 'Gerando orçamento…' : 'Gerar orçamento'}</button></form>{result && <ServiceResultView serviceName={definition.service.name} simulation={result} fields={definition.fields as Array<Record<string, unknown>>} partnerMode={apiBase.startsWith('/api/partner')} />}</section>
}
