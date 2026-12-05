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

  it('extrai marca/modelo e separa os anos do CRLV sem usar o ano de exercício', () => {
    const fields = identifyExtractedFields('MARCA/MODELO: VW GOL 1.0 PLACA: ABC1D23 RENAVAM: 12345678901 CHASSI: 9BWZZZ377VT004251 ANO FABRICAÇÃO: 2018 ANO MODELO: 2019 EXERCÍCIO: 2026', 'VEHICLE_REGISTRATION')
    expect(fields.marca_modelo).toBe('VW GOL 1.0')
    expect(fields.ano_fabricacao).toBe('2018')
    expect(fields.ano_modelo).toBe('2019')
  })

  it('reconhece órgão emissor e UF da identidade sem tratar o registro da CNH como RG', () => {
    const fields = identifyExtractedFields('NOME: MARIA DA SILVA CPF: 529.982.247-25 DOC. IDENTIDADE: 12.345.678 ÓRG. EMISSOR: SSP UF: SP REGISTRO CNH: 01234567890', 'OWNER_IDENTIFICATION')
    expect(fields.rg).toBe('12.345.678')
    expect(fields.orgaoExpedidor).toBe('SSP')
    expect(fields.ufExpedicao).toBe('SP')
  })

  it('mantém campos esperados ausentes para conferência manual', () => {
    expect(identifyExtractedFields('DOCUMENTO DIGITAL SEM CAMPOS LEGÍVEIS', 'VEHICLE_REGISTRATION')).toEqual({})
  })
})
