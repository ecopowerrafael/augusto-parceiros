export type TireMeasure = { widthMm: number; aspectRatio: number; rimInches: number }

export function parseTireMeasure(value: unknown): TireMeasure | null {
  const match = String(value ?? '').trim().toUpperCase().match(/^(\d{3})\s*\/\s*(\d{2,3})\s*(?:R\s*|\/\s*)?(\d{2}(?:\.\d)?)$/)
  if (!match) return null
  const result = { widthMm: Number(match[1]), aspectRatio: Number(match[2]), rimInches: Number(match[3]) }
  return Object.values(result).every((value) => Number.isFinite(value) && value > 0) ? result : null
}

export function tireDiameter({ widthMm, aspectRatio, rimInches }: TireMeasure) {
  return rimInches * 25.4 + (2 * widthMm * aspectRatio / 100)
}

export function tireDifferencePercent(original: TireMeasure | null, intended: TireMeasure | null) {
  if (!original || !intended) return null
  return ((tireDiameter(intended) - tireDiameter(original)) / tireDiameter(original)) * 100
}
