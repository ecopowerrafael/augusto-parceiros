import { describe, expect, it } from 'vitest'
import { commissionFromSnapshot, reversePartnerCommissionForOrder } from './wallet.js'

describe('carteira de parceiro', () => {
  it('extrai somente comissão inteira positiva do snapshot', () => {
    expect(commissionFromSnapshot({ commissionCents: 16000 })).toBe(16000)
    expect(commissionFromSnapshot({ commissionCents: 0 })).toBe(0)
    expect(commissionFromSnapshot({ commissionCents: -1 })).toBe(0)
    expect(commissionFromSnapshot(null)).toBe(0)
  })

  it('reverte a comissão uma única vez quando há saldo disponível', async () => {
    const calls = []; const connection = { execute: async (sql) => { calls.push(sql); if (sql.startsWith('SELECT id FROM wallet_ledger')) return [[{ id: 'credit-1' }]]; if (sql.startsWith('SELECT id, entry_type')) return [[]]; if (sql.startsWith('SELECT available_cents')) return [[{ available_cents: 20000, reserved_cents: 0 }]]; return [{ affectedRows: 1 }] } }
    const result = await reversePartnerCommissionForOrder(connection, { order: { id: 'order-1', commercial_number: 'OS-1', partner_company_id: 'company-1', commission_snapshot: { commissionCents: 16000 } }, actorUserId: null, reason: 'REFUNDED' })
    expect(result).toMatchObject({ reversed: true, pending: false, amountCents: 16000 }); expect(calls.some((sql) => sql.includes('COMMISSION_REVERSAL'))).toBe(true)
  })

  it('registra ajuste pendente sem criar saldo negativo', async () => {
    const calls = []; const connection = { execute: async (sql) => { calls.push(sql); if (sql.startsWith('SELECT id FROM wallet_ledger')) return [[{ id: 'credit-2' }]]; if (sql.startsWith('SELECT id, entry_type')) return [[]]; if (sql.startsWith('SELECT available_cents')) return [[{ available_cents: 100, reserved_cents: 0 }]]; return [{ affectedRows: 1 }] } }
    const result = await reversePartnerCommissionForOrder(connection, { order: { id: 'order-2', commercial_number: 'OS-2', partner_company_id: 'company-1', commission_snapshot: { commissionCents: 16000 } }, actorUserId: null, reason: 'CHARGEBACK' })
    expect(result).toMatchObject({ reversed: false, pending: true }); expect(calls.some((sql) => sql.includes('COMMISSION_REVERSAL_PENDING'))).toBe(true)
  })
})
