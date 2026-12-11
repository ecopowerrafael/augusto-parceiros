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
const authPages = fs.readFileSync(path.join(root, 'src/auth/AuthPages.tsx'), 'utf8')
const disclosureStart = authPages.indexOf('export function PartnerDisclosurePage')
const legacyStart = authPages.indexOf('function PartnerDisclosurePageLegacy', disclosureStart)
const activeDisclosure = disclosureStart >= 0 && legacyStart > disclosureStart ? authPages.slice(disclosureStart, legacyStart) : ''
if (!activeDisclosure || !activeDisclosure.includes('referralUrl') || !activeDisclosure.includes('brandName') || !activeDisclosure.includes('navigator.share') || /Doc Motor|docmotor\.online/i.test(activeDisclosure)) {
  violations.push('src/auth/AuthPages.tsx (divulgação ativa sem branding dinâmico seguro)')
}
const referralStart = authPages.indexOf('function PartnerReferralPage')
const activeReferral = referralStart >= 0 && disclosureStart > referralStart ? authPages.slice(referralStart, disclosureStart) : ''
const referralWithoutCompatibilityFallback = activeReferral.replace(/const legacyUrl = .*?; /g, '')
if (!activeReferral || !activeReferral.includes('referralUrl') || !activeReferral.includes('brand.shortName') || /docmotor\.online/i.test(referralWithoutCompatibilityFallback)) {
  violations.push('src/auth/AuthPages.tsx (links do painel Meu link sem branding dinâmico seguro)')
}
const representativePages = fs.readFileSync(path.join(root, 'src/auth/RepresentativePages.tsx'), 'utf8')
if (!representativePages.includes('referralUrl') || /docmotor\.online/i.test(representativePages)) {
  violations.push('src/auth/RepresentativePages.tsx (links de representantes não usam URL da instalação)')
}
const representativeServer = fs.readFileSync(path.join(root, 'server/representatives.js'), 'utf8')
if (!representativeServer.includes('config.publicBaseUrl') || !representativeServer.includes('buildRepresentativeReferralUrl') || !representativeServer.includes('buildRepresentativeShortReferralUrl') || /docmotor\.online/i.test(representativeServer)) {
  violations.push('server/representatives.js (links de representantes sem resolução canônica)')
}
if (violations.length) {
  console.error('Branding guard: referências visuais fixas ou branding fora das exceções justificadas:')
  console.error(violations.join('\n'))
  process.exitCode = 1
} else console.log('Branding guard: aprovado; vermelho restrito a estados semânticos permitidos.')
