/* global process, console */
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const files = []
function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git'].includes(entry.name)) continue
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (/\.(css|tsx|ts|js|jsx|html|md)$/.test(entry.name)) files.push(full)
  }
}
walk(path.join(root, 'src'))
walk(path.join(root, 'server'))
walk(path.join(root, 'public'))
const exceptions = [/^:root\{/, /\.auth-error\b/, /\.dm-status-error\b/, /\.payment-status-declined\b/, /auth-button-danger/]
const banned = [/\bbutton-red\b/, /var\(--red\)/]
const violations = []
// Defaults/manifest and the PDF fixture are intentional; runtime UI must use BrandProvider/BrandLogo.
const staticBrandAllowlist = new Set(['src/brand/BrandProvider.tsx', 'server/brand-config.js', 'server/email-templates.js', 'public/manifest.json', 'src/simulator/document.test.ts'])
for (const file of files) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
  lines.forEach((line, index) => {
    if (banned.some((pattern) => pattern.test(line)) && !exceptions.some((pattern) => pattern.test(line))) violations.push(`${path.relative(root, file)}:${index + 1}`)
    const relative = path.relative(root, file).replaceAll('\\', '/')
    if (!staticBrandAllowlist.has(relative) && /\/assets\/brand\/doc-motor-|(?:aria-label|alt)=['"]Doc Motor/.test(line)) violations.push(`${relative}:${index + 1} (referência visual fixa de marca)`)
  })
}
if (violations.length) {
  console.error('Branding guard: referências visuais fixas ou branding fora das exceções justificadas:')
  console.error(violations.join('\n'))
  process.exitCode = 1
} else console.log('Branding guard: aprovado; vermelho restrito a estados semânticos permitidos.')
