import { describe, expect, it } from 'vitest'
import { formatVehicleIdentification, vehicleIdentificationLabel } from './vehicle-identification'

describe('vehicle identification', () => {
  it('uses a friendly category when the budget has no plate or model', () => {
    expect(vehicleIdentificationLabel({ inputSnapshot: { 'vehicle_target.category': 'AUTOMOBILE' } })).toBe('Automóvel')
  })

  it('combines category, model and plate without requiring any single field', () => {
    expect(vehicleIdentificationLabel({ category: 'MOTORCYCLE', model: 'Honda CG 160', plate: 'ABC1D23' })).toBe('Motocicleta · Honda CG 160 · ABC1D23')
  })

  it('reads nested legacy snapshots and preserves a missing vehicle as not informed', () => {
    expect(formatVehicleIdentification({ inputSnapshot: { veiculo: { categoria: 'TRUCK', marca: 'Volvo', modelo: 'FH' } } })).toMatchObject({ category: 'Caminhão', model: 'Volvo / FH', label: 'Caminhão · Volvo / FH' })
    expect(vehicleIdentificationLabel({})).toBe('Não informado')
  })
})
