import { useEffect, useRef, type ChangeEvent } from 'react'

export function MobileUploadSheet({ open, title = 'Adicionar documento', onClose, onFile, onCamera }: { open: boolean; title?: string; onClose: () => void; onFile: (file: File) => void; onCamera?: () => void }) {
  const fileInput = useRef<HTMLInputElement>(null); const imageInput = useRef<HTMLInputElement>(null); const closeRef = useRef<HTMLButtonElement>(null); const previousFocus = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!open) return
    previousFocus.current = document.activeElement as HTMLElement | null; closeRef.current?.focus()
    const keydown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('keydown', keydown); previousFocus.current?.focus() }
  }, [open, onClose])
  const select = (event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (file) { onFile(file); onClose() }; event.target.value = '' }
  if (!open) return null
  return <div className="m-upload-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="m-upload-sheet" role="dialog" aria-modal="true" aria-labelledby="mobile-upload-title"><header><h2 id="mobile-upload-title">{title}</h2><button ref={closeRef} className="m-icon-action" type="button" onClick={onClose} aria-label="Fechar">×</button></header><div className="m-upload-options"><button type="button" onClick={() => { onCamera?.(); if (!onCamera) imageInput.current?.click(); onClose() }}><span className="m-icon-tile" aria-hidden="true">⌁</span><span><strong>Câmera</strong><small>Tirar fotografia</small></span><b aria-hidden="true">›</b></button><button type="button" onClick={() => imageInput.current?.click()}><span className="m-icon-tile" aria-hidden="true">▧</span><span><strong>Galeria</strong><small>Escolher imagem</small></span><b aria-hidden="true">›</b></button><button type="button" onClick={() => fileInput.current?.click()}><span className="m-icon-tile" aria-hidden="true">⌑</span><span><strong>Arquivos</strong><small>Selecionar PDF ou imagem</small></span><b aria-hidden="true">›</b></button></div><input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden onChange={select} /><input ref={fileInput} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" hidden onChange={select} /></section></div>
}
