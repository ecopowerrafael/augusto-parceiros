import { createHash } from 'node:crypto'
import { normalizePdfFieldGeometry, PDF_FORM_COORDINATE_SYSTEM } from '../shared/pdf-form-layout.js'

const stableValue = (value) => {
  if (Array.isArray(value)) return value.map(stableValue)
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableValue(value[key])]))
  return value
}

const sha256 = (value) => createHash('sha256').update(value).digest('hex')

const diagnosticField = (field) => {
  const geometry = normalizePdfFieldGeometry(field)
  return {
    key: String(field.key || ''),
    page: Math.max(0, Number(field.page) || 0),
    x: geometry.x,
    y: geometry.y,
    width: geometry.width,
    height: geometry.height,
    fontSize: Number(field.fontSize) || 10,
    minFontSize: Number(field.minFontSize) || 6,
    align: field.align || 'left',
    ...(geometry.baseline === undefined ? {} : { baseline: geometry.baseline }),
    ...(geometry.verticalOffset === undefined ? {} : { verticalOffset: geometry.verticalOffset }),
    ...(field.transform ? { transform: field.transform } : {})
  }
}

export function buildDocumentTemplateDiagnostic({ row, template, baseBytes } = {}) {
  const fields = Array.isArray(template?.pdfFields) ? template.pdfFields.map(diagnosticField) : []
  const coordinateSystem = template?.coordinateSystem || PDF_FORM_COORDINATE_SYSTEM
  const configuration = stableValue({
    format: template?.format || 'TEXT',
    coordinateSystem,
    variables: Array.isArray(template?.variables) ? template.variables : [],
    fields
  })
  const sourceHash = template?.pdfSource?.sha256 || (baseBytes ? sha256(baseBytes) : null)
  return {
    templateId: template?.id || row?.id || null,
    code: template?.code || row?.code || null,
    publishedVersion: Number(template?.version ?? row?.version_no ?? 0),
    status: template?.status || row?.status || null,
    coordinateSystem,
    configHash: sha256(JSON.stringify(configuration)),
    basePdfHash: sourceHash,
    fields
  }
}
