import { describe, expect, it, vi } from 'vitest'
import { associateReferralVisitor, currentReferralAttribution, readReferralVisitor, recordReferralVisit, recordRepresentativeVisit, referralCode } from './referrals.js'

describe('indicações de parceiros', () => {
  it('gera códigos escaláveis sem dados pessoais e lê apenas o cookie opaco', () => {
    expect(referralCode()).toBe('0101')
    expect(referralCode(10000)).toBe('10000')
    expect(readReferralVisitor({ headers: { cookie: 'other=x; doc_motor_referral_visitor=visitor-1' } })).toBe('visitor-1')
    expect(readReferralVisitor({ headers: { cookie: 'doc_motor_referral_visitor=%E0%A4%A' } })).toBeNull()
  })

  it('não substitui a indicação protegida por outro parceiro', async () => {
    const pool = { execute: vi.fn()
      .mockResolvedValueOnce([[{ partnerCompanyId: 'partner-new', referralCode: '2222' }]])
      .mockResolvedValueOnce([[{ partnerCompanyId: 'partner-old', protectedUntil: new Date(Date.now() + 86400000) }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]) }
    const result = await recordReferralVisit({ pool, code: '2222', visitorId: 'opaque-visitor' })
    expect(result).toMatchObject({ accepted: true, partnerCompanyId: 'partner-old', retained: true })
    expect(pool.execute).toHaveBeenCalledTimes(3)
  })

  it('não renova o próprio link dentro da proteção e mantém a atribuição no retorno direto após o prazo', async () => {
    const pool = { execute: vi.fn()
      .mockResolvedValueOnce([[{ partnerCompanyId: 'partner-a', referralCode: '1111' }]])
      .mockResolvedValueOnce([[{ partnerCompanyId: 'partner-a', protectedUntil: new Date('2026-01-10T00:00:00Z') }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([[{ partnerCompanyId: 'partner-a', referralCode: '1111', protectedUntil: new Date('2026-01-10T00:00:00Z') }]]) }
    const result = await recordReferralVisit({ pool, code: '1111', visitorId: 'visitor-a', now: new Date('2026-01-05T00:00:00Z') })
    expect(result.retained).toBe(true)
    expect(pool.execute).toHaveBeenCalledTimes(3)
    const attribution = await currentReferralAttribution(pool, { visitorId: 'visitor-a', now: new Date('2026-01-20T00:00:00Z') })
    expect(attribution?.partnerCompanyId).toBe('partner-a')
  })

  it('registra uma nova atribuição depois do vencimento e aceita somente códigos válidos', async () => {
    const pool = { execute: vi.fn()
      .mockResolvedValueOnce([[{ partnerCompanyId: 'partner-b', referralCode: '2222' }]])
      .mockResolvedValueOnce([[{ partnerCompanyId: 'partner-a', protectedUntil: new Date('2026-01-10T00:00:00Z') }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }]) }
    const result = await recordReferralVisit({ pool, code: 'ref2222', visitorId: 'visitor-b', now: new Date('2026-01-20T00:00:00Z') })
    expect(result).toMatchObject({ accepted: true, partnerCompanyId: 'partner-b', retained: false })
    expect(pool.execute).toHaveBeenCalledTimes(4)
    expect((await recordReferralVisit({ pool, code: 'bad', visitorId: 'visitor-b' })).accepted).toBe(false)
  })

  it('prioriza a atribuição autenticada e não reutiliza a atribuição de outra conta no mesmo navegador', async () => {
    const pool = { execute: vi.fn().mockResolvedValueOnce([[{ partnerCompanyId: 'partner-account', referralCode: 'DMACCOUNT', protectedUntil: new Date('2026-12-20T00:00:00Z'), lastIndicationAt: new Date('2026-12-01T00:00:00Z') }]]) }
    const result = await currentReferralAttribution(pool, { visitorId: 'shared-browser', clientUserId: 'client-2' })
    expect(result?.partnerCompanyId).toBe('partner-account')
    expect(pool.execute).toHaveBeenCalledWith(expect.stringContaining('a.visitor_hash = ? AND a.client_user_id IS NULL AND ? IS NULL'), ['client-2', expect.any(String), 'client-2'])
  })

  it('preserva a atribuição protegida da conta ao associar um visitante em outro dispositivo', async () => {
    const connection = { execute: vi.fn()
      .mockResolvedValueOnce([[{ partnerCompanyId: 'partner-account', protectedUntil: new Date(Date.now() + 86400000) }]])
      .mockResolvedValueOnce([[{ partnerCompanyId: 'partner-anonymous', protectedUntil: new Date(Date.now() + 86400000) }]])
      .mockResolvedValueOnce([{ affectedRows: 0 }]), beginTransaction: vi.fn(), commit: vi.fn(), rollback: vi.fn(), release: vi.fn() }
    const pool = { getConnection: vi.fn().mockResolvedValue(connection) }
    const result = await associateReferralVisitor(pool, { visitorId: 'another-device', clientUserId: 'client-2' })
    expect(result).toMatchObject({ associated: false, retained: true, partnerCompanyId: 'partner-account' })
    expect(connection.execute).toHaveBeenCalledTimes(2)
    expect(connection.beginTransaction).toHaveBeenCalledOnce()
    expect(connection.commit).toHaveBeenCalledOnce()
  })

  it('atribui um cliente direto ao representante e não permite apropriar indicação de parceiro', async () => {
    const pool = { execute: vi.fn()
      .mockResolvedValueOnce([[{ representativeUserId: 'rep-1', referralCode: 'REPABC123' }]])
      .mockResolvedValueOnce([[]])
      .mockResolvedValueOnce([[]])
      .mockResolvedValueOnce([{ affectedRows: 1 }]) }
    const result = await recordRepresentativeVisit({ pool, code: 'REPABC123', visitorId: 'direct-visitor' })
    expect(result).toMatchObject({ accepted: true, representativeUserId: 'rep-1', retained: false })
    expect(pool.execute).toHaveBeenCalledTimes(4)

    const conflictPool = { execute: vi.fn()
      .mockResolvedValueOnce([[{ representativeUserId: 'rep-1', referralCode: 'REPABC123' }]])
      .mockResolvedValueOnce([[{ partnerCompanyId: 'partner-1', clientUserId: null }]]) }
    await expect(recordRepresentativeVisit({ pool: conflictPool, code: 'REPABC123', visitorId: 'partner-visitor' })).resolves.toMatchObject({ accepted: false, reason: 'REFERRAL_ACCOUNT_ALREADY_ASSIGNED' })
    expect(conflictPool.execute).toHaveBeenCalledTimes(2)
  })
})
