import { ModificationEntry } from '../suspension/ModificationList'
import { WheelsTiresChecklist } from './WheelsTiresChecklist'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void }
const detailsOf = (entry: ModificationEntry) => entry.details || {}

export function WheelsTiresFields({ entry, onChange }: Props) {
  const details = detailsOf(entry)
  const update = (key: string, value: string) => onChange({ details: { ...details, [key]: value }, compliance: key === 'compliance' ? value : entry.compliance })
  return <div className="modification-specific-fields">
    <label className="builder-field"><span>A instalação das rodas e pneus respeita as regras do Detran? *</span><select value={String(details.compliance || '')} onChange={(event) => update('compliance', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="UNKNOWN">Não sei informar</option></select></label>
    {details.compliance === 'UNKNOWN' && <WheelsTiresChecklist values={details} onChange={(key, value) => update(key, value)} />}
    <p className="auth-muted">As exceções para espécie mista, tipo utilitário e carroceria jipe dependem das especificações do fabricante e não são aplicadas automaticamente.</p>
  </div>
}
