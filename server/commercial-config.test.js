import { describe, expect, it } from 'vitest'
import { HYBRID_SERVICES, diagnoseService, previewOtherModifications } from './commercial-config.js'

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
})
