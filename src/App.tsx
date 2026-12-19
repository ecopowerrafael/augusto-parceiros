import { commercialCopy } from './commercial/commercial-copy'
import { Component, lazy, Suspense, type ErrorInfo, type ReactNode } from 'react'
import { useIsMobile } from './mobile/components/MobileScreen'
import { MobileQuoteScreen } from './mobile/screens/MobileQuoteScreen'
import { BrandLogo } from './components/BrandLogo'
import { useBrand } from './brand/BrandProvider'
import { guidanceRoutes, isDespachanteSeo, landingRoutes, seoInstallation } from './brand/seo'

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
const RepresentativeRegistrationPage = lazy(() => import('./auth/RepresentativePages').then((module) => ({ default: module.RepresentativeRegistrationPage })))
const RepresentativePublicLandingPage = lazy(() => import('./auth/RepresentativePages').then((module) => ({ default: module.RepresentativePublicLandingPage })))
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
const PublicPaymentPage = lazy(() => import('./orders/PublicPaymentPage').then((module) => ({ default: module.PublicPaymentPage })))
const LegalPage = lazy(() => import('./legal/LegalPages').then((module) => ({ default: module.LegalPage })))
const PartnerGrowthPage = lazy(() => import('./commercial/PartnerGrowthPages').then((module) => ({ default: module.PartnerGrowthPage })))
const OpportunityPage = lazy(() => import('./commercial/OpportunityPages').then((module) => ({ default: module.OpportunityPage })))
const PublicConsultationPage = lazy(() => import('./consultations/ConsultationPages').then((module) => ({ default: module.PublicConsultationPage })))
const CommercialGuidePage = lazy(() => import('./commercial/CommercialPages').then((module) => ({ default: module.CommercialGuidePage })))
const SeoLandingPage = lazy(() => import('./commercial/CommercialPages').then((module) => ({ default: module.SeoLandingPage })))
const GuidesIndexPage = lazy(() => import('./commercial/CommercialPages').then((module) => ({ default: module.GuidesIndexPage })))
const ToolsPage = lazy(() => import('./commercial/ToolsPage').then((module) => ({ default: module.ToolsPage })))
const DeclarativeSimulationPage = lazy(() => import('./auth/DeclarativeSimulationPage').then((module) => ({ default: module.DeclarativeSimulationPage })))

function RouteLoading() { return <main className="route-loading" aria-live="polite">Carregando…</main> }

type RouteErrorBoundaryProps = { children: ReactNode }
type RouteErrorBoundaryState = { hasError: boolean }

export class RouteErrorBoundary extends Component<RouteErrorBoundaryProps, RouteErrorBoundaryState> {
  state: RouteErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Falha ao carregar a página solicitada.', error, info)
  }

  render() {
    if (this.state.hasError) {
      return <main className="route-loading route-error" role="alert"><h1>Não foi possível carregar esta página.</h1><p>Atualize a página e tente novamente. Seus dados e sua sessão serão preservados.</p><button type="button" onClick={() => window.location.reload()}>Atualizar página</button></main>
    }
    return this.props.children
  }
}

function RouteBoundary({ children }: { children: ReactNode }) {
  return <RouteErrorBoundary><Suspense fallback={<RouteLoading />}>{children}</Suspense></RouteErrorBoundary>
}

function PublicBudgetPage({ serviceCode, title }: { serviceCode: string; title: string }) {
  const isMobile = useIsMobile()
  const { brand } = useBrand()
  const form = serviceCode === 'ENGINE_REGISTRATION' ? <MotorForm apiBase="/api/public/motor" title={title} presentationMode="budget" mobilePresentation={isMobile} /> : serviceCode === 'LOWERED_SUSPENSION' ? <SuspensionForm apiBase="/api/public/suspension" title={title} presentationMode="budget" mobilePresentation={isMobile} /> : serviceCode === 'OTHER_MODIFICATIONS' ? <ModificationsForm apiBase="/api/public/modifications" title={title} presentationMode="budget" mobilePresentation={isMobile} /> : <DeclarativeSimulationPage serviceCode={serviceCode} title={title} apiBase="/api/services" budgetMode />
  const subtitle = serviceCode === 'OTHER_MODIFICATIONS' ? 'Informe as modificações realizadas e consulte a viabilidade da regularização.' : commercialCopy.subtitle
  if (isMobile) return <MobileQuoteScreen title={title} description={subtitle}>{form}</MobileQuoteScreen>
  return <div className="commercial-budget-page"><header className="commercial-budget-header"><a href="/" aria-label={`${brand.siteName}, início`}><BrandLogo /></a><a className="text-link" href="/servicos">← Ver serviços</a></header><main className="commercial-budget-main"><div className="mobile-budget-form">{form}</div></main></div>
}

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (seoInstallation()?.notFound) return <RouteBoundary><StatusPage title="Página não encontrada." text="Confira o endereço ou veja os serviços disponíveis." href="/servicos" /></RouteBoundary>
  if (path === '/login') return <RouteBoundary><LoginPage /></RouteBoundary>
  if (path === '/cadastro-cliente') return <RouteBoundary><ClientRegistrationPage /></RouteBoundary>
  if (path === '/cadastro-parceiro' || path === '/parceiros/cadastro') return <RouteBoundary><PartnerRegistrationPage /></RouteBoundary>
  if (path === '/cadastro-representante') return <RouteBoundary><RepresentativeRegistrationPage /></RouteBoundary>
  if (path === '/seja-representante') return <RouteBoundary><RepresentativePublicLandingPage /></RouteBoundary>
  if (path === '/seja-representante/cadastro') return <RouteBoundary><RepresentativeRegistrationPage /></RouteBoundary>
  if (path === '/aguardando-aprovacao') return <RouteBoundary><PartnerStatusPage /></RouteBoundary>
  if (path === '/acesso-nao-autorizado') return <RouteBoundary><StatusPage title="Acesso não autorizado." text="Seu perfil não possui permissão para esta área." href="/" /></RouteBoundary>
  if (path === '/admin' || path.startsWith('/admin/')) return <RouteBoundary><DashboardPage role="ADMINISTRATOR" /></RouteBoundary>
  if (path.startsWith('/parceiro/pedido/') && path.endsWith('/pagamento')) return <RouteBoundary><PaymentPage orderId={path.split('/')[3] || ''} /></RouteBoundary>
  if (path.startsWith('/parceiro/orcamento/')) return <RouteBoundary><BudgetDetailPage budgetId={path.slice('/parceiro/orcamento/'.length)} partnerMode /></RouteBoundary>
  if (path === '/parceiro' || path.startsWith('/parceiro/')) return <RouteBoundary><DashboardPage role="PARTNER" /></RouteBoundary>
  if (path === '/representante' || path.startsWith('/representante/')) return <RouteBoundary><DashboardPage role="REPRESENTATIVE" /></RouteBoundary>
  if (path === '/area-do-parceiro') return <RouteBoundary><PartnerAreaPage /></RouteBoundary>
  if (path === '/termos-de-uso') return <RouteBoundary><LegalPage kind="terms" /></RouteBoundary>
  if (path === '/politica-de-privacidade') return <RouteBoundary><LegalPage kind="privacy" /></RouteBoundary>
  if (path === '/cliente/orcamento/vincular') return <RouteBoundary><BudgetClaimPage /></RouteBoundary>
  if (path.startsWith('/cliente/orcamento/revisar/')) return <RouteBoundary><ContractReviewPage budgetId={path.split('/').pop() || ''} /></RouteBoundary>
  if (path.startsWith('/cliente/orcamento/')) return <RouteBoundary><BudgetDetailPage budgetId={path.split('/').pop() || ''} /></RouteBoundary>
  if (path.startsWith('/cliente/pedido/') && path.endsWith('/pagamento')) return <RouteBoundary><PaymentPage orderId={path.split('/')[3] || ''} /></RouteBoundary>
  if (path.startsWith('/cliente/pedido/')) { const orderId = path.split('/')[3] || ''; return <RouteBoundary><OrderTrackingPage orderId={orderId} /></RouteBoundary> }
  if (path === '/cliente' || path.startsWith('/cliente/')) return <RouteBoundary><DashboardPage role="CLIENT" /></RouteBoundary>
  if (path === '/recuperar-senha') return <RouteBoundary><PasswordRecoveryPage /></RouteBoundary>
  if (path === '/redefinir-senha') return <RouteBoundary><ResetPasswordPage /></RouteBoundary>
  if (path === '/servicos') return <RouteBoundary><CommercialServicesPage /></RouteBoundary>
  if (path === '/consultas') return <RouteBoundary><PublicConsultationPage /></RouteBoundary>
  if (path === '/parceiros') return <RouteBoundary><PartnerGrowthPage variant="general" /></RouteBoundary>
  if (isDespachanteSeo() && path === '/franquia-de-despachante') return <RouteBoundary><OpportunityPage kind="franchise" /></RouteBoundary>
  if (isDespachanteSeo() && path === '/representantes-comerciais') return <RouteBoundary><OpportunityPage kind="representative" /></RouteBoundary>
  if (path === '/parceiros/desmanches') return <RouteBoundary><PartnerGrowthPage variant="desmanches" /></RouteBoundary>
  if (path === '/parceiros/oficinas') return <RouteBoundary><PartnerGrowthPage variant="oficinas" /></RouteBoundary>
  if (path === '/parceiros/comercios') return <RouteBoundary><PartnerGrowthPage variant="comercios" /></RouteBoundary>
  if (path === '/parceiros/empreendedores') return <RouteBoundary><PartnerGrowthPage variant="empreendedores" /></RouteBoundary>
  if (path === '/cadastro-de-motor') return <RouteBoundary><CommercialServicePage serviceCode="ENGINE_REGISTRATION" title="Regularize seu motor junto ao Detran." description="Consulte as taxas e serviços para regularizar seu veículo." /></RouteBoundary>
  if (path === '/cadastro-de-motor-sem-nota-fiscal') return <RouteBoundary>{isDespachanteSeo() ? <CommercialServicePage serviceCode="ENGINE_REGISTRATION" title="Cadastro de motor sem nota fiscal" description="Confira os próximos passos." /> : <LegacyCommercialRedirect to="/cadastro-de-motor" />}</RouteBoundary>
  if (isDespachanteSeo() && guidanceRoutes.includes(path)) return <RouteBoundary><CommercialGuidePage path={path} /></RouteBoundary>
  if (isDespachanteSeo() && landingRoutes.includes(path)) return <RouteBoundary><SeoLandingPage path={path} /></RouteBoundary>
  if (isDespachanteSeo() && path === '/guias') return <RouteBoundary><GuidesIndexPage /></RouteBoundary>
  if (isDespachanteSeo() && path === '/ferramentas') return <RouteBoundary><ToolsPage /></RouteBoundary>
  if (path === '/suspensao-rebaixada') return <RouteBoundary><CommercialServicePage serviceCode="LOWERED_SUSPENSION" title="Legalize a suspensão do seu veículo." description="Consulte as taxas e serviços para regularizar seu veículo." /></RouteBoundary>
  if (path === '/suspensao-elevada') return <RouteBoundary><CommercialServicePage serviceCode="LOWERED_SUSPENSION" title="Regularização de suspensão elevada" description="Avaliação orientativa para suspensão elevada ou kit lift, com encaminhamento especializado quando necessário." /></RouteBoundary>
  if (path === '/modificacoes-veiculares') return <RouteBoundary><CommercialServicePage serviceCode="OTHER_MODIFICATIONS" title="Regularize as modificações do seu veículo." description="Informe as modificações realizadas e consulte a viabilidade da regularização." /></RouteBoundary>
  if (path === '/transferencia-de-veiculo') return <RouteBoundary><CommercialServicePage serviceCode="VEHICLE_TRANSFER" title="Transferência de veículo" description="Comunicação de venda e orientação para a transferência digital em São Paulo." /></RouteBoundary>
  if (path === '/rodas-e-pneus') return <RouteBoundary><CommercialServicePage serviceCode="OTHER_MODIFICATIONS" title="Regularização de rodas e pneus" description="Orientação especializada para alterações em rodas e pneus, vinculada ao catálogo de modificações veiculares." /></RouteBoundary>
  if (path === '/orcamento/cadastro-de-motor') return <RouteBoundary><PublicBudgetPage serviceCode="ENGINE_REGISTRATION" title="Regularize seu motor junto ao Detran." /></RouteBoundary>
  if (path === '/orcamento/suspensao') return <RouteBoundary><PublicBudgetPage serviceCode="LOWERED_SUSPENSION" title="Legalize a suspensão do seu veículo." /></RouteBoundary>
  if (path === '/orcamento/outras-modificacoes') return <RouteBoundary><PublicBudgetPage serviceCode="OTHER_MODIFICATIONS" title="Regularize as modificações do seu veículo." /></RouteBoundary>
  if (path === '/orcamento/transferencia-de-veiculo') return <RouteBoundary><PublicBudgetPage serviceCode="VEHICLE_TRANSFER" title="Transferência de veículo" /></RouteBoundary>
  if (path.startsWith('/orcamento/recuperar/')) return <RouteBoundary><BudgetRecoveryPage token={decodeURIComponent(path.split('/').pop() || '')} /></RouteBoundary>
  if (path.startsWith('/pagamento/')) return <RouteBoundary><PublicPaymentPage token={decodeURIComponent(path.slice('/pagamento/'.length))} /></RouteBoundary>
  if (path === '/') return <RouteBoundary><CommercialHomePage /></RouteBoundary>
  return <RouteBoundary><StatusPage title="Página não encontrada." text="Confira o endereço ou veja os serviços disponíveis." href="/servicos" /></RouteBoundary>
}

export default App
