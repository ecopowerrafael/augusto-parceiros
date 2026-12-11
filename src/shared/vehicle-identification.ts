export type VehicleIdentificationInput = {
  category?: unknown
  model?: unknown
  plate?: unknown
  inputSnapshot?: unknown
  values?: unknown
  result?: unknown
}

export type VehicleIdentification = {
  category?: string
  model?: string
  plate?: string
  label: string
}

const categoryLabels: Record<string, string> = {
  AUTOMOBILE: 'Automóvel',
  CAR: 'Automóvel',
  CARRO: 'Automóvel',
  MOTORCYCLE: 'Motocicleta',
  MOTORBIKE: 'Motocicleta',
  MOTO: 'Motocicleta',
  MOPED: 'Ciclomotor',
  CICLOMOTOR: 'Ciclomotor',
  TRICYCLE: 'Triciclo',
  TRUCK: 'Caminhão',
  CAMINHAO: 'Caminhão',
  PICKUP: 'Caminhonete',
  CAMINHONETE: 'Caminhonete',
  UTILITY: 'Utilitário',
  UTILITARIO: 'Utilitário',
  VAN: 'Van',
  BUS: 'Ônibus',
  ONIBUS: 'Ônibus',
}

const clean = (value: unknown) => typeof value === 'string' ? value.trim() : value === null || value === undefined ? '' : String(value).trim()

const objectValue = (value: unknown) => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}

function readSnapshot(snapshot: unknown) {
  const parsed = typeof snapshot === 'string' ? (() => { try { return JSON.parse(snapshot) } catch { return {} } })() : snapshot
  const root = objectValue(parsed)
  const target = objectValue(root.vehicle_target || root.vehicle || root.veiculo)
  return {
    category: root['vehicle_target.category'] ?? root['vehicle.category'] ?? target.category ?? target.categoria,
    model: root['vehicle_target.make_model'] ?? root['vehicle_target.model'] ?? root['vehicle.make_model'] ?? target.make_model ?? target.marca_modelo ?? target.model ?? [target.marca, target.modelo].filter(Boolean).join(' / '),
    plate: root['vehicle_target.plate'] ?? root['vehicle.plate'] ?? target.plate ?? target.placa,
  }
}

function readValues(values: unknown) {
  const root = objectValue(values)
  return {
    category: root['vehicle_target.category'] ?? root['vehicle.category'] ?? root.category,
    model: root['vehicle_target.make_model'] ?? root['vehicle_target.model'] ?? root['vehicle.make_model'] ?? root.marca_modelo ?? root.model,
    plate: root['vehicle_target.plate'] ?? root['vehicle.plate'] ?? root.plate,
  }
}

export function friendlyVehicleCategory(value: unknown) {
  const raw = clean(value)
  if (!raw) return ''
  const normalized = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s-]+/g, '_').toUpperCase()
  return categoryLabels[normalized] || raw.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export function formatVehicleIdentification(input: VehicleIdentificationInput): VehicleIdentification {
  const snapshot = readSnapshot(input.inputSnapshot)
  const values = readValues(input.values)
  const result = readValues(objectValue(input.result).values)
  const category = friendlyVehicleCategory(input.category ?? values.category ?? result.category ?? snapshot.category)
  const model = clean(input.model ?? values.model ?? result.model ?? snapshot.model)
  const plate = clean(input.plate ?? values.plate ?? result.plate ?? snapshot.plate)
  const label = [category, model, plate].filter(Boolean).join(' · ') || 'Não informado'
  return { category: category || undefined, model: model || undefined, plate: plate || undefined, label }
}

export function vehicleIdentificationLabel(input: VehicleIdentificationInput) {
  return formatVehicleIdentification(input).label
}
