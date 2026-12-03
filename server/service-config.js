import { z } from 'zod'
import { normalizePlate as normalizePlateInput, normalizeSimulationAnswers } from './simulator-normalizers.js'
import { assessModificationRule, blocksModificationAutomatically, buildModificationDescription, chargeableAdditionalEntries, isChargeableModification, normalizeTireDetails, requiresModificationManualReview, validateModificationSpecificDetails } from './modification-details.js'
import { billingAmountIsMissing, isDocMotorCharge } from './commercial-rules.js'

export const FIELD_TYPES = ['TEXT', 'LONG_TEXT', 'INTEGER', 'DECIMAL', 'MONEY', 'PERCENT', 'DATE', 'PHONE', 'EMAIL', 'CPF_CNPJ', 'VEHICLE_PLATE', 'SINGLE_SELECT', 'MULTI_SELECT', 'REPEATABLE_MODIFICATIONS', 'RADIO', 'CHECKBOX', 'YES_NO', 'CALCULATED', 'API_FIELD', 'INFO', 'DOCUMENT_REQUIREMENT']
export const DATA_ORIGINS = ['MANUAL', 'EXTERNAL', 'CALCULATED', 'ADMIN_CONFIRMED', 'UNAVAILABLE']
export const OPERATORS = ['EQUALS', 'NOT_EQUALS', 'GREATER_THAN', 'LESS_THAN', 'GREATER_OR_EQUAL', 'LESS_OR_EQUAL', 'BETWEEN', 'CONTAINS', 'NOT_CONTAINS', 'FILLED', 'EMPTY', 'TRUE', 'FALSE', 'IN_LIST', 'NOT_IN_LIST', 'COUNT_FILLED', 'PERCENTAGE_COMPARISON']
export const ACTION_TYPES = ['ADD_BILLING_ITEM', 'REMOVE_BILLING_ITEM', 'SET_QUANTITY', 'SET_AMOUNT', 'REQUIRE_FIELD', 'SHOW_FIELD', 'HIDE_FIELD', 'REQUIRE_DOCUMENT', 'SHOW_GUIDANCE', 'SHOW_ALERT', 'REQUIRE_EXTERNAL_QUERY', 'MANUAL_REVIEW', 'BLOCK_AUTOMATED_QUOTE', 'CLASSIFY_VIABILITY', 'REQUIRE_ADMIN_APPROVAL']
export const DERIVED_FIELD_KEYS = ['vehicle_target.plate_pattern', 'vehicle_donor.plate_pattern']
const DERIVED_FIELD_SOURCES = { 'vehicle_target.plate_pattern': 'vehicle_target.plate', 'vehicle_donor.plate_pattern': 'vehicle_donor.plate' }
const ADDITIONAL_CODES = new Set(['PCD_ADAPTATION', 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', 'DRIVING_SCHOOL_CONTROLS_REMOVAL', 'PASSENGER_CAPACITY_CHANGE', 'BODY_CHANGE', 'CHASSIS_LENGTHENING', 'CHASSIS_SHORTENING', 'AXLE_ADDITION', 'MOTORHOME_CONVERSION', 'LOAD_DEVICE_CHANGE', 'SPECIES_OTHER', 'OTHER_MODIFICATION'])
const CONTEXT_SAFE_CODES = new Set(['COLOR_CHANGE', 'WRAPPING', 'GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL', 'POWER_CHANGE', 'CYLINDER_CHANGE', 'SPECIES_COLLECTION', 'SPECIES_COMPETITION', ...ADDITIONAL_CODES])

const refSchema = z.object({ field: z.string().trim().min(1).max(100) }).strict()
const leafSchema = z.object({ field: z.string().trim().min(1).max(100), operator: z.enum(OPERATORS), value: z.unknown().optional(), value2: z.unknown().optional(), valueField: z.string().trim().min(1).max(100).optional(), values: z.array(z.unknown()).max(100).optional() }).strict()
const conditionSchema = z.lazy(() => z.union([
  z.object({ all: z.array(z.union([leafSchema, conditionSchema])).min(1).max(50) }).strict(),
  z.object({ any: z.array(z.union([leafSchema, conditionSchema])).min(1).max(50) }).strict(),
  leafSchema,
]))

export const conditionExpressionSchema = conditionSchema

export const serviceSchema = z.object({
  code: z.string().trim().regex(/^[A-Z0-9_]{3,60}$/),
  name: z.string().trim().min(3).max(180),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180),
  shortDescription: z.string().trim().max(500).optional().or(z.literal('')),
  detailedDescription: z.string().trim().max(10000).optional().or(z.literal('')),
  category: z.string().trim().min(2).max(80),
  serviceType: z.enum(['MAIN', 'COMPLEMENTARY']).default('MAIN'),
  availabilityMode: z.enum(['ALL', 'CONFIGURED']).default('ALL'),
  displayOrder: z.coerce.number().int().min(0).max(100000).default(0),
  availableToClient: z.boolean().default(true),
  availableToPartner: z.boolean().default(true),
  generalGuidance: z.string().trim().max(10000).optional().or(z.literal('')),
  internalNotes: z.string().trim().max(10000).optional().or(z.literal('')),
})

export const sectionSchema = z.object({
  stableKey: z.string().trim().regex(/^[a-zA-Z0-9_.-]{2,80}$/),
  label: z.string().trim().min(2).max(180),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  displayOrder: z.coerce.number().int().min(0).max(100000).default(0),
  visibilityCondition: conditionSchema.nullable().optional(),
})

export const fieldSchema = z.object({
  sectionId: z.string().uuid().nullable().optional(),
  fieldKey: z.string().trim().regex(/^[a-zA-Z][a-zA-Z0-9_.-]{1,99}$/),
  label: z.string().trim().min(2).max(180),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  placeholder: z.string().trim().max(180).optional().or(z.literal('')),
  fieldType: z.enum(FIELD_TYPES),
  defaultValue: z.unknown().nullable().optional(),
  unit: z.string().trim().max(32).optional().or(z.literal('')),
  isRequired: z.boolean().default(false),
  isEditable: z.boolean().default(true),
  minValue: z.coerce.number().finite().nullable().optional(),
  maxValue: z.coerce.number().finite().nullable().optional(),
  displayOrder: z.coerce.number().int().min(0).max(100000).default(0),
  visibilityCondition: conditionSchema.nullable().optional(),
  requiredCondition: conditionSchema.nullable().optional(),
  editabilityCondition: conditionSchema.nullable().optional(),
  dataOrigin: z.enum(DATA_ORIGINS).default('MANUAL'),
  sourcePath: z.string().trim().max(180).optional().or(z.literal('')),
  calculation: z.object({ operation: z.enum(['ADD', 'SUBTRACT', 'MULTIPLY', 'DIVIDE', 'PERCENT', 'PERCENT_VARIATION', 'ROUND']), operands: z.array(refSchema).min(1).max(4), decimals: z.number().int().min(0).max(6).optional() }).strict().nullable().optional(),
}).superRefine((value, context) => {
  if (value.minValue !== null && value.minValue !== undefined && value.maxValue !== null && value.maxValue !== undefined && value.minValue > value.maxValue) context.addIssue({ code: z.ZodIssueCode.custom, path: ['maxValue'], message: 'O limite máximo deve ser maior ou igual ao mínimo.' })
  if (value.fieldType === 'CALCULATED' && !value.calculation) context.addIssue({ code: z.ZodIssueCode.custom, path: ['calculation'], message: 'Campo calculado precisa de uma operação configurada.' })
})

export const optionSchema = z.object({ optionValue: z.string().trim().min(1).max(120), optionLabel: z.string().trim().min(1).max(180), displayOrder: z.coerce.number().int().min(0).max(100000).default(0) })
export const billingItemSchema = z.object({
  code: z.string().trim().regex(/^[A-Z0-9_]{3,80}$/), name: z.string().trim().min(2).max(180), description: z.string().trim().max(500).optional().or(z.literal('')),
  financialCategory: z.string().trim().min(2).max(80), defaultAmountCents: z.coerce.number().int().min(0).max(999999999999).nullable().optional(), status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  chargeNature: z.enum(['HONORARY', 'PUBLIC_FEE', 'OWN_SERVICE', 'THIRD_PARTY', 'ADDITIONAL_EXPENSE']), amountStatus: z.enum(['FIXED', 'ESTIMATED', 'QUOTE_ONLY', 'CLIENT_DIRECT', 'NOT_DEFINED']), paymentMode: z.string().trim().max(32).default('UNDEFINED'), isPublicFee: z.boolean().default(false), uf: z.string().regex(/^[A-Z]{2}$/).nullable().optional(), vehicleCategoryId: z.string().uuid().nullable().optional(), commercialProfile: z.string().trim().max(16).nullable().optional(), partnerCompanyId: z.string().uuid().nullable().optional(), validFrom: z.string().date().nullable().optional(), validUntil: z.string().date().nullable().optional(),
})

export const serviceBillingSchema = z.object({ billingItemId: z.string().uuid(), billingMode: z.enum(['REQUIRED', 'OPTIONAL', 'CONDITIONAL']), quantity: z.coerce.number().positive().max(1000).default(1), quantityExpression: conditionSchema.nullable().optional(), amountOverrideCents: z.coerce.number().int().min(0).max(999999999999).nullable().optional(), discountAllowed: z.boolean().default(false), visibleToPartner: z.boolean().default(true), visibleToClient: z.boolean().default(true), includeInTotal: z.boolean().default(true), conditionExpression: conditionSchema.nullable().optional(), displayOrder: z.coerce.number().int().min(0).max(100000).default(0) })
export const ruleSchema = z.object({ serviceId: z.string().uuid(), serviceVersionId: z.string().uuid().nullable().optional(), name: z.string().trim().min(2).max(180), description: z.string().trim().max(10000).optional().or(z.literal('')), vehicleCategoryId: z.string().uuid().nullable().optional(), uf: z.string().regex(/^[A-Z]{2}$/).nullable().optional(), conditions: conditionSchema, technicalLimits: z.record(z.unknown()).default({}), expectedResult: z.enum(['VIABLE', 'OUT_OF_CRITERIA', 'VIABLE_WITH_REQUIREMENTS', 'MANUAL_REVIEW']), status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'), priority: z.coerce.number().int().min(0).max(100000).default(100), referenceText: z.string().trim().max(500).optional().or(z.literal('')) })
export const actionSchema = z.object({ actionType: z.enum(ACTION_TYPES), targetKey: z.string().trim().max(180).nullable().optional(), payload: z.record(z.unknown()).default({}), displayOrder: z.coerce.number().int().min(0).max(100000).default(0) })
export const documentSchema = z.object({ documentCode: z.string().trim().regex(/^[A-Z0-9_]{2,80}$/), name: z.string().trim().min(2).max(180), description: z.string().trim().max(500).optional().or(z.literal('')), requirementType: z.enum(['REQUIRED', 'OPTIONAL', 'CONDITIONAL', 'MANUAL_REVIEW']), conditionExpression: conditionSchema.nullable().optional(), displayOrder: z.coerce.number().int().min(0).max(100000).default(0) })
export const externalQuerySchema = z.object({ sourceId: z.string().uuid(), queryKey: z.string().trim().regex(/^[A-Z0-9_]{2,80}$/), label: z.string().trim().min(2).max(180), contextKey: z.string().trim().regex(/^[a-zA-Z][a-zA-Z0-9_.-]{1,79}$/), plateFieldKey: z.string().trim().max(100).nullable().optional(), isRequired: z.boolean().default(false), isEnabled: z.boolean().default(true) })
export const queryMappingSchema = z.object({ targetFieldKey: z.string().trim().regex(/^[a-zA-Z][a-zA-Z0-9_.-]{1,99}$/), normalizedPath: z.string().trim().min(1).max(180), dataOrigin: z.enum(['EXTERNAL', 'ADMIN_CONFIRMED']).default('EXTERNAL') })
export const messageSchema = z.object({ messageKey: z.string().trim().regex(/^[A-Z0-9_]{2,80}$/), severity: z.enum(['INFO', 'WARNING', 'ERROR', 'SUCCESS']).default('INFO'), content: z.string().trim().min(2).max(5000), conditionExpression: conditionSchema.nullable().optional(), displayOrder: z.coerce.number().int().min(0).max(100000).default(0) })
export const simulationRequestSchema = z.object({ answers: z.record(z.unknown()).default({}), fixtureContext: z.record(z.unknown()).default({}) }).strict()

export const vehicleModificationSchema = z.object({
  code: z.string().trim().regex(/^[A-Z0-9_]{3,80}$/),
  name: z.string().trim().min(3).max(180),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
  displayOrder: z.coerce.number().int().min(0).max(100000).default(0),
  billingItemId: z.string().uuid().nullable().optional(),
  requiresPriorAuthorization: z.boolean().default(false),
  requiresCsv: z.boolean().default(false),
  requiresEcv: z.boolean().default(false),
  requiresManualReview: z.boolean().default(false),
  requiresDescription: z.boolean().default(false),
  officialReferenceUrl: z.string().url().max(500).nullable().optional(),
  guidance: z.string().trim().max(5000).optional().or(z.literal('')),
  legalStatus: z.enum(['CONFIRMED', 'A_CONFIRMAR', 'NOT_APPLICABLE']).default('A_CONFIRMAR'),
}).strict()
export const vehicleModificationDocumentSchema = z.object({ documentCode: z.string().trim().regex(/^[A-Z0-9_]{2,80}$/), name: z.string().trim().min(2).max(180), requirementType: z.enum(['REQUIRED', 'DISPENSED', 'CONDITIONAL', 'A_CONFIRMAR']), description: z.string().trim().max(500).optional().or(z.literal('')), conditionExpression: conditionSchema.nullable().optional(), displayOrder: z.coerce.number().int().min(0).max(100000).default(0) }).strict()
export const vehicleModificationMessageSchema = z.object({ messageKey: z.string().trim().regex(/^[A-Z0-9_]{2,80}$/), severity: z.enum(['INFO', 'WARNING', 'ERROR', 'SUCCESS']).default('INFO'), content: z.string().trim().min(2).max(1000), conditionExpression: conditionSchema.nullable().optional(), displayOrder: z.coerce.number().int().min(0).max(100000).default(0) }).strict()

function depth(value, current = 0) { if (!value || typeof value !== 'object') return current; if (current > 8) return current; const values = Array.isArray(value) ? value : Object.values(value); return values.reduce((max, item) => Math.max(max, depth(item, current + 1)), current) }
function lookup(value, key) { return Object.prototype.hasOwnProperty.call(value, key) ? value[key] : undefined }
function operand(condition, values) { return condition.valueField ? lookup(values, condition.valueField) : condition.value }
function isEmpty(value) { return value === undefined || value === null || value === '' }
function numeric(value) { return typeof value === 'number' && Number.isFinite(value) ? value : (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)) ? Number(value) : null) }

export function normalizePlate(value) {
  const result = normalizePlateInput(value)
  return { value: result.value, pattern: result.pattern }
}

export function evaluateCondition(condition, values) {
  if (!condition) return false
  if (Array.isArray(condition.all)) return condition.all.every((item) => evaluateCondition(item, values))
  if (Array.isArray(condition.any)) return condition.any.some((item) => evaluateCondition(item, values))
  const left = lookup(values, condition.field); const right = operand(condition, values); const op = condition.operator
  if (op === 'FILLED') return !isEmpty(left)
  if (op === 'EMPTY') return isEmpty(left)
  if (op === 'TRUE') return left === true
  if (op === 'FALSE') return left === false
  if (op === 'COUNT_FILLED') return Array.isArray(left) && left.some((entry) => entry && typeof entry === 'object' && String(entry.code || '').trim() !== '')
  if (op === 'IN_LIST') return Array.isArray(condition.values) && condition.values.includes(left)
  if (op === 'NOT_IN_LIST') return Array.isArray(condition.values) && !condition.values.includes(left)
  if (op === 'CONTAINS' || op === 'NOT_CONTAINS') { const result = Array.isArray(left) ? left.includes(right) : String(left ?? '').includes(String(right ?? '')); return op === 'CONTAINS' ? result : !result }
  const leftNumber = numeric(left); const rightNumber = numeric(right)
  if (['GREATER_THAN', 'LESS_THAN', 'GREATER_OR_EQUAL', 'LESS_OR_EQUAL', 'BETWEEN', 'PERCENTAGE_COMPARISON'].includes(op) && (leftNumber === null || rightNumber === null)) return false
  if (op === 'EQUALS') return left === right || (leftNumber !== null && rightNumber !== null && leftNumber === rightNumber)
  if (op === 'NOT_EQUALS') return !isEmpty(left) && !isEmpty(right) && !evaluateCondition({ field: condition.field, operator: 'EQUALS', value: right }, values)
  if (op === 'GREATER_THAN') return leftNumber > rightNumber
  if (op === 'LESS_THAN') return leftNumber < rightNumber
  if (op === 'GREATER_OR_EQUAL') return leftNumber >= rightNumber
  if (op === 'LESS_OR_EQUAL') return leftNumber <= rightNumber
  if (op === 'BETWEEN') { const end = numeric(condition.value2); return end !== null && leftNumber >= rightNumber && leftNumber <= end }
  if (op === 'PERCENTAGE_COMPARISON') return Math.abs(leftNumber - rightNumber) / Math.max(Math.abs(rightNumber), 1) * 100 <= Number(condition.value2 ?? 0)
  return false
}

export function calculateFields(fields, input) {
  const values = { ...input }
  const calculated = fields.filter((field) => field.field_type === 'CALCULATED' && field.calculation)
  for (let pass = 0; pass < calculated.length; pass += 1) {
    for (const field of calculated) {
      const calc = typeof field.calculation === 'string' ? JSON.parse(field.calculation) : field.calculation
      const args = calc.operands.map((ref) => numeric(lookup(values, ref.field)))
      if (args.some((arg) => arg === null)) continue
      let result = null
      if (calc.operation === 'ADD') result = args.reduce((sum, value) => sum + value, 0)
      if (calc.operation === 'SUBTRACT') result = args.slice(1).reduce((total, value) => total - value, args[0])
      if (calc.operation === 'MULTIPLY') result = args.reduce((total, value) => total * value, 1)
      if (calc.operation === 'DIVIDE' && args.slice(1).every((value) => value !== 0)) result = args.slice(1).reduce((total, value) => total / value, args[0])
      if (calc.operation === 'PERCENT' && args[1] !== 0) result = args[0] * args[1] / 100
      if (calc.operation === 'PERCENT_VARIATION' && args[1] !== 0) result = (args[0] - args[1]) / args[1] * 100
      if (calc.operation === 'ROUND') result = Number(args[0].toFixed(calc.decimals ?? 2))
      if (result !== null && Number.isFinite(result)) values[field.field_key] = result
    }
  }
  return values
}

function quantityFor(item, values) {
  if (item.code === 'ADDITIONAL_MODIFICATION') return chargeableAdditionalEntries(values['modifications.additional']).length
  const expression = item.quantity_expression ? (typeof item.quantity_expression === 'string' ? JSON.parse(item.quantity_expression) : item.quantity_expression) : null
  if (!expression) return Number(item.quantity || 1)
  if (expression.operator === 'COUNT_FILLED') {
    const value = values[expression.field]
    return expression.field === 'modifications.additional' ? chargeableAdditionalEntries(value).length : Array.isArray(value) ? value.filter((entry) => entry && typeof entry === 'object' && String(entry.code || '').trim()).length : 0
  }
  return Number(item.quantity || 1)
}

export function validateConfiguration(fields, conditions = []) {
  const errors = []
  if (!Array.isArray(fields)) return ['A configuração de campos do serviço é inválida.']
  if (!Array.isArray(conditions)) errors.push('A configuração de condições do serviço é inválida.')
  const normalizedConditions = Array.isArray(conditions) ? conditions : []
  const keys = new Set([...fields.map((field) => field.field_key), ...DERIVED_FIELD_KEYS])
  const referencesOf = (value, references = []) => { if (!value || typeof value !== 'object') return references; if (Array.isArray(value)) { value.forEach((item) => referencesOf(item, references)); return references } for (const [key, child] of Object.entries(value)) { if ((key === 'field' || key === 'valueField') && typeof child === 'string') references.push(child); else referencesOf(child, references) } return references }
  for (const condition of normalizedConditions) { if (depth(condition) > 8) errors.push('A condição excede a profundidade máxima de 8 níveis.'); for (const key of referencesOf(condition)) { if (!keys.has(key)) errors.push(`A configuração referencia o campo inexistente: ${key}.`); if (DERIVED_FIELD_SOURCES[key] && !keys.has(DERIVED_FIELD_SOURCES[key])) errors.push(`O campo derivado ${key} exige o campo de origem ${DERIVED_FIELD_SOURCES[key]}.`) } }
  const calculatedFields = fields.filter((field) => field.field_type === 'CALCULATED' && field.calculation)
  const graph = new Map()
  for (const field of calculatedFields) {
    const operands = field.calculation && Array.isArray(field.calculation.operands) ? field.calculation.operands : null
    if (!operands) { errors.push(`O campo calculado ${field.field_key} possui uma configuração de operandos inválida.`); continue }
    const references = []
    for (const operand of operands) {
      if (!operand || typeof operand.field !== 'string' || !operand.field) { errors.push(`O campo calculado ${field.field_key} possui um operando inválido.`); continue }
      references.push(operand.field)
      if (!keys.has(operand.field)) errors.push(`A configuração referencia o campo inexistente: ${operand.field}.`)
    }
    graph.set(field.field_key, references)
  }
  const visiting = new Set(); const visited = new Set()
  const visit = (key) => { if (visiting.has(key)) return true; if (visited.has(key)) return false; visiting.add(key); const cycle = (graph.get(key) || []).some((dependency) => graph.has(dependency) && visit(dependency)); visiting.delete(key); visited.add(key); return cycle }
  for (const key of graph.keys()) if (visit(key)) errors.push(`Dependência circular detectada no campo ${key}.`)
  return [...new Set(errors)]
}

export const SERVICE_CONTEXTS = Object.freeze({ SUSPENSION: 'SUSPENSION_V1', MODIFICATIONS: 'MODIFICATIONS_V1' })
const SUSPENSION_ADDITIONAL_CODES = new Set(['COLOR_CHANGE', 'WRAPPING', 'GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL', 'POWER_CHANGE', 'CYLINDER_CHANGE'])
const MODIFICATIONS_OWN_CODES = new Set([...CONTEXT_SAFE_CODES, 'WHEELS_TIRES'])

function validateModificationAnswers(values, catalog = [], serviceContext = 'GENERIC') {
  const entries = values['modifications.additional']
  if (entries === undefined || entries === null || entries === '') return []
  if (!Array.isArray(entries)) return [{ field: 'modifications.additional', code: 'INVALID_MODIFICATIONS', message: 'Selecione as modificações adicionais em uma lista válida.' }]
  const catalogByCode = new Map(catalog.filter((item) => item && item.code).map((item) => [String(item.code).trim().toUpperCase(), item]))
  const seen = new Set()
  const errors = []
  const nonEmptyEntries = entries.filter((entry) => String(entry?.code || '').trim())
  if (values['modifications.include'] === 'YES' && nonEmptyEntries.length === 0) errors.push({ field: 'modifications.additional', code: 'MODIFICATION_REQUIRED', message: 'Adicione pelo menos uma modificação válida ou selecione Não.' })
  if (nonEmptyEntries.length > 10) errors.push({ field: 'modifications.additional', code: 'TOO_MANY_MODIFICATIONS', message: 'Adicione no máximo 10 modificações por análise.' })
  const selectedCodes = new Set(nonEmptyEntries.map((entry) => String(entry.code).trim().toUpperCase()))
  if (selectedCodes.has('GNV_INSTALLATION') && selectedCodes.has('GNV_REMOVAL')) errors.push({ field: 'modifications.additional', code: 'CONTRADICTORY_GNV_OPERATIONS', message: 'Não selecione instalação e retirada de GNV na mesma análise.' })
  if (selectedCodes.has('SECURITY_ARMOR_INSTALLATION') && selectedCodes.has('SECURITY_ARMOR_REMOVAL')) errors.push({ field: 'modifications.additional', code: 'CONTRADICTORY_ARMOR_OPERATIONS', message: 'Não selecione instalação e retirada de blindagem na mesma análise.' })
  if (selectedCodes.has('DRIVING_SCHOOL_CONTROLS_INSTALLATION') && selectedCodes.has('DRIVING_SCHOOL_CONTROLS_REMOVAL')) errors.push({ field: 'modifications.additional', code: 'CONTRADICTORY_DRIVING_SCHOOL_OPERATIONS', message: 'Não selecione instalação e retirada de comandos de autoescola na mesma operação.' })
  for (const [entryIndex, entry] of entries.entries()) {
    const code = String(entry?.code || '').trim().toUpperCase()
    const description = String(entry?.description || '').trim()
    const compliance = String(entry?.compliance || '').trim().toUpperCase()
    if (!code) continue
    if (seen.has(code) && code !== 'OTHER_MODIFICATION') errors.push({ field: 'modifications.additional', code: 'DUPLICATE_MODIFICATION', message: 'Não repita a mesma modificação adicional.' })
    seen.add(code)
    const allowedByContext = serviceContext === SERVICE_CONTEXTS.SUSPENSION ? SUSPENSION_ADDITIONAL_CODES.has(code) : serviceContext === SERVICE_CONTEXTS.MODIFICATIONS ? MODIFICATIONS_OWN_CODES.has(code) : CONTEXT_SAFE_CODES.has(code)
    if (!allowedByContext) errors.push({ field: 'modifications.additional', code: 'MODIFICATION_NOT_ALLOWED', message: 'Esta modificação possui fluxo próprio e não pode ser adicionada aqui.' })
    const item = catalogByCode.get(code)
    if (!item) errors.push({ field: 'modifications.additional', code: 'MODIFICATION_NOT_FOUND', message: 'A modificação selecionada não está disponível no catálogo.' })
    if (item && String(item.status).toUpperCase() !== 'ACTIVE') errors.push({ field: 'modifications.additional', code: 'MODIFICATION_INACTIVE', message: 'A modificação selecionada está inativa.' })
    const categoryScopes = Array.isArray(item?.vehicle_category_codes) ? item.vehicle_category_codes.map((value) => String(value).toUpperCase()) : []
    if (item && categoryScopes.length && !categoryScopes.includes(String(values['vehicle_target.category'] || '').toUpperCase())) errors.push({ field: 'modifications.additional', code: 'MODIFICATION_CATEGORY_NOT_ALLOWED', message: 'A modificação selecionada não está configurada para a categoria do veículo.' })
    const ufScopes = Array.isArray(item?.ufs) ? item.ufs.map((value) => String(value).toUpperCase()) : []
    if (item && ufScopes.length && !ufScopes.includes(String(values['vehicle_target.state'] || '').toUpperCase())) errors.push({ field: 'modifications.additional', code: 'MODIFICATION_UF_NOT_ALLOWED', message: 'A modificação selecionada não está configurada para a UF informada.' })
    const generatedDescription = buildModificationDescription(code, entry?.details, description)
    if (!generatedDescription) errors.push({ field: 'modifications.additional', entryIndex, code: 'MODIFICATION_DESCRIPTION_REQUIRED', message: 'Descreva a alteração para análise.' })
    if (!['COLOR_CHANGE', 'WRAPPING', 'WHEELS_TIRES', 'GNV_INSTALLATION', 'GNV_REMOVAL', 'FUEL_CHANGE', 'SECURITY_ARMOR_INSTALLATION', 'SECURITY_ARMOR_REMOVAL', 'POWER_CHANGE', 'CYLINDER_CHANGE', 'SPECIES_COLLECTION', 'SPECIES_COMPETITION', 'PCD_ADAPTATION', 'DRIVING_SCHOOL_CONTROLS_INSTALLATION', 'DRIVING_SCHOOL_CONTROLS_REMOVAL', 'PASSENGER_CAPACITY_CHANGE', 'BODY_CHANGE', 'CHASSIS_LENGTHENING', 'CHASSIS_SHORTENING', 'AXLE_ADDITION', 'MOTORHOME_CONVERSION', 'LOAD_DEVICE_CHANGE', 'SPECIES_OTHER'].includes(code) && !['YES', 'NO', 'UNKNOWN'].includes(compliance)) errors.push({ field: 'modifications.additional', entryIndex, code: 'MODIFICATION_COMPLIANCE_REQUIRED', message: 'Informe se a modificação respeita as regras do Detran.' })
    if (blocksModificationAutomatically(entry, values['vehicle_target.category'])) errors.push({ field: 'modifications.additional', entryIndex, code: 'MODIFICATION_OUT_OF_CRITERIA', message: 'Esta combinação não pode receber orçamento automático.' })
    errors.push(...validateModificationSpecificDetails(entry, entryIndex))
  }
  const otherDescriptions = entries.filter((entry) => String(entry?.code || '').trim().toUpperCase() === 'OTHER_MODIFICATION').map((entry) => String(entry?.description || '').trim().toLocaleLowerCase()).filter(Boolean)
  const otherCount = entries.filter((entry) => String(entry?.code || '').trim().toUpperCase() === 'OTHER_MODIFICATION').length
  if (otherCount > 1 && otherDescriptions.length !== otherCount) errors.push({ field: 'modifications.additional', code: 'OTHER_DESCRIPTION_REQUIRED', message: 'Descreva cada outra modificação quando houver mais de uma.' })
  if (new Set(otherDescriptions).size !== otherDescriptions.length) errors.push({ field: 'modifications.additional', code: 'DUPLICATE_OTHER_DESCRIPTION', message: 'Descreva cada outra modificação de forma diferente.' })
  if (values['wheels.include'] === 'YES' && seen.has('WHEELS_TIRES')) errors.push({ field: 'modifications.additional', code: 'DUPLICATE_WHEELS_MODIFICATION', message: 'Rodas e pneus já foram selecionados como serviço adicional.' })
  return errors
}

function presentationMetadata(fields, options, catalog) {
  const optionsByField = new Map()
  for (const field of fields) optionsByField.set(field.field_key, {})
  for (const option of options) {
    const field = fields.find((candidate) => candidate.id === option.field_id)
    if (field) optionsByField.get(field.field_key)[String(option.option_value)] = String(option.option_label)
  }
  return {
    options: Object.fromEntries(optionsByField),
    modifications: Object.fromEntries(catalog.filter((item) => item?.code).map((item) => [String(item.code), { name: String(item.name || item.code), description: item.description || null }])),
  }
}

function displayItems(items, values, catalog) {
  const rawAdditional = Array.isArray(values['modifications.additional']) ? values['modifications.additional'].filter((entry) => entry && typeof entry === 'object' && String(entry.code || '').trim() && isChargeableModification(entry)) : []
  const additional = []
  let colorPair = []
  let performancePair = []
  for (const entry of rawAdditional) {
    const code = String(entry.code || '').toUpperCase()
    if (['COLOR_CHANGE', 'WRAPPING'].includes(code)) { colorPair.push(entry); continue }
    if (['POWER_CHANGE', 'CYLINDER_CHANGE'].includes(code)) { performancePair.push(entry); continue }
    additional.push(entry)
  }
  if (colorPair.length) additional.push({ ...colorPair[0], code: 'COLOR_CHANGE_WRAPPING', description: colorPair.map((entry) => String(entry.description || '').trim()).filter(Boolean).join(' / ') })
  if (performancePair.length) additional.push({ ...performancePair[0], code: 'POWER_CYLINDER_CHANGE', description: performancePair.map((entry) => String(entry.description || '').trim()).filter(Boolean).join(' / ') })
  if (!additional.length) return items.filter((item) => item.code !== 'ADDITIONAL_MODIFICATION')
  const base = items.find((item) => item.code === 'ADDITIONAL_MODIFICATION')
  if (!base) return items
  const unit = base.amount_override_cents ?? base.default_amount_cents
  const expanded = additional.map((entry) => {
    const item = catalog.find((candidate) => candidate.code === entry.code)
    const color = entry.code === 'COLOR_CHANGE_WRAPPING'
    const performance = entry.code === 'POWER_CYLINDER_CHANGE'
    return { ...base, code: `${base.code}:${entry.code}`, source_billing_code: base.code, modification_code: String(entry.code), name: color ? 'Mudança de cor / Envelopamento' : performance ? 'Solicitação de alteração de potência e cilindrada do veículo' : `Regularização de ${item?.name || entry.code}`, description: entry.description || null, quantity: 1, amount_cents: unit, unit_amount_cents: unit, total_cents: unit === null || unit === undefined ? null : Number(unit) }
  })
  return [...items.filter((item) => item.code !== 'ADDITIONAL_MODIFICATION'), ...expanded]
}

const finiteNumber = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function motorChangeLabel(values) {
  const targetPower = finiteNumber(values['vehicle_target.power_cv'])
  const donorPower = finiteNumber(values['vehicle_donor.power_cv'])
  const targetCylinder = finiteNumber(values['vehicle_target.engine_cc'])
  const donorCylinder = finiteNumber(values['vehicle_donor.engine_cc'])
  const changes = []
  if (targetPower !== null && donorPower !== null && targetPower !== donorPower) changes.push('potência')
  if (targetCylinder !== null && donorCylinder !== null && targetCylinder !== donorCylinder) changes.push('cilindrada')
  if (String(values['vehicle_target.fuel'] || '') && String(values['vehicle_donor.fuel'] || '') && values['vehicle_target.fuel'] !== values['vehicle_donor.fuel']) changes.push('combustível')
  if (!changes.length) return { name: 'Solicitação de modificação', description: null }
  const last = changes.pop()
  const characteristics = changes.length ? `${changes.join(', ')} e ${last}` : last
  const technical = []
  if (targetPower !== null && donorPower !== null && targetPower !== donorPower) technical.push(`${targetPower} CV para ${donorPower} CV`)
  if (targetCylinder !== null && donorCylinder !== null && targetCylinder !== donorCylinder) technical.push(`${targetCylinder} cm³ para ${donorCylinder} cm³`)
  return { name: `Solicitação de alteração de ${characteristics} do veículo`, description: technical.length ? technical.join(' · ') : null }
}

export function presentCommercialItems(items, values) {
  return items.map((item) => {
    if (item.code === 'TRANSFER_FEE') return { ...item, name: 'Taxa de modificação', description: null }
    if (item.code === 'MODIFICATION_REQUEST') return { ...item, ...motorChangeLabel(values) }
    if (item.code?.includes(':')) return item
    return { ...item, description: null }
  })
}

export function evaluateService({ fields, options = [], billingItems = [], rules = [], documents = [], messages = [], answers = {}, context = {}, modificationCatalog = [], serviceContext = 'GENERIC' }) {
  const input = { ...context, ...answers }
  const category = String(input['vehicle_target.category'] || '').toUpperCase()
  const identificationMode = String(input['engine.identification_mode'] || '').toUpperCase()
  if (category === 'MOTORCYCLE' && input['motorcycle.compatibility_declaration'] === undefined) input['motorcycle.compatibility_declaration'] = false
  if (category === 'MOTORCYCLE') delete input['engine.identification_mode']
  if (category === 'MOTORCYCLE' || identificationMode === 'UNKNOWN') for (const key of Object.keys(input)) if (key.startsWith('vehicle_donor.')) delete input[key]
  if (identificationMode === 'MANUAL') { delete input['vehicle_donor.plate']; delete input['vehicle_donor.plate_pattern'] }
  const normalized = normalizeSimulationAnswers(fields, options, input)
  const visibleFields = new Set()
  for (const field of fields) {
    const requiredCondition = field.required_condition ? (typeof field.required_condition === 'string' ? JSON.parse(field.required_condition) : field.required_condition) : null
    const visibleCondition = field.visibility_condition ? (typeof field.visibility_condition === 'string' ? JSON.parse(field.visibility_condition) : field.visibility_condition) : null
    const visible = !visibleCondition || evaluateCondition(visibleCondition, normalized.values)
    if (visible) visibleFields.add(field.field_key); else delete normalized.values[field.field_key]
    const applies = visible && (!requiredCondition || evaluateCondition(requiredCondition, normalized.values))
    const value = normalized.values[field.field_key]
    if (applies && (field.is_required || requiredCondition) && (value === undefined || value === null || value === '')) normalized.errors.push({ field: field.field_key, label: field.label, code: 'REQUIRED_FIELD', message: 'Preencha este campo para continuar.' })
  }
  if (Array.isArray(normalized.values['modifications.additional'])) normalized.values['modifications.additional'] = normalized.values['modifications.additional'].map((entry) => ({ ...entry, details: String(entry?.code || '').toUpperCase() === 'WHEELS_TIRES' ? normalizeTireDetails(entry?.details) : entry?.details, description: buildModificationDescription(entry?.code, entry?.details, entry?.description) }))
  normalized.errors.push(...validateModificationAnswers(normalized.values, modificationCatalog, serviceContext))
  if (normalized.errors.length) { const error = new Error('INVALID_SIMULATION_INPUT'); error.code = 'INVALID_SIMULATION_INPUT'; error.details = normalized.errors; throw error }
  const values = calculateFields(fields, normalized.values); for (const field of fields) if (!visibleFields.has(field.field_key)) delete values[field.field_key]; const targetPlate = normalizePlate(values['vehicle_target.plate']); if (targetPlate.pattern !== 'UNKNOWN') values['vehicle_target.plate_pattern'] = targetPlate.pattern; const donorPlate = normalizePlate(values['vehicle_donor.plate']); if (donorPlate.pattern !== 'UNKNOWN') values['vehicle_donor.plate_pattern'] = donorPlate.pattern; const trace = []; const appliedItems = new Map(); const documentsResult = []; const actions = []; let blocked = false; let manualReview = false; let viability = null
  for (const item of billingItems) { const condition = item.condition_expression ? (typeof item.condition_expression === 'string' ? JSON.parse(item.condition_expression) : item.condition_expression) : null; const applies = item.billing_mode === 'REQUIRED' || Boolean(condition && evaluateCondition(condition, values)); if (applies) appliedItems.set(item.code, { ...item, reason: item.billing_mode === 'REQUIRED' ? 'Obrigatório' : 'Condição atendida' }) }
  for (const rule of [...rules].sort((a, b) => a.priority - b.priority)) { const category = values['vehicle_target.category']; const categoryMatches = !category || !rule.vehicle_category_code || rule.vehicle_category_code === category; const condition = typeof rule.conditions === 'string' ? JSON.parse(rule.conditions) : rule.conditions; if (!categoryMatches || !evaluateCondition(condition, values)) { trace.push({ rule: rule.name, matched: false }); continue } const result = { rule: rule.name, matched: true, expectedResult: rule.expected_result, description: rule.description || null }; trace.push(result); if (rule.expected_result === 'OUT_OF_CRITERIA') blocked = true; if (rule.expected_result === 'MANUAL_REVIEW') manualReview = true; viability = rule.expected_result
    const ruleActions = (rule.actions || []).filter((action) => action && action.action_type); for (const action of ruleActions) { actions.push(action); if (action.action_type === 'BLOCK_AUTOMATED_QUOTE') blocked = true; if (action.action_type === 'MANUAL_REVIEW' || action.action_type === 'REQUIRE_ADMIN_APPROVAL') manualReview = true; if (action.action_type === 'CLASSIFY_VIABILITY') viability = action.payload?.result || viability; if (action.action_type === 'ADD_BILLING_ITEM' && action.target_key && !appliedItems.has(action.target_key)) { const target = billingItems.find((item) => item.code === action.target_key); if (target) appliedItems.set(target.code, { ...target, reason: 'Regra atendida' }) } if (action.action_type === 'REMOVE_BILLING_ITEM' && action.target_key) appliedItems.delete(action.target_key) }
  }
  for (const document of documents) { const condition = document.condition_expression ? (typeof document.condition_expression === 'string' ? JSON.parse(document.condition_expression) : document.condition_expression) : null; if (document.requirement_type === 'REQUIRED' || (condition && evaluateCondition(condition, values))) documentsResult.push(document) }
  const selectedModificationCodes = new Set(Array.isArray(values['modifications.additional']) ? values['modifications.additional'].map((entry) => String(entry?.code || '').trim().toUpperCase()).filter(Boolean) : [])
  const manualCatalogItems = modificationCatalog.filter((item) => selectedModificationCodes.has(String(item.code || '').trim().toUpperCase()) && item.requires_manual_review)
  if (manualCatalogItems.length) { manualReview = true; trace.push({ rule: 'Modificação adicional exige análise manual', matched: true, expectedResult: 'MANUAL_REVIEW', description: 'Uma das modificações adicionais selecionadas exige análise manual.' }) }
  const selectedCatalogItems = modificationCatalog.filter((item) => selectedModificationCodes.has(String(item.code || '').trim().toUpperCase()))
  const legalStatusPending = selectedCatalogItems.some((item) => item.legal_status && !['CONFIRMED', 'NOT_APPLICABLE'].includes(String(item.legal_status).toUpperCase()))
  if (legalStatusPending) { manualReview = true; trace.push({ rule: 'Status jurídico da modificação ainda não confirmado', matched: true, expectedResult: 'MANUAL_REVIEW', description: 'A modificação selecionada possui requisitos documentais ou jurídicos ainda pendentes de confirmação.' }) }
  const nonCompliantAdditional = Array.isArray(values['modifications.additional']) && values['modifications.additional'].some((entry) => requiresModificationManualReview(entry, values['vehicle_target.category']))
  if (nonCompliantAdditional) { manualReview = true; trace.push({ rule: 'Conformidade da modificação adicional não confirmada', matched: true, expectedResult: 'MANUAL_REVIEW', description: 'Uma modificação adicional foi informada como não conforme ou sem confirmação.' }) }
  if (Array.isArray(values['modifications.additional'])) {
    for (const entry of values['modifications.additional']) {
      const assessment = assessModificationRule(entry, values['vehicle_target.category'])
      if (assessment.manualReview && assessment.reason) trace.push({ rule: `Análise manual: ${assessment.code}`, matched: true, expectedResult: 'MANUAL_REVIEW', description: assessment.reason })
    }
  }
  for (const item of modificationCatalog) for (const document of item.documents || []) if (selectedModificationCodes.has(String(item.code)) && document.requirement_type !== 'DISPENSED') { const condition = document.condition_expression ? (typeof document.condition_expression === 'string' ? JSON.parse(document.condition_expression) : document.condition_expression) : null; if (!condition || evaluateCondition(condition, values)) documentsResult.push(document) }
  const uniqueDocuments = [...new Map(documentsResult.map((document) => [String(document.document_code || document.name), document])).values()]
  const onlyNonChargeableChange = Array.isArray(values['modifications.additional']) && values['modifications.additional'].length > 0 && chargeableAdditionalEntries(values['modifications.additional']).length === 0 && values['modifications.additional'].every((entry) => ['COLOR_CHANGE', 'WRAPPING', 'POWER_CHANGE', 'CYLINDER_CHANGE'].includes(String(entry?.code || '').toUpperCase())) && !values['suspension.change_type'] && !values['wheels.include']
  if (onlyNonChargeableChange) { appliedItems.delete('TRANSFER_FEE'); appliedItems.delete('SERVICE_FEE') }
  const items = [...appliedItems.values()].map((item) => { const quantity = quantityFor(item, values); return { ...item, quantity, amount_cents: item.amount_override_cents ?? item.default_amount_cents, total_cents: item.amount_override_cents !== null && item.amount_override_cents !== undefined ? Number(item.amount_override_cents) * quantity : (item.default_amount_cents === null ? null : Number(item.default_amount_cents) * quantity) } })
  const viable = viability === 'VIABLE' || viability === 'VIABLE_WITH_REQUIREMENTS'
  const applicableItems = items.filter((item) => item.code !== 'ADDITIONAL_MODIFICATION' || Number(item.quantity || 0) > 0)
  const ownCommercialItems = applicableItems.filter(isDocMotorCharge)
  const missingOwnAmounts = ownCommercialItems.filter(billingAmountIsMissing).map((item) => item.code)
  const commercialAvailable = !blocked && !manualReview && viable && missingOwnAmounts.length === 0
  const commercialItems = commercialAvailable ? ownCommercialItems : []
  const finalViability = blocked ? 'OUT_OF_CRITERIA' : manualReview ? 'MANUAL_REVIEW' : viability || 'UNCLASSIFIED'
  const messagesResult = messages.filter((message) => { const condition = message.condition_expression ? (typeof message.condition_expression === 'string' ? JSON.parse(message.condition_expression) : message.condition_expression) : null; if (condition && !evaluateCondition(condition, values)) return false; const key = String(message.message_key || ''); if (key.startsWith('MANUAL_REVIEW_')) return !commercialAvailable; return commercialAvailable || !key.startsWith('OUT_OF_CRITERIA_') })
  if (commercialAvailable && applicableItems.some((item) => !isDocMotorCharge(item))) messagesResult.push({ message_key: 'EXTERNAL_INSPECTION_NOTICE', severity: 'INFO', content: 'Os valores das vistorias e inspeções veiculares não estão inclusos neste orçamento.' })
  const commercialDisplayItems = commercialAvailable ? presentCommercialItems(displayItems(commercialItems, values, modificationCatalog), values) : []
  const publicItems = commercialAvailable ? presentCommercialItems(commercialItems, values) : []
  return { values, items: publicItems, display_items: commercialDisplayItems, total_cents: commercialAvailable ? commercialItems.reduce((sum, item) => sum + (item.total_cents !== null ? item.total_cents : 0), 0) : null, missing_amount_items: commercialAvailable ? [] : missingOwnAmounts, documents: uniqueDocuments, messages: messagesResult, presentation: presentationMetadata(fields, options, modificationCatalog), actions, trace, reasons: trace.filter((item) => item.matched && item.description).map((item) => item.description), blocked, manual_review: manualReview, commercial_available: commercialAvailable, viability: finalViability }
}
