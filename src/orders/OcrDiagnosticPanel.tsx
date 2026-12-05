import { useEffect, useRef, useState } from 'react'
import { extractDocumentData, identifyExtractedFields, type DocumentCode, type ExtractionDiagnostics, type ExtractedDocumentData } from './document-extraction'

type PageTrace = { page: number; text: string }
type OcrTrace = { page: number; text: string; confidence?: number; elapsedMs: number; imageUrl?: string }
type DiagnosticResult = { file: { type: string; size: number; name: string; pages: number }; pdf: { pages: PageTrace[]; text: string; fields: Record<string, string | undefined> }; ocr: { pages: OcrTrace[]; text: string; fields: Record<string, string | undefined> }; final: ExtractedDocumentData; missing: string[]; rejected: Array<{ field: string; reason: string }> }

const documentCodes: Array<{ value: DocumentCode; label: string }> = [
  { value: 'VEHICLE_REGISTRATION', label: 'CRLV / documento do veículo' },
  { value: 'OWNER_IDENTIFICATION', label: 'CNH / identificação do proprietário' },
  { value: 'OTHER', label: 'Outro documento' },
]
const expectedByCode: Partial<Record<DocumentCode, string[]>> = {
  VEHICLE_REGISTRATION: ['placa', 'renavam', 'chassi', 'marca_modelo', 'ano_fabricacao', 'ano_modelo'],
  OWNER_IDENTIFICATION: ['nome', 'cpf', 'rg', 'orgaoExpedidor', 'ufExpedicao'],
  OTHER: [],
}
const fieldLabels: Record<string, string> = { placa: 'Placa', renavam: 'RENAVAM', chassi: 'Chassi', marca_modelo: 'Marca e modelo', ano_fabricacao: 'Ano de fabricação', ano_modelo: 'Ano do modelo', nome: 'Nome completo', cpf: 'CPF', rg: 'RG ou identidade', orgaoExpedidor: 'Órgão emissor', ufExpedicao: 'UF de expedição', numeroMotor: 'Número do motor' }
const fieldHints: Record<string, RegExp> = { placa: /placa/i, renavam: /renavam/i, chassi: /chassi/i, marca_modelo: /marca\s*\/?\s*modelo/i, ano_fabricacao: /ano\s+fabrica/i, ano_modelo: /ano\s+modelo/i, nome: /nome/i, cpf: /cpf/i, rg: /(?:rg|identidade|documento\s+de\s+identidade)/i, orgaoExpedidor: /(?:órg|org)\.?(?:ão)?\s*emissor/i, ufExpedicao: /uf\s+(?:de\s+)?expedi/i, numeroMotor: /motor/i }

const textOf = (pages: Array<{ text: string }>) => pages.map((page) => page.text).filter(Boolean).join('\n')
const sizeLabel = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`
const unique = (values: string[]) => [...new Set(values)]

export function OcrDiagnosticPanel() {
  const [code, setCode] = useState<DocumentCode>('VEHICLE_REGISTRATION')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [result, setResult] = useState<DiagnosticResult | null>(null)
  const imageUrls = useRef<string[]>([])

  useEffect(() => () => { imageUrls.current.forEach((url) => URL.revokeObjectURL(url)) }, [])
  const reset = () => { imageUrls.current.forEach((url) => URL.revokeObjectURL(url)); imageUrls.current = []; setResult(null); setMessage('') }
  const run = async () => {
    if (!file || busy) return
    reset(); setBusy(true); setMessage('Processando documento localmente…')
    const pdfPages: PageTrace[] = []; const ocrPages: OcrTrace[] = []
    const diagnostics: ExtractionDiagnostics = {
      onPdfPage: (page, text) => pdfPages.push({ page, text }),
      onOcrImage: (page, image) => { const imageUrl = URL.createObjectURL(image); imageUrls.current.push(imageUrl); const existing = ocrPages.find((item) => item.page === page); if (existing) existing.imageUrl = imageUrl; else ocrPages.push({ page, text: '', elapsedMs: 0, imageUrl }) },
      onOcrResult: (page, text, confidence, elapsedMs) => { const existing = ocrPages.find((item) => item.page === page); if (existing) Object.assign(existing, { text, confidence, elapsedMs }); else ocrPages.push({ page, text, confidence, elapsedMs }) },
    }
    try {
      const extracted = await extractDocumentData(file, (_progress, state) => setMessage(state), undefined, code, diagnostics)
      const pdfText = textOf(pdfPages); const ocrText = textOf(ocrPages); const pdfFields = identifyExtractedFields(pdfText, code); const ocrFields = identifyExtractedFields(ocrText, code); const combinedText = `${pdfText}\n${ocrText}`
      const expected = expectedByCode[code] || []; const missing = expected.filter((field) => !extracted.fields[field]); const rejected = expected.filter((field) => !extracted.fields[field] && fieldHints[field]?.test(combinedText)).map((field) => ({ field, reason: 'O rótulo apareceu no texto, mas o valor não passou pela validação do extrator.' }))
      setResult({ file: { type: file.type || 'não informado', size: file.size, name: file.name, pages: Math.max(pdfPages.length, ocrPages.length, 1) }, pdf: { pages: pdfPages, text: pdfText, fields: pdfFields }, ocr: { pages: ocrPages, text: ocrText, fields: ocrFields }, final: extracted, missing, rejected }); setMessage('Diagnóstico concluído. Os dados abaixo permanecem apenas nesta tela.')
    } catch (error) { setMessage(error instanceof Error ? `Falha no diagnóstico local: ${error.message}` : 'Falha no diagnóstico local.') } finally { setBusy(false) }
  }
  const fieldList = (fields: Record<string, string | undefined>) => Object.entries(fields).filter(([, value]) => Boolean(value)).map(([key, value]) => <li key={key}><strong>{fieldLabels[key] || key}:</strong> {value}</li>)
  return <section className="document-extraction-panel ocr-diagnostic-panel"><h3>Diagnóstico local da extração</h3><p className="auth-muted">Ferramenta restrita ao administrador. O documento é processado no navegador pelo mesmo extrator da jornada do cliente e não é enviado nem gravado pelo diagnóstico.</p><div className="builder-inline"><label className="auth-field"><span>Tipo documental</span><select value={code} onChange={(event) => { setCode(event.target.value as DocumentCode); reset() }}>{documentCodes.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label><label className="auth-field"><span>Documento para análise</span><input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(event) => { setFile(event.target.files?.[0] || null); reset() }} /></label><button className="auth-button auth-button-small" type="button" disabled={!file || busy} onClick={() => void run()}>{busy ? 'Processando…' : 'Executar diagnóstico local'}</button></div>{file && <p className="auth-muted">Arquivo selecionado: {file.name} · {file.type || 'MIME não informado'} · {sizeLabel(file.size)}</p>}{message && <p className="auth-muted" role="status">{message}</p>}{result && <div className="ocr-diagnostic-result"><section><h4>Informações do arquivo</h4><dl><div><dt>Tipo MIME</dt><dd>{result.file.type}</dd></div><div><dt>Tamanho</dt><dd>{sizeLabel(result.file.size)}</dd></div><div><dt>Código documental</dt><dd>{code}</dd></div><div><dt>Páginas processadas</dt><dd>{result.file.pages}</dd></div></dl></section><section><h4>Resultado do PDF.js</h4><p>{result.pdf.text.length} caracteres em {result.pdf.pages.length} página(s).</p><p>Campos identificados:</p><ul>{fieldList(result.pdf.fields)}</ul><pre>{result.pdf.text || 'Nenhum texto digital foi extraído.'}</pre></section><section><h4>Resultado do Tesseract</h4><p>{result.ocr.text.length} caracteres em {result.ocr.pages.length} página(s).</p><p>Campos identificados:</p><ul>{fieldList(result.ocr.fields)}</ul>{result.ocr.pages.map((page) => <article key={page.page}><p>Página {page.page} · confiança {page.confidence === undefined ? 'não informada' : `${Math.round(page.confidence)}%`} · {page.elapsedMs} ms</p>{page.imageUrl && <img src={page.imageUrl} alt={`Imagem da página ${page.page} enviada ao Tesseract`} />}</article>)}<pre>{result.ocr.text || 'O Tesseract não retornou texto.'}</pre></section><section><h4>Resultado final</h4><p>Campos aproveitados e origem:</p><ul>{Object.entries(result.final.fields).map(([key, value]) => <li key={key}><strong>{fieldLabels[key] || key}:</strong> {value} · {result.final.sources[key]?.method === 'OCR' ? 'Tesseract' : 'PDF.js'} · página {result.final.sources[key]?.page || '—'}</li>)}</ul><p>Campos ausentes:</p><p>{result.missing.length ? unique(result.missing.map((field) => fieldLabels[field] || field)).join(', ') : 'Nenhum campo esperado ausente.'}</p><p>Campos rejeitados:</p><ul>{result.rejected.length ? result.rejected.map((item) => <li key={item.field}><strong>{fieldLabels[item.field] || item.field}:</strong> {item.reason}</li>) : <li>Nenhum campo rejeitado identificado.</li>}</ul></section></div>}</section>
}
