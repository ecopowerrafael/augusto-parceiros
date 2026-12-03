import { ModificationEntry } from '../suspension/ModificationList'
import { modificationDescription } from './description'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void; availableCodes?: string[] }

const detailsOf = (entry: ModificationEntry) => entry.details || {}
export function ColorChangeFields({ entry, onChange, availableCodes = ['COLOR_CHANGE', 'WRAPPING'] }: Props) {
  const details = detailsOf(entry)
  const update = (key: string, value: string) => { const next = { ...details, [key]: value }; const code = key === 'change_type' ? (value === 'WRAPPING' ? 'WRAPPING' : 'COLOR_CHANGE') : entry.code; onChange({ code, details: next, description: modificationDescription(code, next) }) }
  const canPaint = availableCodes.includes('COLOR_CHANGE') || entry.code === 'COLOR_CHANGE'
  const canWrap = availableCodes.includes('WRAPPING') || entry.code === 'WRAPPING'
  return <div className="modification-specific-fields">
    <label className="builder-field"><span>Tipo de alteração *</span><select value={String(details.change_type || '')} onChange={(event) => update('change_type', event.target.value)}><option value="">Selecione</option>{canPaint && <option value="PAINTING">Pintura</option>}{canWrap && <option value="WRAPPING">Envelopamento</option>}</select></label>
    <label className="builder-field"><span>Cor atual *</span><input value={String(details.current_color || '')} onChange={(event) => update('current_color', event.target.value)} maxLength={80} placeholder="Ex.: branco perolizado" /></label>
    <label className="builder-field"><span>Nova cor *</span><input value={String(details.new_color || '')} onChange={(event) => update('new_color', event.target.value)} maxLength={80} placeholder="Ex.: amarelo" /></label>
    <label className="builder-field"><span>A alteração abrange mais de 50% da superfície, excluídos os vidros? *</span><select value={String(details.coverage || '')} onChange={(event) => update('coverage', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não — regularização normalmente desnecessária</option><option value="UNKNOWN">Não sei informar</option></select></label>
    <label className="builder-field"><span>Observações complementares</span><textarea value={String(details.complementary_description || '')} onChange={(event) => update('complementary_description', event.target.value)} maxLength={500} /></label>
  </div>
}
