import { describe, expect, it } from 'vitest'
import { HYBRID_SERVICES, LEGACY_COMMERCIAL_CODES, billingAmountIsMissing, diagnoseService, isCommercialBillingReady, isDocMotorCharge, previewLegacyCommercialRepair, previewOtherModifications } from './commercial-config.js'

describe('configuração comercial híbrida', () => {
  it('declara os três serviços operacionais e as cobranças necessárias sem fallback de preço', () => {
    expect(HYBRID_SERVICES.map((service) => service.code)).toEqual(['ENGINE_REGISTRATION', 'LOWERED_SUSPENSION', 'OTHER_MODIFICATIONS'])
    expect(HYBRID_SERVICES.find((service) => service.code === 'OTHER_MODIFICATIONS')?.requiredBilling).toEqual(['TRANSFER_FEE', 'SERVICE_FEE', 'MODIFICATION_REQUEST', 'MERCOSUR_PLATE_AUTHORIZATION'])
  })

  it('diagnostica serviço ausente sem fingir que ele está pronto', () => {
    const issues = diagnoseService(null, null, [], null, 0, HYBRID_SERVICES[2])
    expect(issues.map((issue) => issue.code)).toEqual(['SERVICE_MISSING', 'VERSION_MISSING', 'BILLING_LINK_MISSING', 'BILLING_LINK_MISSING', 'BILLING_LINK_MISSING', 'BILLING_LINK_MISSING', 'COMMISSION_MISSING'])
  })

  it('gera prévia bloqueada quando uma cobrança obrigatória não existe', async () => {
    const responses = [
      [[], []],
      [[{ id: 'transfer', code: 'TRANSFER_FEE', name: 'Transferência', default_amount_cents: 29580, status: 'ACTIVE', amount_status: 'DEFINED' }], []],
    ]
    const pool = { execute: async () => responses.shift() }
    const preview = await previewOtherModifications(pool)
    expect(preview.canExecute).toBe(false)
    expect(preview.operations.filter((operation) => operation.type === 'MISSING_BILLING_ITEM').map((operation) => operation.code)).toEqual(['SERVICE_FEE', 'MODIFICATION_REQUEST', 'MERCOSUR_PLATE_AUTHORIZATION'])
  })

  it('não trata inspeção de terceiro como cobrança do Doc Motor', () => {
    const inspection = { code: 'ITL_CSV_INSPECTION', default_amount_cents: null, amount_status: 'NOT_DEFINED', charge_nature: 'THIRD_PARTY', include_in_total: 0 }
    expect(isDocMotorCharge(inspection)).toBe(false)
    expect(billingAmountIsMissing(inspection)).toBe(false)
  })

  it('não cria pendência comercial para despesas externas, mesmo quando estão em rascunho', () => {
    const required = HYBRID_SERVICES[0].requiredBilling.map((code) => ({ code, default_amount_cents: 100, amount_status: 'FIXED', charge_nature: 'OWN_SERVICE', include_in_total: 1, item_status: 'PUBLISHED', visible_to_client: 1, visible_to_partner: 1 }))
    const issues = diagnoseService({ is_active: 1, available_to_client: 1, available_to_partner: 1 }, { status: 'PUBLISHED' }, [...required, { code: 'ITL_CSV_INSPECTION', default_amount_cents: null, amount_status: 'NOT_DEFINED', charge_nature: 'THIRD_PARTY', include_in_total: 0, item_status: 'DRAFT', visible_to_client: 0, visible_to_partner: 0 }], { default_model: 'FIXED' }, 0, HYBRID_SERVICES[0])
    expect(issues).toEqual([])
  })

  it('usa o valor sobrescrito do vínculo e permite publicação cliente-only', () => {
    const service = { is_active: 1, available_to_client: 1, available_to_partner: 0 }
    const billing = HYBRID_SERVICES[0].requiredBilling.map((code) => ({ code, default_amount_cents: null, amount_override_cents: 100, amount_status: 'FIXED', include_in_total: 1, charge_nature: 'OWN_SERVICE' }))
    const issues = diagnoseService(service, { status: 'PUBLISHED' }, billing, { default_model: 'FIXED' }, 4, HYBRID_SERVICES[0])
    expect(issues).toEqual([])
  })

  it('exige somente cobranças próprias para liberar o catálogo público', () => {
    const required = HYBRID_SERVICES[0].requiredBilling.map((code) => ({ code, default_amount_cents: 100, amount_status: 'FIXED', charge_nature: 'OWN_SERVICE', include_in_total: 1 }))
    expect(isCommercialBillingReady(HYBRID_SERVICES[0], [...required, { code: 'ITL_CSV_INSPECTION', default_amount_cents: null, amount_status: 'NOT_DEFINED', charge_nature: 'THIRD_PARTY', include_in_total: 0 }])).toBe(true)
    expect(isCommercialBillingReady(HYBRID_SERVICES[0], required.slice(1))).toBe(false)
  })

  it('não libera cobrança própria inativa, futura ou fora da validade', () => {
    const required = HYBRID_SERVICES[0].requiredBilling.map((code) => ({ code, default_amount_cents: 100, amount_status: 'FIXED', charge_nature: 'OWN_SERVICE', include_in_total: 1, item_status: 'ACTIVE', visible_to_client: 1 }))
    expect(isCommercialBillingReady(HYBRID_SERVICES[0], required.map((item, index) => index === 0 ? { ...item, item_status: 'INACTIVE' } : item))).toBe(false)
    expect(isCommercialBillingReady(HYBRID_SERVICES[0], required.map((item, index) => index === 0 ? { ...item, valid_from: '2099-01-01' } : item), new Date('2026-01-01'))).toBe(false)
    expect(isCommercialBillingReady(HYBRID_SERVICES[0], required.map((item, index) => index === 0 ? { ...item, visible_to_client: 0, visible_to_partner: 1 } : item), new Date('2026-01-01'), 'client')).toBe(false)
  })

  it('reproduz os dez registros legados e propõe normalização sem alterar valores', async () => {
    const legacyAmounts = { TRANSFER_FEE: 29580, SERVICE_FEE: 16000, ENGINE_REGISTRATION: 30000, ENGINE_NO_INVOICE: 30000, MERCOSUR_PLATE_AUTHORIZATION: 22000, MODIFICATION_REQUEST: 30000, SUSPENSION_REGULARIZATION: 30000, WHEELS_TIRES_REGULARIZATION: 30000, ADDITIONAL_MODIFICATION: 30000 }
    const rows = LEGACY_COMMERCIAL_CODES.map((code) => ({ code, name: code === 'TRANSFER_FEE' ? 'Taxa de transferência' : code, default_amount_cents: legacyAmounts[code], status: 'DRAFT', charge_nature: code === 'TRANSFER_FEE' ? 'PUBLIC_FEE' : code === 'MERCOSUR_PLATE_AUTHORIZATION' ? 'ADDITIONAL_EXPENSE' : code === 'SERVICE_FEE' ? 'HONORARY' : 'OWN_SERVICE', amount_status: 'INFORMED', payment_mode: code === 'TRANSFER_FEE' || code === 'MERCOSUR_PLATE_AUTHORIZATION' ? 'CLIENT_DIRECT' : 'DOC_MOTOR' }))
    rows.splice(4, 0, { code: 'ITL_CSV_INSPECTION', name: 'Inspeção ITL / CSV', default_amount_cents: null, status: 'DRAFT', charge_nature: 'THIRD_PARTY', amount_status: 'NOT_DEFINED', payment_mode: 'UNDEFINED' })
    const pool = { execute: async () => rows.length ? [rows.splice(0, rows.length), []] : [[], []] }
    const preview = await previewLegacyCommercialRepair(pool)
    expect(preview.operations).toHaveLength(9)
    expect(preview.operations.find((item) => item.code === 'TRANSFER_FEE')?.proposed).toMatchObject({ name: 'Taxa de modificação', status: 'PUBLISHED', amount_status: 'FIXED', payment_mode: 'DOC_MOTOR' })
    expect(preview.operations.find((item) => item.code === 'TRANSFER_FEE')?.current?.amount_cents).toBe(29580)
    expect(preview.operations.find((item) => item.code === 'MERCOSUR_PLATE_AUTHORIZATION')?.current?.amount_cents).toBe(22000)
    expect(isDocMotorCharge({ code: 'TRANSFER_FEE', include_in_total: 1, charge_nature: 'PUBLIC_FEE', payment_mode: 'DOC_MOTOR', amount_status: 'FIXED', default_amount_cents: 29580 })).toBe(true)
    expect(isDocMotorCharge({ code: 'ITL_CSV_INSPECTION', include_in_total: 0, charge_nature: 'THIRD_PARTY', payment_mode: 'UNDEFINED', amount_status: 'NOT_DEFINED', default_amount_cents: null })).toBe(false)
  })
})
