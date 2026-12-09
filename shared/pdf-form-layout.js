export const PDF_FORM_DEFAULT_PAGE_WIDTH = 595.28
export const PDF_FORM_DEFAULT_PAGE_HEIGHT = 841.89
export const PDF_FORM_COORDINATE_SYSTEM = 'NORMALIZED_TOP_LEFT'

export const clampUnit = (value) => Math.min(1, Math.max(0, Number.isFinite(Number(value)) ? Number(value) : 0))
export const clampFieldSize = (value) => Math.min(1, Math.max(0.005, Number.isFinite(Number(value)) ? Number(value) : 0.005))

export function normalizePdfFieldGeometry(field = {}) {
  const width = clampFieldSize(field.width)
  const height = clampFieldSize(field.height)
  const normalized = {
    ...field,
    x: Math.min(clampUnit(field.x), 1 - width),
    y: Math.min(clampUnit(field.y), 1 - height),
    width,
    height
  }
  if (field.baseline !== undefined && field.baseline !== null && Number.isFinite(Number(field.baseline))) normalized.baseline = clampUnit(field.baseline)
  if (field.verticalOffset !== undefined && field.verticalOffset !== null && Number.isFinite(Number(field.verticalOffset))) normalized.verticalOffset = Number(field.verticalOffset)
  return normalized
}

export function normalizePdfFormConfig(config = {}) {
  const fields = Array.isArray(config.fields) ? config.fields.map((field) => normalizePdfFieldGeometry(field)) : []
  return {
    ...config,
    format: config.format || 'PDF_FORM',
    coordinateSystem: config.coordinateSystem || PDF_FORM_COORDINATE_SYSTEM,
    fields
  }
}

export function movePdfField(field, deltaX, deltaY) {
  const next = normalizePdfFieldGeometry({ ...field, x: Number(field.x) + Number(deltaX || 0), y: Number(field.y) + Number(deltaY || 0) })
  if (field.baseline !== undefined && field.baseline !== null) next.baseline = clampUnit(Number(field.baseline) + Number(deltaY || 0))
  return next
}

export function resizePdfField(field, deltaWidth, deltaHeight) {
  const width = Math.min(1 - clampUnit(field.x), clampFieldSize(Number(field.width) + Number(deltaWidth || 0)))
  const height = Math.min(1 - clampUnit(field.y), clampFieldSize(Number(field.height) + Number(deltaHeight || 0)))
  return normalizePdfFieldGeometry({ ...field, width, height })
}
