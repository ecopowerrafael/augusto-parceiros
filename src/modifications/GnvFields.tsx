import { ModificationEntry } from '../suspension/ModificationList'
import { modificationDescription } from './description'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void }
const detailsOf = (entry: ModificationEntry) => entry.details || {}

export function GnvFields({ entry, onChange }: Props) {
  const details = detailsOf(entry)
  const update = (key: string, value: string) => { const next = { ...details, [key]: value }; onChange({ details: next, description: modificationDescription(entry.code, next) }) }
  return <div className="modification-specific-fields">
    <label className="builder-field"><span>Possui nota fiscal do serviço? *</span><select value={String(details.service_invoice || '')} onChange={(event) => update('service_invoice', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="NOT_PERFORMED">Ainda não realizei o serviço</option></select></label>
    {entry.code === 'GNV_INSTALLATION' && <label className="builder-field"><span>A empresa responsável pelo serviço possui registro no Inmetro? *</span><select value={String(details.inmetro_registration || '')} onChange={(event) => update('inmetro_registration', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="UNKNOWN">Não sei informar</option></select></label>}
    {entry.code === 'GNV_INSTALLATION' && <label className="builder-field"><span>Possui nota fiscal dos componentes do kit GNV? *</span><select value={String(details.components_invoice || '')} onChange={(event) => update('components_invoice', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="NOT_PURCHASED">Ainda não comprei</option></select></label>}
    <label className="builder-field"><span>Observações complementares (opcional)</span><textarea value={String(details.complementary_description || '')} maxLength={500} onChange={(event) => update('complementary_description', event.target.value)} placeholder="Adicione alguma observação, se necessário." rows={3} /></label>
  </div>
}
