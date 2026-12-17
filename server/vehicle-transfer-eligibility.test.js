import { describe, expect, it } from 'vitest'
import { applyVehicleTransferReceiptEligibility, vehicleTransferReceiptEligibility } from './vehicle-transfer-eligibility.js'

const base = { viability: 'VIABLE', commercial_available: true, total_cents: 7000, items: [{ code: 'FEE' }], display_items: [{ code: 'FEE' }], reasons: [] }

describe('elegibilidade do recibo da transferência', () => {
  it('bloqueia recibo verde antigo', () => {
    expect(vehicleTransferReceiptEligibility('CRV_PAPER').status).toBe('OUT_OF_CRITERIA')
    expect(applyVehicleTransferReceiptEligibility(base, { 'transfer.document_type': 'CRV_PAPER' })).toMatchObject({ commercial_available: false, blocked: true, total_cents: null })
  })

  it('permite recibo digital', () => {
    expect(applyVehicleTransferReceiptEligibility(base, { 'transfer.document_type': 'ATPV_E_DIGITAL' })).toBe(base)
  })

  it('encaminha tipo desconhecido ao suporte sem liberar pagamento', () => {
    expect(applyVehicleTransferReceiptEligibility(base, { 'transfer.document_type': 'UNKNOWN' })).toMatchObject({ viability: 'MANUAL_REVIEW', manual_review: true, commercial_available: false, total_cents: null })
  })
})
