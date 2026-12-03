import { parseTireMeasure, tireDifferencePercent, tireDiameter } from './tire-measure'

type Props = { details: Record<string, unknown>; onChange: (key: string, value: string) => void }

export function WheelsTiresConditionalFields({ details, onChange }: Props) {
  const compliance = String(details.compliance || '')
  const original = parseTireMeasure(details.original_tire_measure)
  const intended = parseTireMeasure(details.intended_tire_measure)
  const legacyOriginal = !original && Number(details.original_width_mm) > 0 && Number(details.original_aspect_ratio) > 0 && Number(details.original_rim_inches) > 0 ? { widthMm: Number(details.original_width_mm), aspectRatio: Number(details.original_aspect_ratio), rimInches: Number(details.original_rim_inches) } : null
  const legacyIntended = !intended && Number(details.intended_width_mm) > 0 && Number(details.intended_aspect_ratio) > 0 && Number(details.intended_rim_inches) > 0 ? { widthMm: Number(details.intended_width_mm), aspectRatio: Number(details.intended_aspect_ratio), rimInches: Number(details.intended_rim_inches) } : null
  const difference = tireDifferencePercent(original || legacyOriginal, intended || legacyIntended)
  return <>
    <label className="builder-field"><span>As rodas e pneus instalados respeitam as regras do Detran? *</span><select value={compliance} onChange={(event) => onChange('compliance', event.target.value)}><option value="">Selecione</option><option value="YES">Sim</option><option value="NO">Não</option><option value="UNKNOWN">Não sei informar, preciso de ajuda</option></select></label>
    {compliance === 'YES' && <p className="auth-muted">A declaração será conferida tecnicamente e na documentação durante a execução do serviço.</p>}
    {compliance === 'NO' && <p className="auth-muted">Vamos encaminhar o caso para análise individual e avaliar as alternativas possíveis.</p>}
    {compliance === 'UNKNOWN' && <div className="modification-checklist">
      <p className="auth-muted">A medida está gravada na lateral do pneu. Exemplo: 185/70 R14.</p>
      <label className="builder-field"><span>Medida original do pneu *</span><input value={String(details.original_tire_measure || '')} placeholder="185/70 R14" onChange={(event) => onChange('original_tire_measure', event.target.value)} /><small className="auth-muted">Consulte o manual do veículo ou a especificação original do fabricante.</small></label>
      <label className="builder-field"><span>Medida do novo pneu *</span><input value={String(details.intended_tire_measure || '')} placeholder="205/55 R16" onChange={(event) => onChange('intended_tire_measure', event.target.value)} /></label>
      <label className="builder-field"><span>Os pneus ultrapassam os para-lamas? *</span><select value={String(details.fender_check || '')} onChange={(event) => onChange('fender_check', event.target.value)}><option value="">Selecione</option><option value="YES">Não, estão dentro dos limites</option><option value="NO">Sim, ultrapassam os limites</option><option value="UNKNOWN">Não sei informar</option></select></label>
      <label className="builder-field"><span>Existe contato com a carroceria, suspensão ou outros componentes? *</span><select value={String(details.contact_check || '')} onChange={(event) => onChange('contact_check', event.target.value)}><option value="">Selecione</option><option value="CONTACT_PRESENT">Sim, existe contato</option><option value="NO_CONTACT">Não existe contato</option><option value="UNKNOWN">Não sei informar</option></select></label>
      {difference !== null && <p className="auth-muted">Diâmetro externo: {tireDiameter(original || legacyOriginal!).toFixed(1)} mm → {tireDiameter(intended || legacyIntended!).toFixed(1)} mm ({difference >= 0 ? '+' : ''}{difference.toFixed(2)}%). {Math.abs(difference) <= 3 ? 'Dentro da tolerância geral.' : 'Fora da tolerância geral; será necessária análise.'}</p>}
    </div>}
  </>
}
