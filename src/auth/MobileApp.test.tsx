// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { Home } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { bottomNavigation, DashboardEmptyState, DashboardMetricCard, DashboardShortcutCard, MobileBottomNavigation, MobileNavigationDrawer, ResponsiveFilterToggle, roleNavigation } from './MobileApp'

describe('fundação mobile dos painéis', () => {
  it('renderiza atalhos reais e ativa o histórico de pagamentos', () => {
    render(<><DashboardShortcutCard href="/cliente/orcamentos" label="Meus orçamentos" icon={Home} /><DashboardShortcutCard disabled label="Pagamentos" icon={Home} /></>)
    expect(screen.getByRole('link', { name: 'Meus orçamentos' }).getAttribute('href')).toBe('/cliente/orcamentos')
    expect(screen.getByRole('link', { name: 'Pagamentos' }).getAttribute('href')).toBe('/cliente/pagamentos')
    expect(screen.getByText('Pagamentos').textContent).not.toContain('Em breve')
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
    expect(document.querySelector('form')?.className).toBe('premium-filter-bar')
    expect(screen.getByRole('combobox', { name: 'Status' })).toBeTruthy()
  })

  it('mantém destinos explícitos e menus completos por perfil', () => {
    expect(bottomNavigation('ADMINISTRATOR').map((item) => item.href || item.action)).toEqual(['/admin', '/admin/servicos-solicitados', '/admin/documentos-operacionais', 'open-drawer'])
    expect(bottomNavigation('PARTNER').map((item) => item.href || item.action)).toEqual(['/parceiro', '/parceiro/orcamentos', '/parceiro/carteira', 'open-drawer'])
    expect(roleNavigation('ADMINISTRATOR').map((item) => item.label)).toEqual(expect.arrayContaining(['Comissões', 'Integrações e APIs', 'Configurações gerais', 'Catálogo de modificações', 'Documentos legais', 'Emissor de CRLV', 'Consultas']))
    const partnerLabels = roleNavigation('PARTNER').map((item) => item.label)
    expect(partnerLabels).toContain('Colaboradores')
    expect(partnerLabels.slice(0, 4)).toEqual(['Início', 'Cadastro de motor', 'Regularizar suspensão', 'Outras modificações'])
  })
})
