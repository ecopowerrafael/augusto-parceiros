/* global process */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { decryptCredential, encryptCredential, getCredentialMetadata, maskCredential, resolveIntegrationCredential, saveIntegrationCredential } from './integrations/credentials.js'

const KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'

describe('credenciais de integrações', () => {
  beforeEach(() => { process.env.API_CREDENTIALS_ENCRYPTION_KEY = KEY; delete process.env.SIMPLES_API_KEY; delete process.env.SMTP_PASSWORD })

  it('criptografa e descriptografa com AES-256-GCM', () => {
    const encrypted = encryptCredential('segredo-de-teste')
    expect(encrypted.encrypted).not.toContain('segredo-de-teste')
    expect(decryptCredential({ encrypted_secret: encrypted.encrypted, iv: encrypted.iv, auth_tag: encrypted.tag, encryption_version: encrypted.version })).toBe('segredo-de-teste')
  })

  it('recusa cadastro sem chave mestra', () => {
    delete process.env.API_CREDENTIALS_ENCRYPTION_KEY
    expect(() => encryptCredential('segredo')).toThrow('API_CREDENTIALS_ENCRYPTION_KEY_MISSING')
  })

  it('prioriza o banco e não usa o ambiente quando a credencial cadastrada está corrompida', async () => {
    process.env.SIMPLES_API_KEY = 'fallback-nao-usado'
    const encrypted = encryptCredential('chave-do-banco')
    const pool = { execute: vi.fn().mockResolvedValue([[{ integration_code: 'SIMPLES_API', encrypted_secret: encrypted.encrypted, iv: encrypted.iv, auth_tag: encrypted.tag, encryption_version: encrypted.version }], []]) }
    await expect(resolveIntegrationCredential('SIMPLES_API', { pool })).resolves.toBe('chave-do-banco')
    const corruptedPool = { execute: vi.fn().mockResolvedValue([[{ integration_code: 'SIMPLES_API', encrypted_secret: 'corrompida', iv: encrypted.iv, auth_tag: encrypted.tag, encryption_version: encrypted.version }], []]) }
    await expect(resolveIntegrationCredential('SIMPLES_API', { pool: corruptedPool })).rejects.toMatchObject({ code: 'INTEGRATION_CREDENTIAL_INVALID' })
  })

  it('usa a variável de ambiente quando não existe linha no banco', async () => {
    process.env.SIMPLES_API_KEY = 'chave-do-ambiente'
    const pool = { execute: vi.fn().mockResolvedValue([[], []]) }
    await expect(resolveIntegrationCredential('SIMPLES_API', { pool })).resolves.toBe('chave-do-ambiente')
    await expect(getCredentialMetadata('SIMPLES_API', { pool })).resolves.toMatchObject({ configured: true, source: 'environment' })
  })

  it('reconhece a senha SMTP do ambiente e retorna apenas a máscara', async () => {
    process.env.SMTP_PASSWORD = 'senha-smtp-do-hostinger'
    const pool = { execute: vi.fn().mockResolvedValue([[], []]) }
    const metadata = await getCredentialMetadata('SMTP_PASSWORD', { pool })
    expect(metadata).toMatchObject({ configured: true, source: 'environment', masked: '********' })
    expect(JSON.stringify(metadata)).not.toContain('senha-smtp-do-hostinger')
  })

  it('persiste somente o material criptografado', async () => {
    const pool = { execute: vi.fn().mockResolvedValue([{ affectedRows: 1 }, []]) }
    await saveIntegrationCredential('SIMPLES_API', 'chave-nao-publicada', { pool, actorUserId: 'admin-id' })
    const params = pool.execute.mock.calls[0][1]
    expect(params).not.toContain('chave-nao-publicada')
    expect(params[0]).toBe('SIMPLES_API')
  })

  it('mascara credenciais sem revelar tamanho ou conteúdo completo', () => {
    expect(maskCredential('APP_ACCESS_TOKEN_123')).toBe('APP_****************')
    expect(maskCredential('senha-smtp-secreta', { concealAll: true })).toBe('********')
  })

  it('não retorna o segredo completo na metadata administrativa', async () => {
    const encrypted = encryptCredential('APP_ACCESS_TOKEN_123')
    const pool = { execute: vi.fn().mockResolvedValue([[{ encrypted_secret: encrypted.encrypted, iv: encrypted.iv, auth_tag: encrypted.tag, encryption_version: encrypted.version, updated_at: null }], []]) }
    const metadata = await getCredentialMetadata('MERCADO_PAGO_TEST_ACCESS_TOKEN', { pool })
    expect(metadata.masked).toBe('APP_****************')
    expect(JSON.stringify(metadata)).not.toContain('APP_ACCESS_TOKEN_123')
  })
})
