import { ModificationEntry } from '../suspension/ModificationList'
import { normalizeCylinderInput, normalizeCylinderToCc } from '../simulator/normalizers'
import { modificationDescription } from './description'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void }
const detailsOf = (entry: ModificationEntry) => entry.details || {}

export function EnginePerformanceFields({ entry, onChange }: Props) {
  const details = detailsOf(entry)
  const power = entry.code === 'POWER_CHANGE'
  const originalKey = power ? 'original_power_cv' : 'original_cylinder'
  const newKey = power ? 'new_power_cv' : 'new_cylinder'
  const original = power ? Number(String(details[originalKey] || '').replace(',', '.')) : normalizeCylinderToCc(String(details[originalKey] || ''))
  const next = power ? Number(String(details[newKey] || '').replace(',', '.')) : normalizeCylinderToCc(String(details[newKey] || ''))
  const variation = original !== null && next !== null && Number.isFinite(original) && original > 0 && Number.isFinite(next) ? ((next - original) / original) * 100 : null
  const update = (key: string, value: string | boolean) => { const nextDetails = { ...details, [key]: value }; onChange({ details: nextDetails, description: modificationDescription(entry.code, nextDetails) }) }
  return <div className="modification-specific-fields">
    <label className="builder-field"><span>{power ? 'Potência original (CV)' : 'Cilindrada original' } *</span><input inputMode="decimal" value={String(details[originalKey] || '')} onChange={(event) => update(originalKey, power ? event.target.value : normalizeCylinderInput(event.target.value))} placeholder={power ? 'Ex.: 100' : 'Ex.: 1,6 ou 1600'} /></label>
    <label className="builder-field"><span>{power ? 'Nova potência (CV)' : 'Nova cilindrada' } *</span><input inputMode="decimal" value={String(details[newKey] || '')} onChange={(event) => update(newKey, power ? event.target.value : normalizeCylinderInput(event.target.value))} placeholder={power ? 'Ex.: 110' : 'Ex.: 2,0 ou 2000'} /></label>
    {variation !== null && <p className="auth-muted">Variação calculada: {variation.toFixed(2).replace('.', ',')}%</p>}
    <label className="builder-field"><span>Houve substituição do motor? *</span><select value={String(details.engine_replaced || '')} onChange={(event) => update('engine_replaced', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="UNKNOWN">Não sei informar</option></select></label>
    <label className="builder-field"><span>Nota fiscal das peças *</span><select value={String(details.parts_invoice || '')} onChange={(event) => update('parts_invoice', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="NOT_PURCHASED">Ainda não comprei</option></select></label>
    <label className="builder-field"><span>Nota fiscal do serviço *</span><select value={String(details.service_invoice || '')} onChange={(event) => update('service_invoice', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="NOT_PERFORMED">Ainda não realizei o serviço</option></select></label>
    <label className="builder-field"><span>Descrição da alteração *</span><textarea value={String(details.complementary_description || '')} maxLength={500} onChange={(event) => update('complementary_description', event.target.value)} rows={3} placeholder="Descreva a alteração no motor existente." /></label>
  </div>
}
