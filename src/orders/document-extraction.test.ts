import { describe, expect, it } from 'vitest'
import { identifyExtractedFields } from './document-extraction'

describe('extração documental local', () => {
  it('identifica campos prioritários de um CRLV sem enviar o documento a serviço externo', () => {
    const fields = identifyExtractedFields('PLACA: ABC1D23 RENAVAM: 12345678901 CHASSI: 9BWZZZ377VT004251')
    expect(fields.placa).toBe('ABC1D23')
    expect(fields.renavam).toBe('12345678901')
    expect(fields.chassi).toBe('9BWZZZ377VT004251')
  })

  it('identifica campos de identificação e motor para conferência humana', () => {
    const fields = identifyExtractedFields('NOME: MARIA DA SILVA CPF: 123.456.789-09 RG: 12.345.678 MOTOR: ABC123456')
    expect(fields.nome).toBe('MARIA DA SILVA')
    expect(fields.cpf).toBe('123.456.789-09')
    expect(fields.numeroMotor).toBe('ABC123456')
  })

  it('aplica padrões específicos ao documento e rejeita CPF inválido', () => {
    const fields = identifyExtractedFields('PLACA: ABC1D23 RENAVAM: 12345678901 CHASSI: 9BWZZZ377VT004251 CPF: 111.111.111-11', 'VEHICLE_REGISTRATION')
    expect(fields.placa).toBe('ABC1D23')
    expect(fields.renavam).toBe('12345678901')
    expect(fields.chassi).toBe('9BWZZZ377VT004251')
    expect(fields.cpf).toBeUndefined()
  })

  it('preserva o contrato legado quando o tipo documental ainda não foi informado', () => {
    const fields = identifyExtractedFields('NOME: JOÃO DA SILVA CPF: 529.982.247-25')
    expect(fields.nome).toBe('JOÃO DA SILVA')
    expect(fields.cpf).toBe('529.982.247-25')
  })
})
