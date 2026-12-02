import { MotorForm } from './motor/MotorForm'
import { SuspensionForm } from './suspension/SuspensionForm'
import { ModificationsForm } from './modifications/ModificationsForm'
import { BrandLogo } from './components/BrandLogo'
import { CommercialHomePage, CommercialServicePage, CommercialServicesPage, LegacyCommercialRedirect } from './commercial/CommercialPages'
import { ClientRegistrationPage, DashboardPage, LoginPage, PartnerAreaPage, PartnerRegistrationPage, PartnerStatusPage, PasswordRecoveryPage, ResetPasswordPage, StatusPage } from './auth/AuthPages'
import { BudgetRecoveryPage } from './budgets/BudgetRecoveryPage'
import { commercialCopy } from './commercial/commercial-copy'
import { BudgetClaimPage, BudgetDetailPage, ContractReviewPage, OrderTrackingPage, PaymentPage } from './orders/OrderPages'
import { LegalPage } from './legal/LegalPages'
import { PartnerGrowthPage } from './commercial/PartnerGrowthPages'

function PublicBudgetPage({ serviceCode, title }: { serviceCode: string; title: string }) {
  const form = serviceCode === 'ENGINE_REGISTRATION' ? <MotorForm apiBase="/api/public/motor" title={title} presentationMode="budget" /> : serviceCode === 'LOWERED_SUSPENSION' ? <SuspensionForm apiBase="/api/public/suspension" title={title} presentationMode="budget" /> : <ModificationsForm apiBase="/api/public/modifications" title={title} presentationMode="budget" />
  return <div className="commercial-budget-page"><header className="commercial-budget-header"><a href="/" aria-label="Doc Motor, início"><BrandLogo /></a><a className="text-link" href="/servicos">← Ver serviços</a></header><main className="commercial-budget-main"><div className="commercial-budget-intro"><span>ORÇAMENTO DE SERVIÇO</span><h1>{title}</h1><p>{commercialCopy.subtitle}</p></div>{form}</main></div>
}

function App() {
  const path = window.location.pathname
  if (path === '/login') return <LoginPage />
  if (path === '/cadastro-cliente') return <ClientRegistrationPage />
  if (path === '/cadastro-parceiro') return <PartnerRegistrationPage />
  if (path === '/aguardando-aprovacao') return <PartnerStatusPage />
  if (path === '/acesso-nao-autorizado') return <StatusPage title="Acesso não autorizado." text="Seu perfil não possui permissão para esta área." href="/" />
  if (path === '/admin' || path.startsWith('/admin/')) return <DashboardPage role="ADMINISTRATOR" />
  if (path === '/parceiro' || path.startsWith('/parceiro/')) return <DashboardPage role="PARTNER" />
  if (path === '/area-do-parceiro') return <PartnerAreaPage />
  if (path === '/termos-de-uso') return <LegalPage kind="terms" />
  if (path === '/politica-de-privacidade') return <LegalPage kind="privacy" />
  if (path === '/cliente/orcamento/vincular') return <BudgetClaimPage />
  if (path.startsWith('/cliente/orcamento/revisar/')) return <ContractReviewPage budgetId={path.split('/').pop() || ''} />
  if (path.startsWith('/cliente/orcamento/')) return <BudgetDetailPage budgetId={path.split('/').pop() || ''} />
  if (path.startsWith('/cliente/pedido/') && path.endsWith('/pagamento')) return <PaymentPage orderId={path.split('/')[3] || ''} />
  if (path.startsWith('/cliente/pedido/')) return <OrderTrackingPage orderId={path.split('/')[3] || ''} />
  if (path === '/cliente' || path.startsWith('/cliente/')) return <DashboardPage role="CLIENT" />
  if (path === '/recuperar-senha') return <PasswordRecoveryPage />
  if (path === '/redefinir-senha') return <ResetPasswordPage />
  if (path === '/servicos') return <CommercialServicesPage />
  if (path === '/parceiros') return <PartnerGrowthPage variant="general" />
  if (path === '/parceiros/desmanches') return <PartnerGrowthPage variant="desmanches" />
  if (path === '/parceiros/oficinas') return <PartnerGrowthPage variant="oficinas" />
  if (path === '/parceiros/comercios') return <PartnerGrowthPage variant="comercios" />
  if (path === '/parceiros/empreendedores') return <PartnerGrowthPage variant="empreendedores" />
  if (path === '/cadastro-de-motor') return <CommercialServicePage serviceCode="ENGINE_REGISTRATION" title="Regularize seu motor junto ao Detran." description="Consulte as taxas e serviços para regularizar seu veículo." />
  if (path === '/cadastro-de-motor-sem-nota-fiscal') return <LegacyCommercialRedirect to="/cadastro-de-motor" />
  if (path === '/suspensao-rebaixada') return <CommercialServicePage serviceCode="LOWERED_SUSPENSION" title="Legalize a suspensão do seu veículo." description="Consulte as taxas e serviços para regularizar seu veículo." />
  if (path === '/suspensao-elevada') return <CommercialServicePage serviceCode="LOWERED_SUSPENSION" title="Regularização de suspensão elevada" description="Avaliação orientativa para suspensão elevada ou kit lift, com encaminhamento especializado quando necessário." />
  if (path === '/modificacoes-veiculares') return <CommercialServicePage serviceCode="OTHER_MODIFICATIONS" title="Regularize as modificações do seu veículo junto ao Detran." description="Consulte as taxas e serviços para regularizar seu veículo." />
  if (path === '/rodas-e-pneus') return <CommercialServicePage serviceCode="OTHER_MODIFICATIONS" title="Regularização de rodas e pneus" description="Orientação especializada para alterações em rodas e pneus, vinculada ao catálogo de modificações veiculares." />
  if (path === '/orcamento/cadastro-de-motor') return <PublicBudgetPage serviceCode="ENGINE_REGISTRATION" title="Regularize seu motor junto ao Detran." />
  if (path === '/orcamento/suspensao') return <PublicBudgetPage serviceCode="LOWERED_SUSPENSION" title="Legalize a suspensão do seu veículo." />
  if (path === '/orcamento/outras-modificacoes') return <PublicBudgetPage serviceCode="OTHER_MODIFICATIONS" title="Regularize as modificações do seu veículo junto ao Detran." />
  if (path.startsWith('/orcamento/recuperar/')) return <BudgetRecoveryPage token={decodeURIComponent(path.split('/').pop() || '')} />
  return <CommercialHomePage />
}

export default App
