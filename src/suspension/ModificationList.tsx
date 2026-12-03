import { ReactNode } from 'react'
import { Plus, Trash2, Wrench } from 'lucide-react'

export type ModificationCatalogItem = {
  code: string
  name: string
  category?: string
  description?: string
  status?: string
  vehicle_category_codes?: string[]
  ufs?: string[]
}

export type ModificationEntry = { id: string; code: string; description?: string; compliance?: string; details?: Record<string, unknown> }
export type ModificationIssue = { field?: string; entryIndex?: number; message?: string }
export type ModificationDetailsChange = (value: Partial<ModificationEntry>, availableCodes?: string[]) => void

type Props = {
  catalog: ModificationCatalogItem[]
  selected: ModificationEntry[]
  category: string
  state: string
  issues?: ModificationIssue[]
  onChange: (entries: ModificationEntry[]) => void
  excludedCodes?: string[]
  emptyMessage?: string
  renderDetails?: (entry: ModificationEntry, index: number, onChange: ModificationDetailsChange, availableCodes: string[]) => ReactNode
}

const labels: Record<string, string> = {
  YES: 'Sim',
  NO: 'Não',
  UNKNOWN: 'Não sei informar',
}

const scoped = (values: string[] | undefined, selected: string) => !values?.length || !selected || values.map((value) => value.toUpperCase()).includes(selected.toUpperCase())

export function filterModificationCatalog(catalog: ModificationCatalogItem[], category: string, state: string, excludedCodes: string[] = []) {
  const excluded = new Set(excludedCodes.map((code) => code.toUpperCase()))
  return catalog.filter((item) => !excluded.has(item.code.toUpperCase()) && item.status !== 'INACTIVE' && scoped(item.vehicle_category_codes, category) && scoped(item.ufs, state))
}

export function ModificationList({ catalog, selected, category, state, issues = [], onChange, excludedCodes = [], emptyMessage = 'Nenhuma modificação está disponível para os dados informados.', renderDetails }: Props) {
  const visibleCatalog = filterModificationCatalog(catalog, category, state, excludedCodes)
  const availableColorCodes = visibleCatalog.filter((item) => ['COLOR_CHANGE', 'WRAPPING'].includes(item.code.toUpperCase())).map((item) => item.code.toUpperCase())
  const displayCatalog = visibleCatalog.reduce<ModificationCatalogItem[]>((items, item) => {
    if (['COLOR_CHANGE', 'WRAPPING'].includes(item.code.toUpperCase())) {
      if (!items.some((candidate) => candidate.code === 'COLOR_CHANGE')) items.push({ ...item, code: 'COLOR_CHANGE', name: 'Mudança de cor / Envelopamento' })
      return items
    }
    items.push(item)
    return items
  }, [])
  const fieldIssue = issues.find((issue) => issue.field === 'modifications.additional')
  const itemIssue = (index: number) => issues.find((issue) => issue.field === 'modifications.additional' && issue.entryIndex === index) || fieldIssue
  const add = () => { if (selected.length < 10) onChange([...selected, { id: crypto.randomUUID(), code: '', description: '', compliance: '' }]) }
  const update = (index: number, value: Partial<ModificationEntry>) => onChange(selected.map((entry, entryIndex) => {
    if (entryIndex !== index) return entry
    const colorTransition = Boolean(value.code && value.code !== entry.code && ['COLOR_CHANGE', 'WRAPPING'].includes(String(value.code).toUpperCase()) && ['COLOR_CHANGE', 'WRAPPING'].includes(entry.code.toUpperCase()))
    if (value.code && value.code !== entry.code && !colorTransition) return { ...entry, ...value, description: '', compliance: '', details: undefined }
    return { ...entry, ...value }
  }))
  const remove = (index: number) => onChange(selected.filter((_, entryIndex) => entryIndex !== index))
  const grouped = displayCatalog.reduce<Record<string, ModificationCatalogItem[]>>((groups, item) => { const key = item.category || 'Outras alterações'; (groups[key] ||= []).push(item); return groups }, {})

  return <div className="modification-list">
    {selected.map((entry, index) => {
      const issue = itemIssue(index)
      const selectedDisplayCode = ['COLOR_CHANGE', 'WRAPPING'].includes(entry.code.toUpperCase()) ? 'COLOR_CHANGE' : entry.code
      const options = displayCatalog.filter((item) => item.code === selectedDisplayCode || !selected.some((other, otherIndex) => otherIndex !== index && (['COLOR_CHANGE', 'WRAPPING'].includes(other.code.toUpperCase()) ? 'COLOR_CHANGE' : other.code) === item.code) || item.code === 'OTHER_MODIFICATION')
      return <article className={`modification-card${issue ? ' has-error' : ''}`} key={entry.id}>
        <header className="modification-card-header"><div className="modification-card-title"><Wrench aria-hidden="true" size={18} /><strong>Modificação {index + 1}</strong></div><button type="button" className="modification-remove" onClick={() => remove(index)}><Trash2 aria-hidden="true" size={16} /> Remover</button></header>
        <label className="builder-field"><span>Tipo de modificação *</span><select aria-label={`Tipo de modificação ${index + 1}`} aria-invalid={Boolean(issue)} data-field-error={issue ? 'true' : undefined} value={selectedDisplayCode} onChange={(event) => update(index, { code: event.target.value })}><option value="">Selecione uma modificação</option>{Object.entries(grouped).map(([group, items]) => <optgroup label={group} key={group}>{items.filter((item) => options.some((option) => option.code === item.code)).map((item) => <option value={item.code} key={item.code}>{item.name}</option>)}</optgroup>)}</select></label>
        {renderDetails?.(entry, index, (value) => update(index, value), availableColorCodes)}
        {!['COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES', 'GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL', 'POWER_CHANGE', 'CYLINDER_CHANGE', 'SPECIES_COLLECTION', 'SPECIES_COMPETITION', 'PCD_ADAPTATION', 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', 'DRIVING_SCHOOL_CONTROLS_REMOVAL', 'PASSENGER_CAPACITY_CHANGE', 'BODY_CHANGE', 'CHASSIS_LENGTHENING', 'CHASSIS_SHORTENING', 'AXLE_ADDITION', 'MOTORHOME_CONVERSION', 'LOAD_DEVICE_CHANGE', 'SPECIES_OTHER'].includes(entry.code) && <label className="builder-field"><span>Descreva a modificação *</span><textarea aria-label={`Descrição da modificação ${index + 1}`} aria-invalid={Boolean(issue?.message?.includes('Descreva'))} placeholder="Descreva como a modificação foi realizada ou o que deseja regularizar." rows={3} value={entry.description || ''} onChange={(event) => update(index, { description: event.target.value })} /></label>}
        {!['COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES', 'GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL', 'POWER_CHANGE', 'CYLINDER_CHANGE', 'SPECIES_COLLECTION', 'SPECIES_COMPETITION', 'PCD_ADAPTATION', 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', 'DRIVING_SCHOOL_CONTROLS_REMOVAL', 'PASSENGER_CAPACITY_CHANGE', 'BODY_CHANGE', 'CHASSIS_LENGTHENING', 'CHASSIS_SHORTENING', 'AXLE_ADDITION', 'MOTORHOME_CONVERSION', 'LOAD_DEVICE_CHANGE', 'SPECIES_OTHER'].includes(entry.code) && <label className="builder-field"><span>Essa modificação respeita as regras do Detran? *</span><select aria-label={`Conformidade da modificação ${index + 1}`} aria-invalid={Boolean(issue?.message?.includes('conformidade'))} value={entry.compliance || ''} onChange={(event) => update(index, { compliance: event.target.value })}><option value="">Selecione</option>{Object.entries(labels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>}
        {issue && <small className="builder-field-error" role="alert">{issue.message}</small>}
      </article>
    })}
    <button type="button" className="modification-add" onClick={add} disabled={selected.length >= 10}><Plus aria-hidden="true" size={18} /> Adicionar outra modificação</button>
    {!displayCatalog.length && <p className="auth-muted modification-empty" role="status">{emptyMessage}</p>}
  </div>
}
