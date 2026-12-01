import { describe, expect, it, vi } from 'vitest'
import { readReferralVisitor, recordReferralVisit, referralCode } from './referrals.js'

describe('indicações de parceiros', () => {
  it('gera códigos curtos sem dados pessoais e lê apenas o cookie opaco', () => {
    expect(referralCode()).toMatch(/^\d{4}$/)
    expect(readReferralVisitor({ headers: { cookie: 'other=x; doc_motor_referral_visitor=visitor-1' } })).toBe('visitor-1')
  })

  it('não substitui a indicação protegida por outro parceiro', async () => {
    const pool = { execute: vi.fn()
      .mockResolvedValueOnce([[{ partnerCompanyId: 'partner-new', referralCode: '2222' }]])
      .mockResolvedValueOnce([[{ partnerCompanyId: 'partner-old', protectedUntil: new Date(Date.now() + 86400000) }]]) }
    const result = await recordReferralVisit({ pool, code: '2222', visitorId: 'opaque-visitor' })
    expect(result).toMatchObject({ accepted: true, partnerCompanyId: 'partner-old', retained: true })
    expect(pool.execute).toHaveBeenCalledTimes(2)
  })
})
