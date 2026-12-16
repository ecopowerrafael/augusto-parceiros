const EXTERNAL_NATURES = new Set(['THIRD_PARTY', 'CLIENT_DIRECT'])
export const RETIRED_BILLING_CODES = Object.freeze(new Set(['MERCOSUR_PLATE_AUTHORIZATION']))

export function filterActiveCommercialBilling(items = []) {
  return items.filter((item) => !RETIRED_BILLING_CODES.has(String(item?.code || '').trim().toUpperCase()))
}

export function effectiveBillingAmount(item) {
  return item?.amount_override_cents ?? item?.default_amount_cents ?? null
}

export function isDocMotorCharge(item) {
  if (Number(item?.include_in_total ?? 1) !== 1) return false
  if (EXTERNAL_NATURES.has(String(item?.charge_nature || '').toUpperCase())) return false
  if (String(item?.amount_status || '').toUpperCase() === 'CLIENT_DIRECT') return false
  if (String(item?.payment_mode || '').toUpperCase() === 'CLIENT_DIRECT') return false
  return true
}

export function billingAmountIsMissing(item) {
  return isDocMotorCharge(item) && (effectiveBillingAmount(item) === null || String(item?.amount_status || '').toUpperCase() === 'NOT_DEFINED')
}

function isActiveAndVisible(item, now = new Date(), audience = 'any') {
  const status = String(item?.item_status || item?.status || 'ACTIVE').toUpperCase()
  if (['INACTIVE', 'ARCHIVED', 'DRAFT'].includes(status)) return false
  if (audience === 'client' && item?.visible_to_client !== undefined && Number(item.visible_to_client) !== 1) return false
  if (audience === 'partner' && item?.visible_to_partner !== undefined && Number(item.visible_to_partner) !== 1) return false
  if (audience === 'any' && item?.visible_to_client !== undefined && item?.visible_to_partner !== undefined && Number(item.visible_to_client) !== 1 && Number(item.visible_to_partner) !== 1) return false
  const current = now.getTime()
  if (item?.valid_from && new Date(item.valid_from).getTime() > current) return false
  if (item?.valid_until && new Date(item.valid_until).getTime() < current) return false
  return true
}

export function isCommercialBillingReady(spec, billing, now = new Date(), audience = 'any') {
  if (!spec) return false
  const activeOwnItems = filterActiveCommercialBilling(billing).filter((item) => isDocMotorCharge(item) && isActiveAndVisible(item, now, audience))
  const codes = new Set(activeOwnItems.map((item) => item.code))
  return spec.requiredBilling.every((code) => codes.has(code)) && activeOwnItems.every((item) => !billingAmountIsMissing(item))
}

export function isGenericCommercialBillingReady(billing, now = new Date(), audience = 'any') {
  const activeOwnItems = filterActiveCommercialBilling(billing).filter((item) => isDocMotorCharge(item) && isActiveAndVisible(item, now, audience))
  return activeOwnItems.length > 0 && activeOwnItems.every((item) => !billingAmountIsMissing(item))
}
