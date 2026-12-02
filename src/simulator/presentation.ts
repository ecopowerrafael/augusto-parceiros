import { evaluateDeclarativeCondition } from './conditions'

type Field = Record<string, unknown>
export type PresentationContext = { options?: Record<string, Record<string, string>>; modifications?: Record<string, { name?: string; description?: string | null }> }

const labels: Record<string, string> = {
  'vehicle_target.plate': 'Placa do veículo',
  'vehicle_target.category': 'Categoria',
  'vehicle_target.state': 'Estado',
  'vehicle_target.power_cv': 'Potência original',
  'vehicle_target.engine_cc': 'Cilindrada original',
  'vehicle_target.fuel': 'Combustível original',
  'vehicle_donor.plate': 'Placa de origem',
  'vehicle_donor.power_cv': 'Potência do motor',
  'vehicle_donor.engine_cc': 'Cilindrada do motor',
  'vehicle_donor.fuel': 'Combustível do motor',
  'engine.has_invoice': 'Possui nota fiscal',
  'motorcycle.compatibility_declaration': 'Compatibilidade de cilindrada declarada',
  'suspension.parts_invoice': 'Nota fiscal das peças',
  'suspension.installation_invoice': 'Nota fiscal do serviço de instalação',
}

const optionLabels: Record<string, string> = {
  AUTOMOBILE: 'Automóvel', MOTORCYCLE: 'Motocicleta', TRUCK: 'Caminhão', BUS: 'Ônibus', OTHER: 'Outra categoria',
  SP: 'São Paulo', OTHER_STATE: 'Outros estados', YES: 'Sim', NO: 'Não', ALCOHOL: 'Álcool', GASOLINE: 'Gasolina', DIESEL: 'Diesel', FLEX: 'Flex',
  PLATE: 'Consulta por placa', MANUAL: 'Informação manual', UNKNOWN: 'Não sei informar',
  NOT_PURCHASED: 'Ainda não comprei', NOT_PERFORMED: 'Ainda não realizei o serviço.',
}

const present = (value: unknown) => value !== undefined && value !== null && String(value).trim() !== ''

export const friendlyModificationEntry = (entry: Record<string, unknown>, presentation?: PresentationContext) => {
  const code = String(entry.code || '')
  const name = code === 'COLOR_CHANGE' || code === 'WRAPPING' ? 'Mudança de cor / Envelopamento' : presentation?.modifications?.[code]?.name || code
  const details = entry.details && typeof entry.details === 'object' ? entry.details as Record<string, unknown> : {}
  const detailLabels: string[] = []
  if (details.change_type) detailLabels.push(`Tipo: ${details.change_type === 'PAINTING' ? 'Pintura' : details.change_type === 'WRAPPING' ? 'Envelopamento' : String(details.change_type)}`)
  const colorLabels: Record<string, string> = { WHITE: 'Branco', BLACK: 'Preto', GRAY: 'Cinza', SILVER: 'Prata', RED: 'Vermelho', BLUE: 'Azul', GREEN: 'Verde', YELLOW: 'Amarelo', BROWN: 'Marrom', BEIGE: 'Bege', ORANGE: 'Laranja', PURPLE: 'Roxo', FANTASY: 'Fantasia', OTHER: 'Outra' }
  if (details.new_color) detailLabels.push(`Nova cor: ${colorLabels[String(details.new_color).toUpperCase()] || String(details.new_color)}`)
  if (details.coverage) detailLabels.push(`Mais de 50%: ${String(details.coverage) === 'YES' ? 'Sim' : String(details.coverage) === 'NO' ? 'Não' : 'Não sei informar'}`)
  if (details.already_done) detailLabels.push(`Já realizada: ${String(details.already_done) === 'YES' ? 'Sim' : 'Não'}`)
  if (details.prior_authorization) detailLabels.push(`Autorização prévia: ${String(details.prior_authorization) === 'YES' ? 'Sim' : String(details.prior_authorization) === 'NO' ? 'Não' : 'Não sei informar'}`)
  if (details.compliance) detailLabels.push(`Conformidade: ${String(details.compliance) === 'YES' ? 'Sim' : String(details.compliance) === 'NO' ? 'Não' : 'Não sei informar'}`)
  if (details.fender_check) detailLabels.push(`Para-lamas: ${String(details.fender_check) === 'YES' ? 'Sim' : String(details.fender_check) === 'NO' ? 'Não' : 'Não sei informar'}`)
  if (details.contact_check) detailLabels.push(`Contato: ${String(details.contact_check) === 'NO_CONTACT' ? 'Não, não encostam' : String(details.contact_check) === 'CONTACT_PRESENT' ? 'Sim, encostam' : 'Não sei informar'}`)
  if (details.diameter_check) detailLabels.push(`Diâmetro: ${String(details.diameter_check) === 'YES' ? 'Sim' : String(details.diameter_check) === 'NO' ? 'Não' : 'Não sei informar'}`)
  if (details.original_power_cv || details.new_power_cv) detailLabels.push(`Potência: ${String(details.original_power_cv || '?')} CV para ${String(details.new_power_cv || '?')} CV`)
  if (details.original_cylinder || details.new_cylinder) detailLabels.push(`Cilindrada: ${String(details.original_cylinder || '?')} para ${String(details.new_cylinder || '?')} cm³`)
  if (details.engine_replaced) detailLabels.push(`Motor substituído: ${String(details.engine_replaced) === 'YES' ? 'Sim' : String(details.engine_replaced) === 'NO' ? 'Não' : 'Não sei informar'}`)
  if (details.parts_invoice) detailLabels.push(`Nota fiscal das peças: ${String(details.parts_invoice) === 'YES' ? 'Sim' : String(details.parts_invoice) === 'NO' ? 'Não' : 'Ainda não comprei'}`)
  if (details.service_invoice) detailLabels.push(`Nota fiscal do serviço: ${String(details.service_invoice) === 'YES' ? 'Sim' : String(details.service_invoice) === 'NO' ? 'Não' : 'Ainda não realizei'}`)
  if (details.manufacture_year) detailLabels.push(`Ano de fabricação: ${String(details.manufacture_year)}`)
  if (details.condition) detailLabels.push(`Condição: ${String(details.condition) === 'ORIGINAL' ? 'Original' : String(details.condition) === 'MODIFIED' ? 'Modificado' : 'Não sei informar'}`)
  if (details.has_certificate) detailLabels.push(`CVCOL: ${String(details.has_certificate) === 'YES' ? 'Sim' : 'Não'}`)
  if (details.modifications_regularized) detailLabels.push(`Modificações regularizadas: ${String(details.modifications_regularized) === 'YES' ? 'Sim' : String(details.modifications_regularized) === 'NO' ? 'Não' : 'Não sei informar'}`)
  if (details.competition_modality) detailLabels.push(`Modalidade: ${String(details.competition_modality)}`)
  if (details.competition_description) detailLabels.push(`Descrição da competição: ${String(details.competition_description)}`)
  if (details.competition_acknowledgement === true) detailLabels.push('Ciência das restrições de circulação: Confirmada')
  const description = String(entry.description || '').trim()
  return [name, description, ...detailLabels].filter(Boolean).join(' — ')
}

export const friendlyLabel = (field: Field) => labels[String(field.field_key || '')] || String(field.label || 'Informação')

export const friendlyValue = (value: unknown, fieldKey = '', presentation?: PresentationContext) => {
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não'
  if (Array.isArray(value)) return value.map((entry) => friendlyModificationEntry(entry as Record<string, unknown>, presentation)).join('; ')
  const configured = presentation?.options?.[fieldKey]?.[String(value)]
  if (configured) return configured
  const text = optionLabels[String(value)] || String(value)
  if (fieldKey.endsWith('power_cv')) return `${new Intl.NumberFormat('pt-BR').format(Number(value))} CV`
  if (fieldKey.endsWith('engine_cc')) return `${new Intl.NumberFormat('pt-BR').format(Number(value))} cm³`
  return text
}

export const visiblePresentationFields = (fields: Field[], values: Record<string, unknown>) => fields.filter((field) => {
  const type = String(field.field_type || '')
  const key = String(field.field_key || '')
  if (type === 'CALCULATED' || type === 'INFO' || !present(values[key])) return false
  const condition = field.visibility_condition as Record<string, unknown> | null | undefined
  return !condition || evaluateDeclarativeCondition(condition, values)
})

export const buildManualWhatsAppMessage = (args: { template?: unknown; serviceName: string; fields: Field[]; values: Record<string, unknown>; reasons?: string[]; presentation?: PresentationContext }) => {
  const rows = visiblePresentationFields(args.fields, args.values)
  const vehicle = rows.filter((field) => String(field.field_key).startsWith('vehicle_target.'))
  const donor = rows.filter((field) => String(field.field_key).startsWith('vehicle_donor.'))
  const other = rows.filter((field) => !String(field.field_key).startsWith('vehicle_target.') && !String(field.field_key).startsWith('vehicle_donor.'))
  const section = (title: string, items: Field[]) => items.length ? `\n🚘 *${title}*\n${items.map((field) => `• ${friendlyLabel(field)}: ${friendlyValue(args.values[String(field.field_key)], String(field.field_key), args.presentation)}`).join('\n')}` : ''
  const reason = args.reasons?.filter(Boolean).join(' ') || 'Os dados informados precisam ser analisados individualmente.'
  const base = String(args.template || '👋 Olá! Gostaria de solicitar uma análise manual do meu cadastro de motor.').trim()
  return `${base}\n\n${section('DADOS DO VEÍCULO', vehicle)}${section('MOTOR QUE DESEJO INSTALAR', donor)}${section('INFORMAÇÕES ADICIONAIS', other)}\n\n⚠️ *RESULTADO DA ANÁLISE*\n${reason}\n\nGostaria de verificar com um consultor se existe alguma alternativa para regularizar meu veículo.\n\n📲 Consulta realizada pela plataforma Doc Motor.\n🌐 docmotor.online`.replace(/\n{3,}/g, '\n\n')
}
