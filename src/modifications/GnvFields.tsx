import { ModificationEntry } from '../suspension/ModificationList'
import { modificationDescription } from './description'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void }
const detailsOf = (entry: ModificationEntry) => entry.details || {}

export function GnvFields({ entry, onChange }: Props) {
  const details = detailsOf(entry)
  const installation = entry.code === 'GNV_INSTALLATION'
  const update = (key: string, value: string) => { const next = { ...details, [key]: value }; onChange({ details: next, description: modificationDescription(entry.code, next) }) }
  return <div className="modification-specific-fields">
    <p className="auth-muted">{installation ? 'O primeiro passo será solicitar a autorização de modificação ao Detran. Após a autorização, você poderá levar seu veículo a uma empresa instaladora registrada no Inmetro. Lembre-se de exigir as notas fiscais das peças e do serviço, além da documentação do kit GNV. Nossa equipe acompanhará você nas próximas etapas até a atualização do documento do veículo.' : 'O primeiro passo também será a solicitação de autorização para retirada do sistema GNV. Após a autorização, leve seu veículo a uma empresa especializada e registrada no Inmetro para realizar o serviço. Exija a nota fiscal da retirada. Nossa equipe acompanhará as próximas etapas da regularização.'}</p>
    <label className="builder-field"><span>Observações complementares (opcional)</span><textarea value={String(details.complementary_description || '')} maxLength={500} onChange={(event) => update('complementary_description', event.target.value)} placeholder="Adicione alguma observação, se necessário." rows={3} /></label>
  </div>
}
