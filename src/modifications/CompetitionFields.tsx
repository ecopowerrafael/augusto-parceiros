import { ModificationEntry } from '../suspension/ModificationList'
import { modificationDescription } from './description'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void }
const detailsOf = (entry: ModificationEntry) => entry.details || {}

export function CompetitionFields({ entry, onChange }: Props) {
  const details = detailsOf(entry)
  const update = (key: string, value: string | boolean) => { const next = { ...details, [key]: value }; onChange({ details: next, description: modificationDescription(entry.code, next) }) }
  return <div className="modification-specific-fields">
    <label className="builder-field"><span>Finalidade ou modalidade da competição *</span><input value={String(details.competition_modality || '')} maxLength={180} onChange={(event) => update('competition_modality', event.target.value)} /></label>
    <label className="builder-field"><span>Descrição das modificações realizadas ou pretendidas *</span><textarea value={String(details.competition_description || '')} maxLength={500} onChange={(event) => update('competition_description', event.target.value)} rows={3} /></label>
    <label className="builder-checkbox modification-specific-fields"><span><input type="checkbox" checked={details.competition_acknowledgement === true} onChange={(event) => update('competition_acknowledgement', event.target.checked)} /> Declaro estar ciente de que veículos modificados para competição possuem restrições de circulação em vias públicas.</span></label>
  </div>
}
