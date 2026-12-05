export type ExtractionMethod = 'PDF_TEXT' | 'OCR'
export type DocumentCode = 'VEHICLE_REGISTRATION' | 'OWNER_IDENTIFICATION' | 'INSPECTION_REPORT' | 'PROOF_OF_ADDRESS' | 'ATPV_RECEIPT' | 'OTHER'
export type ExtractedDocumentData = { text: string; method: ExtractionMethod; confidence?: number; page?: number; fields: Record<string, string | undefined>; sources: Record<string, { page: number; method: ExtractionMethod; confidence?: number }> }
type Progress = (value: number, message: string) => void
type PageText = { page: number; text: string }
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

async function pdfPages(file: File, progress: Progress, signal?: AbortSignal): Promise<{ pages: PageText[]; document: PDFDocumentProxy }> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString(); const document = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise; const pages: PageText[] = []
  try { for (let index = 1; index <= document.numPages; index += 1) { if (signal?.aborted) throw new DOMException('Processamento cancelado', 'AbortError'); progress(Math.round((index / document.numPages) * 35), `Lendo página ${index} de ${document.numPages}…`); const page = await document.getPage(index); const content = await page.getTextContent(); pages.push({ page: index, text: normalize(content.items.map((item) => 'str' in item ? item.str : '').join(' ')) }); page.cleanup() }; return { pages, document } } catch (error) { await document.destroy(); throw error }
}
async function renderPage(page: PDFPageProxy, signal?: AbortSignal): Promise<Blob> { if (signal?.aborted) throw new DOMException('Processamento cancelado', 'AbortError'); const canvas = document.createElement('canvas'); const viewport = page.getViewport({ scale: 2 }); canvas.width = viewport.width; canvas.height = viewport.height; try { const context = canvas.getContext('2d'); if (!context) throw new Error('Canvas indisponível para OCR.'); await page.render({ canvasContext: context, viewport }).promise; return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Não foi possível renderizar a página.')), 'image/png')) } finally { canvas.width = 0; canvas.height = 0; page.cleanup() } }
async function recognizeImages(images: Array<{ page: number; image: Blob }>, progress: Progress, signal?: AbortSignal) { const { createWorker } = await import('tesseract.js'); const worker = await createWorker('por', 1, { workerPath: '/tesseract/worker.min.js', corePath: '/tesseract/tesseract-core-lstm.js', langPath: '/tesseract', gzip: false, logger: (event) => progress(40 + Math.round(Number(event.progress || 0) * 55), 'Reconhecendo a página digitalizada…') }); const results: Array<{ page: number; text: string; confidence?: number }> = []; try { for (const item of images) { if (signal?.aborted) throw new DOMException('Processamento cancelado', 'AbortError'); const result = await worker.recognize(item.image); results.push({ page: item.page, text: normalize(result.data.text), confidence: result.data.confidence }) } return results } finally { await worker.terminate() } }
export async function extractDocumentData(file: File, progress: Progress = () => undefined, signal?: AbortSignal, documentCode: DocumentCode = 'OTHER'): Promise<ExtractedDocumentData> {
  if (signal?.aborted) throw new DOMException('Processamento cancelado', 'AbortError'); let pageTexts: PageText[] = []; const ocrPages = new Set<number>(); let method: ExtractionMethod = 'OCR'; let confidence: number | undefined; let pdfDocument: PDFDocumentProxy | null = null
  if (file.type === 'application/pdf') { const result = await pdfPages(file, progress, signal); pageTexts = result.pages; pdfDocument = result.document; const initialText = pageTexts.map((item) => item.text).join('\n'); const initialFields = identifyExtractedFields(initialText, documentCode); const missingFields = expectedFields(documentCode).some((key) => !initialFields[key]); const images: Array<{ page: number; image: Blob }> = []; try { if (missingFields) for (const item of pageTexts) { const page = await pdfDocument.getPage(item.page); images.push({ page: item.page, image: await renderPage(page, signal) }) }; const recognized = images.length ? await recognizeImages(images, progress, signal) : []; const recognizedByPage = new Map(recognized.map((item) => [item.page, item])); pageTexts = pageTexts.map((item) => { const ocrPage = recognizedByPage.get(item.page); if (ocrPage) ocrPages.add(item.page); return ocrPage && ocrPage.text.length > item.text.length ? { page: item.page, text: ocrPage.text } : item }); confidence = recognized.find((item) => item.confidence !== undefined)?.confidence; method = images.length ? 'OCR' : 'PDF_TEXT' } finally { await pdfDocument.destroy() } } else { const recognized = await recognizeImages([{ page: 1, image: file }], progress, signal); ocrPages.add(1); pageTexts = recognized.map((item) => ({ page: item.page, text: item.text })); confidence = recognized[0]?.confidence }
  if (signal?.aborted) throw new DOMException('Processamento cancelado', 'AbortError'); const fields: Record<string, string | undefined> = {}; const sources: Record<string, { page: number; method: ExtractionMethod; confidence?: number }> = {}; for (const item of pageTexts) { const pageFields = identifyExtractedFields(item.text, documentCode); for (const [key, value] of Object.entries(pageFields)) if (value && !fields[key]) { fields[key] = value; sources[key] = { page: item.page, method: ocrPages.has(item.page) ? 'OCR' : 'PDF_TEXT', confidence } } }; progress(100, 'Extração concluída. Revise os dados antes de confirmar.'); return { text: pageTexts.map((item) => item.text).join('\n'), method, confidence, page: Object.values(sources)[0]?.page, fields, sources }
}
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist/types/src/display/api'
