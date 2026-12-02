import { ModificationEntry } from '../suspension/ModificationList'
import { modificationDescription } from './description'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void }

const detailsOf = (entry: ModificationEntry) => entry.details || {}
const colors = [['WHITE', 'Branco'], ['BLACK', 'Preto'], ['GRAY', 'Cinza'], ['SILVER', 'Prata'], ['RED', 'Vermelho'], ['BLUE', 'Azul'], ['GREEN', 'Verde'], ['YELLOW', 'Amarelo'], ['BROWN', 'Marrom'], ['BEIGE', 'Bege'], ['ORANGE', 'Laranja'], ['PURPLE', 'Roxo'], ['FANTASY', 'Fantasia'], ['OTHER', 'Outra — análise manual']]
export function ColorChangeFields({ entry, onChange }: Props) {
  const details = detailsOf(entry)
  const update = (key: string, value: string) => { const next = { ...details, [key]: value }; onChange({ details: next, description: modificationDescription(entry.code, next) }) }
  const isWrapping = entry.code === 'WRAPPING'
  return <div className="modification-specific-fields">
    <label className="builder-field"><span>Tipo de alteração *</span><select value={String(details.change_type || '')} onChange={(event) => update('change_type', event.target.value)}><option value="">Selecione</option>{isWrapping ? <option value="WRAPPING">Envelopamento</option> : <option value="PAINTING">Pintura</option>}</select></label>
    <label className="builder-field"><span>Cor atual predominante *</span><select value={String(details.current_color || '')} onChange={(event) => update('current_color', event.target.value)}><option value="">Selecione</option>{colors.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
    <label className="builder-field"><span>Cor pretendida predominante *</span><select value={String(details.new_color || '')} onChange={(event) => update('new_color', event.target.value)}><option value="">Selecione</option>{colors.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
    <label className="builder-field"><span>Haverá alteração da cor predominante? *</span><select value={String(details.predominant_change || '')} onChange={(event) => update('predominant_change', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="UNKNOWN">Não sei informar</option></select></label>
    <label className="builder-field"><span>A alteração abrange mais de 50% da superfície, excluídos os vidros? *</span><select value={String(details.coverage || '')} onChange={(event) => update('coverage', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não — regularização normalmente desnecessária</option><option value="UNKNOWN">Não sei informar</option></select></label>
    <label className="builder-field"><span>A alteração já foi realizada? *</span><select value={String(details.already_done || '')} onChange={(event) => update('already_done', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não, é pretendida</option></select></label>
    <label className="builder-field"><span>Possui autorização prévia do Detran-SP? *</span><select value={String(details.prior_authorization || '')} onChange={(event) => update('prior_authorization', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="UNKNOWN">Não sei informar</option></select></label>
    <label className="builder-field"><span>Descrição complementar</span><textarea value={String(details.complementary_description || '')} onChange={(event) => update('complementary_description', event.target.value)} maxLength={500} /></label>
  </div>
}
