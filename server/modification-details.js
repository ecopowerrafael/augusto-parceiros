const COLOR_CODES = new Set(['COLOR_CHANGE', 'WRAPPING'])
const WHEELS_CODE = 'WHEELS_TIRES'
const GNV_CODES = new Set(['GNV_INSTALLATION', 'GNV_REMOVAL'])
const FUEL_CODE = 'FUEL_CHANGE'
const ARMOR_CODES = new Set(['SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL'])

const text = (value) => String(value ?? '').trim()
const upper = (value) => text(value).toUpperCase()

export const COLOR_MODIFICATION_CODES = COLOR_CODES
export const WHEELS_MODIFICATION_CODE = WHEELS_CODE
export const SPECIALIZED_MODIFICATION_CODES = new Set([...COLOR_CODES, WHEELS_CODE, ...GNV_CODES, FUEL_CODE, ...ARMOR_CODES])

const options = {
  yesNoUnknown: ['YES', 'NO', 'UNKNOWN'],
  invoice: ['YES', 'NO', 'NOT_PERFORMED'],
  partsInvoice: ['YES', 'NO', 'NOT_PURCHASED'],
}

const detailText = (details, key) => text(details?.[key])

export function buildModificationDescription(code, details = {}, fallback = '') {
  const normalizedCode = upper(code)
  const parts = []
  if (COLOR_CODES.has(normalizedCode)) {
    if (upper(details.change_type) === 'PAINTING') parts.push('Pintura')
    if (upper(details.change_type) === 'WRAPPING') parts.push('Envelopamento')
    if (detailText(details, 'new_color')) parts.push(detailText(details, 'new_color'))
  }
  if (GNV_CODES.has(normalizedCode)) parts.push(normalizedCode === 'GNV_INSTALLATION' ? 'Instalação de GNV' : 'Retirada de GNV')
  if (normalizedCode === FUEL_CODE) {
    if (detailText(details, 'current_fuel') || detailText(details, 'new_fuel')) parts.push(`${detailText(details, 'current_fuel')} para ${detailText(details, 'new_fuel')}`.trim())
  }
  if (ARMOR_CODES.has(normalizedCode)) parts.push(normalizedCode === 'SECURITY_ARMOR_INSTALLATION' ? 'Instalação de blindagem' : 'Retirada de blindagem')
  if (detailText(details, 'complementary_description')) parts.push(detailText(details, 'complementary_description'))
  return parts.filter(Boolean).join(' — ') || text(fallback)
}

function requireOne(details, key, allowed, message, code, entryIndex, errors) {
  if (!allowed.includes(upper(details?.[key]))) errors.push({ field: 'modifications.additional', detailField: key, entryIndex, code, message })
}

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
  if (GNV_CODES.has(code)) {
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço de GNV.', 'GNV_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'inmetro_registration', options.yesNoUnknown, 'Informe se a empresa possui registro no Inmetro.', 'GNV_INMETRO_REGISTRATION_REQUIRED', entryIndex, errors)
    if (code === 'GNV_INSTALLATION') requireOne(details, 'components_invoice', options.partsInvoice, 'Informe a situação da nota fiscal dos componentes do kit GNV.', 'GNV_COMPONENTS_INVOICE_REQUIRED', entryIndex, errors)
  }
  if (code === FUEL_CODE) {
    requireOne(details, 'current_fuel', ['GASOLINE', 'ETHANOL', 'FLEX', 'DIESEL', 'OTHER'], 'Informe o combustível atual.', 'FUEL_CURRENT_REQUIRED', entryIndex, errors)
    requireOne(details, 'new_fuel', ['GASOLINE', 'ETHANOL', 'FLEX', 'DIESEL', 'OTHER'], 'Informe o novo combustível.', 'FUEL_NEW_REQUIRED', entryIndex, errors)
    requireOne(details, 'engine_replaced', options.yesNoUnknown, 'Informe se houve substituição do motor.', 'FUEL_ENGINE_REPLACED_REQUIRED', entryIndex, errors)
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço.', 'FUEL_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
    if (upper(details.service_invoice) === 'NO') requireOne(details, 'responsible_declaration', ['YES', 'NO', 'NOT_PROVIDED'], 'Informe a situação da declaração do responsável pela instalação.', 'FUEL_DECLARATION_REQUIRED', entryIndex, errors)
    requireOne(details, 'parts_invoice', options.partsInvoice, 'Informe a situação da nota fiscal das peças, quando aplicável.', 'FUEL_PARTS_INVOICE_REQUIRED', entryIndex, errors)
  }
  if (ARMOR_CODES.has(code)) {
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço de blindagem.', 'ARMOR_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'materials_invoice', options.partsInvoice, 'Informe a situação da nota fiscal dos materiais.', 'ARMOR_MATERIALS_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'structural_change', options.yesNoUnknown, 'Informe se houve alteração na estrutura original do veículo.', 'ARMOR_STRUCTURE_REQUIRED', entryIndex, errors)
  }
  if (GNV_CODES.has(code) || code === FUEL_CODE || ARMOR_CODES.has(code)) required('complementary_description', 'Descreva a alteração para análise.')
  return errors
}

export function effectiveModificationCompliance(entry) {
  const code = upper(entry?.code)
  const details = entry?.details && typeof entry.details === 'object' ? entry.details : {}
  if (code === WHEELS_CODE) {
    const hasChecklist = ['fender_check', 'contact_check', 'diameter_check'].some((key) => text(details[key]))
    if (hasChecklist) {
      if (upper(details.fender_check) === 'YES' && upper(details.contact_check) === 'NO_CONTACT' && upper(details.diameter_check) === 'YES') return 'YES'
      if (['NO', 'CONTACT_PRESENT'].includes(upper(details.fender_check)) || upper(details.contact_check) === 'CONTACT_PRESENT' || upper(details.diameter_check) === 'NO') return 'NO'
      return 'UNKNOWN'
    }
  }
  return upper(entry?.compliance)
}

export function requiresModificationManualReview(entry) {
  const code = upper(entry?.code)
  const details = entry?.details && typeof entry.details === 'object' ? entry.details : {}
  if (COLOR_CODES.has(code)) return upper(details.coverage) === 'UNKNOWN'
  if (code === WHEELS_CODE) {
    if (upper(details.compliance) === 'NO') return true
    if (upper(details.compliance) === 'UNKNOWN') return !(effectiveModificationCompliance(entry) === 'YES')
  }
  if (GNV_CODES.has(code)) return upper(details.service_invoice) === 'NO' || upper(details.inmetro_registration) !== 'YES'
  if (code === FUEL_CODE) return upper(details.current_fuel) === upper(details.new_fuel) || ['DIESEL', 'OTHER'].includes(upper(details.new_fuel)) || upper(details.engine_replaced) !== 'NO' || (upper(details.service_invoice) === 'NO' && upper(details.responsible_declaration) !== 'YES')
  if (ARMOR_CODES.has(code)) return upper(details.structural_change) !== 'NO' || upper(details.service_invoice) === 'NO'
  return ['NO', 'UNKNOWN'].includes(effectiveModificationCompliance(entry))
}

export function blocksModificationAutomatically(entry, category) {
  const code = upper(entry?.code)
  const details = entry?.details && typeof entry.details === 'object' ? entry.details : {}
  if (code === 'GNV_INSTALLATION' && ['MOTORCYCLE', 'MOPED', 'CICLOMOTOR', 'TRICYCLE'].includes(upper(category))) return true
  if (code === FUEL_CODE && detailText(details, 'current_fuel') && upper(details.current_fuel) === upper(details.new_fuel)) return true
  return false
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
