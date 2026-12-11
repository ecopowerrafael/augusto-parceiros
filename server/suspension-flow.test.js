import { describe, expect, it } from 'vitest'
import { evaluateSuspension as evaluateSuspensionRaw, SUSPENSION_FIELDS, suspensionFormDefinition } from './suspension-flow.js'

const billing = [
  { code: 'TRANSFER_FEE', billing_mode: 'REQUIRED', default_amount_cents: 29580, quantity: 1, include_in_total: 1 },
  { code: 'SERVICE_FEE', billing_mode: 'REQUIRED', default_amount_cents: 16000, quantity: 1, include_in_total: 1 },
  { code: 'SUSPENSION_REGULARIZATION', billing_mode: 'REQUIRED', default_amount_cents: 30000, quantity: 1, include_in_total: 1 },
  { code: 'MERCOSUR_PLATE_AUTHORIZATION', billing_mode: 'CONDITIONAL', default_amount_cents: 22000, quantity: 1, include_in_total: 1, condition_expression: { field: 'vehicle_target.plate_pattern', operator: 'EQUALS', value: 'OLD' } },
  { code: 'WHEELS_TIRES_REGULARIZATION', billing_mode: 'CONDITIONAL', default_amount_cents: 30000, quantity: 1, include_in_total: 1, condition_expression: { field: 'wheels.include', operator: 'EQUALS', value: 'YES' } },
  { code: 'ADDITIONAL_MODIFICATION', billing_mode: 'CONDITIONAL', default_amount_cents: 30000, quantity_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, include_in_total: 1, condition_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' } },
]
const catalog = [{ code: 'COLOR_CHANGE', name: 'Mudança de cor', status: 'ACTIVE', vehicle_category_codes: ['AUTOMOBILE'], ufs: ['SP'] }, { code: 'OTHER_MODIFICATION', name: 'Outra modificação', status: 'ACTIVE', requires_description: 1, vehicle_category_codes: ['AUTOMOBILE'], ufs: ['SP'] }, { code: 'FUEL_CHANGE', name: 'Alteração de combustível', status: 'ACTIVE', vehicle_category_codes: ['AUTOMOBILE'], ufs: ['SP'] }]
const fuel = { code: 'FUEL_CHANGE', details: { current_fuel: 'GASOLINE', new_fuel: 'ETHANOL', engine_replaced: 'NO', service_invoice: 'YES', parts_invoice: 'YES', complementary_description: 'Conversão documentada.' } }
const base = { 'vehicle_target.plate': 'ABC1D23', 'vehicle_target.category': 'AUTOMOBILE', 'vehicle_target.state': 'SP', 'suspension.change_type': 'LOWERING', 'suspension.type': 'FIXED', 'suspension.already_done': 'YES', 'suspension.prior_authorization': 'NO', 'suspension.compliance': 'YES', 'wheels.include': 'NO', 'modifications.include': 'NO', 'suspension.parts_invoice': 'YES', 'suspension.installation_invoice': 'YES' }
const evaluateSuspension = (args) => {
  const entries = args.answers?.['modifications.additional']
  const answers = Array.isArray(entries) ? { ...args.answers, 'modifications.additional': entries.map((entry) => ({ description: 'Descrição de teste', compliance: 'YES', ...(entry.code === 'COLOR_CHANGE' ? { details: { change_type: 'PAINTING', current_color: 'BLACK', new_color: 'WHITE', predominant_change: 'YES', coverage: 'YES', already_done: 'NO', prior_authorization: 'YES' } } : {}), ...entry, ...(entry.code === 'COLOR_CHANGE' && !entry.details?.current_color ? { details: { change_type: 'PAINTING', current_color: 'BLACK', new_color: 'WHITE', predominant_change: 'YES', coverage: 'YES', already_done: 'NO', prior_authorization: 'YES', ...entry.details } } : {}) })) } : args.answers
  return evaluateSuspensionRaw({ ...args, answers })
}

describe('SUSPENSION_V1', () => {
  it('exige confirmação mínima por modificação adicional', () => {
    expect(() => evaluateSuspensionRaw({ answers: { ...base, 'modifications.include': 'YES', 'modifications.additional': [{ code: 'COLOR_CHANGE', description: 'Mudança de cor' }] }, billingItems: billing, modificationCatalog: catalog })).toThrow('INVALID_SIMULATION_INPUT')
  })
  it('encaminha conformidade Não ou Não sei informar para análise manual', () => {
    for (const coverage of ['UNKNOWN']) {
      const result = evaluateSuspensionRaw({ answers: { ...base, 'modifications.include': 'YES', 'modifications.additional': [{ code: 'COLOR_CHANGE', description: 'Mudança de cor', details: { change_type: 'PAINTING', current_color: 'BLACK', new_color: 'WHITE', predominant_change: 'YES', coverage, already_done: 'NO', prior_authorization: 'YES' } }] }, billingItems: billing, modificationCatalog: catalog })
      expect(result.viability).toBe('MANUAL_REVIEW')
      expect(result.total_cents).toBeNull()
    }
  })
  it('mantém definição própria, somente SP e outros estados, sem PBT', () => {
    const definition = suspensionFormDefinition(catalog)
    expect(definition.fields).toBe(SUSPENSION_FIELDS)
    expect(definition.fields.map((field) => field.field_key)).toContain('suspension.already_done')
    expect(definition.fields.map((field) => field.field_key)).toContain('suspension.prior_authorization')
    expect(definition.options['vehicle_target.state']).toEqual([{ value: 'SP', label: 'São Paulo' }, { value: 'OTHER_STATE', label: 'Outros estados' }])
    expect(definition.fields.some((field) => field.field_key === 'vehicle_target.pbt_kg')).toBe(false)
    expect(definition.options['suspension.type'].map((item) => item.label)).toEqual(['Fixa', 'Rosca', 'A ar', 'Kit Lift', 'Outra', 'Não sei informar'])
    expect(definition.options['suspension.change_type'].at(-1)).toEqual({ value: 'UNKNOWN', label: 'Não sei informar' })
  })
  it('calcula suspensão sem cobrança Mercosul com honorário único', () => {
    expect(evaluateSuspension({ answers: base, billingItems: billing, modificationCatalog: catalog }).total_cents).toBe(75580)
  })
  it('cobra placa antiga, rodas e duas modificações sem duplicar honorário', () => {
    const result = evaluateSuspension({ answers: { ...base, 'vehicle_target.plate': 'ABC-1234', 'wheels.include': 'YES', 'wheels.compliance': 'YES', 'modifications.include': 'YES', 'modifications.additional': [{ code: 'COLOR_CHANGE' }, fuel] }, billingItems: billing, modificationCatalog: catalog })
    expect(result.total_cents).toBe(165580)
    expect(result.items.filter((item) => item.code === 'SERVICE_FEE')).toHaveLength(1)
  })
  it('mantém os valores de referência sem cobrança Mercosul', () => {
    const one = { code: 'COLOR_CHANGE' }; const two = fuel
    const scenarios = [
      [{ ...base, 'vehicle_target.plate': 'ABC-1234' }, 75580],
      [{ ...base, 'wheels.include': 'YES', 'wheels.compliance': 'YES' }, 105580],
      [{ ...base, 'modifications.include': 'YES', 'modifications.additional': [one] }, 105580],
      [{ ...base, 'modifications.include': 'YES', 'modifications.additional': [one, two] }, 135580],
      [{ ...base, 'vehicle_target.plate': 'ABC-1234', 'wheels.include': 'YES', 'wheels.compliance': 'YES', 'modifications.include': 'YES', 'modifications.additional': [one, two] }, 165580],
    ]
    for (const [answers, expected] of scenarios) expect(evaluateSuspension({ answers, billingItems: billing, modificationCatalog: catalog }).total_cents).toBe(expected)
  })
  it('encaminha contato confirmado, desconhecido e outros estados para análise manual', () => {
    for (const answers of [{ ...base, 'suspension.compliance': 'NO' }, { ...base, 'suspension.compliance': 'UNKNOWN', 'suspension.clearance_check': 'YES', 'suspension.contact_check': 'CONTACT_PRESENT' }, { ...base, 'vehicle_target.state': 'OTHER_STATE' }]) {
      expect(evaluateSuspension({ answers, billingItems: billing, modificationCatalog: catalog }).viability).toBe('MANUAL_REVIEW')
    }
  })
  it('preserva o checklist favorável como viável com exigências', () => {
    const result = evaluateSuspension({ answers: { ...base, 'suspension.compliance': 'UNKNOWN', 'suspension.clearance_check': 'YES', 'suspension.contact_check': 'NO_CONTACT' }, billingItems: billing, modificationCatalog: catalog })
    expect(result.viability).toBe('VIABLE_WITH_REQUIREMENTS')
  })
  it('cobre todas as combinações favoráveis entre suspensão e rodas', () => {
    const cases = [
      [{ ...base, 'wheels.include': 'YES', 'wheels.compliance': 'YES' }, 'VIABLE'],
      [{ ...base, 'wheels.include': 'YES', 'wheels.compliance': 'UNKNOWN', 'wheels.fender_check': 'YES', 'wheels.contact_check': 'NO_CONTACT', 'wheels.diameter_check': 'YES' }, 'VIABLE_WITH_REQUIREMENTS'],
      [{ ...base, 'suspension.compliance': 'UNKNOWN', 'suspension.clearance_check': 'YES', 'suspension.contact_check': 'NO_CONTACT', 'wheels.include': 'YES', 'wheels.compliance': 'YES' }, 'VIABLE_WITH_REQUIREMENTS'],
      [{ ...base, 'suspension.compliance': 'UNKNOWN', 'suspension.clearance_check': 'YES', 'suspension.contact_check': 'NO_CONTACT', 'wheels.include': 'YES', 'wheels.compliance': 'UNKNOWN', 'wheels.fender_check': 'YES', 'wheels.contact_check': 'NO_CONTACT', 'wheels.diameter_check': 'YES' }, 'VIABLE_WITH_REQUIREMENTS'],
    ]
    for (const [answers, expected] of cases) expect(evaluateSuspension({ answers, billingItems: billing, modificationCatalog: catalog }).viability).toBe(expected)
  })

  it('mantém a resposta declarada de rodas sem descrição e detalha incompatibilidades', () => {
    const declared = evaluateSuspension({ answers: { ...base, 'wheels.include': 'YES', 'wheels.compliance': 'YES' }, billingItems: billing, modificationCatalog: catalog })
    expect(declared.viability).toBe('VIABLE')
    const unknown = evaluateSuspension({ answers: { ...base, 'wheels.include': 'YES', 'wheels.compliance': 'UNKNOWN', 'wheels.original_tire_measure': '185/70 R14', 'wheels.intended_tire_measure': '205/70 R17', 'wheels.fender_check': 'YES', 'wheels.contact_check': 'NO_CONTACT' }, billingItems: billing, modificationCatalog: catalog })
    expect(unknown.viability).toBe('MANUAL_REVIEW')
    expect(unknown.reasons.join(' ')).toContain('16.95%')
    const contact = evaluateSuspension({ answers: { ...base, 'wheels.include': 'YES', 'wheels.compliance': 'UNKNOWN', 'wheels.original_tire_measure': '185/70 R14', 'wheels.intended_tire_measure': '185/70 R14', 'wheels.fender_check': 'YES', 'wheels.contact_check': 'CONTACT_PRESENT' }, billingItems: billing, modificationCatalog: catalog })
    expect(contact.reasons.join(' ')).toContain('contato')
  })
  it('rejeita duplicidade e cadastro de motor como modificação adicional', () => {
    expect(() => evaluateSuspension({ answers: { ...base, 'modifications.include': 'YES', 'modifications.additional': [{ code: 'COLOR_CHANGE' }, { code: 'COLOR_CHANGE' }] }, billingItems: billing, modificationCatalog: catalog })).toThrow('INVALID_SIMULATION_INPUT')
    expect(() => evaluateSuspension({ answers: { ...base, 'modifications.include': 'YES', 'modifications.additional': [{ code: 'ENGINE_REGISTRATION' }] }, billingItems: billing, modificationCatalog: catalog })).toThrow('INVALID_SIMULATION_INPUT')
  })
  it('rejeita códigos desconhecidos mesmo com catálogo vazio e ignora fixtureContext', () => {
    expect(() => evaluateSuspension({ answers: { ...base, 'modifications.include': 'YES', 'modifications.additional': [{ code: 'NOT_IN_CATALOG' }] }, fixtureContext: { 'vehicle_target.category': 'AUTOMOBILE' }, billingItems: billing, modificationCatalog: [] })).toThrow('INVALID_SIMULATION_INPUT')
    const result = evaluateSuspension({ answers: base, fixtureContext: { 'vehicle_target.category': 'MOTORCYCLE' }, billingItems: billing, modificationCatalog: catalog })
    expect(result.viability).toBe('VIABLE')
  })
  it('limpa campos ocultos e rejeita catálogo inativo, limite e outras duplicadas', () => {
    const hidden = evaluateSuspension({ answers: { ...base, 'suspension.clearance_check': 'NO', 'suspension.contact_check': 'CONTACT_PRESENT', 'wheels.compliance': 'NO' }, billingItems: billing, modificationCatalog: catalog })
    expect(hidden.values['suspension.clearance_check']).toBeUndefined()
    const inactive = [{ ...catalog[0], status: 'INACTIVE' }]
    expect(() => evaluateSuspension({ answers: { ...base, 'modifications.include': 'YES', 'modifications.additional': [{ code: 'COLOR_CHANGE' }] }, billingItems: billing, modificationCatalog: inactive })).toThrow('INVALID_SIMULATION_INPUT')
    expect(() => evaluateSuspension({ answers: { ...base, 'modifications.include': 'YES', 'modifications.additional': [{ code: 'OTHER_MODIFICATION', description: 'A' }, { code: 'OTHER_MODIFICATION', description: 'A' }] }, billingItems: billing, modificationCatalog: catalog })).toThrow('INVALID_SIMULATION_INPUT')
    expect(() => evaluateSuspension({ answers: { ...base, 'modifications.include': 'YES', 'modifications.additional': Array.from({ length: 11 }, (_, index) => ({ code: index ? 'COLOR_CHANGE' : 'OTHER_MODIFICATION', description: String(index) })) }, billingItems: billing, modificationCatalog: catalog })).toThrow('INVALID_SIMULATION_INPUT')
  })
  it('mantém os campos documentais no resultado e sinaliza contradição sem alterar o preço', () => {
    const result = evaluateSuspension({ answers: { ...base, 'suspension.installation_invoice': 'NOT_PERFORMED' }, billingItems: billing, modificationCatalog: catalog })
    expect(result.values['suspension.parts_invoice']).toBe('YES')
    expect(result.values['suspension.installation_invoice']).toBe('NOT_PERFORMED')
    expect(result.messages.some((message) => message.message_key === 'DOCUMENTARY_CONTRADICTION')).toBe(true)
    expect(result.total_cents).toBe(75580)
  })
  it('exige uma modificação válida quando a resposta é Sim e preserva o caminho automático', () => {
    expect(() => evaluateSuspension({ answers: { ...base, 'modifications.include': 'YES', 'modifications.additional': [] }, billingItems: billing, modificationCatalog: catalog })).toThrow('INVALID_SIMULATION_INPUT')
    const manualCatalog = [{ ...catalog[0], requires_manual_review: 1 }]
    const result = evaluateSuspension({ answers: { ...base, 'modifications.include': 'YES', 'modifications.additional': [{ code: 'COLOR_CHANGE' }] }, billingItems: billing, modificationCatalog: manualCatalog })
    expect(result.viability).toBe('VIABLE')
    expect(result.commercial_available).toBe(true)
  })
})
