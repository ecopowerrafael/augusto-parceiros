import { describe, expect, it } from 'vitest'
import { passwordRecoveryEmail } from './email-templates.js'

describe('template institucional de recuperação de senha', () => {
  it('entrega HTML responsivo e alternativa de texto com o link', () => {
    const result = passwordRecoveryEmail({ name: 'Ana Souza', resetUrl: 'https://docmotor.online/redefinir-senha?token=abc', publicBaseUrl: 'https://docmotor.online' })
    expect(result.html).toContain('Redefinir minha senha')
    expect(result.html).toContain('href="https://docmotor.online/redefinir-senha?token=abc"')
    expect(result.html).toContain('#1942E8')
    expect(result.text).toContain('https://docmotor.online/redefinir-senha?token=abc')
    expect(result.text).toContain('30 minutos')
  })

  it('escapa nome e URL no HTML sem alterar a alternativa textual', () => {
    const result = passwordRecoveryEmail({ name: '<Ana>', resetUrl: 'https://docmotor.online/reset?a=1&b=2', publicBaseUrl: 'https://docmotor.online' })
    expect(result.html).toContain('&lt;Ana&gt;')
    expect(result.html).toContain('a=1&amp;b=2')
    expect(result.html).not.toContain('<Ana>')
    expect(result.text).toContain('Olá, <Ana>!')
  })
})
