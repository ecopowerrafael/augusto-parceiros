import { DescriptionField, detailsOf, ModificationFieldProps, updater, YesNoUnknownSelect } from './ModificationInvoiceFields'
import { OperationalGuidance } from './OperationalGuidance'

export function LoadDeviceFields({ entry, onChange }: ModificationFieldProps) {
  const details = detailsOf(entry)
  const update = updater(entry, onChange)
  const needsDescription = String(details.device_type || '') === 'OTHER'
  return <div className="modification-specific-fields">
    <OperationalGuidance steps={[{ title: 'Solicitação de autorização', text: 'O Doc Motor solicitará a autorização quando exigida para o equipamento selecionado.' }, { title: 'Instalação do dispositivo', text: 'A finalidade e o tipo do veículo determinam os requisitos aplicáveis.' }, { title: 'Inspeção e regularização', text: 'Nossa equipe orientará as etapas de inspeção e atualização do documento.' }]} important="Reúna os documentos do equipamento e do serviço. Eles poderão ser solicitados nas próximas etapas." />
    <label className="builder-field"><span>Tipo de dispositivo *</span><select value={String(details.device_type || '')} onChange={(event) => update('device_type', event.target.value)}><option value="">Selecione</option><option value="BOX">Baú</option><option value="RACK">Grelha</option><option value="SADDLEBAG">Alforje</option><option value="SIDE_BOX">Caixa lateral</option><option value="OTHER">Outro</option></select></label>
    <label className="builder-field"><span>Finalidade e veículo *</span><select value={String(details.purpose || '')} onChange={(event) => update('purpose', event.target.value)}><option value="">Selecione</option><option value="MOTORCYCLE_CARGO">Carga em motocicleta</option><option value="PICKUP_CARGO">Carga em picape</option><option value="TRUCK_CARGO">Carga em caminhão</option><option value="UTILITY_CARGO">Carga em utilitário</option><option value="OTHER">Outra finalidade</option></select></label>
    <YesNoUnknownSelect label="O dispositivo respeita os limites aplicáveis ao veículo?" value={details.within_limits} onChange={(value) => update('within_limits', value)} />
    {needsDescription && <DescriptionField label="Descrição do dispositivo" value={details.complementary_description} onChange={(value) => update('complementary_description', value)} />}
  </div>
}
