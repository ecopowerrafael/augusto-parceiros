import { describe, expect, it } from 'vitest'
import { resolvePresentationMode } from './ServiceResultView'

describe('contexto de apresentação do resultado', () => {
  it('prioriza o contexto explícito de orçamento operacional', () => {
    expect(resolvePresentationMode('budget', undefined, '/admin/simulador-declarativo')).toBe('budget')
  })

  it('mantém o simulador interno como simulation quando marcado pelo resultado', () => {
    expect(resolvePresentationMode(undefined, { __presentationMode: 'simulation' }, '/admin/servicos/suspensao')).toBe('simulation')
  })

  it('usa orçamento como padrão fora do construtor interno', () => {
    expect(resolvePresentationMode(undefined, undefined, '/admin/servicos/suspensao')).toBe('budget')
  })
})
