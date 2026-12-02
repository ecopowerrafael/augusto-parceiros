import { commercialCopy } from './commercial/commercial-copy'
import { lazy, Suspense, type ReactNode } from 'react'

const MotorForm = lazy(() => import('./motor/MotorForm').then((module) => ({ default: module.MotorForm })))
const SuspensionForm = lazy(() => import('./suspension/SuspensionForm').then((module) => ({ default: module.SuspensionForm })))
const ModificationsForm = lazy(() => import('./modifications/ModificationsForm').then((module) => ({ default: module.ModificationsForm })))
const {
  CommercialHomePage,
  CommercialServicePage,
  CommercialServicesPage,
  LegacyCommercialRedirect,
} = {
  // These named exports are loaded by route-level wrappers below; keeping the
  // import boundary in one place prevents the public entry module from pulling
  // authenticated modules into the initial chunk.
  CommercialHomePage: lazy(() => import('./commercial/CommercialPages').then((module) => ({ default: module.CommercialHomePage }))),
  CommercialServicePage: lazy(() => import('./commercial/CommercialPages').then((module) => ({ default: module.CommercialServicePage }))),
  CommercialServicesPage: lazy(() => import('./commercial/CommercialPages').then((module) => ({ default: module.CommercialServicesPage }))),
  LegacyCommercialRedirect: lazy(() => import('./commercial/CommercialPages').then((module) => ({ default: module.LegacyCommercialRedirect }))),
}
const ClientRegistrationPage = lazy(() => import('./auth/AuthPages').then((module) => ({ default: module.ClientRegistrationPage })))
const DashboardPage = lazy(() => import('./auth/AuthPages').then((module) => ({ default: module.DashboardPage })))
const LoginPage = lazy(() => import('./auth/AuthPages').then((module) => ({ default: module.LoginPage })))
const PartnerAreaPage = lazy(() => import('./auth/AuthPages').then((module) => ({ default: module.PartnerAreaPage })))
const PartnerRegistrationPage = lazy(() => import('./auth/AuthPages').then((module) => ({ default: module.PartnerRegistrationPage })))
const PartnerStatusPage = lazy(() => import('./auth/AuthPages').then((module) => ({ default: module.PartnerStatusPage })))
const PasswordRecoveryPage = lazy(() => import('./auth/AuthPages').then((module) => ({ default: module.PasswordRecoveryPage })))
const ResetPasswordPage = lazy(() => import('./auth/AuthPages').then((module) => ({ default: module.ResetPasswordPage })))
const StatusPage = lazy(() => import('./auth/AuthPages').then((module) => ({ default: module.StatusPage })))
const BudgetRecoveryPage = lazy(() => import('./budgets/BudgetRecoveryPage').then((module) => ({ default: module.BudgetRecoveryPage })))
const BudgetClaimPage = lazy(() => import('./orders/OrderPages').then((module) => ({ default: module.BudgetClaimPage })))
const BudgetDetailPage = lazy(() => import('./orders/OrderPages').then((module) => ({ default: module.BudgetDetailPage })))
const ContractReviewPage = lazy(() => import('./orders/OrderPages').then((module) => ({ default: module.ContractReviewPage })))
const OrderTrackingPage = lazy(() => import('./orders/OrderPages').then((module) => ({ default: module.OrderTrackingPage })))
const PaymentPage = lazy(() => import('./orders/OrderPages').then((module) => ({ default: module.PaymentPage })))
const LegalPage = lazy(() => import('./legal/LegalPages').then((module) => ({ default: module.LegalPage })))
const PartnerGrowthPage = lazy(() => import('./commercial/PartnerGrowthPages').then((module) => ({ default: module.PartnerGrowthPage })))

function RouteLoading() { return <main className="route-loading" aria-live="polite">Carregando…</main> }
function RouteBoundary({ children }: { children: ReactNode }) { return <Suspense fallback={<RouteLoading />}>{children}</Suspense> }

function PublicBudgetPage({ serviceCode, title }: { serviceCode: string; title: string }) {
  const form = serviceCode === 'ENGINE_REGISTRATION' ? <MotorForm apiBase="/api/public/motor" title={title} presentationMode="budget" /> : serviceCode === 'LOWERED_SUSPENSION' ? <SuspensionForm apiBase="/api/public/suspension" title={title} presentationMode="budget" /> : <ModificationsForm apiBase="/api/public/modifications" title={title} presentationMode="budget" />
  return <RouteBoundary><div className="commercial-budget-page"><header className="commercial-budget-header"><a href="/" aria-label="Doc Motor, início"><img src="/assets/brand/doc-motor-logo-retangular.png" alt="Doc Motor" /></a><a className="text-link" href="/servicos">← Ver serviços</a></header><main className="commercial-budget-main"><div className="commercial-budget-intro"><span>ORÇAMENTO DE SERVIÇO</span><h1>{title}</h1><p>{commercialCopy.subtitle}</p></div>{form}</main></div></RouteBoundary>
}

function App() {
  const path = window.location.pathname
  if (path === '/login') return <RouteBoundary><LoginPage /></RouteBoundary>
  if (path === '/cadastro-cliente') return <RouteBoundary><ClientRegistrationPage /></RouteBoundary>
  if (path === '/cadastro-parceiro') return <RouteBoundary><PartnerRegistrationPage /></RouteBoundary>
  if (path === '/aguardando-aprovacao') return <RouteBoundary><PartnerStatusPage /></RouteBoundary>
  if (path === '/acesso-nao-autorizado') return <RouteBoundary><StatusPage title="Acesso não autorizado." text="Seu perfil não possui permissão para esta área." href="/" /></RouteBoundary>
  if (path === '/admin' || path.startsWith('/admin/')) return <RouteBoundary><DashboardPage role="ADMINISTRATOR" /></RouteBoundary>
  if (path === '/parceiro' || path.startsWith('/parceiro/')) return <RouteBoundary><DashboardPage role="PARTNER" /></RouteBoundary>
  if (path === '/area-do-parceiro') return <RouteBoundary><PartnerAreaPage /></RouteBoundary>
  if (path === '/termos-de-uso') return <RouteBoundary><LegalPage kind="terms" /></RouteBoundary>
  if (path === '/politica-de-privacidade') return <RouteBoundary><LegalPage kind="privacy" /></RouteBoundary>
  if (path === '/cliente/orcamento/vincular') return <RouteBoundary><BudgetClaimPage /></RouteBoundary>
  if (path.startsWith('/cliente/orcamento/revisar/')) return <RouteBoundary><ContractReviewPage budgetId={path.split('/').pop() || ''} /></RouteBoundary>
  if (path.startsWith('/cliente/orcamento/')) return <RouteBoundary><BudgetDetailPage budgetId={path.split('/').pop() || ''} /></RouteBoundary>
  if (path.startsWith('/cliente/pedido/') && path.endsWith('/pagamento')) return <RouteBoundary><PaymentPage orderId={path.split('/')[3] || ''} /></RouteBoundary>
  if (path.startsWith('/cliente/pedido/')) return <RouteBoundary><OrderTrackingPage orderId={path.split('/')[3] || ''} /></RouteBoundary>
  if (path === '/cliente' || path.startsWith('/cliente/')) return <RouteBoundary><DashboardPage role="CLIENT" /></RouteBoundary>
  if (path === '/recuperar-senha') return <RouteBoundary><PasswordRecoveryPage /></RouteBoundary>
  if (path === '/redefinir-senha') return <RouteBoundary><ResetPasswordPage /></RouteBoundary>
  if (path === '/servicos') return <RouteBoundary><CommercialServicesPage /></RouteBoundary>
  if (path === '/parceiros') return <RouteBoundary><PartnerGrowthPage variant="general" /></RouteBoundary>
  if (path === '/parceiros/desmanches') return <RouteBoundary><PartnerGrowthPage variant="desmanches" /></RouteBoundary>
  if (path === '/parceiros/oficinas') return <RouteBoundary><PartnerGrowthPage variant="oficinas" /></RouteBoundary>
  if (path === '/parceiros/comercios') return <RouteBoundary><PartnerGrowthPage variant="comercios" /></RouteBoundary>
  if (path === '/parceiros/empreendedores') return <RouteBoundary><PartnerGrowthPage variant="empreendedores" /></RouteBoundary>
  if (path === '/cadastro-de-motor') return <RouteBoundary><CommercialServicePage serviceCode="ENGINE_REGISTRATION" title="Regularize seu motor junto ao Detran." description="Consulte as taxas e serviços para regularizar seu veículo." /></RouteBoundary>
  if (path === '/cadastro-de-motor-sem-nota-fiscal') return <RouteBoundary><LegacyCommercialRedirect to="/cadastro-de-motor" /></RouteBoundary>
  if (path === '/suspensao-rebaixada') return <RouteBoundary><CommercialServicePage serviceCode="LOWERED_SUSPENSION" title="Legalize a suspensão do seu veículo." description="Consulte as taxas e serviços para regularizar seu veículo." /></RouteBoundary>
  if (path === '/suspensao-elevada') return <RouteBoundary><CommercialServicePage serviceCode="LOWERED_SUSPENSION" title="Regularização de suspensão elevada" description="Avaliação orientativa para suspensão elevada ou kit lift, com encaminhamento especializado quando necessário." /></RouteBoundary>
  if (path === '/modificacoes-veiculares') return <RouteBoundary><CommercialServicePage serviceCode="OTHER_MODIFICATIONS" title="Regularize as modificações do seu veículo junto ao Detran." description="Consulte as taxas e serviços para regularizar seu veículo." /></RouteBoundary>
  if (path === '/rodas-e-pneus') return <RouteBoundary><CommercialServicePage serviceCode="OTHER_MODIFICATIONS" title="Regularização de rodas e pneus" description="Orientação especializada para alterações em rodas e pneus, vinculada ao catálogo de modificações veiculares." /></RouteBoundary>
  if (path === '/orcamento/cadastro-de-motor') return <PublicBudgetPage serviceCode="ENGINE_REGISTRATION" title="Regularize seu motor junto ao Detran." />
  if (path === '/orcamento/suspensao') return <PublicBudgetPage serviceCode="LOWERED_SUSPENSION" title="Legalize a suspensão do seu veículo." />
  if (path === '/orcamento/outras-modificacoes') return <PublicBudgetPage serviceCode="OTHER_MODIFICATIONS" title="Regularize as modificações do seu veículo junto ao Detran." />
  if (path.startsWith('/orcamento/recuperar/')) return <BudgetRecoveryPage token={decodeURIComponent(path.split('/').pop() || '')} />
  return <RouteBoundary><CommercialHomePage /></RouteBoundary>
}

export default App
