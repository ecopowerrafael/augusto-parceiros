import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Camera, FileText, Image as ImageIcon, X } from 'lucide-react'
import { DocumentCapture } from '../../orders/DocumentCapture'

type Props = { open: boolean; title?: string; onClose: () => void; onFile: (file: File) => void; onCamera?: () => void }

export function MobileUploadSheet({ open, title = 'Adicionar documento', onClose, onFile, onCamera }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const imageInput = useRef<HTMLInputElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const [cameraMode, setCameraMode] = useState(false)

  useEffect(() => {
    if (!open) return
    previousFocus.current = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const keydown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('keydown', keydown); previousFocus.current?.focus(); setCameraMode(false) }
  }, [open, onClose])

  const select = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) { onFile(file); onClose() }
    event.target.value = ''
  }

  const openCamera = () => { if (onCamera) onCamera(); else setCameraMode(true) }

  if (!open) return null
  return <div className="m-upload-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="m-upload-sheet" role="dialog" aria-modal="true" aria-labelledby="mobile-upload-title">
      <div className="m-upload-handle" aria-hidden="true" />
      <header><h2 id="mobile-upload-title">{title}</h2><button ref={closeRef} className="m-icon-action" type="button" onClick={onClose} aria-label="Fechar"><X size={20} aria-hidden="true" /></button></header>
      {!cameraMode && <p className="m-upload-help">Escolha a origem do documento.</p>}
      {!cameraMode ? <div className="m-upload-options">
        <button type="button" onClick={openCamera}><span className="m-icon-tile" aria-hidden="true"><Camera size={22} /></span><span><strong>Câmera</strong><small>Capturar com enquadramento inteligente</small></span><b aria-hidden="true">›</b></button>
        <button type="button" onClick={() => imageInput.current?.click()}><span className="m-icon-tile" aria-hidden="true"><ImageIcon size={22} /></span><span><strong>Galeria</strong><small>Escolher uma imagem</small></span><b aria-hidden="true">›</b></button>
        <button type="button" onClick={() => fileInput.current?.click()}><span className="m-icon-tile" aria-hidden="true"><FileText size={22} /></span><span><strong>Arquivos</strong><small>Selecionar PDF ou imagem</small></span><b aria-hidden="true">›</b></button>
      </div> : <DocumentCapture compact autoOpenCamera onFile={(file) => { onFile(file); onClose() }} label="Capturar documento" />}
      <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={select} />
      <input ref={fileInput} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" hidden onChange={select} />
      {!cameraMode && <button className="m-secondary-button m-upload-cancel" type="button" onClick={onClose}>Cancelar</button>}
    </section>
  </div>
}
