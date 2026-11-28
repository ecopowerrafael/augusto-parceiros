import { ModificationEntry } from '../suspension/ModificationList'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void }

const detailsOf = (entry: ModificationEntry) => entry.details || {}
const descriptionOf = (details: Record<string, unknown>) => {
  const parts = [details.change_type === 'WRAPPING' ? 'Envelopamento' : details.change_type === 'PAINTING' ? 'Pintura' : '', String(details.new_color || '').trim(), String(details.complementary_description || '').trim()].filter(Boolean)
  return parts.join(' — ')
}

export function ColorChangeFields({ entry, onChange }: Props) {
  const details = detailsOf(entry)
  const update = (key: string, value: string) => { const next = { ...details, [key]: value }; onChange({ details: next, description: descriptionOf(next) }) }
  return <div className="modification-specific-fields">
    <label className="builder-field"><span>Tipo de alteração *</span><select value={String(details.change_type || '')} onChange={(event) => update('change_type', event.target.value)}><option value="">Selecione</option><option value="PAINTING">Pintura</option><option value="WRAPPING">Envelopamento</option></select></label>
    <label className="builder-field"><span>Nova cor do veículo *</span><input value={String(details.new_color || '')} onChange={(event) => update('new_color', event.target.value)} maxLength={120} /></label>
    <label className="builder-field"><span>A alteração abrange mais de 50% da superfície do veículo, excluindo os vidros? *</span><select value={String(details.coverage || '')} onChange={(event) => update('coverage', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="UNKNOWN">Não sei informar</option></select></label>
    <label className="builder-field"><span>A alteração já foi realizada? *</span><select value={String(details.already_done || '')} onChange={(event) => update('already_done', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option></select></label>
    <label className="builder-field"><span>Descrição complementar (quando necessária)</span><textarea value={String(details.complementary_description || '')} onChange={(event) => update('complementary_description', event.target.value)} maxLength={500} /></label>
    <p className="auth-muted">Pintura e envelopamento pertencem ao mesmo escopo de mudança de cor. O enquadramento final depende da análise do caso.</p>
  </div>
}
