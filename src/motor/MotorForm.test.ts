import { describe, expect, it } from 'vitest'
import { fieldIsVisible } from './MotorForm'

const field = (operator: string, value: string) => ({ field_key: 'technical', label: 'Técnico', field_type: 'TEXT', visibility_condition: { field: 'vehicle_target.category', operator, value } })

describe('MotorForm — visibilidade operacional', () => {
  it('exibe campos NOT_EQUALS para automóvel e oculta para motocicleta', () => {
    expect(fieldIsVisible(field('NOT_EQUALS', 'MOTORCYCLE'), { 'vehicle_target.category': 'AUTOMOBILE' })).toBe(true)
    expect(fieldIsVisible(field('NOT_EQUALS', 'MOTORCYCLE'), { 'vehicle_target.category': 'MOTORCYCLE' })).toBe(false)
  })

  it('mantém os campos técnicos visíveis nos modos placa e manual', () => {
    const technical = { field_key: 'donor', label: 'Doador', field_type: 'TEXT', visibility_condition: { all: [{ field: 'vehicle_target.category', operator: 'NOT_EQUALS', value: 'MOTORCYCLE' }, { any: [{ field: 'engine.identification_mode', operator: 'EQUALS', value: 'PLATE' }, { field: 'engine.identification_mode', operator: 'EQUALS', value: 'MANUAL' }] }] } }
    expect(fieldIsVisible(technical, { 'vehicle_target.category': 'AUTOMOBILE', 'engine.identification_mode': 'PLATE' })).toBe(true)
    expect(fieldIsVisible(technical, { 'vehicle_target.category': 'AUTOMOBILE', 'engine.identification_mode': 'MANUAL' })).toBe(true)
    expect(fieldIsVisible(technical, { 'vehicle_target.category': 'AUTOMOBILE', 'engine.identification_mode': 'UNKNOWN' })).toBe(false)
  })
})
