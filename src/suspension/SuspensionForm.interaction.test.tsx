// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SuspensionForm } from './SuspensionForm'

const options = {
  'vehicle_target.category': [{ value: 'AUTOMOBILE', label: 'Automóvel' }],
  'vehicle_target.state': [{ value: 'SP', label: 'São Paulo' }],
  'suspension.change_type': [{ value: 'LOWERING', label: 'Rebaixamento' }],
  'suspension.type': [{ value: 'FIXED', label: 'Fixa' }],
  'suspension.already_done': [{ value: 'YES', label: 'Sim' }],
  'suspension.prior_authorization': [{ value: 'NO', label: 'Não' }],
  'suspension.compliance': [{ value: 'YES', label: 'Sim' }],
  'suspension.parts_invoice': [{ value: 'YES', label: 'Sim' }],
  'suspension.installation_invoice': [{ value: 'YES', label: 'Sim' }],
  'wheels.include': [{ value: 'NO', label: 'Não' }],
  'modifications.include': [{ value: 'YES', label: 'Sim' }, { value: 'NO', label: 'Não' }],
}

describe('SuspensionForm — modificações adicionais', () => {
  afterEach(() => cleanup())
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.stubGlobal('fetch', vi.fn(async (path: string) => path.endsWith('/definition')
      ? { ok: true, json: async () => ({ service: { name: 'Regularização de suspensão' }, fields: [], options, modificationCatalog: [{ code: 'COLOR_CHANGE', name: 'Mudança de cor', status: 'ACTIVE' }] }) }
      : { ok: true, json: async () => ({ result: { viability: 'MANUAL_REVIEW', commercial_available: false, values: {}, items: [], display_items: [], total_cents: null } }) }))
  })

  it('renderiza descrição obrigatória e conformidade por item', async () => {
    render(<SuspensionForm apiBase="/api/admin/suspension" />)
    await screen.findByText('6. Outras modificações')
    fireEvent.change(screen.getByLabelText(/Deseja regularizar outras modificações no veículo/), { target: { value: 'YES' } })
    fireEvent.click(screen.getByRole('button', { name: /Adicionar outra modificação/ }))
    expect(screen.getByPlaceholderText('Descreva como a modificação foi realizada ou o que deseja regularizar.')).toBeTruthy()
    expect(screen.getByLabelText('Conformidade da modificação 1')).toBeTruthy()
    expect(screen.getByText('Descreva a modificação *')).toBeTruthy()
  })

  it('renderiza os campos obrigatórios publicados da suspensão', async () => {
    render(<SuspensionForm apiBase="/api/public/suspension" />)
    await screen.findByText('6. Outras modificações')
    expect(screen.getByLabelText(/A modificação já foi realizada/)).toBeTruthy()
    expect(screen.getByLabelText(/Já possui autorização prévia do Detran/)).toBeTruthy()
  })
})
