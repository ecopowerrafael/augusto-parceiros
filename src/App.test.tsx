/* @vitest-environment jsdom */

import { lazy } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App, { RouteErrorBoundary } from './App'

const page = (label: string) => function MockPage() { return <div>{label}</div> }

vi.mock('./motor/MotorForm', () => ({ MotorForm: page('Motor') }))
vi.mock('./suspension/SuspensionForm', () => ({ SuspensionForm: page('Suspensão') }))
vi.mock('./modifications/ModificationsForm', () => ({ ModificationsForm: page('Modificações') }))
vi.mock('./commercial/CommercialPages', () => ({
  CommercialHomePage: page('Home'),
  CommercialServicePage: page('Serviço'),
  CommercialServicesPage: page('Serviços'),
  LegacyCommercialRedirect: page('Redirecionamento'),
}))
vi.mock('./commercial/PartnerGrowthPages', () => ({ PartnerGrowthPage: page('Parceiros') }))
vi.mock('./auth/AuthPages', () => ({
  ClientRegistrationPage: page('Cadastro cliente'),
  DashboardPage: ({ role }: { role: string }) => <div>{`Dashboard ${role}`}</div>,
  LoginPage: page('Login'),
  PartnerAreaPage: page('Área do parceiro'),
  PartnerRegistrationPage: page('Cadastro parceiro'),
  PartnerStatusPage: page('Aguardando aprovação'),
  PasswordRecoveryPage: page('Recuperação de senha'),
  ResetPasswordPage: page('Redefinição de senha'),
  StatusPage: page('Status'),
}))
vi.mock('./budgets/BudgetRecoveryPage', () => ({ BudgetRecoveryPage: page('Recuperação de orçamento') }))
vi.mock('./orders/OrderPages', () => ({
  BudgetClaimPage: page('Vincular orçamento'),
  BudgetDetailPage: page('Detalhe do orçamento'),
  ContractReviewPage: page('Revisão do contrato'),
  OrderTrackingPage: page('Acompanhamento do pedido'),
  PaymentPage: page('Pagamento'),
}))
vi.mock('./legal/LegalPages', () => ({ LegalPage: page('Legal') }))

const originalPath = window.location.pathname

afterEach(() => {
  cleanup()
  window.history.pushState({}, '', originalPath)
  vi.restoreAllMocks()
})

describe('roteamento real do App', () => {
  const routes = [
    ['/', 'Home'],
    ['/servicos', 'Serviços'],
    ['/orcamento/cadastro-de-motor', 'Motor'],
    ['/orcamento/suspensao', 'Suspensão'],
    ['/orcamento/outras-modificacoes', 'Modificações'],
    ['/parceiros', 'Parceiros'],
    ['/login', 'Login'],
    ['/cliente', 'Dashboard CLIENT'],
    ['/parceiro', 'Dashboard PARTNER'],
    ['/admin', 'Dashboard ADMINISTRATOR'],
    ['/admin/midias-divulgacao', 'Dashboard ADMINISTRATOR'],
    ['/admin/notificacoes', 'Dashboard ADMINISTRATOR'],
    ['/parceiro/midias-divulgacao', 'Dashboard PARTNER'],
    ['/representante/divulgacao', 'Dashboard REPRESENTATIVE'],
    ['/orcamento/recuperar/token-de-teste', 'Recuperação de orçamento'],
    ['/cliente/orcamento/vincular', 'Vincular orçamento'],
    ['/cliente/orcamento/revisar/budget-1', 'Revisão do contrato'],
    ['/cliente/orcamento/budget-1', 'Detalhe do orçamento'],
    ['/cliente/pedido/order-1/pagamento', 'Pagamento'],
    ['/parceiro/pedido/order-1/pagamento', 'Pagamento'],
    ['/parceiro/servico/order-1', 'Dashboard PARTNER'],
    ['/cliente/pedido/order-1', 'Acompanhamento do pedido'],
  ] as const

  it.each(routes)('renderiza %s sem quebrar o acesso direto', async (path, label) => {
    window.history.pushState({}, '', path)
    render(<App />)
    expect(await screen.findByText(label)).toBeTruthy()
  })
})

describe('falha de carregamento de chunk', () => {
  it('apresenta recuperação manual sem recarregar automaticamente', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const BrokenPage = lazy(() => Promise.reject(new Error('chunk indisponível')))

    render(<RouteErrorBoundary><BrokenPage /></RouteErrorBoundary>)

    expect((await screen.findByRole('alert')).textContent).toContain('Não foi possível carregar esta página.')
    expect(screen.getByRole('button', { name: 'Atualizar página' })).toBeTruthy()
    expect(consoleError).toHaveBeenCalled()
  })
})
