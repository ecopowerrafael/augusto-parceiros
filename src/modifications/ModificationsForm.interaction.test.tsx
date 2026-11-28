// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ModificationsForm } from './ModificationsForm'

describe('ModificationsForm — fluxo independente', () => {
  afterEach(() => cleanup())
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.stubGlobal('fetch', vi.fn(async (path: string) => path.endsWith('/definition')
      ? { ok: true, json: async () => ({ service: { name: 'Outras modificações' }, fields: [], options: { 'vehicle_target.category': [{ value: 'AUTOMOBILE', label: 'Automóvel' }], 'vehicle_target.state': [{ value: 'SP', label: 'São Paulo' }] }, modificationCatalog: [{ code: 'COLOR_CHANGE', name: 'Mudança de cor', category: 'Estética', status: 'ACTIVE' }] }) }
      : { ok: true, json: async () => ({ result: { viability: 'MANUAL_REVIEW', commercial_available: false, values: {}, items: [], display_items: [], total_cents: null } }) }))
  })

  it('apresenta o primeiro cartão vazio sem selecionar conformidade automaticamente', async () => {
    render(<ModificationsForm apiBase="/api/admin/modifications" />)
    await screen.findByText('2. Modificações a regularizar')
    expect(screen.getByLabelText('Tipo de modificação 1')).toBeTruthy()
    expect((screen.getByLabelText('Conformidade da modificação 1') as HTMLSelectElement).value).toBe('')
    expect(screen.getByPlaceholderText('Descreva como a modificação foi realizada ou o que deseja regularizar.')).toBeTruthy()
  })
})
