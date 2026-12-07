import { describe, expect, it } from 'vitest'
import { canAccessOperationalRow, isPartnerOperationalOrder, operationalRequestRecipientUserId } from './operational-access.js'

const partner = { id: 'partner-1', role: 'PARTNER', status: 'ACTIVE' }
const client = { id: 'client-1', role: 'CLIENT', status: 'ACTIVE' }

describe('escopo de documentos operacionais', () => {
  it('trata solicitações sem destinatário como escopo da empresa em pedidos de parceiro', () => {
    const order = { contracting_mode: 'PARTNER_NET_PAYMENT', partner_company_id: 'company-1' }
    expect(isPartnerOperationalOrder(order)).toBe(true)
    expect(canAccessOperationalRow({ user: partner, order, row: { recipient_user_id: null } })).toBe(true)
    expect(operationalRequestRecipientUserId({ order, userId: partner.id })).toBeNull()
  })

  it('mantém destinatários explícitos privados mesmo dentro da empresa', () => {
    const order = { contracting_mode: 'PARTNER_CUSTOMER_PAYMENT_LINK', partner_company_id: 'company-1' }
    expect(canAccessOperationalRow({ user: partner, order, row: { recipient_user_id: 'another-member' } })).toBe(false)
    expect(canAccessOperationalRow({ user: partner, order, row: { recipient_user_id: partner.id } })).toBe(true)
  })

  it('não expõe linhas sem destinatário de pedidos de cliente ao parceiro', () => {
    expect(canAccessOperationalRow({ user: partner, order: { contracting_mode: 'CLIENT_CHECKOUT' }, row: { recipient_user_id: null } })).toBe(false)
    expect(canAccessOperationalRow({ user: client, order: { contracting_mode: 'CLIENT_CHECKOUT' }, row: { recipient_user_id: null } })).toBe(true)
  })
})
