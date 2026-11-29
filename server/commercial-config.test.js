import { describe, expect, it } from 'vitest'
import { HYBRID_SERVICES, billingAmountIsMissing, diagnoseService, isCommercialBillingReady, isDocMotorCharge, previewOtherModifications } from './commercial-config.js'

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
})
