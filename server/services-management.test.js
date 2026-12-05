import { describe, expect, it } from 'vitest'
import { serviceCodeFromName, serviceSlugFromName } from './services.js'

describe('identificadores administrativos de serviços', () => {
  it('gera código e slug estáveis a partir do nome comercial', () => {
    expect(serviceCodeFromName('Regularização de GNV')).toBe('REGULARIZACAO_DE_GNV')
    expect(serviceSlugFromName('Regularização de GNV')).toBe('regularizacao-de-gnv')
  })

  it('usa identificadores seguros mesmo com nome vazio', () => {
    expect(serviceCodeFromName('')).toBe('SERVICE')
    expect(serviceSlugFromName('')).toBe('servico')
  })
})
