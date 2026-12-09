import { describe, expect, it } from 'vitest'
import { PDF_FORM_COORDINATE_SYSTEM, normalizePdfFormConfig, normalizePdfFieldGeometry, movePdfField } from './pdf-form-layout.js'

describe('contrato geométrico de formulários PDF', () => {
  it('normaliza a configuração para coordenadas em percentual a partir do canto superior esquerdo', () => {
    const config = normalizePdfFormConfig({ format: 'PDF_FORM', fields: [{ key: 'a', x: 0.2, y: 0.3, width: 0.2, height: 0.02 }] })
    expect(config.coordinateSystem).toBe(PDF_FORM_COORDINATE_SYSTEM)
    expect(config.fields[0]).toMatchObject({ x: 0.2, y: 0.3, width: 0.2, height: 0.02 })
  })

  it('move o campo e o baseline no mesmo sistema, preservando o alinhamento da prévia e do PDF', () => {
    const field = normalizePdfFieldGeometry({ x: 0.2, y: 0.3, width: 0.2, height: 0.02, baseline: 0.31 })
    const moved = movePdfField(field, 0.01, 0.02)
    expect(moved.x).toBeCloseTo(0.21, 10)
    expect(moved.y).toBeCloseTo(0.32, 10)
    expect(moved.baseline).toBeCloseTo(0.33, 10)
  })
})
