import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import './document-capture.css'

export type DocumentCaptureProps = {
  onFile: (file: File) => void
  disabled?: boolean
  label?: string
  accept?: string
  compact?: boolean
  autoOpenCamera?: boolean
}

type Quality = { brightness: number; sharpness: number }

const DEFAULT_ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp'

function inspectFrame(canvas: HTMLCanvasElement): Quality {
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return { brightness: 0, sharpness: 0 }
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height)
  let brightness = 0
  let edges = 0
  let samples = 0
  for (let y = 1; y < height; y += 2) {
    for (let x = 1; x < width; x += 2) {
      const index = (y * width + x) * 4
      const previous = ((y * width + x - 1) * 4)
      const gray = data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114
      const left = data[previous] * 0.299 + data[previous + 1] * 0.587 + data[previous + 2] * 0.114
      brightness += gray
      edges += Math.abs(gray - left)
      samples += 1
    }
  }
  return { brightness: samples ? brightness / samples : 0, sharpness: samples ? edges / samples : 0 }
}

function isCameraAvailable() {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)
}

export function DocumentCapture({ onFile, disabled = false, label = 'Adicionar documento', accept = DEFAULT_ACCEPT, compact = false, autoOpenCamera = false }: DocumentCaptureProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraMessage, setCameraMessage] = useState('')
  const [frameMessage, setFrameMessage] = useState('')
  const [quality, setQuality] = useState<Quality | null>(null)

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCameraOpen(false)
  }

  useEffect(() => stopCamera, [])
  useEffect(() => {
    if (!cameraOpen) return
    const timer = window.setInterval(() => {
      const video = videoRef.current; const canvas = canvasRef.current
      if (!video || !canvas || video.videoWidth === 0) return
      canvas.width = 320; canvas.height = Math.max(1, Math.round(320 * video.videoHeight / video.videoWidth)); const context = canvas.getContext('2d'); if (!context) return
      context.drawImage(video, 0, 0, canvas.width, canvas.height); const frame = inspectFrame(canvas)
      setFrameMessage(frame.brightness < 45 ? 'A iluminação parece insuficiente.' : frame.brightness > 235 ? 'Evite reflexos ou luz direta.' : frame.sharpness < 7 ? 'Mantenha o documento estável e aproxime a câmera.' : 'Enquadramento e nitidez aceitáveis; capture quando o documento inteiro estiver visível.')
    }, 350)
    return () => window.clearInterval(timer)
  }, [cameraOpen])

  const chooseFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) onFile(file)
    event.target.value = ''
  }

  const openCamera = async () => {
    if (!isCameraAvailable()) { setCameraMessage('A câmera não está disponível neste navegador. Use a galeria ou o seletor de arquivos.'); return }
    if (typeof window !== 'undefined' && !window.isSecureContext && window.location.hostname !== 'localhost') { setCameraMessage('A câmera exige HTTPS. Use a galeria ou o seletor de arquivos.'); return }
    setCameraMessage('Solicitando acesso à câmera…')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } })
      streamRef.current = stream
      setCameraOpen(true)
      setCameraMessage('Posicione o documento inteiro e mantenha o celular estável.')
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play() }
    } catch { setCameraMessage('Não foi possível acessar a câmera. Confira a permissão ou use a galeria.') }
  }

  useEffect(() => {
    if (autoOpenCamera && !cameraOpen) void openCamera()
  }, [autoOpenCamera, cameraOpen])

  const captureFrame = () => {
    const video = videoRef.current; const canvas = canvasRef.current
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) { setCameraMessage('A câmera ainda não está pronta.'); return }
    const scale = Math.min(1, 1920 / video.videoWidth); canvas.width = Math.max(1, Math.round(video.videoWidth * scale)); canvas.height = Math.max(1, Math.round(video.videoHeight * scale))
    const context = canvas.getContext('2d'); if (!context) return
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    const frameQuality = inspectFrame(canvas); setQuality(frameQuality)
    canvas.toBlob((blob) => { if (!blob) { setCameraMessage('Não foi possível capturar a imagem.'); return }; onFile(new File([blob], `captura-documental-${Date.now()}.jpg`, { type: 'image/jpeg' })); stopCamera() }, 'image/jpeg', 0.92)
  }

  return <section className={`document-capture${compact ? ' is-compact' : ''}`} aria-label={label}>
    <input ref={inputRef} className="document-capture-input" type="file" accept={accept} capture="environment" disabled={disabled} onChange={chooseFile} />
    <div className="document-capture-actions">
      <button className="auth-button auth-button-small" type="button" disabled={disabled} onClick={() => inputRef.current?.click()}>📎 {label}</button>
      {isCameraAvailable() && <button className="auth-button auth-button-small auth-secondary" type="button" disabled={disabled || cameraOpen} onClick={() => void openCamera()}>📷 Usar câmera</button>}
    </div>
    {cameraOpen && <div className="document-capture-camera" role="dialog" aria-label="Captura documental">
      <div className="document-capture-frame"><video ref={videoRef} playsInline muted aria-label="Pré-visualização da câmera" /><span className="document-capture-guide" aria-hidden="true" /></div>
      <canvas ref={canvasRef} hidden />
      {frameMessage && <p className="auth-muted document-capture-frame-message" role="status">{frameMessage}</p>}
      <div className="document-capture-camera-actions"><button className="auth-button auth-button-small" type="button" onClick={captureFrame}>Capturar documento</button><button className="auth-button auth-button-small auth-secondary" type="button" onClick={stopCamera}>Cancelar</button></div>
    </div>}
    {cameraMessage && <p className="auth-muted document-capture-status" role="status">{cameraMessage}</p>}
    {quality && <p className="auth-muted document-capture-quality" aria-live="polite">Imagem capturada localmente · iluminação {Math.round(quality.brightness)} · nitidez {Math.round(quality.sharpness)}</p>}
  </section>
}
