import { describe, expect, it } from 'vitest'
import { filtersFromQuery } from './user-management.js'

describe('filtros da central compartilhada de usuários', () => {
  it('nunca inclui administradores e aceita os três perfis comerciais', () => {
    const result = filtersFromQuery({ role: 'REPRESENTATIVE', status: 'ACTIVE' })
    expect(result.where).toContain("u.role <> 'ADMINISTRATOR'")
    expect(result.where).toContain('u.role = ?')
    expect(result.where).toContain('u.status = ?')
    expect(result.params).toEqual(['REPRESENTATIVE', 'ACTIVE'])
  })

  it('pesquisa documentos e vínculos sem interpolar dados do usuário no SQL', () => {
    const result = filtersFromQuery({ q: "José_%'", createdFrom: '2026-01-01', createdTo: '2026-01-31' })
    expect(result.where).toContain('u.cpf LIKE ?')
    expect(result.where).toContain('sqc.cpf_cnpj LIKE ?')
    expect(result.where).toContain('sqr.referral_code LIKE ?')
    expect(result.where).toContain('DATE_ADD(?, INTERVAL 1 DAY)')
    expect(result.where).not.toContain("José_%'")
    expect(result.params.at(-2)).toBe('2026-01-01 00:00:00')
    expect(result.params.at(-1)).toBe('2026-01-31 00:00:00')
  })

  it('ignora papéis e datas inválidos mantendo o escopo comercial', () => {
    const result = filtersFromQuery({ role: 'ADMINISTRATOR', status: 'UNKNOWN', createdFrom: 'ontem' })
    expect(result.params).toEqual([])
    expect(result.where).toBe("u.role <> 'ADMINISTRATOR'")
  })
})
