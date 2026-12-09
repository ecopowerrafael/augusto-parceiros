import { describe, expect, it } from 'vitest'
import { validatePixKey } from './withdrawal-validation.js'

describe('validação de chave Pix para saques', () => {
  it('aceita CPF, CNPJ, e-mail, telefone e chave aleatória válidos', () => {
    expect(validatePixKey('CPF', '529.982.247-25').valid).toBe(true)
    expect(validatePixKey('CNPJ', '04.252.011/0001-10').valid).toBe(true)
    expect(validatePixKey('EMAIL', 'financeiro@example.com').valid).toBe(true)
    expect(validatePixKey('PHONE', '(11) 99999-9999').valid).toBe(true)
    expect(validatePixKey('RANDOM', '123e4567-e89b-12d3-a456-426614174000').valid).toBe(true)
  })

  it('rejeita tipo desconhecido e formato incompatível', () => {
    expect(validatePixKey('OTHER', 'financeiro@example.com').valid).toBe(false)
    expect(validatePixKey('CPF', '111.111.111-11').valid).toBe(false)
    expect(validatePixKey('EMAIL', 'não é e-mail').valid).toBe(false)
    expect(validatePixKey('PHONE', '119999').valid).toBe(false)
  })
})
