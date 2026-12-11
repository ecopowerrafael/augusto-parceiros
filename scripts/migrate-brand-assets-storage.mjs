/* global console, process */

import fs from 'node:fs/promises'
import { constants as fsConstants } from 'node:fs'
import path from 'node:path'
import { ensureBrandAssetsDirectory, resolveBrandAssetsDirectory, resolveLegacyBrandAssetsDirectory } from '../server/brand-config.js'
import { assertPrivateStoragePath } from '../server/private-storage.js'

const APPLY = process.argv.includes('--apply')
const filenamePattern = /^[A-Za-z0-9._-]+$/
const environment = process.env
const canonical = resolveBrandAssetsDirectory(environment)
const legacy = resolveLegacyBrandAssetsDirectory(environment)
await ensureBrandAssetsDirectory(environment)

if (!legacy || path.resolve(legacy) === path.resolve(canonical)) {
  console.log(JSON.stringify({ status: 'NO_LEGACY_DIRECTORY', canonicalReady: true, copied: 0, conflicts: 0, skipped: 0 }))
  process.exit(0)
}

await assertPrivateStoragePath({ root: legacy, storageKey: '.brand-assets-audit' })
let entries
try {
  entries = await fs.readdir(legacy, { withFileTypes: true })
} catch (error) {
  if (error.code === 'ENOENT') {
    console.log(JSON.stringify({ status: 'LEGACY_DIRECTORY_NOT_FOUND', canonicalReady: true, copied: 0, conflicts: 0, skipped: 0 }))
    process.exit(0)
  }
  throw error
}
const result = { status: APPLY ? 'APPLIED' : 'DRY_RUN', canonicalReady: true, copied: 0, conflicts: 0, identical: 0, skipped: 0, files: [] }

for (const entry of entries) {
  if (!entry.isFile() || !filenamePattern.test(entry.name)) {
    result.skipped += 1
    continue
  }
  const source = path.join(legacy, entry.name)
  const target = path.join(canonical, entry.name)
  try {
    const [sourceBytes, targetBytes] = await Promise.all([fs.readFile(source), fs.readFile(target)])
    if (sourceBytes.equals(targetBytes)) {
      result.identical += 1
      result.files.push({ name: entry.name, action: 'IDENTICAL' })
    } else {
      result.conflicts += 1
      result.files.push({ name: entry.name, action: 'CONFLICT_DIFFERENT' })
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    result.files.push({ name: entry.name, action: APPLY ? 'COPIED' : 'WOULD_COPY' })
    if (APPLY) {
      await fs.copyFile(source, target, fsConstants.COPYFILE_EXCL)
      await fs.chmod(target, 0o640)
      result.copied += 1
    }
  }
}

console.log(JSON.stringify(result, null, 2))
