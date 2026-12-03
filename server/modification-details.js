import { normalizeCylinder } from './simulator-normalizers.js'

const COLOR_CODES = new Set(['COLOR_CHANGE', 'WRAPPING'])
const WHEELS_CODE = 'WHEELS_TIRES'
const GNV_CODES = new Set(['GNV_INSTALLATION', 'GNV_REMOVAL'])
const FUEL_CODE = 'FUEL_CHANGE'
const ARMOR_CODES = new Set(['SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL'])
const PERFORMANCE_CODES = new Set(['POWER_CHANGE', 'CYLINDER_CHANGE'])
const SPECIES_CODES = new Set(['SPECIES_COLLECTION', 'SPECIES_COMPETITION'])
const ADDITIONAL_CODES = new Set(['PCD_ADAPTATION', 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', 'DRIVING_SCHOOL_CONTROLS_REMOVAL', 'PASSENGER_CAPACITY_CHANGE', 'BODY_CHANGE', 'CHASSIS_LENGTHENING', 'CHASSIS_SHORTENING', 'AXLE_ADDITION', 'MOTORHOME_CONVERSION', 'LOAD_DEVICE_CHANGE', 'SPECIES_OTHER', 'OTHER_MODIFICATION'])

const text = (value) => String(value ?? '').trim()
const upper = (value) => text(value).toUpperCase()

export const COLOR_MODIFICATION_CODES = COLOR_CODES
export const WHEELS_MODIFICATION_CODE = WHEELS_CODE
export const SPECIALIZED_MODIFICATION_CODES = new Set([...COLOR_CODES, WHEELS_CODE, ...GNV_CODES, FUEL_CODE, ...ARMOR_CODES, ...PERFORMANCE_CODES, ...SPECIES_CODES, ...ADDITIONAL_CODES])

export const MODIFICATION_RULE_CODES = [
  'COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES', 'GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE',
  'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL', 'POWER_CHANGE', 'CYLINDER_CHANGE',
  'SPECIES_COLLECTION', 'SPECIES_COMPETITION', 'PCD_ADAPTATION', 'DRIVING_SCHOOL_CONTROLS_INSTALLATION',
  'DRIVING_SCHOOL_CONTROLS_REMOVAL', 'PASSENGER_CAPACITY_CHANGE', 'BODY_CHANGE', 'CHASSIS_LENGTHENING',
  'CHASSIS_SHORTENING', 'AXLE_ADDITION', 'MOTORHOME_CONVERSION', 'LOAD_DEVICE_CHANGE', 'SPECIES_OTHER',
  'OTHER_MODIFICATION',
]

export const MODIFICATION_RULE_CATALOG = Object.freeze({
  COLOR_CHANGE: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_ART_14', note: 'Abrangência superior a 50% da área não envidraçada.' },
  WRAPPING: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_ART_14', note: 'Abrangência superior a 50% da área não envidraçada.' },
  WHEELS_TIRES: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_ANNEX_V_ITEM_37', note: 'Tolerância geral de diâmetro externo de ±3% e ausência de contato.' },
  GNV_INSTALLATION: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_ART_7', note: 'Registro e documentação do sistema devem ser confirmados.' },
  GNV_REMOVAL: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_ART_7', note: 'Retirada e atualização cadastral dependem da documentação.' },
  FUEL_CHANGE: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_ART_7', note: 'Combustível e documentação compatíveis com o procedimento.' },
  SECURITY_ARMOR_INSTALLATION: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_ANNEX_IV_V', note: 'Blindagem e segurança podem exigir homologação específica.' },
  SECURITY_ARMOR_REMOVAL: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_ANNEX_IV_V', note: 'Retirada e alteração cadastral dependem da documentação.' },
  POWER_CHANGE: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_ANNEX_IV_ITEM_04', note: 'Acima de 10% é transformação sujeita à homologação compulsória.' },
  CYLINDER_CHANGE: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_ANNEX_IV_ITEM_04', note: 'Acima de 10% é transformação sujeita à homologação compulsória.' },
  SPECIES_COLLECTION: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_957_2022', note: 'Registro como coleção depende de certificado e procedimento aplicável.' },
  SPECIES_COMPETITION: { mode: 'MANUAL_REVIEW', source: 'CTB_AND_DETRAN_SP', note: 'Circulação, finalidade e classificação exigem análise individual.' },
  PCD_ADAPTATION: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'CTB_AND_DETRAN_SP', note: 'Segurança e estrutura determinam o encaminhamento.' },
  DRIVING_SCHOOL_CONTROLS_INSTALLATION: { mode: 'MANUAL_REVIEW', source: 'RESOLUTION_1020_2025', note: 'O uso em aprendizagem não equivale automaticamente a modificação homologada.' },
  DRIVING_SCHOOL_CONTROLS_REMOVAL: { mode: 'MANUAL_REVIEW', source: 'RESOLUTION_1020_2025', note: 'A retirada deve ser conferida no procedimento do veículo.' },
  PASSENGER_CAPACITY_CHANGE: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_ANNEX_IV_V', note: 'Lotação e nova classificação devem corresponder ao anexo aplicável.' },
  BODY_CHANGE: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_ANNEX_I_IV_V_ART_15', note: 'A carroceria e a transição de classificação precisam ser identificadas.' },
  CHASSIS_LENGTHENING: { mode: 'MANUAL_REVIEW', source: 'RESOLUTION_916_ANNEX_V_ITEM_39', note: 'Medidas, construção e enquadramento do item 39 exigem conferência.' },
  CHASSIS_SHORTENING: { mode: 'MANUAL_REVIEW', source: 'RESOLUTION_916_ANNEX_V_ITEM_39', note: 'Medidas, construção e enquadramento do item 39 exigem conferência.' },
  AXLE_ADDITION: { mode: 'MANUAL_REVIEW', source: 'RESOLUTION_916_ARTS_10_11_12', note: 'Eixo, conformidade, ART e configuração do veículo exigem conferência.' },
  MOTORHOME_CONVERSION: { mode: 'MANUAL_REVIEW', source: 'RESOLUTION_743_2018_AND_916_ANNEX_IV', note: 'Motorcasa, camper e trailer não são equivalentes para fins de registro.' },
  LOAD_DEVICE_CHANGE: { mode: 'AUTOMATIC_WITH_REQUIREMENTS', source: 'RESOLUTION_916_AND_DETRAN_SP', note: 'O dispositivo e a finalidade devem estar dentro do escopo confirmado.' },
  SPECIES_OTHER: { mode: 'MANUAL_REVIEW', source: 'RESOLUTION_916_ANNEXES_I_IV_V', note: 'A espécie atual e a pretendida precisam ser enquadradas no anexo.' },
  OTHER_MODIFICATION: { mode: 'MANUAL_REVIEW', source: 'RESOLUTION_916_ANNEXES_I_IV_V', note: 'Descrição excepcional não deve ser homologada automaticamente.' },
})

export function isAutomaticModificationPath(code) {
  return MODIFICATION_RULE_CATALOG[upper(code)]?.mode === 'AUTOMATIC_WITH_REQUIREMENTS'
}

const options = {
  yesNoUnknown: ['YES', 'NO', 'UNKNOWN'],
  invoice: ['YES', 'NO', 'NOT_PERFORMED'],
  partsInvoice: ['YES', 'NO', 'NOT_PURCHASED'],
}

const detailText = (details, key) => text(details?.[key])

export function parseTireMeasure(value) {
  const match = String(value ?? '').trim().toUpperCase().match(/^(\d{3})\s*\/\s*(\d{2,3})\s*(?:R\s*|\/\s*)?(\d{2}(?:\.\d)?)$/)
  if (!match) return null
  const widthMm = Number(match[1]); const aspectRatio = Number(match[2]); const rimInches = Number(match[3])
  if (!Number.isFinite(widthMm) || !Number.isFinite(aspectRatio) || !Number.isFinite(rimInches) || widthMm <= 0 || aspectRatio <= 0 || rimInches <= 0) return null
  return { widthMm, aspectRatio, rimInches }
}

function hasLegacyTireMeasure(details, prefix) {
  return Number(details?.[`${prefix}_width_mm`]) > 0 && Number(details?.[`${prefix}_aspect_ratio`]) > 0 && Number(details?.[`${prefix}_rim_inches`]) > 0
}

export function normalizeTireDetails(details = {}) {
  const next = { ...details }
  for (const prefix of ['original', 'intended']) {
    const parsed = parseTireMeasure(next[`${prefix}_tire_measure`])
    if (parsed) {
      next[`${prefix}_width_mm`] = parsed.widthMm
      next[`${prefix}_aspect_ratio`] = parsed.aspectRatio
      next[`${prefix}_rim_inches`] = parsed.rimInches
    }
  }
  return next
}

export const BODY_CHANGE_OPTIONS = Object.freeze({
  vehicleType: ['AUTOMOBILE', 'UTILITY', 'TRUCK', 'BUS', 'MOTORCYCLE', 'TRACTOR'],
  species: ['PASSENGER', 'CARGO', 'MIXED', 'SPECIAL', 'COLLECTION', 'COMPETITION'],
  body: ['SEDAN', 'HATCHBACK', 'PICKUP', 'VAN', 'FURGON', 'MINIBUS', 'BUS', 'TRUCK_BODY', 'FLATBED', 'TANK', 'OTHER'],
})

export const COLOR_OPTIONS = Object.freeze([
  'WHITE', 'BLACK', 'GRAY', 'SILVER', 'RED', 'BLUE', 'GREEN', 'YELLOW', 'BROWN', 'BEIGE', 'ORANGE', 'PURPLE', 'FANTASY', 'OTHER',
])

const COLOR_LABELS = Object.freeze({ WHITE: 'Branco', BLACK: 'Preto', GRAY: 'Cinza', SILVER: 'Prata', RED: 'Vermelho', BLUE: 'Azul', GREEN: 'Verde', YELLOW: 'Amarelo', BROWN: 'Marrom', BEIGE: 'Bege', ORANGE: 'Laranja', PURPLE: 'Roxo', FANTASY: 'Fantasia', OTHER: 'Outra' })

const finiteNumber = (value) => {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}

export function calculateWheelDiameter({ width, aspectRatio, rimInches } = {}) {
  const widthMm = finiteNumber(width)
  const aspect = finiteNumber(aspectRatio)
  const rim = finiteNumber(rimInches)
  if (!widthMm || !aspect || !rim) return null
  return rim * 25.4 + (2 * widthMm * aspect / 100)
}

export function calculateWheelDiameterDifference(details = {}) {
  const original = calculateWheelDiameter({ width: details.original_width_mm, aspectRatio: details.original_aspect_ratio, rimInches: details.original_rim_inches })
  const intended = calculateWheelDiameter({ width: details.intended_width_mm, aspectRatio: details.intended_aspect_ratio, rimInches: details.intended_rim_inches })
  if (!original || !intended) return { originalMm: null, intendedMm: null, percentage: null }
  return { originalMm: original, intendedMm: intended, percentage: ((intended - original) / original) * 100 }
}

const BODY_TRANSITION_MATRIX = Object.freeze([
  { code: 'UTILITY_TO_CARGO', vehicleType: 'UTILITY', currentSpecies: 'MIXED', currentBody: 'PICKUP', intendedSpecies: 'CARGO', newBody: 'TRUCK_BODY' },
  { code: 'CARGO_TO_UTILITY', vehicleType: 'UTILITY', currentSpecies: 'CARGO', currentBody: 'TRUCK_BODY', intendedSpecies: 'MIXED', newBody: 'PICKUP' },
])

export function isAllowedBodyTransition(details = {}) {
  const current = BODY_TRANSITION_MATRIX.find((transition) => transition.code === upper(details.body_transition_code))
  if (!current || upper(details.vehicle_type) !== current.vehicleType) return false
  return upper(details.current_species) === current.currentSpecies && upper(details.current_body_type) === current.currentBody && upper(details.intended_species) === current.intendedSpecies && upper(details.new_body_type) === current.newBody
}

export function buildModificationDescription(code, details = {}, fallback = '') {
  const normalizedCode = upper(code)
  const parts = []
  if (COLOR_CODES.has(normalizedCode)) {
    if (upper(details.change_type) === 'PAINTING') parts.push('Pintura')
    if (upper(details.change_type) === 'WRAPPING') parts.push('Envelopamento')
    if (detailText(details, 'new_color')) parts.push(COLOR_LABELS[upper(details.new_color)] || detailText(details, 'new_color'))
  }
  if (GNV_CODES.has(normalizedCode)) parts.push(normalizedCode === 'GNV_INSTALLATION' ? 'Instalação de GNV' : 'Retirada de GNV')
  if (normalizedCode === FUEL_CODE) {
    if (detailText(details, 'current_fuel') || detailText(details, 'new_fuel')) parts.push(`${detailText(details, 'current_fuel')} para ${detailText(details, 'new_fuel')}`.trim())
  }
  if (ARMOR_CODES.has(normalizedCode)) parts.push(normalizedCode === 'SECURITY_ARMOR_INSTALLATION' ? 'Instalação de blindagem' : 'Retirada de blindagem')
  if (normalizedCode === 'POWER_CHANGE') parts.push('Alteração de potência')
  if (normalizedCode === 'CYLINDER_CHANGE') parts.push('Alteração de cilindrada')
  if (normalizedCode === 'SPECIES_COLLECTION') parts.push('Veículo de coleção')
  if (normalizedCode === 'SPECIES_COMPETITION') parts.push('Veículo de competição')
  if (normalizedCode === 'POWER_CHANGE' && (detailText(details, 'original_power_cv') || detailText(details, 'new_power_cv'))) parts.push(`${detailText(details, 'original_power_cv')} CV para ${detailText(details, 'new_power_cv')} CV`)
  if (normalizedCode === 'CYLINDER_CHANGE' && (detailText(details, 'original_cylinder') || detailText(details, 'new_cylinder'))) parts.push(`${detailText(details, 'original_cylinder')} para ${detailText(details, 'new_cylinder')} cm³`)
  if (normalizedCode === 'SPECIES_COLLECTION' && detailText(details, 'condition')) parts.push(upper(details.condition) === 'MODIFIED' ? 'veículo modificado' : upper(details.condition) === 'ORIGINAL' ? 'veículo original' : 'condição não informada')
  if (normalizedCode === 'SPECIES_COMPETITION' && detailText(details, 'competition_modality')) parts.push(detailText(details, 'competition_modality'))
  if (normalizedCode === 'PCD_ADAPTATION') parts.push('Adaptação para PCD')
  if (normalizedCode === 'DRIVING_SCHOOL_CONTROLS_INSTALLATION') parts.push('Instalação de comandos de autoescola')
  if (normalizedCode === 'DRIVING_SCHOOL_CONTROLS_REMOVAL') parts.push('Retirada de comandos de autoescola')
  if (normalizedCode === 'PASSENGER_CAPACITY_CHANGE') parts.push('Alteração da capacidade de passageiros')
  if (normalizedCode === 'BODY_CHANGE') parts.push('Alteração de carroceria')
  if (normalizedCode === 'CHASSIS_LENGTHENING') parts.push('Alongamento de chassi')
  if (normalizedCode === 'CHASSIS_SHORTENING') parts.push('Encurtamento de chassi')
  if (normalizedCode === 'AXLE_ADDITION') parts.push('Inclusão de eixo')
  if (normalizedCode === 'MOTORHOME_CONVERSION') parts.push('Transformação em motorcasa')
  if (normalizedCode === 'LOAD_DEVICE_CHANGE') parts.push('Regularização de dispositivo de carga — Motofrete')
  if (normalizedCode === 'SPECIES_OTHER') parts.push('Outra alteração de espécie')
  if (normalizedCode === WHEELS_CODE) {
    parts.push('Regularização de rodas e pneus')
    if (detailText(details, 'original_tire_measure') && detailText(details, 'intended_tire_measure')) parts.push(`${detailText(details, 'original_tire_measure')} para ${detailText(details, 'intended_tire_measure')}`)
    if (upper(details.fender_check) === 'YES') parts.push('pneus dentro dos limites dos para-lamas')
    if (upper(details.contact_check) === 'NO_CONTACT') parts.push('sem contato com componentes do veículo')
  }
  if (detailText(details, 'complementary_description')) parts.push(detailText(details, 'complementary_description'))
  return parts.filter(Boolean).join(' — ') || text(fallback)
}

function positiveNumber(value) {
  const number = Number(String(value ?? '').replace(',', '.').trim())
  return Number.isFinite(number) && number > 0 ? number : null
}

export function calculatePerformanceVariation(code, details = {}) {
  const original = code === 'POWER_CHANGE' ? positiveNumber(details.original_power_cv) : normalizeCylinder(details.original_cylinder).value
  const next = code === 'POWER_CHANGE' ? positiveNumber(details.new_power_cv) : normalizeCylinder(details.new_cylinder).value
  if (original === null || next === null || original === undefined || next === undefined) return null
  return Number((((next - original) / original) * 100).toFixed(4))
}

export function performanceDetails(code, details = {}) {
  const originalKey = code === 'POWER_CHANGE' ? 'original_power_cv' : 'original_cylinder'
  const nextKey = code === 'POWER_CHANGE' ? 'new_power_cv' : 'new_cylinder'
  const original = code === 'POWER_CHANGE' ? positiveNumber(details[originalKey]) : normalizeCylinder(details[originalKey])
  const next = code === 'POWER_CHANGE' ? positiveNumber(details[nextKey]) : normalizeCylinder(details[nextKey])
  const variation = calculatePerformanceVariation(code, details)
  return { original, next, variation }
}

function requireOne(details, key, allowed, message, code, entryIndex, errors) {
  if (!allowed.includes(upper(details?.[key]))) errors.push({ field: 'modifications.additional', detailField: key, entryIndex, code, message })
}

export function validateModificationSpecificDetails(entry, entryIndex) {
  const code = upper(entry?.code)
  const details = entry?.details && typeof entry.details === 'object' ? entry.details : {}
  const declaredCompliance = upper(entry?.compliance || details.compliance)
  const errors = []
  const field = (key) => ({ field: 'modifications.additional', detailField: key, entryIndex })
  const required = (key, message) => { if (!text(details[key])) errors.push({ ...field(key), code: 'MODIFICATION_DETAIL_REQUIRED', message }) }
  if (COLOR_CODES.has(code)) {
    if (!['PAINTING', 'WRAPPING'].includes(upper(details.change_type))) errors.push({ ...field('change_type'), code: 'COLOR_CHANGE_TYPE_REQUIRED', message: 'Selecione pintura ou envelopamento.' })
    if (!text(details.current_color)) errors.push({ ...field('current_color'), code: 'COLOR_CURRENT_REQUIRED', message: 'Informe a cor atual do veículo.' })
    if (!text(details.new_color)) errors.push({ ...field('new_color'), code: 'COLOR_NEW_REQUIRED', message: 'Informe a cor pretendida do veículo.' })
    if (text(details.current_color) && text(details.new_color) && upper(details.current_color) === upper(details.new_color)) errors.push({ ...field('new_color'), code: 'COLOR_CHANGE_SAME_COLOR', message: 'A cor pretendida deve ser diferente da cor atual.' })
    if (!['YES', 'NO', 'UNKNOWN'].includes(upper(details.coverage))) errors.push({ ...field('coverage'), code: 'COLOR_COVERAGE_REQUIRED', message: 'Informe se a alteração ultrapassa 50% da superfície.' })
  }
  if (code === WHEELS_CODE) {
    if (!['YES', 'NO', 'UNKNOWN'].includes(declaredCompliance)) errors.push({ ...field('compliance'), code: 'WHEELS_COMPLIANCE_REQUIRED', message: 'Informe se a instalação das rodas e pneus respeita as regras do Detran.' })
    const normalized = normalizeTireDetails(details)
    const hasOriginal = hasLegacyTireMeasure(normalized, 'original')
    const hasIntended = hasLegacyTireMeasure(normalized, 'intended')
    if (declaredCompliance === 'UNKNOWN') {
      if (!hasOriginal || !hasIntended) errors.push({ ...field('tire_measure'), code: 'WHEELS_MEASURE_REQUIRED', message: 'Informe as medidas original e nova no formato 185/70 R14.' })
      if (!['YES', 'NO', 'UNKNOWN'].includes(upper(details.fender_check))) errors.push({ ...field('fender_check'), code: 'WHEELS_FENDER_CHECK_REQUIRED', message: 'Informe se os pneus ultrapassam os para-lamas.' })
      if (!['CONTACT_PRESENT', 'NO_CONTACT', 'UNKNOWN'].includes(upper(details.contact_check))) errors.push({ ...field('contact_check'), code: 'WHEELS_CONTACT_CHECK_REQUIRED', message: 'Informe se existe contato com componentes do veículo.' })
    }
    for (const prefix of ['original', 'intended']) if (details[`${prefix}_tire_measure`] && !hasLegacyTireMeasure(normalized, prefix)) errors.push({ ...field(`${prefix}_tire_measure`), code: 'WHEELS_MEASURE_INVALID', message: 'Informe a medida do pneu no formato 185/70 R14.' })
  }
  if (GNV_CODES.has(code)) {
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço de GNV.', 'GNV_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
    if (code === 'GNV_INSTALLATION') requireOne(details, 'inmetro_registration', options.yesNoUnknown, 'Informe se a empresa possui registro no Inmetro.', 'GNV_INMETRO_REGISTRATION_REQUIRED', entryIndex, errors)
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
    if (code === 'SECURITY_ARMOR_INSTALLATION') requireOne(details, 'materials_invoice', options.partsInvoice, 'Informe a situação da nota fiscal dos materiais.', 'ARMOR_MATERIALS_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'structural_change', options.yesNoUnknown, 'Informe se houve alteração na estrutura original do veículo.', 'ARMOR_STRUCTURE_REQUIRED', entryIndex, errors)
  }
  if (PERFORMANCE_CODES.has(code)) {
    const originalKey = code === 'POWER_CHANGE' ? 'original_power_cv' : 'original_cylinder'
    const nextKey = code === 'POWER_CHANGE' ? 'new_power_cv' : 'new_cylinder'
    const original = code === 'POWER_CHANGE' ? positiveNumber(details[originalKey]) : normalizeCylinder(details[originalKey])
    const next = code === 'POWER_CHANGE' ? positiveNumber(details[nextKey]) : normalizeCylinder(details[nextKey])
    const originalInvalid = code === 'POWER_CHANGE' ? original === null : original?.valid === false || original?.value === undefined || original?.value === null
    const nextInvalid = code === 'POWER_CHANGE' ? next === null : next?.valid === false || next?.value === undefined || next?.value === null
    if (originalInvalid || nextInvalid) errors.push({ ...field(originalInvalid ? originalKey : nextKey), code: 'PERFORMANCE_VALUE_INVALID', message: code === 'POWER_CHANGE' ? 'Informe valores positivos de potência em CV.' : 'Informe cilindradas positivas em litros ou cm³.' })
    requireOne(details, 'engine_replaced', options.yesNoUnknown, 'Informe se houve substituição do motor.', 'PERFORMANCE_ENGINE_REPLACED_REQUIRED', entryIndex, errors)
    requireOne(details, 'parts_invoice', options.partsInvoice, 'Informe a situação da nota fiscal das peças.', 'PERFORMANCE_PARTS_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço.', 'PERFORMANCE_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
  }
  if (code === 'SPECIES_COLLECTION') {
    const year = Number(String(details.manufacture_year || '').trim())
    if (!Number.isInteger(year) || year <= 0 || year > new Date().getFullYear()) errors.push({ ...field('manufacture_year'), code: 'COLLECTION_YEAR_INVALID', message: 'Informe um ano de fabricação válido.' })
    requireOne(details, 'condition', ['ORIGINAL', 'MODIFIED', 'UNKNOWN'], 'Informe a condição do veículo.', 'COLLECTION_CONDITION_REQUIRED', entryIndex, errors)
    requireOne(details, 'has_certificate', ['YES', 'NO'], 'Informe se possui o certificado de veículo de coleção.', 'COLLECTION_CERTIFICATE_REQUIRED', entryIndex, errors)
    if (upper(details.condition) === 'MODIFIED') requireOne(details, 'modifications_regularized', options.yesNoUnknown, 'Informe se as modificações estão regularizadas no documento.', 'COLLECTION_MODIFICATIONS_REQUIRED', entryIndex, errors)
  }
  if (code === 'SPECIES_COMPETITION') {
    required('competition_modality', 'Informe a finalidade ou modalidade da competição.')
    required('competition_description', 'Descreva as modificações realizadas ou pretendidas.')
    if (details.competition_acknowledgement !== true) errors.push({ ...field('competition_acknowledgement'), code: 'COMPETITION_ACK_REQUIRED', message: 'Confirme ciência das restrições de circulação em vias públicas.' })
  }
  if (code === 'PCD_ADAPTATION') {
    requireOne(details, 'purpose', ['DRIVING', 'PASSENGER_TRANSPORT'], 'Informe a finalidade da adaptação.', 'PCD_PURPOSE_REQUIRED', entryIndex, errors)
    requireOne(details, 'change_type', ['INSTALLATION', 'REMOVAL'], 'Informe se a adaptação será instalada ou retirada.', 'PCD_CHANGE_TYPE_REQUIRED', entryIndex, errors)
    requireOne(details, 'structural_change', options.yesNoUnknown, 'Informe se existe alteração estrutural.', 'PCD_STRUCTURE_REQUIRED', entryIndex, errors)
    requireOne(details, 'safety_components_change', options.yesNoUnknown, 'Informe se há alteração em componentes de segurança.', 'PCD_SAFETY_REQUIRED', entryIndex, errors)
    requireOne(details, 'parts_invoice', options.partsInvoice, 'Informe a situação da nota fiscal das peças.', 'PCD_PARTS_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço.', 'PCD_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
    required('complementary_description', 'Descreva a adaptação.')
  }
  if (code === 'DRIVING_SCHOOL_CONTROLS_INSTALLATION' || code === 'DRIVING_SCHOOL_CONTROLS_REMOVAL') {
    requireOne(details, 'parts_invoice', options.partsInvoice, 'Informe a situação da nota fiscal dos componentes.', 'DRIVING_PARTS_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço.', 'DRIVING_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
    required('complementary_description', 'Descreva a instalação ou retirada.')
  }
  if (code === 'PASSENGER_CAPACITY_CHANGE') {
    const positiveInteger = (key, errorCode, message) => { const value = Number(details[key]); if (!Number.isInteger(value) || value <= 0) errors.push({ ...field(key), code: errorCode, message }) }
    positiveInteger('current_seats', 'SEATS_CURRENT_INVALID', 'Informe a lotação atual como número inteiro positivo.')
    positiveInteger('new_seats', 'SEATS_NEW_INVALID', 'Informe a nova lotação como número inteiro positivo.')
    requireOne(details, 'interior_rearrangement', options.yesNoUnknown, 'Informe se haverá rearranjo interno dos bancos.', 'SEATS_REARRANGEMENT_REQUIRED', entryIndex, errors)
    requireOne(details, 'safety_belts_change', options.yesNoUnknown, 'Informe se haverá alteração dos cintos de segurança.', 'SEATS_BELTS_REQUIRED', entryIndex, errors)
    requireOne(details, 'parts_invoice', options.partsInvoice, 'Informe a situação da nota fiscal das peças.', 'SEATS_PARTS_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço.', 'SEATS_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
    required('complementary_description', 'Descreva a alteração da lotação.')
  }
  if (code === 'BODY_CHANGE') {
    requireOne(details, 'vehicle_type', BODY_CHANGE_OPTIONS.vehicleType, 'Informe o tipo de veículo.', 'BODY_VEHICLE_TYPE_REQUIRED', entryIndex, errors)
    requireOne(details, 'current_species', BODY_CHANGE_OPTIONS.species, 'Informe a espécie atual do veículo.', 'BODY_CURRENT_SPECIES_REQUIRED', entryIndex, errors)
    required('current_body_type', 'Informe a carroceria atual.')
    if (!BODY_CHANGE_OPTIONS.body.includes(upper(details.current_body_type))) errors.push({ ...field('current_body_type'), code: 'BODY_CURRENT_BODY_REQUIRED', message: 'Selecione uma carroceria atual válida.' })
    requireOne(details, 'intended_species', BODY_CHANGE_OPTIONS.species, 'Informe a espécie pretendida.', 'BODY_INTENDED_SPECIES_REQUIRED', entryIndex, errors)
    required('new_body_type', 'Informe a nova carroceria.')
    if (!BODY_CHANGE_OPTIONS.body.includes(upper(details.new_body_type))) errors.push({ ...field('new_body_type'), code: 'BODY_NEW_BODY_REQUIRED', message: 'Selecione uma nova carroceria válida.' })
    requireOne(details, 'body_transition_code', ['UTILITY_TO_CARGO', 'CARGO_TO_UTILITY', 'OTHER'], 'Informe a transição de classificação.', 'BODY_TRANSITION_REQUIRED', entryIndex, errors)
    if (upper(details.body_transition_code) !== 'OTHER' && !isAllowedBodyTransition(details)) errors.push({ ...field('body_transition_code'), code: 'BODY_TRANSITION_UNSUPPORTED', message: 'Essa transição não está na matriz automática; o atendimento deverá analisá-la individualmente.' })
    requireOne(details, 'body_condition', ['NEW', 'USED', 'REFURBISHED', 'NOT_ACQUIRED'], 'Informe a condição da carroceria.', 'BODY_CONDITION_REQUIRED', entryIndex, errors)
    requireOne(details, 'body_invoice', options.partsInvoice, 'Informe a situação da nota fiscal da carroceria.', 'BODY_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço.', 'BODY_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'homologation_document', options.yesNoUnknown, 'Informe se existe documentação de homologação.', 'BODY_HOMOLOGATION_REQUIRED', entryIndex, errors)
    required('complementary_description', 'Descreva a alteração da carroceria.')
  }
  if (code === 'CHASSIS_LENGTHENING' || code === 'CHASSIS_SHORTENING') {
    requireOne(details, 'construction_type', ['INDEPENDENT', 'UNIBODY', 'UNKNOWN'], 'Informe o tipo de construção, quando conhecido.', 'CHASSIS_CONSTRUCTION_REQUIRED', entryIndex, errors)
    for (const key of ['original_measure', 'new_measure']) if (text(details[key]) && (!Number.isFinite(Number(details[key])) || Number(details[key]) <= 0)) errors.push({ ...field(key), code: 'CHASSIS_MEASURE_INVALID', message: 'Informe uma medida positiva ou deixe em branco quando não souber.' })
    requireOne(details, 'materials_invoice', options.partsInvoice, 'Informe a situação da nota fiscal dos materiais.', 'CHASSIS_MATERIALS_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço.', 'CHASSIS_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
    required('complementary_description', 'Descreva a alteração do chassi.')
  }
  if (code === 'AXLE_ADDITION') {
    const positiveInteger = (key, errorCode, message) => { const value = Number(details[key]); if (!Number.isInteger(value) || value <= 0) errors.push({ ...field(key), code: errorCode, message }) }
    positiveInteger('current_axles', 'AXLES_CURRENT_INVALID', 'Informe a quantidade atual de eixos.')
    positiveInteger('new_axles', 'AXLES_NEW_INVALID', 'Informe a nova quantidade de eixos.')
    requireOne(details, 'axle_condition', ['NEW', 'USED', 'NOT_PURCHASED'], 'Informe a condição do eixo.', 'AXLE_CONDITION_REQUIRED', entryIndex, errors)
    requireOne(details, 'axle_type', ['CONVENTIONAL', 'DIRECTIONAL', 'SELF_DIRECTIONAL', 'UNKNOWN'], 'Informe o tipo de eixo.', 'AXLE_TYPE_REQUIRED', entryIndex, errors)
    requireOne(details, 'axle_invoice', options.partsInvoice, 'Informe a situação da nota fiscal do eixo.', 'AXLE_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço.', 'AXLE_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
    required('complementary_description', 'Descreva a inclusão do eixo.')
  }
  if (code === 'MOTORHOME_CONVERSION') {
    requireOne(details, 'specialized_company', options.yesNoUnknown, 'Informe se a transformação será realizada por empresa especializada.', 'MOTORHOME_COMPANY_REQUIRED', entryIndex, errors)
    requireOne(details, 'cat_document', options.yesNoUnknown, 'Informe se possui CAT referente à transformação.', 'MOTORHOME_CAT_REQUIRED', entryIndex, errors)
    requireOne(details, 'equipment_invoice', options.partsInvoice, 'Informe a situação da nota fiscal dos equipamentos.', 'MOTORHOME_EQUIPMENT_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço.', 'MOTORHOME_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
    required('complementary_description', 'Descreva a transformação.')
  }
  if (code === 'LOAD_DEVICE_CHANGE') {
    requireOne(details, 'device_type', ['BOX', 'RACK', 'SADDLEBAG', 'SIDE_BOX', 'OTHER'], 'Informe o tipo de dispositivo de carga.', 'LOAD_DEVICE_TYPE_REQUIRED', entryIndex, errors)
    requireOne(details, 'within_limits', options.yesNoUnknown, 'Informe se o dispositivo respeita os limites aplicáveis.', 'LOAD_DEVICE_LIMITS_REQUIRED', entryIndex, errors)
    requireOne(details, 'device_invoice', options.partsInvoice, 'Informe a situação da nota fiscal do dispositivo.', 'LOAD_DEVICE_INVOICE_REQUIRED', entryIndex, errors)
    requireOne(details, 'service_invoice', options.invoice, 'Informe a situação da nota fiscal do serviço.', 'LOAD_DEVICE_SERVICE_INVOICE_REQUIRED', entryIndex, errors)
    required('complementary_description', 'Descreva o dispositivo de carga.')
  }
  if (code === 'SPECIES_OTHER') {
    required('current_species', 'Informe a espécie atual.')
    required('new_species', 'Informe a espécie pretendida.')
    required('complementary_description', 'Descreva a alteração de espécie.')
  }
  if (PERFORMANCE_CODES.has(code)) required('complementary_description', 'Descreva a alteração para análise.')
  if (code === 'SPECIES_COLLECTION' && upper(details.condition) === 'MODIFIED') required('complementary_description', 'Descreva as modificações do veículo.')
  return errors
}

export function effectiveModificationCompliance(entry) {
  const code = upper(entry?.code)
  const details = normalizeTireDetails(entry?.details && typeof entry.details === 'object' ? entry.details : {})
  if (code === WHEELS_CODE) {
    const declared = upper(entry?.compliance || details.compliance)
    const metrics = calculateWheelDiameterDifference(details)
    if (declared === 'NO') return 'NO'
    if (metrics.percentage !== null && Math.abs(metrics.percentage) > 3) return 'NO'
    if (upper(details.fender_check) === 'NO' || upper(details.contact_check) === 'CONTACT_PRESENT' || upper(details.exception_scope) === 'REGULATED_EXCEPTION') return 'NO'
    if (declared === 'YES') return 'YES'
    if (metrics.percentage !== null && upper(details.fender_check) === 'YES' && upper(details.contact_check) === 'NO_CONTACT') return 'YES'
    const hasChecklist = ['fender_check', 'contact_check', 'diameter_check'].some((key) => text(details[key]))
    if (hasChecklist) {
      if (upper(details.fender_check) === 'YES' && upper(details.contact_check) === 'NO_CONTACT' && upper(details.diameter_check) === 'YES') return 'YES'
      if (['NO', 'CONTACT_PRESENT'].includes(upper(details.fender_check)) || upper(details.contact_check) === 'CONTACT_PRESENT' || upper(details.diameter_check) === 'NO') return 'NO'
      return 'UNKNOWN'
    }
  }
  return upper(entry?.compliance || details.compliance)
}

const affirmative = (value) => upper(value) === 'YES'
const invoiceOk = (value) => ['YES', 'NOT_PERFORMED'].includes(upper(value))
const partsInvoiceOk = (value) => ['YES', 'NOT_PURCHASED'].includes(upper(value))

export function assessModificationRule(entry, category = '') {
  const code = upper(entry?.code)
  const details = entry?.details && typeof entry.details === 'object' ? entry.details : {}
  const vehicleCategory = upper(category || entry?.vehicle_category || entry?.category)
  const manual = (reason) => ({ code, mode: MODIFICATION_RULE_CATALOG[code]?.mode || 'MANUAL_REVIEW', manualReview: true, reason })
  const automatic = () => ({ code, mode: MODIFICATION_RULE_CATALOG[code]?.mode || 'AUTOMATIC_WITH_REQUIREMENTS', manualReview: false, reason: null })

  if (COLOR_CODES.has(code)) {
    const coverage = upper(details.coverage)
    const colorsAreKnown = text(details.current_color) && text(details.new_color) && upper(details.current_color) !== upper(details.new_color)
    if (coverage === 'NO') return automatic()
    if (coverage === 'YES' && colorsAreKnown && ['PAINTING', 'WRAPPING'].includes(upper(details.change_type))) return automatic()
    return manual(coverage === 'UNKNOWN' ? 'A abrangência da alteração de cor precisa ser confirmada.' : 'Informe a abrangência e as cores diferentes da alteração para avaliação técnica.')
  }
  if (code === WHEELS_CODE) {
    const normalized = normalizeTireDetails(details)
    const declared = upper(entry?.compliance || normalized.compliance)
    const metrics = calculateWheelDiameterDifference(normalized)
    if (declared === 'NO') return manual('A instalação das rodas e pneus foi informada como incompatível; o caso será analisado individualmente.')
    if (metrics.percentage !== null && Math.abs(metrics.percentage) > 3) return manual(`O diâmetro do novo conjunto de rodas e pneus apresenta uma diferença de ${Math.abs(metrics.percentage).toFixed(2)}% em relação ao original, acima da tolerância geral de 3%.`)
    if (upper(normalized.fender_check) === 'NO') return manual('Os pneus ultrapassam os limites dos para-lamas.')
    if (upper(normalized.contact_check) === 'CONTACT_PRESENT') return manual('Foi informado contato das rodas ou pneus com componentes do veículo.')
    if (effectiveModificationCompliance({ ...entry, details: normalized }) === 'YES') return automatic()
    if (declared === 'UNKNOWN') return manual('Informe as medidas dos pneus, a projeção além dos para-lamas e o contato com componentes para concluir a análise.')
    return manual('A conformidade de rodas e pneus exige uma declaração favorável ou informações técnicas compatíveis.')
  }
  if (GNV_CODES.has(code)) return invoiceOk(details.service_invoice) && (code === 'GNV_REMOVAL' || affirmative(details.inmetro_registration)) && (code !== 'GNV_INSTALLATION' || partsInvoiceOk(details.components_invoice)) && !(['MOTORCYCLE', 'MOPED', 'CICLOMOTOR', 'TRICYCLE'].includes(vehicleCategory) && code === 'GNV_INSTALLATION') ? automatic() : manual('A documentação ou a homologação do sistema de GNV exige conferência.')
  if (code === FUEL_CODE) return upper(details.current_fuel) !== upper(details.new_fuel) && !['DIESEL', 'OTHER'].includes(upper(details.new_fuel)) && upper(details.engine_replaced) === 'NO' && (invoiceOk(details.service_invoice) || (upper(details.service_invoice) === 'NO' && affirmative(details.responsible_declaration))) && partsInvoiceOk(details.parts_invoice) ? automatic() : manual('A alteração de combustível exige conferência documental.')
  if (ARMOR_CODES.has(code)) return upper(details.structural_change) === 'NO' && invoiceOk(details.service_invoice) && (code === 'SECURITY_ARMOR_REMOVAL' || partsInvoiceOk(details.materials_invoice)) ? automatic() : manual('A blindagem exige conferência de estrutura e documentação.')
  if (PERFORMANCE_CODES.has(code)) {
    const data = performanceDetails(code, details)
    const lightVehicle = ['AUTOMOBILE', 'PICKUP', 'UTILITY', 'VAN'].includes(vehicleCategory)
    const motorcycle = ['MOTORCYCLE', 'MOPED', 'CICLOMOTOR', 'TRICYCLE'].includes(vehicleCategory)
    const exceedsLightVehicleLimit = lightVehicle && data.variation !== null && data.variation > 10
    return upper(details.engine_replaced) === 'NO' && !motorcycle && !exceedsLightVehicleLimit && data.variation !== null && partsInvoiceOk(details.parts_invoice) && invoiceOk(details.service_invoice) ? automatic() : manual('A alteração de potência ou cilindrada depende de enquadramento e documentação.')
  }
  if (code === 'SPECIES_COLLECTION') {
    const age = new Date().getFullYear() - Number(details.manufacture_year)
    return age > 30 && upper(details.condition) === 'ORIGINAL' && affirmative(details.has_certificate) ? automatic() : manual('O registro de coleção depende de idade, originalidade e certificado.')
  }
  if (code === 'PCD_ADAPTATION') return upper(details.structural_change) === 'NO' && upper(details.safety_components_change) === 'NO' && partsInvoiceOk(details.parts_invoice) && invoiceOk(details.service_invoice) ? automatic() : manual('A adaptação PCD exige conferência de segurança e documentação.')
  if (code === 'PASSENGER_CAPACITY_CHANGE') return Number(details.new_seats) < Number(details.current_seats) && upper(details.interior_rearrangement) === 'NO' && upper(details.safety_belts_change) === 'NO' && partsInvoiceOk(details.parts_invoice) && invoiceOk(details.service_invoice) ? automatic() : manual('A alteração de lotação depende do enquadramento e da segurança do veículo.')
  if (code === 'BODY_CHANGE') return isAllowedBodyTransition(details) && affirmative(details.homologation_document) && partsInvoiceOk(details.body_invoice) && invoiceOk(details.service_invoice) ? automatic() : manual('A carroceria exige uma transição prevista na matriz e documentação de homologação.')
  if (code === 'LOAD_DEVICE_CHANGE') return upper(details.device_type) !== 'OTHER' && affirmative(details.within_limits) && partsInvoiceOk(details.device_invoice) && invoiceOk(details.service_invoice) ? automatic() : manual('O dispositivo de carga exige conferência de finalidade, limites e documentos.')
  if (SPECIES_CODES.has(code) || ADDITIONAL_CODES.has(code)) return manual('Esta modalidade permanece sujeita à análise individual e à homologação declarativa.')
  return ['NO', 'UNKNOWN'].includes(effectiveModificationCompliance(entry)) ? manual('A conformidade informada não permite aprovação automática.') : automatic()
}

export function requiresModificationManualReview(entry, category = '') {
  return assessModificationRule(entry, category).manualReview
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
  if (COLOR_CODES.has(code) && upper(details.coverage) === 'NO') return false
  if (PERFORMANCE_CODES.has(code)) { const variation = calculatePerformanceVariation(code, details); if (variation === 0) return false }
  return true
}

export function chargeableAdditionalEntries(entries) {
  const seenColor = { value: false }; const seenPerformance = { value: false }
  return (Array.isArray(entries) ? entries : []).filter((entry) => {
    const code = upper(entry?.code)
    if (!isChargeableModification(entry)) return false
    if (COLOR_CODES.has(code)) {
      if (seenColor.value) return false
      seenColor.value = true
    }
    if (PERFORMANCE_CODES.has(code)) {
      if (seenPerformance.value) return false
      seenPerformance.value = true
    }
    return Boolean(code)
  })
}
