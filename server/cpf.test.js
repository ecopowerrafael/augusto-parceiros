import { describe, expect, it } from 'vitest'
import { formatCpf, isValidCpf } from './cpf.js'

describe('normalização de CPF documental', () => {
  it('aceita CPF com ou sem pontuação e preserva zeros à esquerda', () => {
    expect(isValidCpf('52998224725')).toBe(true)
    expect(formatCpf('52998224725')).toBe('529.982.247-25')
    expect(formatCpf('00100200304')).toBe('001.002.003-04')
  })

  it('não transforma CPF inválido em valor válido', () => {
    expect(isValidCpf('529.982.247-26')).toBe(false)
    expect(formatCpf('529.982.247-26')).toBe('529.982.247-26')
  })
})
