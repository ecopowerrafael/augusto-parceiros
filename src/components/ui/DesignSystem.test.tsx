// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EmptyState, MetricCard, PageHeader, Pagination, ProgressStepper, StatusBadge } from './DesignSystem'
import { BriefcaseBusiness } from 'lucide-react'

describe('primitives da fundação premium', () => {
  it('apresenta status em português e mantém semântica acessível', () => {
    render(<StatusBadge tone="success">Pagamento confirmado</StatusBadge>)
    expect(screen.getByLabelText('Concluído: Pagamento confirmado')).toBeTruthy()
  })

  it('navega pela paginação respeitando os limites', () => {
    const onChange = vi.fn()
    render(<Pagination page={2} totalPages={3} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Próxima' }))
    expect(onChange).toHaveBeenCalledWith(3)
    expect(screen.getByRole('button', { name: 'Anterior' }).hasAttribute('disabled')).toBe(false)
  })

  it('expõe estado vazio e etapas do processo em português', () => {
    render(<><EmptyState title="Nenhum pedido encontrado" description="Quando houver uma contratação, ela aparecerá aqui." /><ProgressStepper current={1} steps={['Orçamento', 'Pagamento', 'Documentos']} /></>)
    expect(screen.getByText('Nenhum pedido encontrado')).toBeTruthy()
    expect(screen.getByRole('list', { name: 'Etapas do processo' })).toBeTruthy()
    expect(screen.getByText('Documentos')).toBeTruthy()
  })

  it('mantém hierarquia de página e indicadores financeiros', () => {
    render(<><PageHeader eyebrow="REDE COMERCIAL" title="Visão geral" description="Resumo da sua rede." /><MetricCard icon={BriefcaseBusiness} label="Parceiros ativos" value="18" context="Com vínculo ativo" /></>)
    expect(screen.getByRole('heading', { name: 'Visão geral' })).toBeTruthy()
    expect(screen.getByText('Parceiros ativos')).toBeTruthy()
    expect(screen.getByText('Com vínculo ativo')).toBeTruthy()
  })
})
