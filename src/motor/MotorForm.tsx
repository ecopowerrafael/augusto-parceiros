import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { CarFront } from 'lucide-react'
import { friendlyApiDetails, friendlyApiMessage } from '../error-messages'
import { ServiceResultView, PresentationMode } from '../simulator/ServiceResultView'
import { normalizePlateInput } from '../simulator/normalizers'
import { commercialCopy } from '../commercial/commercial-copy'
import { requestPublicBudget } from '../budgets/public-budget-api'
import { consumeMotorRegistrationRedirect } from '../modifications/motor-registration-redirect'

export type MotorField = { field_key: string; label: string; description?: string; field_type: string; is_required?: boolean; visibility_condition?: Record<string, unknown> }
type Option = { value: string; label: string }
type Definition = { fields: MotorField[]; options: Record<string, Option[]>; service: { name: string }; implementation: string }
type PowerOption = { fuel: string | null; value: number; reference?: boolean }
type VehicleIdentity = { brand?: string | null; model?: string | null; version?: string | null; year?: number | null; model_year?: number | null; color?: string | null; transmission?: string | null }
type Issue = { field?: string; message?: string }
type Props = { apiBase: '/api/admin/motor' | '/api/partner/motor' | '/api/public/motor'; title?: string; presentationMode?: PresentationMode; mobilePresentation?: boolean }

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
const fuelLabel = (value: unknown) => ({ GASOLINE: 'Gasolina', ALCOHOL: 'Álcool', DIESEL: 'Diesel', FLEX: 'Flex' }[String(value || '').toUpperCase()] || String(value || ''))

export const fieldIsVisible = (field: MotorField, values: Record<string, unknown>): boolean => {
  const condition = field.visibility_condition
  if (!condition) return true
  if (typeof condition.field === 'string') {
    const actual = String(values[condition.field] ?? '')
    const expected = String(condition.value ?? '')
    return condition.operator === 'NOT_EQUALS' ? actual !== expected : actual === expected
  }
  if (Array.isArray(condition.all)) return condition.all.every((item) => fieldIsVisible({ field_key: '', label: '', field_type: '', visibility_condition: item as Record<string, unknown> }, values))
  if (Array.isArray(condition.any)) return condition.any.some((item) => fieldIsVisible({ field_key: '', label: '', field_type: '', visibility_condition: item as Record<string, unknown> }, values))
  return false
}

export function MotorForm({ apiBase, title = 'Regularização de motor', presentationMode = 'budget', mobilePresentation = false }: Props) {
  const [definition, setDefinition] = useState<Definition | null>(null)
  const [answers, setAnswers] = useState<Record<string, unknown>>({})
  const [result, setResult] = useState<Record<string, unknown> | null>(null)
  const [error, setError] = useState('')
  const [issues, setIssues] = useState<Issue[]>([])
  const [processing, setProcessing] = useState(false)
  const [lookupLoading, setLookupLoading] = useState<Record<string, boolean>>({})
  const [lookupNotes, setLookupNotes] = useState<Record<string, string>>({})
  const [lookupPowerOptions, setLookupPowerOptions] = useState<Record<string, PowerOption[]>>({})
  const [vehicleIdentity, setVehicleIdentity] = useState<Record<string, VehicleIdentity | null>>({ target: null, donor: null })
  const lookupGeneration = useRef<Record<string, number>>({ target: 0, donor: 0 })
  useEffect(() => { const redirect = consumeMotorRegistrationRedirect(); if (redirect) setAnswers((current) => ({ ...current, 'vehicle_target.plate': redirect.plate || '', 'vehicle_target.category': redirect.category || '', 'vehicle_target.state': redirect.state || '', 'vehicle_target.fuel': redirect.intendedFuel || '', 'vehicle_donor.fuel': redirect.fuel || '', 'engine.additional_fuel_change': 'YES' })); void request<Definition>(`${apiBase}/definition`).then(setDefinition).catch((err) => setError(err instanceof Error ? err.message : 'Não foi possível carregar o formulário.')) }, [apiBase])
  const fields = useMemo(() => new Map((definition?.fields || []).map((field) => [field.field_key, field])), [definition])
  const update = (key: string, value: unknown) => {
    const scope = key === 'vehicle_target.plate' ? 'target' : key === 'vehicle_donor.plate' ? 'donor' : null
    if (scope) {
      lookupGeneration.current[scope] += 1
      const prefix = scope === 'target' ? 'vehicle_target' : 'vehicle_donor'
      setAnswers((current) => { const next = { ...current, [key]: value }; delete next[`${prefix}.power_cv`]; delete next[`${prefix}.engine_cc`]; delete next[`${prefix}.fuel`]; return next })
      setLookupLoading((current) => ({ ...current, [scope]: false }))
      setLookupNotes((current) => ({ ...current, [scope]: '' }))
      setLookupPowerOptions((current) => ({ ...current, [scope]: [] }))
      setVehicleIdentity((current) => ({ ...current, [scope]: null }))
    } else if (key.endsWith('.engine_cc')) { const prefix = key.startsWith('vehicle_target') ? 'vehicle_target' : 'vehicle_donor'; setAnswers((current) => { const next = { ...current, [key]: value }; delete next[`${prefix}.engine_cc_estimated`]; delete next[`${prefix}.engine_cc_estimated_confirmation`]; return next }) } else setAnswers((current) => ({ ...current, [key]: value }))
    setResult(null); setIssues((current) => current.filter((issue) => issue.field !== key))
  }
  const visible = (key: string) => { const field = fields.get(key); return Boolean(field && fieldIsVisible(field, answers)) }
  const issueFor = (key: string) => issues.find((issue) => issue.field === key)
  const lookupVehicle = async (scope: 'target' | 'donor') => {
    const plateKey = scope === 'target' ? 'vehicle_target.plate' : 'vehicle_donor.plate'; const plate = String(answers[plateKey] || '')
    const generation = lookupGeneration.current[scope] + 1
    lookupGeneration.current[scope] = generation
    setLookupLoading((current) => ({ ...current, [scope]: true })); setError(''); setLookupNotes((current) => ({ ...current, [scope]: '' }))
    try {
      const category = String(answers['vehicle_target.category'] || '').toUpperCase()
      if (!['AUTOMOBILE', 'TRUCK', 'BUS'].includes(category)) throw new Error('Selecione Automóvel, Caminhão ou Ônibus antes de consultar a placa.')
      const response = await request<{ data?: { technical?: { power_cv?: number | null; power_options?: PowerOption[]; engine_cc?: number | null; fuel?: string | null }; identity?: VehicleIdentity; provenance?: Record<string, unknown> }; provenance?: Record<string, unknown>; cached?: boolean; source?: string }>(`${apiBase}/lookup`, { method: 'POST', body: JSON.stringify({ plate, category }) })
      const data = response.data; const technical = data?.technical || {}; const prefix = scope === 'target' ? 'vehicle_target' : 'vehicle_donor'
      const next: Record<string, unknown> = {}
      if (technical.engine_cc) next[`${prefix}.engine_cc`] = String(technical.engine_cc)
      if (technical.fuel && ['ALCOHOL', 'GASOLINE', 'DIESEL', 'FLEX'].includes(technical.fuel)) next[`${prefix}.fuel`] = technical.fuel
      if (technical.power_cv) next[`${prefix}.power_cv`] = String(technical.power_cv)
      next[`${prefix}.engine_cc_estimated`] = Boolean(data?.provenance?.engine_cc_is_estimated)
      const powerOptions = Array.isArray(technical.power_options) ? technical.power_options.filter((option) => Number.isFinite(Number(option.value)) && Number(option.value) > 0) : []
      if (lookupGeneration.current[scope] !== generation) return
      setAnswers((current) => { if (lookupGeneration.current[scope] !== generation || String(current[plateKey] || '').toUpperCase().replace(/[^A-Z0-9]/g, '') !== String(plate).toUpperCase().replace(/[^A-Z0-9]/g, '')) return current; return { ...current, ...next } })
      setVehicleIdentity((current) => ({ ...current, [scope]: data?.identity || null }))
      setLookupPowerOptions((current) => ({ ...current, [scope]: powerOptions }))
      const missing = [technical.power_cv ? '' : 'potência', technical.engine_cc ? '' : 'cilindrada', technical.fuel ? '' : 'combustível'].filter(Boolean)
      const optionsNote = powerOptions.length > 1 && !technical.power_cv ? 'Encontramos mais de uma potência possível para este veículo. Selecione preferencialmente a que consta no documento ou, caso não saiba, a correspondente ao combustível utilizado. ' : ''
      const estimatedNote = data?.provenance?.engine_cc_is_estimated ? 'Cilindrada estimada pela versão do veículo. Confira com o documento e confirme antes da análise. ' : ''
      const completionNote = missing.length ? 'Veículo identificado. Complete os dados técnicos abaixo.' : 'Veículo identificado com sucesso.'
      setLookupNotes((current) => ({ ...current, [scope]: `${completionNote} ${optionsNote}${estimatedNote}Todos os campos permanecem editáveis.` }))
    } catch (err) { if (lookupGeneration.current[scope] === generation) setError(err instanceof Error ? err.message : commercialCopy.manualLookup) } finally { if (lookupGeneration.current[scope] === generation) setLookupLoading((current) => ({ ...current, [scope]: false })) }
  }
  const renderField = (key: string) => {
    const field = fields.get(key)
    if (!field || !visible(key)) return null
    const issue = issueFor(key)
    const value = answers[key]
    const fieldOptions = definition?.options[key] || []
    const select = ['SINGLE_SELECT', 'YES_NO'].includes(field.field_type)
    return <label className={`builder-field${field.field_type === 'CHECKBOX' ? ' builder-checkbox' : ''}${issue ? ' has-error' : ''}`} data-field-key={key} key={key}>{(key === 'vehicle_target.power_cv' || key === 'vehicle_donor.power_cv') && renderPowerOptions(key.startsWith('vehicle_target') ? 'target' : 'donor')}<span>{field.field_type === 'CHECKBOX' && <input aria-invalid={Boolean(issue)} data-field-error={issue ? 'true' : undefined} type="checkbox" checked={value === true} onChange={(event) => update(key, event.target.checked)} />}{field.label}{field.is_required ? ' *' : ''}</span>{field.field_type !== 'CHECKBOX' && (select ? <select aria-invalid={Boolean(issue)} data-field-error={issue ? 'true' : undefined} value={String(value ?? '')} onChange={(event) => update(key, event.target.value)}><option value="">Selecione</option>{fieldOptions.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select> : <input aria-invalid={Boolean(issue)} data-field-error={issue ? 'true' : undefined} type="text" inputMode={['INTEGER', 'DECIMAL'].includes(field.field_type) ? 'decimal' : undefined} maxLength={field.field_type === 'VEHICLE_PLATE' ? 7 : undefined} value={String(value ?? '')} onChange={(event) => update(key, field.field_type === 'VEHICLE_PLATE' ? normalizePlateInput(event.target.value) : event.target.value)} />)}{field.description && <small>{field.description}</small>}{issue && <small className="builder-field-error" role="alert">{issue.message}</small>}</label>
  }
  const selectPower = (scope: 'target' | 'donor', value: string) => { const prefix = scope === 'target' ? 'vehicle_target' : 'vehicle_donor'; setAnswers((current) => ({ ...current, [`${prefix}.power_cv`]: value })); setResult(null) }
  const renderPowerOptions = (scope: 'target' | 'donor') => { const options = lookupPowerOptions[scope] || []; if (!options.length) return null; const key = scope === 'target' ? 'vehicle_target.power_cv' : 'vehicle_donor.power_cv'; return <span className="lookup-power-options"><span>{options.length > 1 ? 'Potência encontrada — selecione uma opção' : 'Potência de referência — confirme no documento'}</span><select value={String(answers[key] ?? '')} onChange={(event) => selectPower(scope, event.target.value)}><option value="">Informar manualmente</option>{options.map((option) => <option key={`${option.fuel || 'UNKNOWN'}-${option.value}`} value={String(option.value)}>{option.value} CV{option.fuel ? ` — ${option.fuel === 'GASOLINE' ? 'Gasolina' : option.fuel === 'ALCOHOL' ? 'Etanol' : option.fuel}` : ''}</option>)}</select><small>Potência de referência. Confira com o documento do veículo.</small></span> }
  const renderIdentity = (scope: 'target' | 'donor') => { const identity = vehicleIdentity[scope]; if (!identity || !Object.values(identity).some(Boolean)) return null; const prefix = scope === 'target' ? 'vehicle_target' : 'vehicle_donor'; const plate = String(answers[`${prefix}.plate`] || ''); const year = identity.year && identity.model_year ? `${identity.year}/${identity.model_year}` : identity.year || identity.model_year ? String(identity.year || identity.model_year) : null; const rows = ([['Ano fabricação/modelo', year], ['Cor', identity.color || null], ['Transmissão', identity.transmission || null], ['Combustível', answers[`${prefix}.fuel`] ? fuelLabel(answers[`${prefix}.fuel`]) : null], ['Potência', answers[`${prefix}.power_cv`] ? `${answers[`${prefix}.power_cv`]} CV` : null], ['Cilindrada', answers[`${prefix}.engine_cc`] ? `${answers[`${prefix}.engine_cc`]} cm³` : null]] as Array<[string, string | number | null]>).filter(([, value]) => Boolean(value)); const title = [identity.brand, identity.model].filter(Boolean).join(' ') || 'Veículo identificado'; return <section className="vehicle-identification-card" aria-label={`Veículo ${scope === 'target' ? 'identificado' : 'doador identificado'}`}><div className="vehicle-identification-icon" aria-hidden="true">▣</div><div className="vehicle-identification-content"><span className="vehicle-identification-status">● Identificação confirmada</span><h4>{title}</h4>{identity.version && <strong className="vehicle-identification-version">{identity.version}</strong>}<span className="vehicle-identification-plate">Placa: {plate || 'não informada'}</span><div className="vehicle-identification-grid">{rows.map(([label, value]) => <span className="vehicle-identification-row" key={label}><b>{label}:</b> {String(value)}</span>)}</div><small>Dados complementares informativos; confirme os dados técnicos no documento.</small></div></section> }
  const renderEstimatedConfirmation = (scope: 'target' | 'donor') => { const prefix = scope === 'target' ? 'vehicle_target' : 'vehicle_donor'; if (answers[`${prefix}.engine_cc_estimated`] !== true) return null; const key = `${prefix}.engine_cc_estimated_confirmation`; return <label className="vehicle-estimated-confirmation"><input type="checkbox" checked={answers[key] === true} onChange={(event) => setAnswers((current) => ({ ...current, [key]: event.target.checked }))} /> Confirmo que conferi a cilindrada estimada no documento do veículo.</label> }
  useEffect(() => { if (!issues.length) return; const first = document.querySelector<HTMLElement>('[data-field-error="true"]'); first?.scrollIntoView({ behavior: 'smooth', block: 'center' }); first?.focus() }, [issues])
  const submit = async (event: FormEvent) => { event.preventDefault(); if (processing) return; setProcessing(true); setError(''); setIssues([]); try { const response = presentationMode === 'budget' ? await requestPublicBudget<{ result: Record<string, unknown>; budget?: Record<string, unknown> }>({ serviceCode: 'ENGINE_REGISTRATION', answers }) : await request<{ result: Record<string, unknown> }>(`${apiBase}/simulate`, { method: 'POST', body: JSON.stringify({ answers }) }); setResult({ ...response.result, __presentationMode: presentationMode, __budget: 'budget' in response ? response.budget : undefined }) } catch (err) { const typed = err as Error & { details?: unknown; code?: string }; setIssues(Array.isArray(typed.details) ? typed.details as Issue[] : []); setError(friendlyApiDetails(typed.code, typed.details) || friendlyApiMessage(typed.code) || typed.message || 'Não foi possível gerar o orçamento.') } finally { setProcessing(false) } }
  if (!definition) return <section className="service-builder"><p className="auth-muted" role="status">{error || 'Carregando formulário…'}</p></section>
  const lookupCategory = String(answers['vehicle_target.category'] || '').toUpperCase(); const canLookup = ['AUTOMOBILE', 'TRUCK', 'BUS'].includes(lookupCategory)
  const renderMobileChoice = (key: string) => { const field = fields.get(key); if (!field || !visible(key)) return null; const issue = issueFor(key); const options = definition.options[key] || []; return <div className="m-mobile-choice-field" key={key}><span>{field.label}{field.is_required ? ' *' : ''}</span><div className="m-mobile-choice-grid">{options.map((option) => <button className={String(answers[key] || '') === option.value ? 'is-selected' : ''} key={option.value} type="button" onClick={() => update(key, option.value)}>{option.label}</button>)}</div>{issue && <small className="builder-field-error" role="alert">{issue.message}</small>}</div> }
  const mobileForm = <form className="builder-simulator m-quote-mobile-form" noValidate onSubmit={submit}><section className="m-card m-quote-card"><div className="m-row"><span className="m-icon-tile" aria-hidden="true"><CarFront size={20} /></span><h2 className="m-card-title">Seu veículo</h2></div>{renderField('vehicle_target.plate')}{canLookup && <button className="lookup-button" type="button" disabled={!answers['vehicle_target.plate'] || Boolean(lookupLoading.target)} onClick={() => void lookupVehicle('target')}>{lookupLoading.target ? 'Consultando…' : 'Consultar placa do veículo'}</button>}{renderIdentity('target')}{lookupNotes.target && <p className="lookup-note" role="status">{lookupNotes.target}</p>}<div className="m-grid-two">{renderField('vehicle_target.category')}{renderField('vehicle_target.state')}</div>{renderMobileChoice('engine.has_invoice')}</section><section className="m-card m-quote-card"><h2 className="m-card-title">{lookupCategory === 'MOTORCYCLE' ? 'Compatibilidade do motor' : 'Dados técnicos do motor'}</h2>{lookupCategory === 'MOTORCYCLE' ? <><p className="m-quote-info">A cilindrada deve ser igual à do motor original.</p><label className="m-check-row"><input type="checkbox" checked={answers['motorcycle.compatibility_declaration'] === true} onChange={(event) => update('motorcycle.compatibility_declaration', event.target.checked)} />Confirmo a mesma cilindrada do motor original.</label></> : <><div className="m-grid-two">{renderField('vehicle_target.power_cv')}{renderField('vehicle_target.engine_cc')}</div>{renderEstimatedConfirmation('target')}{renderField('vehicle_target.fuel')}{renderField('engine.identification_mode')}{renderField('vehicle_donor.plate')}{answers['engine.identification_mode'] === 'PLATE' && canLookup && <button className="lookup-button" type="button" disabled={!answers['vehicle_donor.plate'] || Boolean(lookupLoading.donor)} onClick={() => void lookupVehicle('donor')}>{lookupLoading.donor ? 'Consultando…' : 'Consultar placa do motor de origem'}</button>}{renderIdentity('donor')}{renderField('vehicle_donor.power_cv')}{renderField('vehicle_donor.engine_cc')}{renderEstimatedConfirmation('donor')}{renderField('vehicle_donor.fuel')}{Boolean(answers['vehicle_target.fuel'] && answers['vehicle_donor.fuel'] && answers['vehicle_target.fuel'] !== answers['vehicle_donor.fuel']) && renderField('engine.additional_fuel_change')}</>}</section><button className="m-primary-button" type="submit" disabled={processing}>{processing ? 'Gerando orçamento…' : 'Gerar orçamento'}<span aria-hidden="true">›</span></button></form>
  if (mobilePresentation && presentationMode === 'budget' && !result) return <section className="service-builder motor-form m-mobile-form-shell">{error && <p className="builder-error-summary" role="alert">{error}</p>}{mobileForm}</section>
  return <section className="service-builder motor-form">{presentationMode !== 'budget' && <div className="builder-heading"><div><p className="auth-kicker">SEU ORÇAMENTO</p><h2>{title}</h2><p className="auth-muted">Consulte as taxas e serviços para regularizar seu veículo.</p></div></div>}{error && <p className="builder-error-summary" role="alert">{error}</p>}{(!mobilePresentation || !result) && <form className="builder-simulator" noValidate onSubmit={submit}><section className="suspension-section"><h3>1. Identificação do veículo</h3>{renderField('vehicle_target.plate')}{renderField('vehicle_target.category')}{canLookup && <button className="lookup-button" type="button" disabled={!answers['vehicle_target.plate'] || Boolean(lookupLoading.target)} onClick={() => void lookupVehicle('target')}>{lookupLoading.target ? 'Consultando…' : 'Consultar placa do veículo'}</button>}{renderIdentity('target')}{lookupNotes.target && <p className="lookup-note" role="status">{lookupNotes.target}</p>}{renderField('vehicle_target.state')}{renderField('engine.has_invoice')}</section>{answers['vehicle_target.category'] === 'MOTORCYCLE' ? <section className="suspension-section"><h3>2. Compatibilidade da motocicleta</h3><div className="motor-compatibility-notice" role="note"><div className="motor-compatibility-heading"><span className="motor-compatibility-icon" aria-hidden="true">!</span><h4>Atenção à cilindrada do motor</h4></div><p>Motocicletas somente podem ser cadastradas quando a cilindrada do motor instalado for igual à do motor original.</p><ul><li className="is-compatible"><span aria-hidden="true">✓</span> 125 cc para 125 cc: compatível.</li><li className="is-compatible"><span aria-hidden="true">✓</span> 160 cc para 160 cc: compatível.</li><li className="is-incompatible"><span aria-hidden="true">✕</span> 125 cc para 150 cc: Não é possível cadastrar.</li><li className="is-incompatible"><span aria-hidden="true">✕</span> 160 cc para 125 cc: Não é possível cadastrar.</li></ul></div>{renderField('motorcycle.compatibility_declaration')}</section> : <section className="suspension-section"><h3>2. Dados técnicos do motor</h3>{renderField('vehicle_target.power_cv')}{renderField('vehicle_target.engine_cc')}{renderEstimatedConfirmation('target')}{renderField('vehicle_target.fuel')}{renderField('engine.identification_mode')}{renderField('vehicle_donor.plate')}{answers['engine.identification_mode'] === 'PLATE' && canLookup && <button className="lookup-button" type="button" disabled={!answers['vehicle_donor.plate'] || Boolean(lookupLoading.donor)} onClick={() => void lookupVehicle('donor')}>{lookupLoading.donor ? 'Consultando…' : 'Consultar placa do motor de origem'}</button>}{renderIdentity('donor')}{lookupNotes.donor && <p className="lookup-note" role="status">{lookupNotes.donor}</p>}{renderField('vehicle_donor.power_cv')}{renderField('vehicle_donor.engine_cc')}{renderEstimatedConfirmation('donor')}{renderField('vehicle_donor.fuel')}{Boolean(answers['vehicle_target.fuel'] && answers['vehicle_donor.fuel'] && answers['vehicle_target.fuel'] !== answers['vehicle_donor.fuel']) && renderField('engine.additional_fuel_change')}</section>}<button className="auth-button" type="submit" disabled={processing}>{processing ? 'Gerando orçamento…' : 'Gerar orçamento'}</button></form>}{result && <ServiceResultView serviceName={definition.service.name} simulation={result} fields={definition.fields as Array<Record<string, unknown>>} partnerMode={apiBase.startsWith('/api/partner')} />}</section>
}
