import { ModificationEntry } from '../suspension/ModificationList'
import { modificationDescription } from './description'
import { saveMotorRegistrationRedirect } from './motor-registration-redirect'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void; vehicleContext?: Record<string, unknown> }
const detailsOf = (entry: ModificationEntry) => entry.details || {}
const fuels = [['GASOLINE', 'Gasolina'], ['ETHANOL', 'Etanol'], ['FLEX', 'Flex'], ['DIESEL', 'Diesel'], ['OTHER', 'Outro']]

export function FuelChangeFields({ entry, onChange, vehicleContext = {} }: Props) {
  const details = detailsOf(entry)
  const update = (key: string, value: string) => { const next = { ...details, [key]: value }; onChange({ details: next, description: modificationDescription(entry.code, next) }) }
  return <div className="modification-specific-fields">
    <label className="builder-field"><span>Combustível atual *</span><select value={String(details.current_fuel || '')} onChange={(event) => update('current_fuel', event.target.value)}><option value="">Selecione</option>{fuels.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
    <label className="builder-field"><span>Novo combustível *</span><select value={String(details.new_fuel || '')} onChange={(event) => update('new_fuel', event.target.value)}><option value="">Selecione</option>{fuels.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
    <label className="builder-field"><span>Houve ou haverá substituição do motor? *</span><select value={String(details.engine_replaced || '')} onChange={(event) => update('engine_replaced', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="UNKNOWN">Não sei informar</option></select></label>
    {details.engine_replaced === 'YES' && <label className="builder-field"><span>O novo motor já está cadastrado no Detran? *</span><select value={String(details.engine_registered || '')} onChange={(event) => update('engine_registered', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="UNKNOWN">Não sei informar</option></select></label>}
    {details.engine_replaced === 'YES' && details.engine_registered === 'NO' && <div className="builder-guidance" role="note"><p>Para regularizar a alteração de combustível, precisamos cadastrar o novo motor do seu veículo. Utilize nosso serviço de cadastro de motor e inclua a alteração de combustível no mesmo pedido.</p><a className="auth-button auth-button-small auth-button-link" href="/orcamento/cadastro-de-motor" onClick={() => saveMotorRegistrationRedirect({ plate: String(vehicleContext['vehicle_target.plate'] || ''), category: String(vehicleContext['vehicle_target.category'] || ''), state: String(vehicleContext['vehicle_target.state'] || ''), fuel: String(details.current_fuel || ''), intendedFuel: String(details.new_fuel || '') })}>Ir para cadastro de motor</a></div>}
    <label className="builder-field"><span>Observações complementares (opcional)</span><textarea value={String(details.complementary_description || '')} maxLength={500} onChange={(event) => update('complementary_description', event.target.value)} placeholder="Adicione alguma observação, se necessário." rows={3} /></label>
  </div>
}
