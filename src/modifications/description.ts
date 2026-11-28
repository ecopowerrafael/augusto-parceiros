export function modificationDescription(code: string, details: Record<string, unknown> = {}) {
  const normalized = code.toUpperCase()
  const parts: string[] = []
  if (['COLOR_CHANGE', 'WRAPPING'].includes(normalized)) {
    if (details.change_type === 'PAINTING') parts.push('Pintura')
    if (details.change_type === 'WRAPPING') parts.push('Envelopamento')
    if (String(details.new_color || '').trim()) parts.push(String(details.new_color).trim())
  }
  if (normalized === 'GNV_INSTALLATION') parts.push('Instalação de GNV')
  if (normalized === 'GNV_REMOVAL') parts.push('Retirada de GNV')
  if (normalized === 'FUEL_CHANGE' && (details.current_fuel || details.new_fuel)) parts.push(`${String(details.current_fuel || '').trim()} para ${String(details.new_fuel || '').trim()}`.trim())
  if (normalized === 'SECURITY_ARMOR_INSTALLATION') parts.push('Instalação de blindagem')
  if (normalized === 'SECURITY_ARMOR_REMOVAL') parts.push('Retirada de blindagem')
  if (String(details.complementary_description || '').trim()) parts.push(String(details.complementary_description).trim())
  return parts.filter(Boolean).join(' — ')
}
