import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isKnownLegacyCommercialState } from './commercial-config.js'

describe('manutenção comercial do hotfix 0.8.4', () => {
  it('reconhece somente o formato legado conhecido', () => {
    expect(isKnownLegacyCommercialState({ code: 'TRANSFER_FEE', status: 'DRAFT', amount_status: 'INFORMED', payment_mode: 'CLIENT_DIRECT', charge_nature: 'PUBLIC_FEE' })).toBe(true)
    expect(isKnownLegacyCommercialState({ code: 'MERCOSUR_PLATE_AUTHORIZATION', status: 'DRAFT', amount_status: 'INFORMED', payment_mode: 'CLIENT_DIRECT', charge_nature: 'ADDITIONAL_EXPENSE' })).toBe(true)
    expect(isKnownLegacyCommercialState({ code: 'TRANSFER_FEE', status: 'ARCHIVED', amount_status: 'INFORMED', payment_mode: 'CLIENT_DIRECT', charge_nature: 'PUBLIC_FEE' })).toBe(false)
    expect(isKnownLegacyCommercialState({ code: 'TRANSFER_FEE', status: 'DRAFT', amount_status: 'FIXED', payment_mode: 'CLIENT_DIRECT', charge_nature: 'PUBLIC_FEE' })).toBe(false)
    expect(isKnownLegacyCommercialState({ code: 'TRANSFER_FEE', status: 'DRAFT', amount_status: 'INFORMED', payment_mode: 'DOC_MOTOR', charge_nature: 'PUBLIC_FEE' })).toBe(false)
  })

  it('mantém a publicação sem comparações textuais IF no SQL', () => {
    const source = fs.readFileSync('server/services.js', 'utf8')
    expect(source).toContain("UPDATE service_versions SET status = 'PUBLISHED', published_at = UTC_TIMESTAMP(), archived_at = NULL")
    expect(source).toContain('archive_previous_versions')
    expect(source).toContain('update_target_version')
    expect(source).toContain('request.publicationStage = \'audit\'')
    expect(source).not.toContain("published_at = IF(? = 'PUBLISHED'")
    expect(source).not.toContain("archived_at = IF(? = 'ARCHIVED'")
  })
})
