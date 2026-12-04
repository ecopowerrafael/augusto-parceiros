export const fuelLabels: Record<string, string> = { GASOLINE: 'Gasolina', ETHANOL: 'Etanol', ALCOHOL: 'Álcool', FLEX: 'Flex', DIESEL: 'Diesel', OTHER: 'Outro' }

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
  if (normalized === 'FUEL_CHANGE' && (details.current_fuel || details.new_fuel)) { const current = String(details.current_fuel || '').trim().toUpperCase(); const next = String(details.new_fuel || '').trim().toUpperCase(); parts.push(`${fuelLabels[current] || String(details.current_fuel || '').trim()} para ${fuelLabels[next] || String(details.new_fuel || '').trim()}`.trim()) }
  if (normalized === 'SECURITY_ARMOR_INSTALLATION') parts.push('Instalação de blindagem')
  if (normalized === 'SECURITY_ARMOR_REMOVAL') parts.push('Retirada de blindagem')
  if (normalized === 'POWER_CHANGE' && (details.original_power_cv || details.new_power_cv)) parts.push(`${String(details.original_power_cv || '').trim()} CV para ${String(details.new_power_cv || '').trim()} CV`)
  if (normalized === 'CYLINDER_CHANGE' && (details.original_cylinder || details.new_cylinder)) parts.push(`${String(details.original_cylinder || '').trim()} para ${String(details.new_cylinder || '').trim()} cm³`)
  if (String(details.complementary_description || '').trim()) parts.push(String(details.complementary_description).trim())
  if (normalized === 'SPECIES_COLLECTION' && details.condition) parts.push(details.condition === 'MODIFIED' ? 'veículo modificado' : details.condition === 'ORIGINAL' ? 'veículo original' : 'condição não informada')
  if (normalized === 'SPECIES_COMPETITION' && String(details.competition_modality || '').trim()) parts.push(String(details.competition_modality).trim())
  if (normalized === 'PCD_ADAPTATION') parts.push('Adaptação para PCD')
  if (normalized === 'DRIVING_SCHOOL_CONTROLS_INSTALLATION') parts.push('Instalação de comandos de autoescola')
  if (normalized === 'DRIVING_SCHOOL_CONTROLS_REMOVAL') parts.push('Retirada de comandos de autoescola')
  if (normalized === 'PASSENGER_CAPACITY_CHANGE' && (details.current_seats || details.new_seats)) parts.push(`${String(details.current_seats || '?')} lugares para ${String(details.new_seats || '?')} lugares`)
  if (normalized === 'BODY_CHANGE') parts.push(`${String(details.current_body_type || '').trim()} para ${String(details.new_body_type || '').trim()}`.trim())
  if (['CHASSIS_LENGTHENING', 'CHASSIS_SHORTENING'].includes(normalized)) parts.push(normalized === 'CHASSIS_LENGTHENING' ? 'Alongamento de chassi' : 'Encurtamento de chassi')
  if (normalized === 'AXLE_ADDITION' && (details.current_axles || details.new_axles)) parts.push(`${String(details.current_axles || '?')} eixos para ${String(details.new_axles || '?')} eixos`)
  if (normalized === 'MOTORHOME_CONVERSION') parts.push('Transformação em motorcasa')
  if (normalized === 'LOAD_DEVICE_CHANGE') {
    const deviceLabels: Record<string, string> = { BOX: 'Baú', RACK: 'Grelha', SADDLEBAG: 'Alforje', SIDE_BOX: 'Caixa lateral', OTHER: 'Outro dispositivo' }
    const purposeLabels: Record<string, string> = { MOTORCYCLE_CARGO: 'carga em motocicleta', PICKUP_CARGO: 'carga em picape', TRUCK_CARGO: 'carga em caminhão', UTILITY_CARGO: 'carga em utilitário', OTHER: 'outra finalidade' }
    parts.push(`Dispositivo de carga${deviceLabels[String(details.device_type || '').toUpperCase()] ? ` — ${deviceLabels[String(details.device_type).toUpperCase()]}` : ''}${purposeLabels[String(details.purpose || '').toUpperCase()] ? ` para ${purposeLabels[String(details.purpose).toUpperCase()]}` : ''}`)
  }
  if (normalized === 'SPECIES_OTHER') parts.push('Outra alteração de espécie')
  return parts.filter(Boolean).join(' — ')
}
