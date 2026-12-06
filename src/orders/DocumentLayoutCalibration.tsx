import { useRef, useState, type ChangeEvent, type PointerEvent } from 'react'
import type { DocumentCode } from './document-extraction'
import type { StructuredRegion } from './document-structured-parser'
import './document-calibration.css'

const fieldOptions: Record<DocumentCode, Array<{ value: string; label: string }>> = {
  OWNER_IDENTIFICATION: [
    { value: 'nome', label: 'Nome' },
    { value: 'cpf', label: 'CPF' },
    { value: 'rg', label: 'RG' },
    { value: 'orgaoExpedidor', label: 'Órgão emissor' },
    { value: 'ufExpedicao', label: 'UF' },
    { value: 'mrz', label: 'MRZ' },
  ],
  VEHICLE_REGISTRATION: [
    { value: 'placa', label: 'Placa' },
    { value: 'renavam', label: 'RENAVAM' },
    { value: 'chassi', label: 'Chassi' },
    { value: 'marca_modelo', label: 'Marca/modelo' },
    { value: 'ano_fabricacao', label: 'Ano de fabricação' },
    { value: 'ano_modelo', label: 'Ano-modelo' },
  ],
  INSPECTION_REPORT: [{ value: 'numeroMotor', label: 'Número do motor' }],
  PROOF_OF_ADDRESS: [{ value: 'endereco', label: 'Endereço' }],
  ATPV_RECEIPT: [{ value: 'comprador', label: 'Comprador' }, { value: 'transferencia', label: 'Transferência' }],
  OTHER: [],
}

type Point = { x: number; y: number }
type CalibrationProps = { documentCode: DocumentCode; sourceFile: File | null; previewUrl?: string; onTest: (region: StructuredRegion) => void }

function parserField(value: string) { return value === 'mrz' ? 'nome' : value }

function normalizedPoint(event: PointerEvent<HTMLElement>): Point {
  const rect = event.currentTarget.getBoundingClientRect()
  return { x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) }
}

function validRegion(value: unknown): value is StructuredRegion {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<StructuredRegion>
  return typeof item.id === 'string' && typeof item.label === 'string' && typeof item.x === 'number' && typeof item.y === 'number' && typeof item.width === 'number' && typeof item.height === 'number' && item.x >= 0 && item.y >= 0 && item.width > 0 && item.height > 0 && item.x + item.width <= 1 && item.y + item.height <= 1 && Array.isArray(item.fields) && item.fields.length > 0
}

export function DocumentLayoutCalibration({ documentCode, sourceFile, previewUrl, onTest }: CalibrationProps) {
  const [enabled, setEnabled] = useState(false)
  const [field, setField] = useState(fieldOptions[documentCode][0]?.value || '')
  const [profileName, setProfileName] = useState('Perfil local não publicado')
  const [profileVersion, setProfileVersion] = useState('1')
  const [region, setRegion] = useState<StructuredRegion | null>(null)
  const interaction = useRef<{ mode: 'draw' | 'move' | 'resize'; start: Point; initial: StructuredRegion } | null>(null)
  const options = fieldOptions[documentCode]

  const startDraw = (event: PointerEvent<HTMLDivElement>) => {
    if (!enabled || event.target !== event.currentTarget) return
    const start = normalizedPoint(event)
    interaction.current = { mode: 'draw', start, initial: { id: 'calibration-region', label: options.find((item) => item.value === field)?.label || 'Região selecionada', x: start.x, y: start.y, width: 0, height: 0, fields: [parserField(field)], scope: 'page' } }
    event.currentTarget.setPointerCapture(event.pointerId)
    setRegion(interaction.current.initial)
  }
  const startRegionInteraction = (event: PointerEvent<HTMLElement>, mode: 'move' | 'resize') => {
    if (!region) return
    event.stopPropagation()
    const start = normalizedPoint(event)
    interaction.current = { mode, start, initial: region }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const moveRegion = (event: React.PointerEvent<HTMLDivElement>) => {
    const active = interaction.current
    if (!active) return
    const point = normalizedPoint(event)
    const dx = point.x - active.start.x
    const dy = point.y - active.start.y
    const next = { ...active.initial }
    if (active.mode === 'draw') { next.x = Math.min(active.start.x, point.x); next.y = Math.min(active.start.y, point.y); next.width = Math.abs(dx); next.height = Math.abs(dy) }
    if (active.mode === 'move') { next.x = Math.max(0, Math.min(1 - next.width, active.initial.x + dx)); next.y = Math.max(0, Math.min(1 - next.height, active.initial.y + dy)) }
    if (active.mode === 'resize') { next.width = Math.max(0.02, Math.min(1 - next.x, active.initial.width + dx)); next.height = Math.max(0.02, Math.min(1 - next.y, active.initial.height + dy)) }
    setRegion(next)
  }
  const finishInteraction = () => { interaction.current = null }
  const exportProfile = () => {
    if (!region || region.width <= 0 || region.height <= 0) return
    const payload = { name: profileName, documentCode, version: profileVersion, strategy: 'PDF.js regional text + Tesseract local OCR', regions: [region] }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `perfil-documental-${documentCode.toLowerCase()}.json`; anchor.click(); URL.revokeObjectURL(url)
  }
  const importProfile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; if (!file) return
    void file.text().then((text) => { try { const payload = JSON.parse(text) as { name?: string; version?: string; documentCode?: DocumentCode; regions?: unknown[] }; const imported = payload.regions?.find(validRegion); if (!imported || payload.documentCode !== documentCode) throw new Error('Perfil incompatível com o documento selecionado.'); setRegion({ ...imported, scope: 'page' }); setProfileName(payload.name || 'Perfil importado'); setProfileVersion(payload.version || '1') } catch { setRegion(null) } })
    event.target.value = ''
  }

  return <section className="ocr-layout-calibration"><div className="ocr-calibration-header"><div><h4>Calibração de layout</h4><p className="auth-muted">Selecione uma região sobre a página renderizada. As coordenadas são normalizadas e o documento permanece apenas no navegador.</p></div><button className="auth-button auth-button-small" type="button" onClick={() => setEnabled((value) => !value)} disabled={!sourceFile || !previewUrl}>{enabled ? 'Encerrar calibração' : 'Ativar calibração'}</button></div>{enabled && <><div className="builder-inline"><label className="auth-field"><span>Campo da região</span><select value={field} onChange={(event) => { setField(event.target.value); setRegion((current) => current ? { ...current, fields: [parserField(event.target.value)], label: options.find((item) => item.value === event.target.value)?.label || current.label } : current) }}>{options.map((item, index) => <option value={item.value} key={`${item.value}-${index}`}>{item.label}</option>)}</select></label><label className="auth-field"><span>Nome do perfil</span><input value={profileName} onChange={(event) => setProfileName(event.target.value)} /></label><label className="auth-field"><span>Versão</span><input value={profileVersion} onChange={(event) => setProfileVersion(event.target.value)} /></label></div><div className="ocr-calibration-canvas" onPointerDown={startDraw} onPointerMove={moveRegion} onPointerUp={finishInteraction} onPointerCancel={finishInteraction}><img src={previewUrl} alt="Documento original renderizado para calibração" draggable={false} />{region && region.width > 0 && region.height > 0 && <div className="ocr-calibration-region" style={{ left: `${region.x * 100}%`, top: `${region.y * 100}%`, width: `${region.width * 100}%`, height: `${region.height * 100}%` }} onPointerDown={(event) => startRegionInteraction(event, 'move')}><span>{region.label}</span><button type="button" aria-label="Redimensionar região" className="ocr-calibration-handle" onPointerDown={(event) => startRegionInteraction(event, 'resize')} /></div>}</div><div className="builder-inline"><button className="auth-button auth-button-small" type="button" disabled={!sourceFile || !region || region.width <= 0 || region.height <= 0} onClick={() => region && onTest(region)}>Testar leitura da região</button><button className="auth-button auth-button-small auth-secondary" type="button" disabled={!region} onClick={() => setRegion(null)}>Excluir região</button><button className="auth-button auth-button-small auth-secondary" type="button" disabled={!region} onClick={exportProfile}>Exportar perfil JSON</button><label className="auth-button auth-button-small auth-secondary">Importar perfil JSON<input hidden type="file" accept="application/json" onChange={importProfile} /></label></div><p className="auth-muted">Perfis importados ficam nesta sessão e não são aplicados automaticamente a documentos incompatíveis.</p></>}</section>
}
