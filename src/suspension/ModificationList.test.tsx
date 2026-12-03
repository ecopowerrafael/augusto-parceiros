// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { filterModificationCatalog, ModificationList } from './ModificationList'

const catalog = [
  { code: 'COLOR_CHANGE', name: 'Mudança de cor', category: 'Estética', status: 'ACTIVE', vehicle_category_codes: ['AUTOMOBILE'], ufs: ['SP'] },
  { code: 'GNV_INSTALLATION', name: 'Instalação de GNV', category: 'Combustível e GNV', status: 'ACTIVE', vehicle_category_codes: ['AUTOMOBILE'], ufs: ['SP'] },
  { code: 'INACTIVE', name: 'Inativa', status: 'INACTIVE' },
]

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
    expect(screen.getAllByRole('option', { name: 'Mudança de cor / Envelopamento' })).toHaveLength(2)
    expect(screen.queryByText('Envelopamento', { selector: 'option', exact: true })).toBeNull()
  })
})
