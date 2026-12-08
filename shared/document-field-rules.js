const normalize = (value) => String(value ?? '').replace(/\s+/g, ' ').trim()

const motorObservationText = /\b(?:N[ÃA]O|NAO|CONFERE|DADOS|CONSULTA|OBSERVA(?:C|Ç)[AÃ]O|VE[IÍ]CULO|LAUDO|VISTORIA|ECV|MOTOR|INSTALADO|IDENTIFICAD[OA]|DIVERG[EÊ]NCIA|DIVERGENTE|REPROVAD[OA]|APROVAD[OA]|N[ÃA]O\s+ENCONTRAD[OA])\b/i

export function validateInstalledEngineNumber(value) {
  const cleaned = normalize(value)
  if (!cleaned) return { valid: false, reason: 'número do motor ausente' }
  if (cleaned.length < 4 || cleaned.length > 30) return { valid: false, reason: 'número do motor fora do tamanho esperado' }
  if (motorObservationText.test(cleaned)) return { valid: false, reason: 'texto de observação ou rótulo, não uma numeração de motor' }
  if (!/^[A-Z0-9][A-Z0-9 ./-]*$/i.test(cleaned)) return { valid: false, reason: 'número do motor contém caracteres incompatíveis' }
  if (!/[A-Z0-9]/i.test(cleaned)) return { valid: false, reason: 'número do motor não possui caracteres identificáveis' }
  if (cleaned.split(' ').filter(Boolean).length > 3) return { valid: false, reason: 'texto excessivo para uma numeração de motor' }
  return { valid: true, reason: undefined }
}
