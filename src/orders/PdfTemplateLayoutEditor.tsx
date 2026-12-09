import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { clampUnit, normalizePdfFieldGeometry, movePdfField, resizePdfField, PDF_FORM_COORDINATE_SYSTEM, PDF_FORM_DEFAULT_PAGE_HEIGHT, PDF_FORM_DEFAULT_PAGE_WIDTH } from '../../shared/pdf-form-layout.js'

export type PdfTemplateField = { key: string; label: string; page: number; x: number; y: number; width: number; height: number; fontSize: number; minFontSize: number; align: 'left' | 'center' | 'right'; baseline?: number; verticalOffset?: number; transform?: 'YEAR_LAST_TWO'; applicable?: string | null }
type Interaction = { type: 'move' | 'resize'; key: string; startX: number; startY: number; origin: PdfTemplateField }
type LabelMode = 'selected' | 'all'

const demoValues: Record<string, string> = {
  'requerente.nome': 'João Augusto da Silva', 'requerente.nome_social': 'João Augusto', 'requerente.rg': '12.345.678-9', 'requerente.orgao_expedidor': 'SSP/SP', 'requerente.cpf': '000.000.000-00', 'requerente.cnpj': '00.000.000/0000-00', 'requerente.razao_social': 'Empresa Demonstrativa Ltda.',
  'endereco.logradouro': 'Rua das Flores', 'endereco.numero': '1402', 'endereco.complemento': 'Sala 2', 'endereco.bairro': 'Centro', 'endereco.municipio': 'Barueri', 'endereco.cep': '06400-000', 'motor.numero_instalado': 'MOTOR ABC123', 'veiculo.marca_modelo': 'Volkswagen Gol 1.0', 'veiculo.placa': 'ABC1D23', 'veiculo.chassi': '9BWZZZ377VT004251', 'processo.cidade': 'Barueri', 'processo.dia': '08', 'processo.mes': 'dezembro', 'processo.ano': '26'
}
const overlap = (left: PdfTemplateField, right: PdfTemplateField) => left.page === right.page && left.x < right.x + right.width && left.x + left.width > right.x && left.y < right.y + right.height && left.y + left.height > right.y

export function PdfTemplateLayoutEditor({ templateId, fields, onChange }: { templateId?: string; fields: PdfTemplateField[]; onChange: (fields: PdfTemplateField[]) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const interactionRef = useRef<Interaction | null>(null)
  const [message, setMessage] = useState('Carregando formulário PDF…')
  const [selectedKey, setSelectedKey] = useState(fields[0]?.key || '')
  const [showGuides, setShowGuides] = useState(true)
  const [labelMode, setLabelMode] = useState<LabelMode>('selected')
  const [zoom, setZoom] = useState(1)
  const [pageSize, setPageSize] = useState({ width: PDF_FORM_DEFAULT_PAGE_WIDTH, height: PDF_FORM_DEFAULT_PAGE_HEIGHT })
  const [renderSize, setRenderSize] = useState({ width: PDF_FORM_DEFAULT_PAGE_WIDTH, height: PDF_FORM_DEFAULT_PAGE_HEIGHT })
  const [imageReady, setImageReady] = useState(false)

  useEffect(() => { if (!fields.some((field) => field.key === selectedKey)) setSelectedKey(fields[0]?.key || '') }, [fields, selectedKey])
  useEffect(() => {
    let active = true
    let url = ''
    const load = async () => {
      if (!templateId) { setMessage('Salve o rascunho antes de visualizar o formulário.'); setImageReady(false); return }
      setImageReady(false)
      try {
        const response = await fetch(`/api/admin/document-templates/${encodeURIComponent(templateId)}/base-file`, { credentials: 'include' })
        if (!response.ok) throw new Error('Anexe o PDF original para abrir a prévia.')
        const blob = await response.blob()
        url = URL.createObjectURL(blob)
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
        pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString()
        const document = await pdfjs.getDocument({ url }).promise
        const page = await document.getPage(1)
        const renderScale = zoom
        const viewport = page.getViewport({ scale: renderScale })
        const canvas = canvasRef.current
        if (!canvas || !active) { await document.destroy(); return }
        canvas.width = viewport.width
        canvas.height = viewport.height
        setPageSize({ width: viewport.width / renderScale, height: viewport.height / renderScale })
        setRenderSize({ width: viewport.width, height: viewport.height })
        const context = canvas.getContext('2d')
        if (!context) throw new Error('Canvas de pré-visualização indisponível.')
        await page.render({ canvasContext: context, viewport }).promise
        if (!active) { await document.destroy(); return }
        setImageReady(true)
        setMessage(`Sistema ${PDF_FORM_COORDINATE_SYSTEM}: arraste uma caixa para mover e use a alça para redimensionar. A prévia PDF usa a mesma conversão da emissão.`)
        await document.destroy()
      } catch (error) {
        if (active) { setImageReady(false); setMessage(error instanceof Error ? error.message : 'Não foi possível renderizar o PDF.') }
      }
    }
    void load()
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [templateId, zoom])

  const selected = fields.find((field) => field.key === selectedKey) || fields[0]
  const overlaps = useMemo(() => fields.filter((field, index) => fields.some((other, otherIndex) => index !== otherIndex && overlap(field, other))), [fields])
  const fontScale = pageSize.width > 0 ? renderSize.width / pageSize.width : 1
  const updateField = (key: string, change: Partial<PdfTemplateField>) => onChange(fields.map((field) => field.key === key ? normalizePdfFieldGeometry({ ...field, ...change }) as PdfTemplateField : field))
  const moveSelected = (deltaX: number, deltaY: number) => { if (!selected) return; onChange(fields.map((field) => field.key === selected.key ? movePdfField(field, deltaX, deltaY) as PdfTemplateField : field)) }
  const beginInteraction = (event: PointerEvent<HTMLElement>, type: Interaction['type'], field: PdfTemplateField) => { event.preventDefault(); event.stopPropagation(); if (!imageReady) return; const stage = stageRef.current; if (!stage) return; setSelectedKey(field.key); interactionRef.current = { type, key: field.key, startX: event.clientX, startY: event.clientY, origin: field }; stage.setPointerCapture?.(event.pointerId) }
  const moveInteraction = (event: PointerEvent<HTMLDivElement>) => { const interaction = interactionRef.current; const stage = stageRef.current; if (!interaction || !stage) return; const rect = stage.getBoundingClientRect(); if (!rect.width || !rect.height) return; const dx = (event.clientX - interaction.startX) / rect.width; const dy = (event.clientY - interaction.startY) / rect.height; const next = interaction.type === 'resize' ? resizePdfField(interaction.origin, dx, dy) : movePdfField(interaction.origin, dx, dy); onChange(fields.map((field) => field.key === interaction.key ? next as PdfTemplateField : field)) }
  const endInteraction = (event?: PointerEvent<HTMLDivElement>) => { const stage = stageRef.current; if (event && stage?.hasPointerCapture?.(event.pointerId)) stage.releasePointerCapture(event.pointerId); interactionRef.current = null }
  const setSelectedPosition = (axis: 'x' | 'y', value: number) => { if (!selected) return; const target = clampUnit(value); moveSelected(axis === 'x' ? target - selected.x : 0, axis === 'y' ? target - selected.y : 0) }
  const moveSelectedFor = (field: PdfTemplateField, deltaX: number, deltaY: number) => onChange(fields.map((item) => item.key === field.key ? movePdfField(item, deltaX, deltaY) as PdfTemplateField : item))
  const handleFieldKeyDown = (event: KeyboardEvent<HTMLButtonElement>, field: PdfTemplateField) => { const step = event.shiftKey ? 0.002 : 0.0005; const delta = event.key === 'ArrowUp' ? [0, -step] : event.key === 'ArrowDown' ? [0, step] : event.key === 'ArrowLeft' ? [-step, 0] : event.key === 'ArrowRight' ? [step, 0] : null; if (!delta) return; event.preventDefault(); moveSelectedFor(field, delta[0], delta[1]) }

  return <section className="pdf-template-layout-editor" aria-label="Calibrador do formulário PDF"><div className="pdf-template-layout-main"><div className="pdf-template-layout-toolbar"><div className="pdf-template-layout-mode" role="group" aria-label="Modo de visualização"><button className={showGuides ? 'is-active' : ''} type="button" onClick={() => setShowGuides(true)}>Calibrar</button><button className={!showGuides ? 'is-active' : ''} type="button" onClick={() => setShowGuides(false)}>Prévia sem guias</button></div><div className="pdf-template-layout-mode" role="group" aria-label="Etiquetas dos campos"><button className={labelMode === 'selected' ? 'is-active' : ''} type="button" onClick={() => setLabelMode('selected')}>Etiqueta selecionada</button><button className={labelMode === 'all' ? 'is-active' : ''} type="button" onClick={() => setLabelMode('all')}>Todas as etiquetas</button></div><label>Zoom <input aria-label="Zoom do documento" type="range" min="1" max="2" step="0.5" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /> {Math.round(zoom * 100)}%</label></div><div className="pdf-template-layout-surface" aria-busy={!imageReady}><div className="pdf-template-layout-stage" ref={stageRef} style={{ width: `${renderSize.width}px`, height: `${renderSize.height}px` }} onPointerMove={moveInteraction} onPointerUp={endInteraction} onPointerCancel={endInteraction} onLostPointerCapture={endInteraction}><canvas ref={canvasRef} aria-label="Prévia do formulário oficial" />{showGuides && imageReady && fields.map((field) => { const value = demoValues[field.key] || field.label; const fontSize = Math.max(8, field.fontSize * fontScale); const showLabel = labelMode === 'all' || selected?.key === field.key; const baselineOffset = Number.isFinite(Number(field.baseline)) ? Math.max(0, Math.min(100, ((Number(field.baseline) - field.y) / Math.max(field.height, 0.005)) * 100)) : 72; return <button type="button" key={field.key} aria-label={`${field.label}, campo PDF`} className={'pdf-template-field-overlay ' + (selected?.key === field.key ? 'is-selected' : '') + (overlaps.some((item) => item.key === field.key) ? ' has-overlap' : '')} style={{ left: `${field.x * 100}%`, top: `${field.y * 100}%`, width: `${field.width * 100}%`, height: `${field.height * 100}%`, fontSize: `${fontSize}px`, textAlign: field.align }} onPointerDown={(event) => beginInteraction(event, 'move', field)} onKeyDown={(event) => handleFieldKeyDown(event, field)} onClick={() => setSelectedKey(field.key)}>{showLabel && <span className="pdf-template-field-label">{field.label}</span>}<span className="pdf-template-field-sample" style={{ top: `${baselineOffset}%` }}>{value}</span><span role="presentation" className="pdf-template-field-resize" onPointerDown={(event) => beginInteraction(event, 'resize', field)} /></button> })}</div></div></div><aside className="pdf-template-layout-controls"><p className="auth-muted">{message}</p><p className="pdf-template-layout-instruction">Arraste uma caixa para mover. Use a alça no canto para redimensionar. Use as setas do teclado para ajuste fino. As coordenadas são normalizadas do canto superior esquerdo e a página real do PDF é usada na geração.</p>{overlaps.length > 0 && <p className="pdf-template-layout-warning" role="alert">Há campos sobrepostos na mesma página: revise antes de publicar.</p>}{selected && <><div className="pdf-template-field-status"><strong>{selected.label}</strong><span>{selected.baseline === undefined ? 'Compatibilidade legada' : 'Baseline calibrado'} · página {(selected.page || 0) + 1}</span></div><label>Campo<select aria-label="Campo PDF" value={selected.key} onChange={(event) => setSelectedKey(event.target.value)}>{fields.map((field) => <option key={field.key} value={field.key}>{field.label}</option>)}</select></label><label>X<input aria-label="X" type="number" min="0" max="1" step="0.0001" value={selected.x.toFixed(4)} onChange={(event) => setSelectedPosition('x', Number(event.target.value))} /></label><label>Y<input aria-label="Y" type="number" min="0" max="1" step="0.0001" value={selected.y.toFixed(4)} onChange={(event) => setSelectedPosition('y', Number(event.target.value))} /></label><label>Baseline<input aria-label="Baseline" type="number" min="0" max="1" step="0.0001" value={selected.baseline === undefined ? '' : selected.baseline.toFixed(4)} placeholder="Use o modo legado" onChange={(event) => updateField(selected.key, { baseline: clampUnit(Number(event.target.value)) })} /></label><label>Largura<input aria-label="Largura" type="number" min="0.005" max="1" step="0.0001" value={selected.width.toFixed(4)} onChange={(event) => updateField(selected.key, { width: Number(event.target.value) })} /></label><label>Altura<input aria-label="Altura" type="number" min="0.005" max="1" step="0.0001" value={selected.height.toFixed(4)} onChange={(event) => updateField(selected.key, { height: Number(event.target.value) })} /></label><label>Fonte (pt)<input aria-label="Fonte" type="number" min="4" max="48" step="0.25" value={selected.fontSize} onChange={(event) => updateField(selected.key, { fontSize: Math.min(48, Math.max(4, Number(event.target.value))) })} /></label><label>Fonte mínima (pt)<input aria-label="Fonte mínima" type="number" min="4" max="24" step="0.25" value={selected.minFontSize} onChange={(event) => updateField(selected.key, { minFontSize: Math.min(24, Math.max(4, Number(event.target.value))) })} /></label><label>Alinhamento<select aria-label="Alinhamento do campo" value={selected.align} onChange={(event) => updateField(selected.key, { align: event.target.value as PdfTemplateField['align'] })}><option value="left">Esquerda</option><option value="center">Centro</option><option value="right">Direita</option></select></label><div className="pdf-template-nudge"><span>Ajuste fino</span><button type="button" aria-label="Mover para cima" onClick={() => moveSelected(0, -0.0005)}>↑</button><button type="button" aria-label="Mover para baixo" onClick={() => moveSelected(0, 0.0005)}>↓</button><button type="button" aria-label="Mover para a esquerda" onClick={() => moveSelected(-0.0005, 0)}>←</button><button type="button" aria-label="Mover para a direita" onClick={() => moveSelected(0.0005, 0)}>→</button></div><p className="pdf-template-field-meta">Dimensão real: {Math.round(selected.width * pageSize.width)} × {Math.round(selected.height * pageSize.height)} pt · sistema {PDF_FORM_COORDINATE_SYSTEM}.</p><button className="auth-button auth-secondary auth-button-small" type="button" onClick={() => { const next = fields.filter((field) => field.key !== selected.key); onChange(next); setSelectedKey(next[0]?.key || '') }}>Excluir campo</button></>}</aside></section>
}
