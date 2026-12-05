export type ExtractionMethod = 'PDF_TEXT' | 'OCR'
export type DocumentCode = 'VEHICLE_REGISTRATION' | 'OWNER_IDENTIFICATION' | 'INSPECTION_REPORT' | 'PROOF_OF_ADDRESS' | 'ATPV_RECEIPT' | 'OTHER'
export type ExtractedDocumentData = { text: string; method: ExtractionMethod; confidence?: number; page?: number; fields: Record<string, string | undefined>; sources: Record<string, { page: number; method: ExtractionMethod; confidence?: number }> }
type Progress = (value: number, message: string) => void
type PageText = { page: number; text: string }
export type ExtractionDiagnostics = {
  onPdfPage?: (page: number, text: string) => void
  onOcrImage?: (page: number, image: Blob) => void
  onOcrResult?: (page: number, text: string, confidence: number | undefined, elapsedMs: number) => void
  onError?: (stage: 'PDF.js' | 'Tesseract', message: string) => void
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
function digits(value: string) { return value.replace(/\D/g, '') }
function validCpf(value: string) { const raw = digits(value); if (raw.length !== 11 || /^([0-9])\1+$/.test(raw)) return false; const check = (length: number) => { let sum = 0; for (let index = 0; index < length; index += 1) sum += Number(raw[index]) * (length + 1 - index); const result = (sum * 10) % 11; return result === 10 ? 0 : result }; return check(9) === Number(raw[9]) && check(10) === Number(raw[10]) }
function firstMatch(text: string, pattern: RegExp) { const match = text.match(pattern); return match?.[1] ? normalize(match[1]) : undefined }
function fieldPatterns(documentCode: DocumentCode): Record<string, RegExp> {
  if (documentCode === 'VEHICLE_REGISTRATION') return {
    placa: /(?:PLACA|PLATE)\s*[:-]?\s*([A-Z]{3}\s*\d[A-Z0-9]\s*\d{2})/i,
    renavam: /RENAVAM\s*[:-]?\s*(\d{9,11})/i,
    chassi: /(?:CHASSI|VIN)\s*[:-]?\s*([A-HJ-NPR-Z0-9]{17})/i,
    marca_modelo: /(?:MARCA\s*(?:\/|E)?\s*MODELO|MARCA\/MODELO|FABRICANTE\s*\/\s*MODELO)\s*[:-]?\s*([^\n]{3,100}?)(?=\s+(?:ANO|PLACA|RENAVAM|CHASSI|VIN)\b|$)/i,
    ano_fabricacao: /(?:ANO\s*(?:DE\s*)?FABRICA[CÇ][AÃ]O|ANO\s*FAB\.?|FABRICA[CÇ][AÃ]O)\s*[:-]?\s*((?:19|20)\d{2})/i,
    ano_modelo: /(?:ANO\s*(?:DO\s*)?MODELO|MODELO)\s*[:-]?\s*((?:19|20)\d{2})/i,
    numeroMotor: /(?:N[ÚU]MERO\s+DO\s+MOTOR|MOTOR\s+INSTALADO)\s*[:-]?\s*([A-Z0-9.-]{5,30})/i
  }
  if (documentCode === 'OWNER_IDENTIFICATION') return {
    nome: /(?:NOME|PROPRIET[ÁA]RIO|CONDUTOR)\s*[:-]?\s*([A-ZÀ-Ú][A-ZÀ-Ú ]{4,100}?)(?=\s+(?:CPF|RG|IDENTIDADE)\b|$)/i,
    cpf: /CPF\s*[:-]?\s*(\d{3}[. ]?\d{3}[. ]?\d{3}[- ]?\d{2})/i,
    rg: /(?:RG|IDENTIDADE|DOC\.?\s*IDENTIDADE)\s*[:-]?\s*([A-Z0-9.-]{5,18})/i,
    orgaoExpedidor: /(?:[ÓO]RG\.?\s*EMISSOR|[ÓO]RG[ÃA]O\s*EXPEDIDOR|EMISSOR)\s*[:-]?\s*([A-Z0-9./ -]{2,30}?)(?=\s+(?:UF|CPF|RG)\b|$)/i,
    ufExpedicao: /(?:UF\s*(?:DE\s*)?(?:EXPEDI[CÇ][AÃ]O|EMISSOR)|UF)\s*[:-]?\s*([A-Z]{2})\b/i
  }
  if (documentCode === 'INSPECTION_REPORT') return { numeroMotor: /(?:N[ÚU]MERO\s+DO\s+MOTOR|MOTOR\s+INSTALADO)\s*[:-]?\s*([A-Z0-9.-]{5,30})/i }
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
export function identifyExtractedFields(text: string, documentCode: DocumentCode = 'OTHER') { const fields: Record<string, string | undefined> = {}; for (const [key, pattern] of Object.entries(fieldPatterns(documentCode))) { const value = firstMatch(text, pattern); if (!value) continue; if (key === 'cpf' && !validCpf(value)) continue; if (key === 'renavam' && !/^\d{9,11}$/.test(digits(value))) continue; if (key === 'chassi' && !/^[A-HJ-NPR-Z0-9]{17}$/i.test(value.replace(/\s/g, ''))) continue; if (key === 'placa' && !/^[A-Z]{3}\d[A-Z0-9]\d{2}$/i.test(value.replace(/\s/g, ''))) continue; fields[key] = value } return fields }

const expectedFields = (documentCode: DocumentCode) => documentCode === 'VEHICLE_REGISTRATION'
  ? ['placa', 'renavam', 'chassi', 'marca_modelo', 'ano_fabricacao', 'ano_modelo']
  : documentCode === 'OWNER_IDENTIFICATION' ? ['nome', 'cpf', 'rg'] : []

async function pdfPages(file: File, progress: Progress, signal?: AbortSignal, diagnostics?: ExtractionDiagnostics): Promise<{ pages: PageText[]; document: PDFDocumentProxy }> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString(); const document = await withTimeout(pdfjs.getDocument({ data: await file.arrayBuffer() }).promise, OCR_TIMEOUTS.page, signal, () => undefined); const pages: PageText[] = []
  try { for (let index = 1; index <= document.numPages; index += 1) { if (signal?.aborted) throw abortError(); progress(Math.round((index / document.numPages) * 35), `Lendo página ${index} de ${document.numPages}…`); const page = await withTimeout(document.getPage(index), OCR_TIMEOUTS.page, signal, () => undefined); try { const content = await withTimeout(page.getTextContent(), OCR_TIMEOUTS.page, signal, () => undefined); const text = normalize(content.items.map((item) => 'str' in item ? item.str : '').join(' ')); pages.push({ page: index, text }); diagnostics?.onPdfPage?.(index, text) } finally { page.cleanup() } }; return { pages, document } } catch (error) { await document.destroy(); throw error }
}
async function renderPage(page: PDFPageProxy, signal?: AbortSignal): Promise<Blob> { if (signal?.aborted) throw abortError(); const canvas = document.createElement('canvas'); const viewport = page.getViewport({ scale: 2 }); canvas.width = viewport.width; canvas.height = viewport.height; try { const context = canvas.getContext('2d'); if (!context) throw new Error('Canvas indisponível para OCR.'); await withTimeout(page.render({ canvasContext: context, viewport }).promise, OCR_TIMEOUTS.page, signal, () => undefined); return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Não foi possível renderizar a página.')), 'image/png')) } finally { canvas.width = 0; canvas.height = 0; page.cleanup() } }
async function recognizeImages(images: Array<{ page: number; image: Blob }>, progress: Progress, signal?: AbortSignal, diagnostics?: ExtractionDiagnostics) {
  const { createWorker } = await import('tesseract.js'); const urls = getOcrAssetUrls(); let worker: TesseractWorker | undefined; let timedOut = false
  const workerPromise = createWorker('por', 1, { ...urls, workerBlobURL: false, gzip: false, logger: (event) => { const reported = Number(event.progress); const value = Number.isFinite(reported) ? 40 + Math.round(reported * 55) : 40; progress(value, event.status === 'loading tesseract core' ? 'Preparando reconhecimento de texto…' : 'Reconhecendo a página digitalizada…') }, errorHandler: (error) => console.warn('[ocr] worker failure', String(error).slice(0, 160)) }).then((created) => { worker = created; if (timedOut) void created.terminate(); return created }).catch((error) => { if (timedOut) return Promise.reject(error); throw error })
  workerPromise.catch(() => undefined)
  try { worker = await withTimeout(workerPromise, OCR_TIMEOUTS.initialization, signal, () => { timedOut = true; if (worker) void worker.terminate() }) } catch (error) { const message = error instanceof Error && error.message === 'OCR_TIMEOUT' ? 'A inicialização do OCR excedeu o tempo limite.' : 'Falha na inicialização do OCR local.'; diagnostics?.onError?.('Tesseract', message); if (error instanceof Error && error.message === 'OCR_TIMEOUT') throw new Error(message); throw error }
  const results: Array<{ page: number; text: string; confidence?: number }> = []; let failed = false
  try { for (const item of images) { if (signal?.aborted) throw abortError(); try { diagnostics?.onOcrImage?.(item.page, item.image); const startedAt = performance.now(); const result = await withTimeout(worker.recognize(item.image), OCR_TIMEOUTS.page, signal, () => { void worker?.terminate() }); const text = normalize(result.data.text); results.push({ page: item.page, text, confidence: result.data.confidence }); diagnostics?.onOcrResult?.(item.page, text, result.data.confidence, Math.round(performance.now() - startedAt)) } catch (error) { if (isAbortError(error)) throw error; diagnostics?.onError?.('Tesseract', 'Falha no reconhecimento de uma página.'); failed = true; break } } return { results, failed } } finally { await worker.terminate() }
}
async function extractDocumentDataInternal(file: File, progress: Progress = () => undefined, signal?: AbortSignal, documentCode: DocumentCode = 'OTHER', diagnostics?: ExtractionDiagnostics): Promise<ExtractedDocumentData> {
  if (signal?.aborted) throw new DOMException('Processamento cancelado', 'AbortError'); let pageTexts: PageText[] = []; const ocrPages = new Set<number>(); let method: ExtractionMethod = 'OCR'; let confidence: number | undefined; let pdfDocument: PDFDocumentProxy | null = null
  if (file.type === 'application/pdf') { const result = await pdfPages(file, progress, signal, diagnostics); pageTexts = result.pages; pdfDocument = result.document; const initialText = pageTexts.map((item) => item.text).join('\n'); const initialFields = identifyExtractedFields(initialText, documentCode); const missingFields = expectedFields(documentCode).some((key) => !initialFields[key]); const images: Array<{ page: number; image: Blob }> = []; try { if (missingFields) for (const item of pageTexts) { if (signal?.aborted) throw abortError(); try { const page = await pdfDocument.getPage(item.page); images.push({ page: item.page, image: await renderPage(page, signal) }) } catch (error) { if (isAbortError(error)) throw error } }; const recognized = images.length ? await recognizeImages(images, progress, signal, diagnostics) : { results: [], failed: false }; const recognizedByPage = new Map(recognized.results.map((item) => [item.page, item])); pageTexts = pageTexts.map((item) => { const ocrPage = recognizedByPage.get(item.page); if (ocrPage) ocrPages.add(item.page); return ocrPage && ocrPage.text.length > item.text.length ? { page: item.page, text: ocrPage.text } : item }); confidence = recognized.results.find((item) => item.confidence !== undefined)?.confidence; method = images.length ? 'OCR' : 'PDF_TEXT'; if (recognized.failed) progress(40, 'Parte da leitura falhou. Confira os dados e complete manualmente.') } finally { await pdfDocument.destroy() } } else { const recognized = await recognizeImages([{ page: 1, image: file }], progress, signal, diagnostics); ocrPages.add(1); pageTexts = recognized.results.map((item) => ({ page: item.page, text: item.text })); confidence = recognized.results[0]?.confidence; if (recognized.failed) progress(40, 'A leitura falhou. Confira os dados e complete manualmente.') }
  if (signal?.aborted) throw new DOMException('Processamento cancelado', 'AbortError'); const fields: Record<string, string | undefined> = {}; const sources: Record<string, { page: number; method: ExtractionMethod; confidence?: number }> = {}; for (const item of pageTexts) { const pageFields = identifyExtractedFields(item.text, documentCode); for (const [key, value] of Object.entries(pageFields)) if (value && !fields[key]) { fields[key] = value; sources[key] = { page: item.page, method: ocrPages.has(item.page) ? 'OCR' : 'PDF_TEXT', confidence } } }; progress(100, 'Extração concluída. Revise os dados antes de confirmar.'); return { text: pageTexts.map((item) => item.text).join('\n'), method, confidence, page: Object.values(sources)[0]?.page, fields, sources }
}

export async function extractDocumentData(file: File, progress: Progress = () => undefined, signal?: AbortSignal, documentCode: DocumentCode = 'OTHER', diagnostics?: ExtractionDiagnostics): Promise<ExtractedDocumentData> {
  const controller = new AbortController(); let timedOut = false; const onAbort = () => controller.abort(); const onTimeout = () => { timedOut = true; controller.abort() }; const timer = setTimeout(onTimeout, OCR_TIMEOUTS.total)
  if (signal?.aborted) controller.abort(); else signal?.addEventListener('abort', onAbort, { once: true })
  try { return await extractDocumentDataInternal(file, progress, controller.signal, documentCode, diagnostics) } catch (error) { if (timedOut) throw new Error('A leitura dos documentos excedeu o tempo limite.'); throw error }
  finally { clearTimeout(timer); signal?.removeEventListener('abort', onAbort) }
}
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist/types/src/display/api'
