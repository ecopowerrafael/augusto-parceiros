export const VEHICLE_TRANSFER_RECEIPT_OPTIONS = Object.freeze({
  CRV_PAPER: 'Recibo verde antigo (CRV em papel)',
  ATPV_E_DIGITAL: 'Recibo digital (ATPV-e)',
  UNKNOWN: 'Não sei informar',
})

export function vehicleTransferReceiptEligibility(value) {
  const normalized = String(value || '').trim().toUpperCase()
  if (normalized === 'CRV_PAPER') return { status: 'OUT_OF_CRITERIA', blocked: true, reason: 'O recibo verde antigo (CRV em papel) não está disponível para contratação neste serviço.' }
  if (normalized === 'UNKNOWN') return { status: 'MANUAL_REVIEW', blocked: true, reason: 'Confirme o tipo de recibo com o suporte antes de contratar o serviço.' }
  return normalized === 'ATPV_E_DIGITAL' ? { status: 'ELIGIBLE', blocked: false, reason: null } : null
}

export function applyVehicleTransferReceiptEligibility(result, answers = {}) {
  const eligibility = vehicleTransferReceiptEligibility(answers['transfer.document_type'] || answers.transfer?.document_type)
  if (!eligibility || eligibility.status === 'ELIGIBLE') return result
  const manual = eligibility.status === 'MANUAL_REVIEW'
  return { ...result, viability: eligibility.status, blocked: !manual, manual_review: manual, commercial_available: false, total_cents: null, items: [], display_items: [], missing_amount_items: [], reasons: [...(result.reasons || []), eligibility.reason] }
}
