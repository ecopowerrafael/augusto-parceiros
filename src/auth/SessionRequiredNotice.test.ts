import { describe, expect, it } from 'vitest'
import { isSessionRequired, safeReturnPath, sessionMessage } from './SessionRequiredNotice'

describe('sessão expirada', () => {
  it('reconhece autenticação expirada sem flexibilizar autorização', () => {
    expect(isSessionRequired({ code: 'AUTHENTICATION_REQUIRED' })).toBe(true)
    expect(isSessionRequired({ code: 'FORBIDDEN' })).toBe(false)
    expect(sessionMessage({ code: 'AUTHENTICATION_REQUIRED' })).toContain('Entre')
  })

  it('aceita somente destinos internos seguros', () => {
    expect(safeReturnPath('/cliente/pedido/order-1')).toBe('/cliente/pedido/order-1')
    expect(safeReturnPath('//evil.example')).toBe('/cliente')
    expect(safeReturnPath('https://evil.example')).toBe('/cliente')
  })
})
