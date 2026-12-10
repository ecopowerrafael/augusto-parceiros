/* global process, console */
import { execFileSync } from 'node:child_process'

const args = new Map(process.argv.slice(2).reduce((items, value, index, all) => value.startsWith('--') ? items.concat([[value.slice(2), all[index + 1] || true]]) : items, []))
const source = String(args.get('source') || 'main')
const target = String(args.get('target') || '')
const expectedSha = String(args.get('expected-sha') || '')
const version = String(args.get('version') || '')
const apply = args.get('apply') === true
if (!target || !expectedSha || !/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Uso: node scripts/promote-brand-release.mjs --source main --target release/docmotor --expected-sha SHA --version 0.16.0 [--apply]')
const git = (...gitArgs) => execFileSync('git', gitArgs, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
const sourceSha = git('rev-parse', source)
if (sourceSha !== expectedSha) throw new Error(`SHA da origem divergente: esperado ${expectedSha}, encontrado ${sourceSha}`)
const targetBefore = git('rev-parse', target)
if (git('merge-base', '--is-ancestor', targetBefore, sourceSha) !== '') throw new Error('A origem não é descendente do alvo; promoção não é fast-forward.')
const rollbackTag = `rollback-before-${version}-${target.replace(/[^A-Za-z0-9]+/g, '-')}`
console.log(JSON.stringify({ source, target, sourceSha, targetBefore, rollbackTag, mode: apply ? 'APPLY' : 'DRY_RUN' }, null, 2))
if (!apply) { console.log('Nenhuma alteração executada. Reexecute com --apply após revisar a saída.'); process.exit(0) }
git('tag', '-a', rollbackTag, targetBefore, '-m', `Rollback antes da promoção ${version} para ${target}`)
git('merge', '--ff-only', source)
git('push', 'origin', target)
git('push', 'origin', rollbackTag)
