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
  if (normalized === 'POWER_CHANGE' && (details.original_power_cv || details.new_power_cv)) parts.push(`${String(details.original_power_cv || '').trim()} CV para ${String(details.new_power_cv || '').trim()} CV`)
  if (normalized === 'CYLINDER_CHANGE' && (details.original_cylinder || details.new_cylinder)) parts.push(`${String(details.original_cylinder || '').trim()} para ${String(details.new_cylinder || '').trim()} cm³`)
  if (String(details.complementary_description || '').trim()) parts.push(String(details.complementary_description).trim())
  if (normalized === 'SPECIES_COLLECTION' && details.condition) parts.push(details.condition === 'MODIFIED' ? 'veículo modificado' : details.condition === 'ORIGINAL' ? 'veículo original' : 'condição não informada')
  if (normalized === 'SPECIES_COMPETITION' && String(details.competition_modality || '').trim()) parts.push(String(details.competition_modality).trim())
  return parts.filter(Boolean).join(' — ')
}
