export type ExtractionMethod = 'PDF_TEXT' | 'OCR'
export type ExtractedDocumentData = {
  text: string
  method: ExtractionMethod
  confidence?: number
  page?: number
  fields: { placa?: string; renavam?: string; chassi?: string; cpf?: string; nome?: string; rg?: string; numeroMotor?: string }
}

type Progress = (value: number, message: string) => void

function normalize(value: string) { return value.replace(/\s+/g, ' ').trim() }
function firstMatch(text: string, pattern: RegExp) { const match = text.match(pattern); return match?.[1] ? normalize(match[1]) : undefined }
export function identifyExtractedFields(text: string) {
  const compact = text.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return {
    placa: firstMatch(text, /(?:PLACA|PLATE)\s*[:-]?\s*([A-Z]{3}\s*\d[A-Z0-9]\s*\d{2})/i) || (compact.match(/[A-Z]{3}\d[A-Z0-9]\d{2}/)?.[0]),
  renavam: firstMatch(text, /RENAVAM\s*[:-]?\s*(\d{9,11})/i),
    chassi: firstMatch(text, /(?:CHASSI|VIN)\s*[:-]?\s*([A-HJ-NPR-Z0-9]{17})/i),
    cpf: firstMatch(text, /CPF\s*[:-]?\s*(\d{3}[. ]?\d{3}[. ]?\d{3}[- ]?\d{2})/i),
    rg: firstMatch(text, /(?:RG|IDENTIDADE)\s*[:-]?\s*([A-Z0-9.-]{5,18})/i),
    numeroMotor: firstMatch(text, /(?:N[ÚU]MERO\s+DO\s+MOTOR|MOTOR)\s*[:-]?\s*([A-Z0-9.-]{5,30})/i),
    nome: firstMatch(text, /(?:NOME|PROPRIET[ÁA]RIO|CONDUTOR)\s*[:-]?\s*([A-ZÀ-Ú][A-ZÀ-Ú ]{4,100}?)(?=\s+(?:CPF|RG|MOTOR)\b|$)/i),
  }
}

async function pdfText(file: File, progress: Progress, signal?: AbortSignal) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString()
  const document = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const pages: string[] = []
  for (let index = 1; index <= document.numPages; index += 1) {
    if (signal?.aborted) throw new DOMException('Processamento cancelado', 'AbortError')
    progress(Math.round((index / document.numPages) * 45), `Lendo página ${index} de ${document.numPages}…`)
    const page = await document.getPage(index); const content = await page.getTextContent(); pages.push(content.items.map((item) => 'str' in item ? item.str : '').join(' '))
  }
  return { text: normalize(pages.join('\n')), pages: document.numPages }
}

async function ocr(file: File, progress: Progress, signal?: AbortSignal) {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('por', 1, { logger: (event) => progress(50 + Math.round(Number(event.progress || 0) * 45), 'Reconhecendo o documento…') })
  try {
    if (signal?.aborted) throw new DOMException('Processamento cancelado', 'AbortError')
    const result = await worker.recognize(file)
    return { text: normalize(result.data.text), confidence: result.data.confidence }
  } finally { await worker.terminate() }
}

export async function extractDocumentData(file: File, progress: Progress = () => undefined, signal?: AbortSignal): Promise<ExtractedDocumentData> {
  if (signal?.aborted) throw new DOMException('Processamento cancelado', 'AbortError')
  let text = ''; let method: ExtractionMethod = 'OCR'; let confidence: number | undefined
  if (file.type === 'application/pdf') {
    const direct = await pdfText(file, progress, signal)
    text = direct.text
    if (text.length >= 20) method = 'PDF_TEXT'
  }
  if (!text) { const scanned = await ocr(file, progress, signal); text = scanned.text; confidence = scanned.confidence }
  progress(100, 'Extração concluída. Revise os dados antes de confirmar.')
  return { text, method, confidence, page: 1, fields: identifyExtractedFields(text) }
}
