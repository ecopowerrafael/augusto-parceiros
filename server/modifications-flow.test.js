import { describe, expect, it } from 'vitest'
import { evaluateModifications } from './modifications-flow.js'

const billing = [{ code: 'ADDITIONAL_MODIFICATION', billing_mode: 'CONDITIONAL', default_amount_cents: 30000, quantity_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, condition_expression: { field: 'modifications.additional', operator: 'COUNT_FILLED' }, include_in_total: 1 }]
const base = { 'vehicle_target.plate': 'ABC1D23', 'vehicle_target.category': 'AUTOMOBILE', 'vehicle_target.state': 'SP', 'modifications.additional': [{ code: 'COLOR_CHANGE', description: 'Pintura preta', compliance: 'YES', details: { change_type: 'PAINTING', current_color: 'BLACK', new_color: 'WHITE', predominant_change: 'YES', coverage: 'YES', already_done: 'NO', prior_authorization: 'YES' } }] }

describe('MODIFICATIONS_V1', () => {
  it('preserva cada modificação e cobra somente o que veio configurado', () => {
    const result = evaluateModifications({ answers: base, billingItems: billing, modificationCatalog: [{ code: 'COLOR_CHANGE', name: 'Mudança de cor', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 }] })
    expect(result.values['modifications.additional'][0]).toMatchObject({ code: 'COLOR_CHANGE', description: 'Pintura — Branco', compliance: 'YES' })
    expect(result.total_cents).toBe(30000)
  })

  it('encaminha item não homologado, resposta negativa ou desconhecida para análise manual', () => {
    for (const coverage of ['UNKNOWN']) {
      const result = evaluateModifications({ answers: { ...base, 'modifications.additional': [{ ...base['modifications.additional'][0], details: { ...base['modifications.additional'][0].details, coverage } }] }, billingItems: billing, modificationCatalog: [{ code: 'COLOR_CHANGE', name: 'Mudança de cor', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 }] })
      expect(result.viability).toBe('MANUAL_REVIEW')
      expect(result.total_cents).toBeNull()
      expect(result.reasons.join(' ')).toMatch(/superior a 50%|cor|análise/i)
    }
    const pending = evaluateModifications({ answers: base, billingItems: billing, modificationCatalog: [{ code: 'COLOR_CHANGE', name: 'Mudança de cor', status: 'ACTIVE', legal_status: 'A_CONFIRMAR', requires_manual_review: 0 }] })
    expect(pending.viability).toBe('MANUAL_REVIEW')
  })

  it('encaminha Outros estados para análise manual sem chamada externa', () => {
    const result = evaluateModifications({ answers: { ...base, 'vehicle_target.state': 'OTHER_STATE' }, billingItems: billing, modificationCatalog: [{ code: 'COLOR_CHANGE', name: 'Mudança de cor', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 }] })
    expect(result.viability).toBe('MANUAL_REVIEW')
  })

  it('não inventa cobrança quando o serviço ainda não tem configuração comercial', () => {
    const result = evaluateModifications({ answers: base, billingItems: [], modificationCatalog: [{ code: 'COLOR_CHANGE', name: 'Mudança de cor', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 }] })
    expect(result.viability).toBe('VIABLE')
    expect(result.commercial_available).toBe(false)
    expect(result.total_cents).toBeNull()
  })

  it('aceita rodas declaradas sem descrição e calcula a análise desconhecida no fluxo completo', () => {
    const wheelsBilling = [{ ...billing[0] }]
    const catalog = [{ code: 'WHEELS_TIRES', name: 'Rodas e pneus', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 }]
    const answers = { ...base, 'modifications.additional': [{ code: 'WHEELS_TIRES', compliance: 'YES', details: {} }] }
    const declared = evaluateModifications({ answers, billingItems: wheelsBilling, modificationCatalog: catalog })
    expect(declared.viability).toBe('VIABLE')
    expect(declared.commercial_available).toBe(true)
    expect(declared.total_cents).toBe(30000)

    const compatibleUnknown = evaluateModifications({ answers: { ...answers, 'modifications.additional': [{ code: 'WHEELS_TIRES', details: { compliance: 'UNKNOWN', original_tire_measure: '185/70 R14', intended_tire_measure: '205/70 R17', fender_check: 'YES', contact_check: 'NO_CONTACT' } }] }, billingItems: wheelsBilling, modificationCatalog: catalog })
    expect(compatibleUnknown.viability).toBe('MANUAL_REVIEW')
    expect(compatibleUnknown.reasons.join(' ')).toContain('16.95%')

    const incompatibleUnknown = evaluateModifications({ answers: { ...answers, 'modifications.additional': [{ code: 'WHEELS_TIRES', details: { compliance: 'UNKNOWN', original_tire_measure: '185/70 R14', intended_tire_measure: '185/70 R14', fender_check: 'NO', contact_check: 'NO_CONTACT' } }] }, billingItems: wheelsBilling, modificationCatalog: catalog })
    expect(incompatibleUnknown.viability).toBe('MANUAL_REVIEW')
    expect(incompatibleUnknown.reasons.join(' ')).toContain('para-lamas')
  })

  it('avalia as cinco modalidades do Grupo B no fluxo completo', () => {
    const catalog = [
      { code: 'GNV_INSTALLATION', name: 'Instalação de GNV', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 },
      { code: 'GNV_REMOVAL', name: 'Retirada de GNV', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 },
      { code: 'FUEL_CHANGE', name: 'Alteração de combustível', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 },
      { code: 'SECURITY_ARMOR_INSTALLATION', name: 'Instalação de blindagem', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 },
      { code: 'SECURITY_ARMOR_REMOVAL', name: 'Retirada de blindagem', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 },
    ]
    const cases = [
      { code: 'GNV_INSTALLATION', details: { service_invoice: 'YES', inmetro_registration: 'YES', components_invoice: 'YES' } },
      { code: 'GNV_REMOVAL', details: { service_invoice: 'YES' } },
      { code: 'FUEL_CHANGE', details: { current_fuel: 'GASOLINE', new_fuel: 'ETHANOL', engine_replaced: 'NO', service_invoice: 'YES', parts_invoice: 'YES' } },
      { code: 'SECURITY_ARMOR_INSTALLATION', details: { service_invoice: 'YES', materials_invoice: 'YES', structural_change: 'NO' } },
      { code: 'SECURITY_ARMOR_REMOVAL', details: { service_invoice: 'YES', structural_change: 'NO' } },
    ]
    for (const entry of cases) {
      const result = evaluateModifications({ answers: { ...base, 'modifications.additional': [entry] }, billingItems: billing, modificationCatalog: catalog })
      expect(result.viability, entry.code).toBe('VIABLE')
      expect(result.commercial_available, entry.code).toBe(true)
    }
  })

  it('mantém análise manual para respostas desconhecidas ou incompatíveis do Grupo B', () => {
    const catalog = [
      { code: 'GNV_INSTALLATION', name: 'Instalação de GNV', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 },
      { code: 'GNV_REMOVAL', name: 'Retirada de GNV', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 },
      { code: 'FUEL_CHANGE', name: 'Alteração de combustível', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 },
      { code: 'SECURITY_ARMOR_INSTALLATION', name: 'Instalação de blindagem', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 },
      { code: 'SECURITY_ARMOR_REMOVAL', name: 'Retirada de blindagem', status: 'ACTIVE', legal_status: 'CONFIRMED', requires_manual_review: 0 },
    ]
    const cases = [
      { code: 'GNV_INSTALLATION', details: { service_invoice: 'YES', inmetro_registration: 'UNKNOWN', components_invoice: 'YES' } },
      { code: 'GNV_REMOVAL', details: { service_invoice: 'NO' } },
      { code: 'FUEL_CHANGE', details: { current_fuel: 'GASOLINE', new_fuel: 'DIESEL', engine_replaced: 'NO', service_invoice: 'YES', parts_invoice: 'YES' } },
      { code: 'SECURITY_ARMOR_INSTALLATION', details: { service_invoice: 'YES', materials_invoice: 'YES', structural_change: 'UNKNOWN' } },
      { code: 'SECURITY_ARMOR_REMOVAL', details: { service_invoice: 'YES', structural_change: 'YES' } },
    ]
    for (const entry of cases) {
      const result = evaluateModifications({ answers: { ...base, 'modifications.additional': [entry] }, billingItems: billing, modificationCatalog: catalog })
      expect(result.viability, entry.code).toBe('MANUAL_REVIEW')
      expect(result.commercial_available, entry.code).toBe(false)
      expect(result.total_cents, entry.code).toBeNull()
      expect(result.reasons.length, entry.code).toBeGreaterThan(0)
    }
  })
})
