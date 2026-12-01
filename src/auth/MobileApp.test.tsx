// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { Home } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { DashboardEmptyState, DashboardMetricCard, DashboardShortcutCard, MobileBottomNavigation, MobileNavigationDrawer, ResponsiveFilterToggle } from './MobileApp'

describe('fundação mobile dos painéis', () => {
  it('renderiza atalhos reais e mantém itens indisponíveis sem link', () => {
    render(<><DashboardShortcutCard href="/cliente/orcamentos" label="Meus orçamentos" icon={Home} /><DashboardShortcutCard disabled label="Pagamentos" icon={Home} /></>)
    expect(screen.getByRole('link', { name: 'Meus orçamentos' }).getAttribute('href')).toBe('/cliente/orcamentos')
    expect(screen.getByText('Pagamentos').closest('.mobile-shortcut-card')?.className).toContain('is-disabled')
    expect(screen.getByText('Pagamentos').textContent).toContain('Pagamentos')
  })

  it('exibe navegação por perfil e estado vazio com ação opcional', () => {
    render(<><MobileBottomNavigation role="PARTNER" onMore={vi.fn()} /><DashboardMetricCard label="Saldo disponível" value="R$ 0,00" /><DashboardEmptyState title="Sem orçamentos" text="Comece uma regularização." href="/servicos" label="Iniciar regularização" /></>)
    expect(screen.getByRole('navigation', { name: 'Navegação inferior' })).toBeTruthy()
    expect(screen.getByText('Saldo disponível')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Iniciar regularização' }).getAttribute('href')).toBe('/servicos')
  })

  it('fecha o drawer ao clicar no backdrop ou pressionar Escape', () => {
    const onClose = vi.fn()
    render(<MobileNavigationDrawer role="CLIENT" open onClose={onClose} onLogout={vi.fn()} />)
    const layer = screen.getByRole('presentation')
    layer.click()
    expect(onClose).toHaveBeenCalledTimes(1)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('abre o painel de filtros na página de orçamentos sem alterar seus campos', () => {
    window.history.pushState({}, '', '/cliente/orcamentos')
    render(<><ResponsiveFilterToggle /><form className="premium-filter-bar"><input aria-label="Pesquisa" /><select aria-label="Status"><option>Todos</option></select></form></>)
    fireEvent.click(screen.getByRole('button', { name: /filtros/i }))
    expect(screen.getByRole('button', { name: /filtros/i }).getAttribute('aria-expanded')).toBe('true')
    expect(document.querySelector('form')?.className).toContain('is-filter-open')
    expect(screen.getByRole('combobox', { name: 'Status' })).toBeTruthy()
  })
})
