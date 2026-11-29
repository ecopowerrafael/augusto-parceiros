import { ModificationEntry } from '../suspension/ModificationList'
import { modificationDescription } from './description'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void }
const detailsOf = (entry: ModificationEntry) => entry.details || {}

export function CollectionFields({ entry, onChange }: Props) {
  const details = detailsOf(entry)
  const update = (key: string, value: string) => { const next = { ...details, [key]: value }; onChange({ details: next, description: modificationDescription(entry.code, next) }) }
  return <div className="modification-specific-fields">
    <label className="builder-field"><span>Ano de fabricação *</span><input inputMode="numeric" value={String(details.manufacture_year || '')} onChange={(event) => update('manufacture_year', event.target.value)} /></label>
    <label className="builder-field"><span>Condição do veículo *</span><select value={String(details.condition || '')} onChange={(event) => update('condition', event.target.value)}><option value="">Selecione</option><option value="ORIGINAL">Original</option><option value="MODIFIED">Modificado</option><option value="UNKNOWN">Não sei informar</option></select></label>
    <label className="builder-field"><span>Possui Certificado de Veículo de Coleção (CVCOL)? *</span><select value={String(details.has_certificate || '')} onChange={(event) => update('has_certificate', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option></select></label>
    {details.condition === 'MODIFIED' && <><label className="builder-field"><span>As modificações estão regularizadas no documento? *</span><select value={String(details.modifications_regularized || '')} onChange={(event) => update('modifications_regularized', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="UNKNOWN">Não sei informar</option></select></label><label className="builder-field"><span>Descrição das modificações *</span><textarea value={String(details.complementary_description || '')} maxLength={500} onChange={(event) => update('complementary_description', event.target.value)} rows={3} /></label></>}
  </div>
}
