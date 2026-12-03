import { describe, expect, it, vi } from 'vitest'
import { classifySmtpError, normalizeTlsMode, readSmtpConfiguration, smtpTransportOptions } from './smtp.js'

describe('configuração SMTP', () => {
  it('normaliza SSL/TLS na 465 e STARTTLS na 587', () => {
    expect(normalizeTlsMode('', { port: 465 })).toBe('SSL_TLS')
    expect(normalizeTlsMode('', { port: 587 })).toBe('STARTTLS')
    expect(smtpTransportOptions({ host: 'smtp.example', port: 465, tlsMode: 'SSL_TLS', user: 'u', password: 'p' })).toMatchObject({ secure: true, auth: { user: 'u', pass: 'p' } })
    expect(smtpTransportOptions({ host: 'smtp.example', port: 587, tlsMode: 'STARTTLS', user: 'u', password: 'p' })).toMatchObject({ secure: false, requireTLS: true })
  })

  it('usa variáveis de ambiente quando não há credenciais persistidas', async () => {
    const pool = { execute: vi.fn().mockResolvedValue([[], []]) }
    const environment = { SMTP_HOST: 'smtp.hostinger.com', SMTP_PORT: '465', SMTP_SECURE: 'true', SMTP_USER: 'contato@docmotor.online', SMTP_PASSWORD: 'senha-nao-exibida', SMTP_FROM: 'contato@docmotor.online', SMTP_FROM_NAME: 'Doc Motor' }
    await expect(readSmtpConfiguration(pool, environment)).resolves.toMatchObject({ host: 'smtp.hostinger.com', port: 465, tlsMode: 'SSL_TLS', user: 'contato@docmotor.online', password: 'senha-nao-exibida', passwordSource: 'environment' })
  })

  it('classifica falhas sem registrar a mensagem ou o segredo', () => {
    expect(classifySmtpError({ code: 'EAUTH', responseCode: 535 })).toBe('SMTP_AUTH_FAILED')
    expect(classifySmtpError({ code: 'ENOTFOUND' })).toBe('SMTP_DNS_FAILED')
    expect(classifySmtpError({ code: 'ETIMEDOUT' })).toBe('SMTP_TIMEOUT')
    expect(classifySmtpError({ command: 'MAIL', responseCode: 550 })).toBe('SMTP_SENDER_REJECTED')
    expect(classifySmtpError({ command: 'RCPT', responseCode: 550 })).toBe('SMTP_RECIPIENT_REJECTED')
  })
})
