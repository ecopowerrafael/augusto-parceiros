const COLOR_CODES = new Set(['COLOR_CHANGE', 'WRAPPING'])
const WHEELS_CODE = 'WHEELS_TIRES'

const text = (value) => String(value ?? '').trim()
const upper = (value) => text(value).toUpperCase()

export const COLOR_MODIFICATION_CODES = COLOR_CODES
export const WHEELS_MODIFICATION_CODE = WHEELS_CODE

export function validateModificationSpecificDetails(entry, entryIndex) {
  const code = upper(entry?.code)
  const details = entry?.details && typeof entry.details === 'object' ? entry.details : {}
  const errors = []
  const field = (key) => ({ field: 'modifications.additional', detailField: key, entryIndex })
  const required = (key, message) => { if (!text(details[key])) errors.push({ ...field(key), code: 'MODIFICATION_DETAIL_REQUIRED', message }) }
  if (COLOR_CODES.has(code)) {
    if (!['PAINTING', 'WRAPPING'].includes(upper(details.change_type))) errors.push({ ...field('change_type'), code: 'COLOR_CHANGE_TYPE_REQUIRED', message: 'Informe se a alteração será feita por pintura ou envelopamento.' })
    required('new_color', 'Informe a nova cor do veículo.')
    if (!['YES', 'NO', 'UNKNOWN'].includes(upper(details.coverage))) errors.push({ ...field('coverage'), code: 'COLOR_COVERAGE_REQUIRED', message: 'Informe se a alteração ultrapassa 50% da superfície.' })
    if (!['YES', 'NO'].includes(upper(details.already_done))) errors.push({ ...field('already_done'), code: 'COLOR_ALREADY_DONE_REQUIRED', message: 'Informe se a alteração já foi realizada.' })
  }
  if (code === WHEELS_CODE) {
    if (!['YES', 'NO', 'UNKNOWN'].includes(upper(details.compliance))) errors.push({ ...field('compliance'), code: 'WHEELS_COMPLIANCE_REQUIRED', message: 'Informe se a instalação das rodas e pneus respeita as regras do Detran.' })
    if (upper(details.compliance) === 'UNKNOWN') {
      if (!['YES', 'NO', 'UNKNOWN'].includes(upper(details.fender_check))) errors.push({ ...field('fender_check'), code: 'WHEELS_FENDER_CHECK_REQUIRED', message: 'Informe se os pneus estão dentro dos limites dos para-lamas.' })
      if (!['CONTACT_PRESENT', 'NO_CONTACT', 'UNKNOWN'].includes(upper(details.contact_check))) errors.push({ ...field('contact_check'), code: 'WHEELS_CONTACT_CHECK_REQUIRED', message: 'Informe se os pneus encostam em outros componentes.' })
      if (!['YES', 'NO', 'UNKNOWN'].includes(upper(details.diameter_check))) errors.push({ ...field('diameter_check'), code: 'WHEELS_DIAMETER_CHECK_REQUIRED', message: 'Informe se o diâmetro externo respeita a tolerância aplicável.' })
    }
  }
  return errors
}

export function effectiveModificationCompliance(entry) {
  const code = upper(entry?.code)
  const details = entry?.details && typeof entry.details === 'object' ? entry.details : {}
  if (code === WHEELS_CODE && upper(details.compliance) === 'UNKNOWN' && upper(details.fender_check) === 'YES' && upper(details.contact_check) === 'NO_CONTACT' && upper(details.diameter_check) === 'YES') return 'YES'
  return upper(entry?.compliance)
}

export function requiresModificationManualReview(entry) {
  const code = upper(entry?.code)
  const details = entry?.details && typeof entry.details === 'object' ? entry.details : {}
  if (COLOR_CODES.has(code) && upper(details.coverage) === 'UNKNOWN') return true
  if (code === WHEELS_CODE) {
    if (upper(details.compliance) === 'NO') return true
    if (upper(details.compliance) === 'UNKNOWN') return !(effectiveModificationCompliance(entry) === 'YES')
  }
  return ['NO', 'UNKNOWN'].includes(effectiveModificationCompliance(entry))
}

export function isChargeableModification(entry) {
  const code = upper(entry?.code)
  const details = entry?.details && typeof entry.details === 'object' ? entry.details : {}
  return !(COLOR_CODES.has(code) && upper(details.coverage) === 'NO')
}

export function chargeableAdditionalEntries(entries) {
  const seenColor = { value: false }
  return (Array.isArray(entries) ? entries : []).filter((entry) => {
    const code = upper(entry?.code)
    if (!isChargeableModification(entry)) return false
    if (COLOR_CODES.has(code)) {
      if (seenColor.value) return false
      seenColor.value = true
    }
    return Boolean(code)
  })
}
