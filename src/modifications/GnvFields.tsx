import { ModificationEntry } from '../suspension/ModificationList'
import { modificationDescription } from './description'
import { OperationalGuidance } from './OperationalGuidance'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void }
const detailsOf = (entry: ModificationEntry) => entry.details || {}

export function GnvFields({ entry, onChange }: Props) {
  const details = detailsOf(entry)
  const installation = entry.code === 'GNV_INSTALLATION'
  const update = (key: string, value: string) => { const next = { ...details, [key]: value }; onChange({ details: next, description: modificationDescription(entry.code, next) }) }
  return <div className="modification-specific-fields">
    <OperationalGuidance steps={[{ title: 'Solicitação de autorização', text: 'O Doc Motor solicitará a autorização de modificação ao Detran.' }, { title: installation ? 'Instalação do GNV' : 'Retirada do GNV', text: installation ? 'Após a autorização, leve seu veículo a uma empresa especializada e registrada no Inmetro.' : 'Após a autorização, leve seu veículo a uma empresa especializada e registrada no Inmetro para realizar a retirada.' }, { title: 'Inspeção e regularização', text: 'Nossa equipe orientará você nas etapas de inspeção e atualização do documento do veículo.' }]} important={installation ? 'Exija as notas fiscais das peças e do serviço, além da documentação do kit GNV. Esses documentos serão solicitados nas próximas etapas.' : 'Exija a nota fiscal do serviço de retirada do sistema GNV. Esse documento será solicitado nas próximas etapas.'} />
    <label className="builder-field"><span>Observações complementares (opcional)</span><textarea value={String(details.complementary_description || '')} maxLength={500} onChange={(event) => update('complementary_description', event.target.value)} placeholder="Adicione alguma observação, se necessário." rows={3} /></label>
  </div>
}
