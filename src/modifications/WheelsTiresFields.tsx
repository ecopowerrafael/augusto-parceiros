import { ModificationEntry } from '../suspension/ModificationList'
import { WheelsTiresChecklist } from './WheelsTiresChecklist'

type Props = { entry: ModificationEntry; onChange: (value: Partial<ModificationEntry>) => void }
const detailsOf = (entry: ModificationEntry) => entry.details || {}

export function WheelsTiresFields({ entry, onChange }: Props) {
  const details = detailsOf(entry)
  const update = (key: string, value: string) => onChange({ details: { ...details, [key]: value }, compliance: key === 'compliance' ? value : entry.compliance })
  const diameter = (width: string, aspect: string, rim: string) => { const w = Number(width); const a = Number(aspect); const r = Number(rim); return w > 0 && a > 0 && r > 0 ? r * 25.4 + (2 * w * a / 100) : null }
  const originalDiameter = diameter(String(details.original_width_mm || ''), String(details.original_aspect_ratio || ''), String(details.original_rim_inches || ''))
  const intendedDiameter = diameter(String(details.intended_width_mm || ''), String(details.intended_aspect_ratio || ''), String(details.intended_rim_inches || ''))
  const difference = originalDiameter && intendedDiameter ? ((intendedDiameter - originalDiameter) / originalDiameter) * 100 : null
  return <div className="modification-specific-fields">
    <label className="builder-field"><span>A instalação das rodas e pneus respeita as regras do Detran? *</span><select value={String(details.compliance || '')} onChange={(event) => update('compliance', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="UNKNOWN">Não sei informar</option></select></label>
    <div className="builder-columns"><div><p className="auth-muted">Medidas originais</p><label className="builder-field"><span>Largura (mm) *</span><input type="number" min="1" step="1" value={String(details.original_width_mm || '')} onChange={(event) => update('original_width_mm', event.target.value)} /></label><label className="builder-field"><span>Perfil (%) *</span><input type="number" min="1" step="1" value={String(details.original_aspect_ratio || '')} onChange={(event) => update('original_aspect_ratio', event.target.value)} /></label><label className="builder-field"><span>Aro (pol.) *</span><input type="number" min="1" step="0.5" value={String(details.original_rim_inches || '')} onChange={(event) => update('original_rim_inches', event.target.value)} /></label></div><div><p className="auth-muted">Medidas pretendidas</p><label className="builder-field"><span>Largura (mm) *</span><input type="number" min="1" step="1" value={String(details.intended_width_mm || '')} onChange={(event) => update('intended_width_mm', event.target.value)} /></label><label className="builder-field"><span>Perfil (%) *</span><input type="number" min="1" step="1" value={String(details.intended_aspect_ratio || '')} onChange={(event) => update('intended_aspect_ratio', event.target.value)} /></label><label className="builder-field"><span>Aro (pol.) *</span><input type="number" min="1" step="0.5" value={String(details.intended_rim_inches || '')} onChange={(event) => update('intended_rim_inches', event.target.value)} /></label></div></div>
    <p className="auth-muted">Diâmetro externo calculado: {originalDiameter ? `${originalDiameter.toFixed(1)} mm` : 'informe as medidas originais'} → {intendedDiameter ? `${intendedDiameter.toFixed(1)} mm` : 'informe as medidas pretendidas'}{difference === null ? '' : ` (${difference >= 0 ? '+' : ''}${difference.toFixed(2)}%)`}</p>
    <WheelsTiresChecklist values={details} onChange={(key, value) => update(key, value)} />
    <label className="builder-field"><span>Existe alguma exceção normativa aplicável ao caso? *</span><select value={String(details.exception_scope || '')} onChange={(event) => update('exception_scope', event.target.value)}><option value="">Selecione</option><option value="NONE">Não</option><option value="REGULATED_EXCEPTION">Sim, está identificada</option><option value="UNKNOWN">Não sei informar</option></select></label>
  </div>
}
