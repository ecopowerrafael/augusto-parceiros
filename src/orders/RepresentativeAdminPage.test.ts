import { describe, expect, it } from 'vitest'
import { missingRepresentativeFields } from './RepresentativeAdminPage'

describe('cadastro administrativo do procurador', () => {
  it('não exige complemento, e-mail ou telefone', () => {
    const missing = missingRepresentativeFields({ fullName: 'Procurador', nationality: 'Brasileiro', maritalStatus: 'Casado', profession: 'Despachante', cpf: '123', rg: '456', issuingAuthority: 'SSP', issuingUf: 'SP', cep: '01000-000', street: 'Rua A', addressNumber: '10', neighborhood: 'Centro', municipality: 'São Paulo', addressUf: 'SP' })
    expect(missing).not.toContain('Complemento')
    expect(missing).not.toContain('E-mail')
    expect(missing).not.toContain('Telefone')
  })
})
