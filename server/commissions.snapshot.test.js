import { describe, expect, it } from 'vitest'
import { buildCommissionSnapshot } from './commissions.js'

describe('snapshot comercial da comissão', () => {
  it('persiste a comissão calculada a partir dos itens avaliados e exclui taxa pública', () => {
    const snapshot = buildCommissionSnapshot({ model: 'SERVICE_PERCENTAGE', percentage: 10, fixedAmountCents: null, honorariumOnly: false }, [
      { amountCents: 29580, chargeNature: 'PUBLIC_FEE', isPublicFee: true },
      { amountCents: 30000, chargeNature: 'OWN_SERVICE', isPublicFee: false },
      { amountCents: 16000, chargeNature: 'HONORARY', isPublicFee: false },
    ], { beneficiaryCompanyId: 'company-1', origin: 'PARTNER_QUOTE' })

    expect(snapshot).toMatchObject({ beneficiaryCompanyId: 'company-1', origin: 'PARTNER_QUOTE', eligibleServiceCents: 46000, eligibleHonorariumCents: 16000, commissionCents: 4600 })
  })

  it('respeita NONE como desativação explícita', () => {
    expect(buildCommissionSnapshot({ model: 'NONE' }, [{ amountCents: 16000, chargeNature: 'HONORARY', isPublicFee: false }]).commissionCents).toBe(0)
  })

  it('não cria comissão prevista para venda direta sem beneficiário e normaliza campos SQL reais', () => {
    const snapshot = buildCommissionSnapshot({ model: 'FULL_HONORARIUM' }, [
      { total_cents: 16000, charge_nature: 'HONORARY', is_public_fee: 0 },
      { total_cents: 29580, charge_nature: 'PUBLIC_FEE', is_public_fee: 1 },
    ])
    expect(snapshot).toMatchObject({ eligibleHonorariumCents: 16000, eligibleServiceCents: 16000, commissionCents: 0 })
  })
})
