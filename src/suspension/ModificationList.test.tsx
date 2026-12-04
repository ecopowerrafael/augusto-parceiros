// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { filterModificationCatalog, ModificationList } from './ModificationList'

const catalog = [
  { code: 'COLOR_CHANGE', name: 'Mudança de cor', category: 'Estética', status: 'ACTIVE', vehicle_category_codes: ['AUTOMOBILE'], ufs: ['SP'] },
  { code: 'GNV_INSTALLATION', name: 'Instalação de GNV', category: 'Combustível e GNV', status: 'ACTIVE', vehicle_category_codes: ['AUTOMOBILE'], ufs: ['SP'] },
  { code: 'INACTIVE', name: 'Inativa', status: 'INACTIVE' },
]

afterEach(cleanup)

describe('ModificationList', () => {
  it('não elimina o catálogo quando categoria e UF ainda estão vazias', () => {
    expect(filterModificationCatalog(catalog, '', '')).toHaveLength(2)
    expect(filterModificationCatalog(catalog, 'AUTOMOBILE', 'SP')).toHaveLength(2)
  })

  it('renderiza agrupamento, cartão e ação azul de adição', () => {
    render(<ModificationList catalog={[...catalog, { code: 'OTHER_MODIFICATION', name: 'Outra modificação', category: 'Outros', status: 'ACTIVE' }]} selected={[{ id: '1', code: 'OTHER_MODIFICATION', description: '', compliance: '' }]} category="AUTOMOBILE" state="SP" onChange={() => undefined} />)
    expect(screen.getByText('Modificação 1')).toBeTruthy()
    expect(screen.getByText('Adicionar outra modificação')).toBeTruthy()
    expect(screen.getByLabelText('Conformidade da modificação 1')).toBeTruthy()
  })

  it('apresenta cor e envelopamento como uma única opção comercial', () => {
    render(<ModificationList catalog={[...catalog, { code: 'WRAPPING', name: 'Envelopamento', category: 'Estética', status: 'ACTIVE' }]} selected={[{ id: '1', code: '', description: '', compliance: '' }]} category="AUTOMOBILE" state="SP" onChange={() => undefined} />)
    expect(screen.getAllByRole('option', { name: 'Mudança de cor / Envelopamento' })).toHaveLength(1)
    expect(screen.queryByText('Envelopamento', { selector: 'option', exact: true })).toBeNull()
  })

  it('preserva os detalhes ao alternar entre pintura e envelopamento', () => {
    let updated = null as import('./ModificationList').ModificationEntry[] | null
    render(<ModificationList
      catalog={[...catalog, { code: 'WRAPPING', name: 'Envelopamento', category: 'Estética', status: 'ACTIVE', vehicle_category_codes: ['AUTOMOBILE'], ufs: ['SP'] }]}
      selected={[{ id: '1', code: 'COLOR_CHANGE', description: 'Pintura — Amarelo', compliance: 'YES', details: { change_type: 'PAINTING', current_color: 'branco', new_color: 'amarelo', coverage: 'YES' } }]}
      category="AUTOMOBILE"
      state="SP"
      onChange={(entries) => { updated = entries }}
      renderDetails={(entry, _index, onChange) => <select aria-label="Tipo de alteração" value={String(entry.details?.change_type || '')} onChange={(event) => onChange({ code: 'WRAPPING', details: { ...entry.details, change_type: event.target.value } })}><option value="PAINTING">Pintura</option><option value="WRAPPING">Envelopamento</option></select>}
    />)

    fireEvent.change(screen.getByLabelText('Tipo de alteração'), { target: { value: 'WRAPPING' } })
    expect(updated?.[0]).toMatchObject({ code: 'WRAPPING', description: 'Pintura — Amarelo', compliance: 'YES', details: { current_color: 'branco', new_color: 'amarelo', coverage: 'YES', change_type: 'WRAPPING' } })
  })

  it('não oferece envelopamento quando o catálogo compatível só possui pintura', () => {
    render(<ModificationList catalog={catalog} selected={[{ id: '1', code: 'COLOR_CHANGE', details: { change_type: 'PAINTING' } }]} category="AUTOMOBILE" state="SP" onChange={() => undefined} renderDetails={(entry, _index, onChange, availableCodes) => <select aria-label="Tipo de alteração" value={String(entry.details?.change_type || '')} onChange={(event) => onChange({ code: event.target.value === 'WRAPPING' ? 'WRAPPING' : 'COLOR_CHANGE', details: { ...entry.details, change_type: event.target.value } })}><option value="PAINTING">Pintura</option>{availableCodes.includes('WRAPPING') && <option value="WRAPPING">Envelopamento</option>}</select>} />)
    expect(screen.queryByRole('option', { name: 'Envelopamento' })).toBeNull()
  })

  it('respeita os escopos persistidos para as cinco categorias sem abrir o catálogo indiscriminadamente', () => {
    const scopedCatalog = [
      { code: 'COLOR_CHANGE', name: 'Mudança de cor', status: 'ACTIVE', vehicle_category_codes: ['AUTOMOBILE', 'PICKUP', 'MOTORCYCLE', 'TRUCK', 'BUS'] },
      { code: 'LOAD_DEVICE_CHANGE', name: 'Dispositivo de carga', status: 'ACTIVE', vehicle_category_codes: ['MOTORCYCLE', 'PICKUP', 'TRUCK'] },
      { code: 'BODY_CHANGE', name: 'Alteração de carroceria', status: 'ACTIVE', vehicle_category_codes: ['AUTOMOBILE', 'PICKUP', 'TRUCK', 'BUS'] },
    ]
    expect(filterModificationCatalog(scopedCatalog, 'MOTORCYCLE', 'SP').map((item) => item.code)).toEqual(['COLOR_CHANGE', 'LOAD_DEVICE_CHANGE'])
    expect(filterModificationCatalog(scopedCatalog, 'TRUCK', 'SP').map((item) => item.code)).toEqual(['COLOR_CHANGE', 'LOAD_DEVICE_CHANGE', 'BODY_CHANGE'])
    expect(filterModificationCatalog(scopedCatalog, 'BUS', 'SP').map((item) => item.code)).toEqual(['COLOR_CHANGE', 'BODY_CHANGE'])
  })
})
