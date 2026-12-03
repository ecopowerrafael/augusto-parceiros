import { ModificationEntry } from '../suspension/ModificationList'
import { modificationDescription } from './description'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void }
const detailsOf = (entry: ModificationEntry) => entry.details || {}
const fuels = [['GASOLINE', 'Gasolina'], ['ETHANOL', 'Álcool'], ['FLEX', 'Flex'], ['DIESEL', 'Diesel'], ['OTHER', 'Outro']]

export function FuelChangeFields({ entry, onChange }: Props) {
  const details = detailsOf(entry)
  const update = (key: string, value: string) => { const next = { ...details, [key]: value }; onChange({ details: next, description: modificationDescription(entry.code, next) }) }
  return <div className="modification-specific-fields">
    <label className="builder-field"><span>Combustível atual *</span><select value={String(details.current_fuel || '')} onChange={(event) => update('current_fuel', event.target.value)}><option value="">Selecione</option>{fuels.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
    <label className="builder-field"><span>Novo combustível *</span><select value={String(details.new_fuel || '')} onChange={(event) => update('new_fuel', event.target.value)}><option value="">Selecione</option>{fuels.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
    <label className="builder-field"><span>Houve substituição do motor? *</span><select value={String(details.engine_replaced || '')} onChange={(event) => update('engine_replaced', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="UNKNOWN">Não sei informar</option></select></label>
    <label className="builder-field"><span>Possui nota fiscal do serviço? *</span><select value={String(details.service_invoice || '')} onChange={(event) => update('service_invoice', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="NOT_PERFORMED">Ainda não realizei o serviço</option></select></label>
    {details.service_invoice === 'NO' && <><p className="auth-muted">Em alguns casos, poderá ser apresentada declaração do responsável pela instalação, com firma reconhecida, conforme análise do procedimento aplicável.</p><label className="builder-field"><span>Possui a declaração do responsável pela instalação?</span><select value={String(details.responsible_declaration || '')} onChange={(event) => update('responsible_declaration', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="NOT_PROVIDED">Ainda não providenciei</option></select></label></>}
    <label className="builder-field"><span>Nota fiscal das peças, quando aplicável *</span><select value={String(details.parts_invoice || '')} onChange={(event) => update('parts_invoice', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="NOT_PURCHASED">Ainda não comprei</option></select></label>
    <label className="builder-field"><span>Observações complementares (opcional)</span><textarea value={String(details.complementary_description || '')} maxLength={500} onChange={(event) => update('complementary_description', event.target.value)} placeholder="Adicione alguma observação, se necessário." rows={3} /></label>
  </div>
}
