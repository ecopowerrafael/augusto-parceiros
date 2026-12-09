import { describe, expect, it } from 'vitest'
import { canTransitionWithdrawal, commissionFromSnapshot, creditPartnerForCompletedOrder, creditRepresentativeForCompletedOrder, isWithdrawalSimulation, reversePartnerCommissionForOrder, reverseRepresentativeCommissionForOrder } from './wallet.js'

describe('carteira de parceiro', () => {
  it('mantém o ambiente TEST isolado e permite somente transições administrativas válidas de saque', () => {
    expect(isWithdrawalSimulation('TEST')).toBe(true)
    expect(isWithdrawalSimulation('PRODUCTION')).toBe(false)
    expect(canTransitionWithdrawal('REQUESTED', 'APPROVED')).toBe(true)
    expect(canTransitionWithdrawal('APPROVED', 'PAID')).toBe(true)
    expect(canTransitionWithdrawal('APPROVED', 'CANCELLED')).toBe(true)
    expect(canTransitionWithdrawal('PAID', 'PAID')).toBe(false)
    expect(canTransitionWithdrawal('REQUESTED', 'PAID')).toBe(false)
  })

  it('extrai somente comissão inteira positiva do snapshot', () => {
    expect(commissionFromSnapshot({ commissionCents: 16000 })).toBe(16000)
    expect(commissionFromSnapshot({ commissionCents: 0 })).toBe(0)
    expect(commissionFromSnapshot({ commissionCents: -1 })).toBe(0)
    expect(commissionFromSnapshot(null)).toBe(0)
  })

  it('reverte a comissão uma única vez quando há saldo disponível', async () => {
    const calls = []; const connection = { execute: async (sql) => { calls.push(sql); if (sql.startsWith('SELECT id, financial_environment FROM wallet_ledger')) return [[{ id: 'credit-1', financial_environment: 'TEST' }]]; if (sql.startsWith('SELECT id, entry_type')) return [[]]; if (sql.startsWith('SELECT available_cents')) return [[{ available_cents: 20000, reserved_cents: 0 }]]; return [{ affectedRows: 1 }] } }
    const result = await reversePartnerCommissionForOrder(connection, { order: { id: 'order-1', commercial_number: 'OS-1', partner_company_id: 'company-1', commission_snapshot: { commissionCents: 16000 } }, actorUserId: null, reason: 'REFUNDED' })
    expect(result).toMatchObject({ reversed: true, pending: false, amountCents: 16000 }); expect(calls.some((sql) => sql.includes('COMMISSION_REVERSAL'))).toBe(true)
  })

  it('registra ajuste pendente sem criar saldo negativo', async () => {
    const calls = []; const connection = { execute: async (sql) => { calls.push(sql); if (sql.startsWith('SELECT id, financial_environment FROM wallet_ledger')) return [[{ id: 'credit-2', financial_environment: 'TEST' }]]; if (sql.startsWith('SELECT id, entry_type')) return [[]]; if (sql.startsWith('SELECT available_cents')) return [[{ available_cents: 100, reserved_cents: 0 }]]; return [{ affectedRows: 1 }] } }
    const result = await reversePartnerCommissionForOrder(connection, { order: { id: 'order-2', commercial_number: 'OS-2', partner_company_id: 'company-1', commission_snapshot: { commissionCents: 16000 } }, actorUserId: null, reason: 'CHARGEBACK' })
    expect(result).toMatchObject({ reversed: false, pending: true }); expect(calls.some((sql) => sql.includes('COMMISSION_REVERSAL_PENDING'))).toBe(true)
  })

  it('credita no ambiente do pagamento aprovado, não da tentativa mais recente', async () => {
    const calls = []; const connection = { execute: async (sql) => { calls.push(sql); if (sql.startsWith('SELECT environment FROM order_payments')) return [[{ environment: 'TEST' }]]; if (sql.startsWith('INSERT IGNORE INTO wallet_ledger')) return [{ affectedRows: 1 }]; return [{ affectedRows: 1 }] } }
    const result = await creditPartnerForCompletedOrder(connection, { order: { id: 'order-3', commercial_number: 'OS-3', partner_company_id: 'company-1', commission_snapshot: { commissionCents: 16000 } }, actorUserId: 'admin-1' })
    expect(result).toMatchObject({ credited: true, environment: 'TEST', amountCents: 16000 })
    expect(calls.some((sql) => sql.includes('status IN (\'APPROVED\', \'PROCESSED\')'))).toBe(true)
    expect(calls.some((sql) => sql.includes("partner_remuneration_status = 'PLATFORM_PAID'"))).toBe(true)
  })

  it('não credita honorária externa na carteira do parceiro no modo líquido', async () => {
    let calls = 0
    const connection = { execute: async () => { calls += 1; throw new Error('não deveria consultar a carteira') } }
    const result = await creditPartnerForCompletedOrder(connection, { order: { id: 'order-net-1', contracting_mode: 'PARTNER_NET_PAYMENT', partner_company_id: 'company-1', commission_snapshot: { commissionCents: 16000 } }, actorUserId: 'admin-1' })
    expect(result).toMatchObject({ credited: false, amountCents: 0, skipped: true, reason: 'EXTERNAL_HONORARIA' })
    expect(calls).toBe(0)
  })

  it('não reverte honorária externa na carteira do parceiro', async () => {
    let calls = 0
    const connection = { execute: async () => { calls += 1; throw new Error('não deveria consultar a carteira') } }
    const result = await reversePartnerCommissionForOrder(connection, { order: { id: 'order-net-2', contracting_mode: 'PARTNER_NET_PAYMENT', partner_company_id: 'company-1', commission_snapshot: { commissionCents: 16000 } }, actorUserId: null, reason: 'REFUNDED' })
    expect(result).toMatchObject({ reversed: false, pending: false, amountCents: 0, skipped: true, reason: 'EXTERNAL_HONORARIA' })
    expect(calls).toBe(0)
  })

  it('credita representante com idempotência própria por pedido e beneficiário', async () => {
    const calls = []; const connection = { execute: async (sql) => { calls.push(sql); if (sql.startsWith('SELECT environment FROM order_payments')) return [[{ environment: 'TEST' }]]; if (sql.startsWith('INSERT IGNORE INTO wallet_ledger')) return [{ affectedRows: 1 }]; return [{ affectedRows: 1 }] } }
    const result = await creditRepresentativeForCompletedOrder(connection, { order: { id: 'order-rep-1', commercial_number: 'OS-REP-1', contracting_mode: 'PARTNER_NET_PAYMENT', commission_snapshot: { representative: { userId: 'rep-1', amountCents: 7500, enabled: true } } }, actorUserId: 'admin-1' })
    expect(result).toMatchObject({ credited: true, amountCents: 7500, environment: 'TEST' })
    expect(calls.some((sql) => sql.includes('beneficiary_user_id'))).toBe(true)
  })

  it('reverte comissão do representante ou registra pendência sem saldo negativo', async () => {
    const calls = []; const connection = { execute: async (sql) => { calls.push(sql); if (sql.startsWith('SELECT id, financial_environment FROM wallet_ledger')) return [[{ id: 'credit-rep-1', financial_environment: 'TEST' }]]; if (sql.startsWith('SELECT id, entry_type')) return [[]]; if (sql.startsWith('SELECT available_cents')) return [[{ available_cents: 100, reserved_cents: 0 }]]; return [{ affectedRows: 1 }] } }
    const result = await reverseRepresentativeCommissionForOrder(connection, { order: { id: 'order-rep-2', commercial_number: 'OS-REP-2', commission_snapshot: { representative: { userId: 'rep-1', amountCents: 7500, enabled: true } } }, actorUserId: null })
    expect(result).toMatchObject({ reversed: false, pending: true, amountCents: 7500 }); expect(calls.some((sql) => sql.includes('COMMISSION_REVERSAL_PENDING'))).toBe(true)
  })
})
