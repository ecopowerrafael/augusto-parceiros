import { detailsOf, ModificationFieldProps, updater, YesNoUnknownSelect } from './ModificationInvoiceFields'
import { OperationalGuidance } from './OperationalGuidance'

export function PassengerCapacityFields({ entry, onChange }: ModificationFieldProps) {
  const details = detailsOf(entry)
  const update = updater(entry, onChange)
  return <div className="modification-specific-fields">
    <OperationalGuidance steps={[{ title: 'Solicitação de autorização', text: 'O Doc Motor solicitará a autorização para alteração da lotação do veículo.' }, { title: 'Adequação do veículo', text: 'A alteração deverá respeitar a classificação, a estrutura e os requisitos de segurança aplicáveis.' }, { title: 'Inspeção e regularização', text: 'Nossa equipe orientará as etapas de inspeção e atualização do documento.' }]} important="Informe a quantidade total indicada no documento e confirme se ela inclui o motorista." />
    <label className="builder-field"><span>Quantidade atual de lugares *</span><input inputMode="numeric" value={String(details.current_seats || '')} onChange={(event) => update('current_seats', event.target.value)} /></label>
    <label className="builder-field"><span>Nova quantidade de lugares *</span><input inputMode="numeric" value={String(details.new_seats || '')} onChange={(event) => update('new_seats', event.target.value)} /></label>
    <YesNoUnknownSelect label="A quantidade informada inclui o motorista?" value={details.seat_count_includes_driver} onChange={(value) => update('seat_count_includes_driver', value)} />
    <label className="builder-field"><span>Finalidade da alteração *</span><select value={String(details.purpose || '')} onChange={(event) => update('purpose', event.target.value)}><option value="">Selecione</option><option value="REGULAR">Uso regular de passageiros</option><option value="SCHOOL">Transporte escolar</option><option value="MIXED">Uso misto</option><option value="CARGO">Transporte de carga</option><option value="SPECIAL">Transformação ou finalidade especial</option></select></label>
    <YesNoUnknownSelect label="Haverá alteração na disposição interna dos bancos?" value={details.interior_rearrangement} onChange={(value) => update('interior_rearrangement', value)} />
    <YesNoUnknownSelect label="Haverá instalação ou alteração dos cintos de segurança?" value={details.safety_belts_change} onChange={(value) => update('safety_belts_change', value)} />
  </div>
}
