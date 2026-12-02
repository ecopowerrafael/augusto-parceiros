/* global process */

import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { diagnosePrivateDocumentsStorage, ensurePrivateDocumentsStorage, privateDocumentsRoot, privateStoragePath } from './private-storage.js'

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
    expect(() => privateStoragePath('C:\\private-documents', '../public/file.pdf')).toThrow('PRIVATE_STORAGE_PATH_INVALID')
  })
})
