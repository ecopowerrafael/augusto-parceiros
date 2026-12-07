export const PARTNER_OPERATIONAL_CONTRACTING_MODES = new Set([
  'PARTNER_NET_PAYMENT',
  'PARTNER_CUSTOMER_PAYMENT_LINK',
])

export function isPartnerOperationalOrder(order) {
  return PARTNER_OPERATIONAL_CONTRACTING_MODES.has(String(order?.contracting_mode || order?.contractingMode || '').toUpperCase())
}

/**
 * The caller must have already loaded the order through its role-aware
 * authorization query. A null recipient is an operational company scope only
 * for partner contracts; an explicit recipient remains private to that user.
 */
export function canAccessOperationalRow({ user, order, row }) {
  if (!user || user.status !== 'ACTIVE') return false
  if (user.role === 'ADMINISTRATOR') return true
  if (user.role === 'CLIENT') return !row?.recipient_user_id || row.recipient_user_id === user.id
  if (user.role === 'PARTNER') {
    if (row?.recipient_user_id) return row.recipient_user_id === user.id
    return isPartnerOperationalOrder(order)
  }
  return false
}

export function operationalRequestRecipientUserId({ order, userId }) {
  return isPartnerOperationalOrder(order) ? null : userId || order?.client_user_id || null
}
