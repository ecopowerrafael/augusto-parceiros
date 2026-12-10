import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist/types/src/display/api'
import { extractEmbeddedImages, type EmbeddedImage, type EmbeddedImageMetadata } from './embedded-document-images'
import { prepareDocumentImage, type DocumentImageQuality } from './document-image-processing'
import { documentRegions, expectedDocumentFields, interpretCalibratedPages, interpretStructuredPages, validateField, type PositionedTextElement, type StructuredCandidate, type StructuredPage, type StructuredRegion } from './document-structured-parser'
export type ExtractionMethod = 'PDF_TEXT' | 'OCR'
export type DocumentCode = 'VEHICLE_REGISTRATION' | 'OWNER_IDENTIFICATION' | 'ECV_REPORT' | 'INSPECTION_REPORT' | 'PROOF_OF_ADDRESS' | 'ATPV_RECEIPT' | 'OTHER'
export type RecognitionProfileApplication = { mode: 'AUTO' | 'MANUAL' | 'CALIBRATION' | 'NONE'; id?: string; name?: string; version?: number; status?: string; regions: number; compatible: boolean; reason: string; criteria?: string[]; profilesReceived?: number; defaultProfileId?: string }
export type ExtractedDocumentData = { text: string; method: ExtractionMethod; confidence?: number; page?: number; fields: Record<string, string | undefined>; sources: Record<string, { page: number; method: ExtractionMethod | 'MRZ'; confidence?: number }>; candidates?: StructuredCandidate[]; positionedPages?: StructuredPage[]; calibrationResults?: Array<{ regionId: string; label: string; field: string; page?: number; textDigital: string; textOcr: string; value?: string; source?: ExtractionMethod | 'MRZ'; confidence?: number; valid: boolean; reason?: string }>; resolvedCalibrationRegions?: number; unresolvedCalibrationRegions?: string[]; embeddedImages?: EmbeddedImageMetadata[]; embeddedImageSources?: EmbeddedImage[]; imageQuality?: DocumentImageQuality; recognitionProfile?: RecognitionProfileApplication }
type Progress = (value: number, message: string) => void
type PageText = StructuredPage
export type ExtractionDiagnostics = {
  onPdfPage?: (page: number, text: string, elements?: PositionedTextElement[]) => void
  onRenderedImage?: (page: number, image: Blob, bounds: { x: number; y: number; width: number; height: number }) => void
  onOcrImage?: (page: number, image: Blob, region?: StructuredRegion) => void
  onOcrResult?: (page: number, text: string, confidence: number | undefined, elapsedMs: number, elements?: PositionedTextElement[], region?: StructuredRegion) => void
  onCandidates?: (candidates: StructuredCandidate[]) => void
  onError?: (stage: 'PDF.js' | 'Tesseract', message: string) => void
  onEmbeddedImages?: (images: EmbeddedImageMetadata[]) => void
  onEmbeddedImageSources?: (images: EmbeddedImage[]) => void
  onRegionResolution?: (region: StructuredRegion, resolved: boolean, reason?: string) => void
  onOcrAttempt?: (attempt: { region?: StructuredRegion; strategy: string; psm: string; original: Blob; processed: Blob; originalWidth: number; originalHeight: number; processedWidth: number; processedHeight: number; requestedScale: number; effectiveScaleX: number; effectiveScaleY: number; marginX: number; marginY: number; text: string; confidence?: number; elapsedMs: number; selected: boolean; valid: boolean; reason?: string }) => void
  onImagePreprocessed?: (quality: DocumentImageQuality, strategy: string) => void
}
type TesseractWorker = Awaited<ReturnType<(typeof import('tesseract.js'))['createWorker']>>
export const OCR_TIMEOUTS = { initialization: 30_000, page: 45_000, total: 120_000 } as const

export function getOcrAssetUrls(origin = typeof window === 'undefined' ? 'http://localhost' : window.location.origin) {
  const base = new URL('/tesseract/', origin)
  return {
    workerPath: new URL('worker.min.js', base).href,
    corePath: base.href,
    langPath: base.href,
  }
}
function abortError() { return new DOMException('Processamento cancelado', 'AbortError') }
function isAbortError(error: unknown) { return error instanceof DOMException && error.name === 'AbortError' }

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, signal: AbortSignal | undefined, onTimeout: () => void): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  let removeAbort: (() => void) | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => { onTimeout(); reject(new Error('OCR_TIMEOUT')) }, timeoutMs)
  })
  const aborted = signal ? new Promise<never>((_, reject) => {
    const onAbort = () => { onTimeout(); reject(abortError()) }
    if (signal.aborted) onAbort()
    else { signal.addEventListener('abort', onAbort, { once: true }); removeAbort = () => signal.removeEventListener('abort', onAbort) }
  }) : null
  try { return await Promise.race([promise, timeout, ...(aborted ? [aborted] : [])]) }
  finally { if (timer) clearTimeout(timer); removeAbort?.() }
}
function normalize(value: string) { return value.replace(/\s+/g, ' ').trim() }
function firstMatch(text: string, pattern: RegExp) { const match = text.match(pattern); return match?.[1] ? normalize(match[1]) : undefined }
function fieldPatterns(documentCode: DocumentCode): Record<string, RegExp> {
  if (documentCode === 'VEHICLE_REGISTRATION') return {
    placa: /(?:PLACA|PLATE)\s*[:-]?\s*([A-Z]{3}\s*\d[A-Z0-9]\s*\d{2})/i,
    renavam: /RENAVAM\s*[:-]?\s*(\d{9,11})/i,
    chassi: /(?:CHASSI|VIN)\s*[:-]?\s*([A-HJ-NPR-Z0-9]{17})/i,
    marca_modelo: /(?:MARCA\s*(?:\/|E)?\s*MODELO|MARCA\/MODELO|FABRICANTE\s*\/\s*MODELO)\s*[:-]?\s*([^\n]{3,100}?)(?=\s+(?:ANO|PLACA|RENAVAM|CHASSI|VIN)\b|$)/i,
    ano_fabricacao: /(?:ANO\s*(?:DE\s*)?FABRICA[CÇ][AÃ]O|ANO\s*FAB\.?|FABRICA[CÇ][AÃ]O)\s*[:-]?\s*((?:19|20)\d{2})/i,
    ano_modelo: /(?:ANO\s*(?:DO\s*)?MODELO|MODELO)\s*[:-]?\s*((?:19|20)\d{2})/i,
    numeroMotor: /(?:N[ÚU]MERO\s+DO\s+MOTOR|MOTOR\s+INSTALADO)\s*[:-]?\s*([^\r\n]{2,80})/i
  }
  if (documentCode === 'OWNER_IDENTIFICATION') return {
    nome: /(?:NOME|PROPRIET[ÁA]RIO|CONDUTOR)\s*[:-]?\s*([A-ZÀ-Ú][A-ZÀ-Ú ]{4,100}?)(?=\s+(?:CPF|RG|IDENTIDADE)\b|$)/i,
    cpf: /CPF\s*[:-]?\s*(\d{3}[. ]?\d{3}[. ]?\d{3}[- ]?\d{2})/i,
    rg: /(?:RG|IDENTIDADE|DOC\.?\s*IDENTIDADE)\s*[:-]?\s*([A-Z0-9.-]{5,18})/i,
    orgaoExpedidor: /(?:[ÓO]RG\.?\s*EMISSOR|[ÓO]RG[ÃA]O\s*EXPEDIDOR|EMISSOR)\s*[:-]?\s*([A-Z0-9./ -]{2,30}?)(?=\s+(?:UF|CPF|RG)\b|$)/i,
    ufExpedicao: /(?:UF\s*(?:DE\s*)?(?:EXPEDI[CÇ][AÃ]O|EMISSOR)|UF)\s*[:-]?\s*([A-Z]{2})\b/i
  }
  if (documentCode === 'ECV_REPORT' || documentCode === 'INSPECTION_REPORT') return { numeroMotor: /(?:N[ÚU]MERO\s+DO\s+MOTOR|MOTOR\s+INSTALADO)\s*[:-]?\s*([^\r\n]{2,80})/i }
  if (documentCode === 'PROOF_OF_ADDRESS') return { endereco: /(?:ENDERE[CÇ]O|LOGRADOURO)\s*[:-]?\s*([^\n]{8,180})/i }
  if (documentCode === 'ATPV_RECEIPT') return { comprador: /(?:COMPRADOR|ADQUIRENTE)\s*[:-]?\s*([^\n]{4,120})/i, transferencia: /(?:TRANSFER[ÊE]NCIA|ATPVE?)\s*[:-]?\s*([^\n]{4,120})/i }
  return {
    placa: /(?:PLACA|PLATE)\s*[:-]?\s*([A-Z]{3}\s*\d[A-Z0-9]\s*\d{2})/i,
    renavam: /RENAVAM\s*[:-]?\s*(\d{9,11})/i,
    chassi: /(?:CHASSI|VIN)\s*[:-]?\s*([A-HJ-NPR-Z0-9]{17})/i,
    nome: /(?:NOME|PROPRIET[ÁA]RIO|CONDUTOR)\s*[:-]?\s*([A-ZÀ-Ú][A-ZÀ-Ú ]{4,100}?)(?=\s+(?:CPF|RG)\b|$)/i,
    cpf: /CPF\s*[:-]?\s*(\d{3}[. ]?\d{3}[. ]?\d{3}[- ]?\d{2})/i,
    rg: /(?:RG|IDENTIDADE)\s*[:-]?\s*([A-Z0-9.-]{5,18})/i,
    numeroMotor: /(?:N[ÚU]MERO\s+DO\s+MOTOR|MOTOR\s+INSTALADO|MOTOR)\s*[:-]?\s*([A-Z0-9.-]{5,30})/i
  }
}
function normalizeRecognizedValue(field: string, value: string) {
  if (field !== 'numeroMotor') return value
  const withoutConnector = value.replace(/^DO\s+/i, '').trim()
  return /^DO\s+/i.test(value) && withoutConnector.length >= 4 && withoutConnector.length <= 29 && /^[A-Z0-9. -]+$/i.test(withoutConnector) ? withoutConnector : value
}
export function identifyExtractedFields(text: string, documentCode: DocumentCode = 'OTHER') { const fields: Record<string, string | undefined> = {}; for (const [key, pattern] of Object.entries(fieldPatterns(documentCode))) { const value = firstMatch(text, pattern); const normalized = value ? normalizeRecognizedValue(key, value) : value; if (!normalized || !validateField(key, normalized).valid) continue; fields[key] = normalized } return fields }

const textFromElements = (elements: PositionedTextElement[]) => { const rows: PositionedTextElement[][] = []; for (const element of [...elements].sort((a, b) => a.y - b.y || a.x - b.x)) { const row = rows.find((items) => Math.abs(items[0].y - element.y) <= Math.max(5, element.height * 0.65)); if (row) row.push(element); else rows.push([element]) }; return rows.map((row) => row.sort((a, b) => a.x - b.x).map((item) => item.text).join(' ')).join('\n') }

async function pdfPages(file: File, progress: Progress, signal?: AbortSignal, diagnostics?: ExtractionDiagnostics, documentCode: DocumentCode = 'OTHER'): Promise<{ pages: PageText[]; document: PDFDocumentProxy; embeddedImages: EmbeddedImage[] }> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = typeof window === 'undefined' ? new URL('../../node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString() : new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString(); let document: PDFDocumentProxy
  try { document = await withTimeout(pdfjs.getDocument({ data: await file.arrayBuffer() }).promise, OCR_TIMEOUTS.page, signal, () => undefined) } catch (error) { diagnostics?.onError?.('PDF.js', 'Falha ao abrir ou interpretar o PDF local.'); throw error }
  const pages: PageText[] = []; const embeddedImages: EmbeddedImage[] = []
  try { for (let index = 1; index <= document.numPages; index += 1) { if (signal?.aborted) throw abortError(); progress(Math.round((index / document.numPages) * 35), `Lendo página ${index} de ${document.numPages}…`); const page = await withTimeout(document.getPage(index), OCR_TIMEOUTS.page, signal, () => undefined); try { const viewport = page.getViewport({ scale: 1 }); const content = await withTimeout(page.getTextContent(), OCR_TIMEOUTS.page, signal, () => undefined); const elements = content.items.flatMap((item) => { if (!('str' in item) || !item.str.trim()) return []; const transform = item.transform; const height = Number(item.height || Math.abs(transform[3]) || 10); return [{ page: index, text: normalize(item.str), x: Number(transform[4]), y: viewport.height - Number(transform[5]) - height, width: Number(item.width || 0), height, source: 'PDF_TEXT' as const, transform: [...transform] }] }); const text = textFromElements(elements); if (documentCode === 'OWNER_IDENTIFICATION') { const discovered = await extractEmbeddedImages(page, index); embeddedImages.push(...discovered); diagnostics?.onEmbeddedImages?.(discovered.map((item) => item.metadata)) }; const result = { page: index, text, width: viewport.width, height: viewport.height, elements, source: 'PDF_TEXT' as const }; pages.push(result); diagnostics?.onPdfPage?.(index, text, elements) } finally { page.cleanup() } } return { pages, document, embeddedImages } } catch (error) { await document.destroy(); throw error }
}
type ImageBounds = { x: number; y: number; width: number; height: number }
type Canvas2DContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
type RenderedImage = { blob: Blob; width: number; height: number; bounds: ImageBounds }
function detectMainImageBounds(canvas: HTMLCanvasElement | OffscreenCanvas): ImageBounds { const context = canvas.getContext('2d') as Canvas2DContext | null; if (!context) return { x: 0, y: 0, width: canvas.width, height: canvas.height }; const image = context.getImageData(0, 0, canvas.width, canvas.height); const step = 4; const columns = new Array(Math.ceil(canvas.width / step)).fill(0); const rows = new Array(Math.ceil(canvas.height / step)).fill(0); for (let y = 0; y < canvas.height; y += step) for (let x = 0; x < canvas.width; x += step) { const index = (y * canvas.width + x) * 4; if (image.data[index + 3] > 0 && (image.data[index] < 242 || image.data[index + 1] < 242 || image.data[index + 2] < 242)) { columns[Math.floor(x / step)] += 1; rows[Math.floor(y / step)] += 1 } } const groups: Array<{ start: number; end: number; score: number }> = []; let start = -1; for (let index = 0; index < columns.length; index += 1) { const active = columns[index] > 2; if (active && start < 0) start = index; if ((!active || index === columns.length - 1) && start >= 0) { const end = active && index === columns.length - 1 ? index : index - 1; const width = end - start + 1; const score = columns.slice(start, end + 1).reduce((sum, value) => sum + value, 0) * width; if (width > 8) groups.push({ start, end, score }); start = -1 } } const group = groups.sort((a, b) => b.score - a.score)[0]; if (!group) return { x: 0, y: 0, width: canvas.width, height: canvas.height }; const x = group.start * step; const width = Math.min(canvas.width - x, (group.end - group.start + 1) * step); let top = rows.findIndex((value) => value > 1); let bottom = rows.length - 1 - [...rows].reverse().findIndex((value) => value > 1); top = top < 0 ? 0 : top * step; bottom = bottom < 0 ? rows.length - 1 : Math.min(rows.length - 1, bottom) * step; return { x, y: top, width, height: Math.max(step, Math.min(canvas.height - top, bottom - top + step)) } }
async function renderPage(page: PDFPageProxy, signal?: AbortSignal): Promise<RenderedImage> { if (signal?.aborted) throw abortError(); const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : undefined; if (!canvas) throw new Error('Canvas local indisponível para OCR.'); const viewport = page.getViewport({ scale: 2 }); canvas.width = viewport.width; canvas.height = viewport.height; try { const context = canvas.getContext('2d') as Canvas2DContext | null; if (!context) throw new Error('Canvas indisponível para OCR.'); await withTimeout(page.render({ canvasContext: context as CanvasRenderingContext2D, viewport }).promise, OCR_TIMEOUTS.page, signal, () => undefined); const bounds = detectMainImageBounds(canvas); const blob = 'toBlob' in canvas ? await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('Não foi possível renderizar a página.')), 'image/png')) : await (canvas as OffscreenCanvas).convertToBlob({ type: 'image/png' }); return { blob, width: viewport.width, height: viewport.height, bounds } } finally { canvas.width = 0; canvas.height = 0; page.cleanup() } }
async function cropImage(source: Blob, region: StructuredRegion, bounds: ImageBounds): Promise<{ blob: Blob; absolute: ImageBounds }> { const bitmap = await createImageBitmap(source); const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : undefined; if (!canvas) throw new Error('Canvas local indisponível para recorte OCR.'); const x = Math.max(0, Math.floor(bounds.x + region.x * bounds.width)); const y = Math.max(0, Math.floor(bounds.y + region.y * bounds.height)); const cropWidth = Math.min(bounds.width - (x - bounds.x), Math.floor(region.width * bounds.width)); const cropHeight = Math.min(bounds.height - (y - bounds.y), Math.floor(region.height * bounds.height)); canvas.width = cropWidth; canvas.height = cropHeight; const context = canvas.getContext('2d') as Canvas2DContext | null; if (!context) throw new Error('Canvas indisponível para recorte OCR.'); context.drawImage(bitmap, x, y, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight); bitmap.close(); const blob = 'toBlob' in canvas ? await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('Não foi possível recortar a região.')), 'image/png')) : await (canvas as OffscreenCanvas).convertToBlob({ type: 'image/png' }); return { blob, absolute: { x, y, width: cropWidth, height: cropHeight } } }
export function ocrConfiguration(documentCode: DocumentCode, region?: StructuredRegion): { psm: '6' | '7'; alternatives?: Array<'13'>; strategy: string; whitelist?: string } { if (documentCode !== 'OWNER_IDENTIFICATION' || !region) return { psm: '6', strategy: 'padrão' }; const fields = region.fields; if (fields.includes('cpf')) return { psm: '7', alternatives: ['13'], strategy: 'CPF ampliado com whitelist numérica', whitelist: '0123456789.-' }; if (fields.includes('nome') && /mrz|leitura mecânica/i.test(region.label)) return { psm: '6', strategy: 'MRZ preservada' }; if (fields.includes('nome')) return { psm: '7', strategy: 'nome ampliado e normalizado' }; if (fields.some((field) => ['rg', 'orgaoExpedidor', 'ufExpedicao', 'rg_document'].includes(field))) return { psm: '6', strategy: 'RG, órgão e UF compostos' }; return { psm: '7', strategy: 'campo de identificação ampliado' }
}
type PreparedOcrImage = { blob: Blob; width: number; height: number; originalWidth: number; originalHeight: number; requestedScale: number; effectiveScaleX: number; effectiveScaleY: number; marginX: number; marginY: number; strategy: string }
async function preprocessOcrImage(source: Blob, documentCode: DocumentCode, region?: StructuredRegion): Promise<PreparedOcrImage> { const bitmap = await createImageBitmap(source); if (documentCode !== 'OWNER_IDENTIFICATION' || !region) { const result = { blob: source, width: bitmap.width, height: bitmap.height, originalWidth: bitmap.width, originalHeight: bitmap.height, requestedScale: 1, effectiveScaleX: 1, effectiveScaleY: 1, marginX: 0, marginY: 0, strategy: 'original' }; bitmap.close(); return result } const requestedScale = 3; const margin = 18; const originalWidth = bitmap.width; const originalHeight = bitmap.height; const targetWidth = Math.max(1, Math.round(originalWidth * requestedScale)); const targetHeight = Math.max(1, Math.round(originalHeight * requestedScale)); const width = Math.max(1, targetWidth + margin * 2); const height = Math.max(1, targetHeight + margin * 2); const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(width, height) : undefined; if (!canvas) { bitmap.close(); throw new Error('Canvas local indisponível para pré-processamento OCR.'); } canvas.width = width; canvas.height = height; const context = canvas.getContext('2d') as Canvas2DContext | null; if (!context) { bitmap.close(); throw new Error('Canvas local indisponível para pré-processamento OCR.'); } context.fillStyle = '#fff'; context.fillRect(0, 0, width, height); context.imageSmoothingEnabled = true; context.drawImage(bitmap, margin, margin, targetWidth, targetHeight); const image = context.getImageData(0, 0, width, height); const contrast = 1.18; const field = region.fields[0] || ''; for (let index = 0; index < image.data.length; index += 4) { const gray = image.data[index] * 0.299 + image.data[index + 1] * 0.587 + image.data[index + 2] * 0.114; const adjusted = Math.max(0, Math.min(255, (gray - 128) * contrast + 128)); image.data[index] = adjusted; image.data[index + 1] = adjusted; image.data[index + 2] = adjusted } context.putImageData(image, 0, 0); bitmap.close(); const blob = 'toBlob' in canvas ? await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('Não foi possível preparar o recorte OCR.')), 'image/png')) : await (canvas as OffscreenCanvas).convertToBlob({ type: 'image/png' }); return { blob, width, height, originalWidth, originalHeight, requestedScale, effectiveScaleX: targetWidth / originalWidth, effectiveScaleY: targetHeight / originalHeight, marginX: margin, marginY: margin, strategy: field === 'cpf' ? 'ampliação 3× + escala de cinza + contraste' : 'ampliação 3× + escala de cinza' } }
function usableOcrText(text: string, region?: StructuredRegion) { if (!region) return text.trim().length > 1; const normalized = text.replace(/\r/g, '\n').trim(); if (region.fields.some((field) => ['rg', 'orgaoExpedidor', 'ufExpedicao', 'rg_document'].includes(field))) { const fields = region.fields.includes('rg_document') ? ['rg', 'orgaoExpedidor', 'ufExpedicao'] : region.fields; const parsed = interpretCalibratedPages([{ page: 1, text: normalized, width: 1, height: 1, source: 'OCR', elements: [] }], 'OWNER_IDENTIFICATION', { ...region, fields }); return fields.every((field) => Boolean(parsed.fields[field])) } const field = region.fields[0] || ''; if (field === 'cpf') { const value = normalized.match(/\d{3}[. ]?\d{3}[. ]?\d{3}[- ]?\d{2}/)?.[0] || ''; return validateField('cpf', value).valid } if (field === 'nome') return /mrz|leitura mecânica/i.test(region.label) ? normalized.replace(/\s+/g, '').includes('<<') : validateField('nome', normalized).valid; return normalized.length >= 2 && validateField(field, normalized).valid }
type OcrWord = { text?: string; confidence?: number; bbox?: { x0: number; y0: number; x1: number; y1: number } }
type OcrBlock = { paragraphs?: Array<{ lines?: Array<{ words?: OcrWord[] }> }> }
function ocrElements(data: { blocks?: OcrBlock[] | null }, page: number, confidence?: number, offset?: { x: number; y: number }, scale = 1, regionId?: string): PositionedTextElement[] {
  return (data.blocks || []).flatMap((block) => (block.paragraphs || []).flatMap((paragraph) => (paragraph.lines || []).flatMap((line) => (line.words || []).flatMap((word) => {
    const bbox = word.bbox
    if (!bbox || !word.text?.trim()) return []
    return [{ page, text: normalize(word.text), x: (bbox.x0 + (offset?.x || 0)) / scale, y: (bbox.y0 + (offset?.y || 0)) / scale, width: (bbox.x1 - bbox.x0) / scale, height: (bbox.y1 - bbox.y0) / scale, source: 'OCR' as const, confidence: word.confidence ?? confidence, regionId }]
  }))))
}
async function recognizeImages(images: Array<{ page: number; image: Blob; region?: StructuredRegion; offset?: { x: number; y: number }; scale?: number }>, progress: Progress, signal?: AbortSignal, diagnostics?: ExtractionDiagnostics, documentCode: DocumentCode = 'OTHER') { const { createWorker } = await import('tesseract.js'); const urls = getOcrAssetUrls(); let worker: TesseractWorker | undefined; let timedOut = false; const workerPromise = createWorker('por', 1, { ...urls, workerBlobURL: false, gzip: false, logger: (event) => { const reported = Number(event.progress); const value = Number.isFinite(reported) ? 40 + Math.round(reported * 55) : 40; progress(value, event.status === 'loading tesseract core' ? 'Preparando reconhecimento de texto…' : 'Reconhecendo a página digitalizada…') }, errorHandler: (error) => console.warn('[ocr] worker failure', String(error).slice(0, 160)) }).then((created) => { worker = created; if (timedOut) void created.terminate(); return created }).catch((error) => { if (timedOut) return Promise.reject(error); throw error }); workerPromise.catch(() => undefined); try { worker = await withTimeout(workerPromise, OCR_TIMEOUTS.initialization, signal, () => { timedOut = true; if (worker) void worker.terminate() }) } catch (error) { const message = error instanceof Error && error.message === 'OCR_TIMEOUT' ? 'A inicialização do OCR excedeu o tempo limite.' : 'Falha na inicialização do OCR local.'; diagnostics?.onError?.('Tesseract', message); if (error instanceof Error && error.message === 'OCR_TIMEOUT') throw new Error(message); throw error } const results: Array<{ page: number; text: string; confidence?: number; elements: PositionedTextElement[]; region?: StructuredRegion }> = []; let failed = false; try { for (const item of images) { if (signal?.aborted) throw abortError(); try { const configuration = ocrConfiguration(documentCode, item.region); const prepared = await preprocessOcrImage(item.image, documentCode, item.region); const imageAttempts = prepared.blob === item.image ? [{ blob: item.image, strategy: 'original', width: prepared.width, height: prepared.height, requestedScale: prepared.requestedScale, effectiveScaleX: prepared.effectiveScaleX, effectiveScaleY: prepared.effectiveScaleY, marginX: prepared.marginX, marginY: prepared.marginY }] : [{ blob: item.image, strategy: 'original', width: prepared.originalWidth, height: prepared.originalHeight, requestedScale: 1, effectiveScaleX: 1, effectiveScaleY: 1, marginX: 0, marginY: 0 }, { blob: prepared.blob, strategy: prepared.strategy, width: prepared.width, height: prepared.height, requestedScale: prepared.requestedScale, effectiveScaleX: prepared.effectiveScaleX, effectiveScaleY: prepared.effectiveScaleY, marginX: prepared.marginX, marginY: prepared.marginY }]; const attempts = imageAttempts.flatMap((attempt) => (attempt.strategy === 'original' || !configuration.alternatives?.length ? [{ ...attempt, psm: configuration.psm }] : [{ ...attempt, psm: configuration.psm }, ...configuration.alternatives.map((psm) => ({ ...attempt, psm, strategy: `${attempt.strategy} + PSM ${psm}` }))])); let chosen: { text: string; confidence?: number; elements: PositionedTextElement[]; elapsedMs: number; blob: Blob; strategy: string; width: number; height: number; valid: boolean } | undefined; for (const attempt of attempts) { if (signal?.aborted) throw abortError(); await worker.setParameters({ tessedit_pageseg_mode: attempt.psm as Parameters<TesseractWorker['setParameters']>[0]['tessedit_pageseg_mode'], tessedit_char_whitelist: configuration.whitelist || '' }); diagnostics?.onOcrImage?.(item.page, attempt.blob, item.region); const startedAt = performance.now(); const result = await withTimeout(worker.recognize(attempt.blob, {}, { blocks: true, tsv: true }), OCR_TIMEOUTS.page, signal, () => { void worker?.terminate() }); const text = result.data.text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join('\n'); const confidence = result.data.confidence; const elements = ocrElements(result.data, item.page, confidence, item.offset, item.scale, item.region?.id); const elapsedMs = Math.round(performance.now() - startedAt); const valid = usableOcrText(text, item.region); const reason = valid ? undefined : item.region && item.region.fields.some((field) => ['rg', 'orgaoExpedidor', 'ufExpedicao', 'rg_document'].includes(field)) ? 'Um ou mais componentes da identidade não passaram na validação individual.' : 'Texto sem estrutura válida para o campo selecionado.'; diagnostics?.onOcrAttempt?.({ region: item.region, strategy: attempt.strategy, psm: attempt.psm, original: item.image, processed: attempt.blob, originalWidth: imageAttempts[0].width, originalHeight: imageAttempts[0].height, processedWidth: attempt.width, processedHeight: attempt.height, requestedScale: attempt.requestedScale, effectiveScaleX: attempt.effectiveScaleX, effectiveScaleY: attempt.effectiveScaleY, marginX: attempt.marginX, marginY: attempt.marginY, text, confidence, elapsedMs, selected: false, valid, reason }); if (!chosen || (valid && !chosen.valid) || (valid === chosen.valid && (confidence || 0) > (chosen.confidence || 0))) chosen = { text, confidence, elements, elapsedMs, blob: attempt.blob, strategy: attempt.strategy, width: attempt.width, height: attempt.height, valid }; if (valid) break } if (chosen) { results.push({ page: item.page, text: chosen.text, confidence: chosen.confidence, elements: chosen.elements, region: item.region }); diagnostics?.onOcrResult?.(item.page, chosen.text, chosen.confidence, chosen.elapsedMs, chosen.elements, item.region) } } catch (error) { if (isAbortError(error)) throw error; diagnostics?.onError?.('Tesseract', 'Falha no reconhecimento de uma região.'); failed = true; break } } return { results, failed } } finally { await worker.terminate() } }
function pageInRegion(page: PageText, region: StructuredRegion): PageText { const x = region.x * page.width; const y = region.y * page.height; const right = x + region.width * page.width; const bottom = y + region.height * page.height; const elements = page.elements.filter((element) => element.x + element.width >= x && element.x <= right && element.y + element.height >= y && element.y <= bottom).map((element) => ({ ...element, regionId: region.id })); return { ...page, text: textFromElements(elements), elements, regionId: region.id } }
function regionPage(region: StructuredRegion) { const page = Number(region.page); return Number.isInteger(page) && page >= 1 ? page : undefined }
function regionAppliesToPage(region: StructuredRegion, page: number) { const configuredPage = regionPage(region); return configuredPage === undefined || configuredPage === page }
function pagesForRegion(pages: PageText[], region: StructuredRegion) { const configuredPage = regionPage(region); return (configuredPage === undefined ? pages : pages.filter((page) => page.page === configuredPage)).map((page) => pageInRegion(page, region)) }
 function candidateKey(value: string) { return value.replace(/\s+/g, ' ').trim().toUpperCase() }
 function mergeCalibratedResults(results: Array<{ fields: Record<string, string | undefined>; sources: Record<string, { page: number; method: ExtractionMethod | 'MRZ'; confidence?: number }>; candidates: StructuredCandidate[] }>) { const candidates = results.flatMap((result) => result.candidates); const fields: Record<string, string | undefined> = {}; const sources: Record<string, { page: number; method: ExtractionMethod | 'MRZ'; confidence?: number }> = {}; for (const field of [...new Set(candidates.map((candidate) => candidate.field))]) { const valid = candidates.filter((candidate) => candidate.field === field && candidate.valid && candidate.value); const values = [...new Set(valid.map((candidate) => candidateKey(candidate.value)))]; if (values.length !== 1) { if (values.length > 1) valid.forEach((candidate) => { candidate.status = 'DIVERGENT'; candidate.reason = 'Foram encontrados valores válidos diferentes para o mesmo campo.' }); continue } const selected = valid.sort((a, b) => (a.source === 'PDF_TEXT' ? -1 : a.source === 'MRZ' ? 0 : 1) - (b.source === 'PDF_TEXT' ? -1 : b.source === 'MRZ' ? 0 : 1))[0]; selected.status = 'SELECTED'; fields[field] = selected.value; sources[field] = { page: selected.page, method: selected.source, confidence: selected.confidence } } return { fields, sources, candidates } }
export function mergeRecognitionResults(initial: { fields: Record<string, string | undefined>; sources: Record<string, { page: number; method: ExtractionMethod | 'MRZ'; confidence?: number }>; candidates: StructuredCandidate[] }, regional: { fields: Record<string, string | undefined>; sources: Record<string, { page: number; method: ExtractionMethod | 'MRZ'; confidence?: number }>; candidates: StructuredCandidate[] }) { const fields: Record<string, string | undefined> = { ...initial.fields }; const sources = { ...initial.sources }; const candidates = [...initial.candidates, ...regional.candidates]; const keys = [...new Set([...Object.keys(initial.fields), ...Object.keys(regional.fields)])]; for (const field of keys) { const initialValue = initial.fields[field]; const regionalValue = regional.fields[field]; if (!initialValue && regionalValue) { fields[field] = regionalValue; if (regional.sources[field]) sources[field] = regional.sources[field] } else if (initialValue && regionalValue && candidateKey(initialValue) !== candidateKey(regionalValue)) { delete fields[field]; delete sources[field]; candidates.filter((candidate) => candidate.field === field && candidate.valid).forEach((candidate) => { candidate.status = 'DIVERGENT'; candidate.reason = 'As leituras completa e regional divergiram; confirme o campo manualmente.' }) } } return { fields, sources, candidates } }
type RecognitionInterpretation = { fields: Record<string, string | undefined>; sources: Record<string, { page: number; method: ExtractionMethod | 'MRZ'; confidence?: number }>; candidates: StructuredCandidate[] }

function interpretationFromOcrResults(results: Array<{ page: number; text: string; confidence?: number; elements: PositionedTextElement[]; region?: StructuredRegion }>, documentCode: DocumentCode, regions: StructuredRegion[]): RecognitionInterpretation {
  const pages = results.map((item) => ({ page: item.page, text: item.text, width: 0, height: 0, elements: item.elements, source: 'OCR' as const, confidence: item.confidence, regionId: item.region?.id }))
  if (!regions.length) return interpretStructuredPages(pages, documentCode)
  return mergeCalibratedResults(regions.map((region) => interpretCalibratedPages(pages.filter((page) => page.regionId === region.id), documentCode, region)))
}

export function mergeFallbackRecognitionResults(initial: RecognitionInterpretation, fallback: RecognitionInterpretation): RecognitionInterpretation {
  const fields = { ...initial.fields }
  const sources = { ...initial.sources }
  const candidates = [...initial.candidates, ...fallback.candidates]
  for (const field of [...new Set([...Object.keys(initial.fields), ...Object.keys(fallback.fields)])]) {
    const originalValue = initial.fields[field]
    const fallbackValue = fallback.fields[field]
    if (!originalValue && fallbackValue) {
      fields[field] = fallbackValue
      if (fallback.sources[field]) sources[field] = fallback.sources[field]
    } else if (originalValue && fallbackValue && candidateKey(originalValue) !== candidateKey(fallbackValue)) {
      candidates.filter((candidate) => candidate.field === field && candidate.valid && candidate.value === fallbackValue).forEach((candidate) => {
        candidate.status = 'DIVERGENT'
        candidate.reason = 'A leitura OpenCV divergiu da leitura original; o valor original foi preservado para conferência.'
      })
    }
  }
  return { fields, sources, candidates }
}

async function extractDocumentDataInternal(file: File, progress: Progress = () => undefined, signal?: AbortSignal, documentCode: DocumentCode = 'OTHER', diagnostics?: ExtractionDiagnostics, calibrationRegion?: StructuredRegion, calibrationRegions: StructuredRegion[] = []): Promise<ExtractedDocumentData> {
  if (signal?.aborted) throw new DOMException('Processamento cancelado', 'AbortError')
  let pdfPagesResult: PageText[] = []
  let ocrResults: Array<{ page: number; text: string; confidence?: number; elements: PositionedTextElement[]; region?: StructuredRegion }> = []
  let pdfDocument: PDFDocumentProxy | null = null
  let embeddedImages: EmbeddedImage[] = []
  let sourcePages: PageText[] = []
  let imageQuality: DocumentImageQuality | undefined
  let initialInterpretation: { fields: Record<string, string | undefined>; sources: Record<string, { page: number; method: ExtractionMethod | 'MRZ'; confidence?: number }>; candidates: StructuredCandidate[] } = { fields: {}, sources: {}, candidates: [] }
  let preferOriginalOcr = false
  const requestedRegions = calibrationRegions.length ? calibrationRegions : calibrationRegion ? [calibrationRegion] : []
  const regions = documentCode === 'OWNER_IDENTIFICATION' && !diagnostics ? requestedRegions.filter((region) => region.fields.some((field) => ['nome', 'cpf'].includes(field)) && !/mrz|leitura mecânica|documento de identidade|órgão emissor|uf de expedição/i.test(region.label)) : requestedRegions
  const pageRegions = regions.filter((region) => region.scope !== 'document-image')
  let method: ExtractionMethod = 'PDF_TEXT'
  let confidence: number | undefined
  if (file.type === 'application/pdf') {
    const result = await pdfPages(file, progress, signal, diagnostics, documentCode)
    pdfPagesResult = result.pages
    embeddedImages = result.embeddedImages
    pdfDocument = result.document
    sourcePages = pageRegions.length ? pageRegions.flatMap((region) => pagesForRegion(pdfPagesResult, region)) : pdfPagesResult
    const initialResults = pageRegions.map((region) => interpretCalibratedPages(pagesForRegion(pdfPagesResult, region), documentCode, region))
    const initial = pageRegions.length ? mergeCalibratedResults(initialResults) : interpretStructuredPages(sourcePages, documentCode)
    initialInterpretation = initial
    const missingFields = pageRegions.length ? pageRegions.some((region) => region.fields.some((field) => !initial.fields[field])) : expectedDocumentFields(documentCode).some((key) => !initial.fields[key])
    const regionNeedsOcr = new Set(regions.filter((region) => region.scope === 'document-image' || !initial.fields || region.fields.some((field) => !initial.fields[field])).map((region) => region.id))
    const images: Array<{ page: number; image: Blob; region?: StructuredRegion; offset?: { x: number; y: number }; scale?: number }> = []
    try {
      for (const region of regions.filter((candidate) => candidate.scope === 'document-image' && regionNeedsOcr.has(candidate.id))) {
        const embedded = embeddedImages.find((item) => item.metadata.id === region.surfaceId || item.metadata.sourceId === region.surfaceId)
        if (!embedded) { diagnostics?.onRegionResolution?.(region, false, `A superfície ${region.surfaceId || '(não informada)'} não foi encontrada no documento.`); continue }
        const cropped = await cropImage(embedded.blob, region, { x: 0, y: 0, width: embedded.metadata.width, height: embedded.metadata.height })
        diagnostics?.onRegionResolution?.(region, true)
        images.push({ page: embedded.metadata.page, image: cropped.blob, region: { ...region, absolute: cropped.absolute }, offset: { x: cropped.absolute.x, y: cropped.absolute.y }, scale: 1 })
      }
      if (!regions.length && documentCode === 'OWNER_IDENTIFICATION') for (const embedded of embeddedImages.filter((item) => item.metadata.classification === 'DOCUMENT_IMAGE_CANDIDATE')) images.push({ page: embedded.metadata.page, image: embedded.blob })
      if ((missingFields || Boolean(diagnostics?.onRenderedImage)) && (typeof document !== 'undefined' || typeof OffscreenCanvas !== 'undefined')) {
        for (const item of pdfPagesResult) {
          if (signal?.aborted) throw abortError()
          const page = await pdfDocument.getPage(item.page)
          const rendered = await renderPage(page, signal)
          diagnostics?.onRenderedImage?.(item.page, rendered.blob, rendered.bounds)
          if (pageRegions.length) {
            const fullPage = { x: 0, y: 0, width: rendered.width, height: rendered.height }
            for (const region of pageRegions.filter((candidate) => regionNeedsOcr.has(candidate.id) && regionAppliesToPage(candidate, item.page))) {
              const cropped = await cropImage(rendered.blob, region, fullPage)
              const resolved = { ...region, absolute: { x: cropped.absolute.x / 2, y: cropped.absolute.y / 2, width: cropped.absolute.width / 2, height: cropped.absolute.height / 2 } }
              images.push({ page: item.page, image: cropped.blob, region: resolved, offset: { x: cropped.absolute.x, y: cropped.absolute.y }, scale: 2 })
            }
          } else {
            if (!missingFields || (documentCode === 'OWNER_IDENTIFICATION' && embeddedImages.length)) continue
            // Use OpenCV only for generic full-page OCR. Calibrated page
            // regions keep the original PDF.js surface so normalized
            // coordinates remain in the published coordinate space.
            const prepared = await prepareDocumentImage(rendered.blob)
            imageQuality = prepared.quality
            diagnostics?.onImagePreprocessed?.(prepared.quality, prepared.strategy)
            images.push({ page: item.page, image: prepared.blob, scale: 2 })
          }
          if (!calibrationRegion && !pageRegions.length && documentCode === 'OWNER_IDENTIFICATION' && !embeddedImages.length) {
            for (const region of documentRegions(documentCode).filter((candidate) => candidate.fields.length)) {
              const cropped = await cropImage(rendered.blob, region, rendered.bounds)
              const resolved = { ...region, absolute: { x: cropped.absolute.x / 2, y: cropped.absolute.y / 2, width: cropped.absolute.width / 2, height: cropped.absolute.height / 2 } }
              images.push({ page: item.page, image: cropped.blob, region: resolved, offset: { x: cropped.absolute.x, y: cropped.absolute.y }, scale: 2 })
            }
          }
        }
      }
      const recognized = images.length ? await recognizeImages(images, progress, signal, diagnostics, documentCode) : { results: [], failed: false }
      ocrResults = recognized.results
      confidence = ocrResults.find((item) => item.confidence !== undefined)?.confidence
      method = images.length ? 'OCR' : 'PDF_TEXT'
      if (recognized.failed) progress(40, 'Parte da leitura falhou. Confira os dados e complete manualmente.')
    } finally { await pdfDocument.destroy() }
  } else {
    preferOriginalOcr = true
    const originalImages: Array<{ page: number; image: Blob; region?: StructuredRegion }> = []
    if (regions.length) {
      for (const region of regions) {
        const bitmap = await createImageBitmap(file)
        const fullPage = { x: 0, y: 0, width: bitmap.width, height: bitmap.height }
        bitmap.close()
        const cropped = await cropImage(file, region, fullPage)
        originalImages.push({ page: 1, image: cropped.blob, region: { ...region, absolute: cropped.absolute } })
      }
    } else {
      originalImages.push({ page: 1, image: file })
    }
    const originalRecognized = await recognizeImages(originalImages, progress, signal, diagnostics, documentCode)
    ocrResults = originalRecognized.results
    initialInterpretation = interpretationFromOcrResults(ocrResults, documentCode, regions)
    const missingFields = regions.length
      ? regions.some((region) => region.fields.some((field) => !initialInterpretation.fields[field]))
      : expectedDocumentFields(documentCode).some((field) => !initialInterpretation.fields[field])
    let failed = originalRecognized.failed
    if (missingFields) {
      const prepared = await prepareDocumentImage(file)
      imageQuality = prepared.quality
      diagnostics?.onImagePreprocessed?.(prepared.quality, prepared.strategy)
      const fallbackImages: Array<{ page: number; image: Blob; region?: StructuredRegion }> = []
      if (regions.length) {
        const bitmap = await createImageBitmap(prepared.blob)
        const fullPage = { x: 0, y: 0, width: bitmap.width, height: bitmap.height }
        bitmap.close()
        for (const region of regions.filter((candidate) => candidate.fields.some((field) => !initialInterpretation.fields[field]))) {
          const cropped = await cropImage(prepared.blob, region, fullPage)
          fallbackImages.push({ page: 1, image: cropped.blob, region: { ...region, absolute: cropped.absolute } })
        }
      } else {
        fallbackImages.push({ page: 1, image: prepared.blob })
      }
      if (fallbackImages.length) {
        const fallbackRecognized = await recognizeImages(fallbackImages, progress, signal, diagnostics, documentCode)
        const fallbackInterpretation = interpretationFromOcrResults(fallbackRecognized.results, documentCode, regions)
        initialInterpretation = mergeFallbackRecognitionResults(initialInterpretation, fallbackInterpretation)
        ocrResults = [...ocrResults, ...fallbackRecognized.results]
        failed = failed || fallbackRecognized.failed
      }
    }
    confidence = ocrResults.find((item) => item.confidence !== undefined)?.confidence
    method = 'OCR'
    if (failed) progress(40, 'A leitura falhou. Confira os dados e complete manualmente.')
  }
  if (signal?.aborted) throw new DOMException('Processamento cancelado', 'AbortError')
  const allPages: StructuredPage[] = [
    ...sourcePages,
    ...ocrResults.map((item) => ({ page: item.page, text: item.text, width: pdfPagesResult.find((page) => page.page === item.page)?.width || 0, height: pdfPagesResult.find((page) => page.page === item.page)?.height || 0, elements: item.elements, source: 'OCR' as const, confidence: item.confidence, regionId: item.region?.id })),
  ]
  const regionalInterpreted = regions.length ? mergeCalibratedResults(regions.map((region) => interpretCalibratedPages([...(region.scope === 'document-image' ? [] : pagesForRegion(pdfPagesResult, region)), ...ocrResults.filter((item) => item.region?.id === region.id).map((item) => ({ page: item.page, text: item.text, width: pdfPagesResult.find((page) => page.page === item.page)?.width || 0, height: pdfPagesResult.find((page) => page.page === item.page)?.height || 0, elements: item.elements, source: 'OCR' as const, confidence: item.confidence, regionId: region.id }))], documentCode, region))) : undefined
  const interpreted = regionalInterpreted
    ? (preferOriginalOcr ? mergeFallbackRecognitionResults(initialInterpretation, regionalInterpreted) : mergeRecognitionResults(initialInterpretation, regionalInterpreted))
    : (preferOriginalOcr ? mergeFallbackRecognitionResults(initialInterpretation, interpretStructuredPages(allPages, documentCode)) : interpretStructuredPages(allPages, documentCode))
  const unresolvedCalibrationRegions = regions.filter((region) => region.scope === 'document-image' && !ocrResults.some((item) => item.region?.id === region.id)).map((region) => region.id)
  const calibrationResults = regions.map((region) => { const pdfRegionPages = region.scope === 'document-image' ? [] : pagesForRegion(pdfPagesResult, region); const ocrRegionPages = ocrResults.filter((item) => item.region?.id === region.id); const regional = interpretCalibratedPages([...pdfRegionPages, ...ocrRegionPages.map((item) => ({ page: item.page, text: item.text, width: pdfPagesResult.find((page) => page.page === item.page)?.width || 0, height: pdfPagesResult.find((page) => page.page === item.page)?.height || 0, elements: item.elements, source: 'OCR' as const, confidence: item.confidence, regionId: region.id }))], documentCode, region); const field = region.fields[0] || ''; const candidate = regional.candidates.find((item) => item.field === field && item.valid && item.value); const rejected = regional.candidates.find((item) => item.field === field && !item.valid && item.reason); const unresolved = unresolvedCalibrationRegions.includes(region.id); return { regionId: region.id, label: region.label, field, page: regionPage(region), textDigital: pdfRegionPages.map((page) => page.text).filter(Boolean).join('\n'), textOcr: ocrRegionPages.map((page) => page.text).filter(Boolean).join('\n'), value: regional.fields[field], source: regional.sources[field]?.method, confidence: regional.sources[field]?.confidence, valid: !unresolved && Boolean(candidate), reason: unresolved ? `A superfície ${region.surfaceId || '(não informada)'} não foi resolvida; nenhum recorte foi processado.` : rejected?.reason } })
  diagnostics?.onCandidates?.(interpreted.candidates)
  progress(100, 'Extração concluída. Revise os dados antes de confirmar.')
  const resolvedCalibrationRegions = regions.length ? regions.length - unresolvedCalibrationRegions.length : undefined
  return { text: allPages.map((item) => item.text).join('\n'), method, confidence, page: Object.values(interpreted.sources)[0]?.page, fields: interpreted.fields, sources: interpreted.sources, candidates: interpreted.candidates, positionedPages: allPages, embeddedImages: embeddedImages.map((item) => item.metadata), embeddedImageSources: embeddedImages, imageQuality, calibrationResults: regions.length ? calibrationResults : undefined, resolvedCalibrationRegions, unresolvedCalibrationRegions: regions.length ? unresolvedCalibrationRegions : undefined }
}
type PublishedRecognitionProfile = { id: string; name: string; version: number; status: string; regions: StructuredRegion[]; isDefault?: boolean; operationalReady?: boolean; compatibility?: { requiredTextPatterns?: string[]; minPageAspectRatio?: number; maxPageAspectRatio?: number } }
export function evaluatePublishedProfileCompatibility(profile: Pick<PublishedRecognitionProfile, 'compatibility'>, result: Pick<ExtractedDocumentData, 'text' | 'positionedPages'>) {
  const patterns = profile.compatibility?.requiredTextPatterns || []
  if (!patterns.length) return { matches: false, reason: 'O perfil publicado não possui critérios de compatibilidade configurados.' }
  if (!patterns.every((pattern) => { try { return new RegExp(pattern, 'i').test(result.text) } catch { return false } })) return { matches: false, reason: 'O texto do documento não atende aos padrões exigidos pelo perfil.' }
  const page = result.positionedPages?.[0]
  if (page && profile.compatibility?.minPageAspectRatio && page.width / page.height < profile.compatibility.minPageAspectRatio) return { matches: false, reason: 'A proporção da página está abaixo do limite do perfil.' }
  if (page && profile.compatibility?.maxPageAspectRatio && page.width / page.height > profile.compatibility.maxPageAspectRatio) return { matches: false, reason: 'A proporção da página está acima do limite do perfil.' }
  return { matches: true, reason: 'Critérios de compatibilidade atendidos.' }
}
export function selectPublishedRecognitionProfile(profiles: PublishedRecognitionProfile[], result: Pick<ExtractedDocumentData, 'text' | 'positionedPages'>) {
  const operational = profiles.filter((profile) => profile.operationalReady !== false && Boolean(profile.regions?.length) && Boolean(profile.compatibility?.requiredTextPatterns?.length))
  const defaultProfile = operational.find((profile) => profile.isDefault)
  for (const profile of [...(defaultProfile ? [defaultProfile] : []), ...operational.filter((item) => item.id !== defaultProfile?.id)]) {
    const compatibility = evaluatePublishedProfileCompatibility(profile, result)
    if (compatibility.matches) return { profile, decision: { mode: 'AUTO' as const, id: profile.id, name: profile.name, version: profile.version, status: profile.status, regions: profile.regions.length, compatible: true, reason: compatibility.reason, criteria: profile.compatibility?.requiredTextPatterns, profilesReceived: profiles.length, defaultProfileId: defaultProfile?.id } }
  }
  const first = profiles[0]
  return first ? { profile: first, decision: { mode: 'AUTO' as const, id: first.id, name: first.name, version: first.version, status: first.status, regions: 0, compatible: false, reason: operational.length ? 'Nenhum perfil operacional publicado é compatível com este documento.' : 'Nenhum perfil publicado possui critérios e regiões suficientes para reconhecimento automático.', criteria: first.compatibility?.requiredTextPatterns, profilesReceived: profiles.length, defaultProfileId: defaultProfile?.id } } : null
}
async function publishedProfileFor(documentCode: DocumentCode, result: ExtractedDocumentData): Promise<{ profile: PublishedRecognitionProfile; decision: RecognitionProfileApplication } | null> {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return null
  try {
    const response = await fetch(`/api/document-recognition-profiles/published?documentType=${encodeURIComponent(documentCode)}`, { credentials: 'include' })
    if (!response.ok) return null
    const body = await response.json() as { profiles?: PublishedRecognitionProfile[] }
    return selectPublishedRecognitionProfile(body.profiles || [], result)
  } catch { return null }
}
export async function extractDocumentData(file: File, progress: Progress = () => undefined, signal?: AbortSignal, documentCode: DocumentCode = 'OTHER', diagnostics?: ExtractionDiagnostics, calibrationRegion?: StructuredRegion, calibrationRegions: StructuredRegion[] = []): Promise<ExtractedDocumentData> {
  const controller = new AbortController(); let timedOut = false; const onAbort = () => controller.abort(); const onTimeout = () => { timedOut = true; controller.abort() }; const timer = setTimeout(onTimeout, OCR_TIMEOUTS.total)
  if (signal?.aborted) controller.abort(); else signal?.addEventListener('abort', onAbort, { once: true })
  try {
    const initial = await extractDocumentDataInternal(file, progress, controller.signal, documentCode, diagnostics, calibrationRegion, calibrationRegions)
    if (calibrationRegion || calibrationRegions.length) { const total = calibrationRegions.length || 1; const unresolved = initial.unresolvedCalibrationRegions || []; return { ...initial, recognitionProfile: { mode: 'CALIBRATION', regions: initial.resolvedCalibrationRegions ?? total, compatible: unresolved.length === 0, reason: unresolved.length ? `${unresolved.length} região(ões) não puderam ser resolvidas; o resultado não é considerado sucesso.` : 'Regiões fornecidas pelo calibrador atual.' } } }
    const selected = await publishedProfileFor(documentCode, initial)
    if (!selected) return { ...initial, recognitionProfile: { mode: 'AUTO', regions: 0, compatible: false, reason: 'Não foi possível consultar perfis publicados; usado o extrator genérico.' } }
    if (!selected.decision.compatible) return { ...initial, recognitionProfile: selected.decision }
    const regional = await extractDocumentDataInternal(file, progress, controller.signal, documentCode, diagnostics, selected.profile.regions.length === 1 ? selected.profile.regions[0] : undefined, selected.profile.regions)
    const merged = mergeRecognitionResults({ ...initial, candidates: initial.candidates || [] }, { ...regional, candidates: regional.candidates || [] })
    return { ...regional, ...merged, recognitionProfile: selected.decision }
  } catch (error) { if (timedOut) throw new Error('A leitura dos documentos excedeu o tempo limite.'); throw error }
  finally { clearTimeout(timer); signal?.removeEventListener('abort', onAbort) }
}
