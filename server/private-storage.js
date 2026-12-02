/* global process */

import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import { constants as fsConstants } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

function invalidStorage(code = 'PRIVATE_STORAGE_INVALID') {
  return Object.assign(new Error(code), { code })
}

export function privateDocumentsRoot(environment = process.env) {
  const configured = String(environment.PRIVATE_DOCUMENTS_DIR || '').trim()
  if (!configured && ['staging', 'production'].includes(String(environment.APP_ENV || '').toLowerCase())) throw invalidStorage('PRIVATE_STORAGE_NOT_CONFIGURED')
  const root = path.resolve(configured || path.join(process.cwd(), 'private-documents'))
  const forbidden = [path.resolve(process.cwd(), 'dist'), path.resolve(process.cwd(), 'public'), path.resolve(process.cwd(), 'public_html'), path.resolve(process.cwd(), 'hbuilds'), path.resolve(os.tmpdir())]
  if (forbidden.some((item) => root === item || root.startsWith(`${item}${path.sep}`))) throw invalidStorage()
  return root
}

export function privateStoragePath(root, storageKey) {
  const key = String(storageKey || '')
  if (!key || key.includes('\0') || path.posix.isAbsolute(key) || path.win32.isAbsolute(key)) throw invalidStorage('PRIVATE_STORAGE_PATH_INVALID')
  const rootPath = path.resolve(root)
  const candidate = path.resolve(rootPath, key)
  if (candidate !== rootPath && !candidate.startsWith(`${rootPath}${path.sep}`)) throw invalidStorage('PRIVATE_STORAGE_PATH_INVALID')
  return candidate
}

export async function assertPrivateStoragePath({ root, storageKey }) {
  const rootPath = path.resolve(root)
  let current = rootPath
  for (const part of String(storageKey || '').split(/[\\/]+/).filter(Boolean)) {
    current = path.join(current, part)
    try {
      if ((await fs.lstat(current)).isSymbolicLink()) throw invalidStorage('PRIVATE_STORAGE_SYMLINK')
    } catch (error) {
      if (error?.code === 'ENOENT') break
      throw error
    }
  }
  return privateStoragePath(rootPath, storageKey)
}

export async function ensurePrivateDocumentsStorage({ root = privateDocumentsRoot(), create = true } = {}) {
  if (create) await fs.mkdir(root, { recursive: true, mode: 0o700 })
  const rootStat = await fs.lstat(root)
  if (rootStat.isSymbolicLink()) throw invalidStorage('PRIVATE_STORAGE_SYMLINK')
  await fs.chmod(root, 0o700).catch(() => undefined)
  await fs.access(root, fsConstants.R_OK | fsConstants.W_OK)
  return { configuredPath: root, exists: true, readable: true, writable: true, operational: true }
}

export async function diagnosePrivateDocumentsStorage({ root = privateDocumentsRoot() } = {}) {
  try {
    const status = await ensurePrivateDocumentsStorage({ root })
    const probe = privateStoragePath(root, `.health-${randomUUID()}.tmp`)
    await fs.writeFile(probe, 'doc-motor-storage-check', { encoding: 'utf8', mode: 0o600, flag: 'wx' })
    const content = await fs.readFile(probe, 'utf8')
    await fs.rm(probe, { force: true })
    return { ...status, testWrite: content === 'doc-motor-storage-check', testRead: content === 'doc-motor-storage-check' }
  } catch (error) {
    return { configuredPath: (() => { try { return privateDocumentsRoot() } catch { return null } })(), exists: false, readable: false, writable: false, operational: false, errorCode: error.code || 'PRIVATE_STORAGE_UNAVAILABLE', testWrite: false, testRead: false }
  }
}
