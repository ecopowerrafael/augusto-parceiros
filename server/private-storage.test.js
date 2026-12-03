/* global process */

import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { assertPrivateStoragePath, diagnosePrivateDocumentsStorage, ensurePrivateDocumentsStorage, privateDocumentsRoot, privateStoragePath } from './private-storage.js'

const roots = []
afterEach(async () => { await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true }))) })

describe('armazenamento privado persistente', () => {
  it('cria o diretório restrito e executa teste controlado de leitura e escrita', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doc-motor-private-')); roots.push(root)
    await expect(ensurePrivateDocumentsStorage({ root })).resolves.toMatchObject({ operational: true, readable: true, writable: true })
    await expect(diagnosePrivateDocumentsStorage({ root })).resolves.toMatchObject({ operational: true, testWrite: true, testRead: true })
  })

  it('não aceita armazenamento em pastas públicas/temporárias nem path traversal', () => {
    expect(() => privateDocumentsRoot({ APP_ENV: 'staging', PRIVATE_DOCUMENTS_DIR: path.join(process.cwd(), 'dist') })).toThrow('PRIVATE_STORAGE_INVALID')
    expect(() => privateDocumentsRoot({ APP_ENV: 'production', PRIVATE_DOCUMENTS_DIR: 'private-uploads' })).toThrow('PRIVATE_STORAGE_PATH_INVALID')
    expect(() => privateStoragePath('C:\\private-documents', '../public/file.pdf')).toThrow('PRIVATE_STORAGE_PATH_INVALID')
  })

  it('diagnostica ausência de configuração sem lançar antes do tratamento', async () => {
    const previous = { appEnv: process.env.APP_ENV, privateDir: process.env.PRIVATE_DOCUMENTS_DIR }
    process.env.APP_ENV = 'staging'; delete process.env.PRIVATE_DOCUMENTS_DIR
    await expect(diagnosePrivateDocumentsStorage()).resolves.toMatchObject({ operational: false, errorCode: 'PRIVATE_STORAGE_NOT_CONFIGURED' })
    if (previous.appEnv === undefined) delete process.env.APP_ENV; else process.env.APP_ENV = previous.appEnv
    if (previous.privateDir === undefined) delete process.env.PRIVATE_DOCUMENTS_DIR; else process.env.PRIVATE_DOCUMENTS_DIR = previous.privateDir
  })

  it('rejeita symlink em caminho privado quando o sistema permite criá-lo', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doc-motor-private-link-')); roots.push(root)
    const real = path.join(root, 'real'); const link = path.join(root, 'link'); await fs.mkdir(real)
    try { await fs.symlink(real, link, 'junction') } catch (error) { if (['EPERM', 'EACCES'].includes(error?.code)) return; throw error }
    await expect(assertPrivateStoragePath({ root, storageKey: 'link/file.pdf' })).rejects.toMatchObject({ code: 'PRIVATE_STORAGE_SYMLINK' })
  })
})
