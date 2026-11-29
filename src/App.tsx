import { MessageCircle } from 'lucide-react'
import { MotorForm } from './motor/MotorForm'
import { SuspensionForm } from './suspension/SuspensionForm'
import { ModificationsForm } from './modifications/ModificationsForm'
import { whatsappLink } from './whatsapp'
import { BrandLogo } from './components/BrandLogo'
import { CommercialHomePage, CommercialServicePage, CommercialServicesPage, PartnerCommercialPage } from './commercial/CommercialPages'
import { ClientRegistrationPage, DashboardPage, LoginPage, PartnerAreaPage, PartnerRegistrationPage, PartnerStatusPage, PasswordRecoveryPage, ResetPasswordPage, StatusPage } from './auth/AuthPages'

const wa = whatsappLink

function PublicBudgetPage({ serviceCode, title }: { serviceCode: string; title: string }) {
  const form = serviceCode === 'ENGINE_REGISTRATION' ? <MotorForm apiBase="/api/public/motor" title={title} presentationMode="budget" /> : serviceCode === 'LOWERED_SUSPENSION' ? <SuspensionForm apiBase="/api/public/suspension" title={title} presentationMode="budget" /> : <ModificationsForm apiBase="/api/public/modifications" title={title} presentationMode="budget" />
  return <div className="commercial-budget-page"><header className="commercial-budget-header"><a href="/" aria-label="Doc Motor, início"><BrandLogo /></a><a className="text-link" href="/servicos">← Ver serviços</a></header><main className="commercial-budget-main"><div className="commercial-budget-intro"><span>ORÇAMENTO DE SERVIÇO</span><h1>{title}</h1><p>Informe os dados que você já possui para receber a composição do orçamento.</p></div>{form}<div className="commercial-support-card"><strong>Prefere falar com alguém?</strong><p>Se os dados estiverem incompletos ou o resultado indicar análise manual, nossa equipe pode orientar os próximos passos.</p><a className="commercial-button commercial-button-secondary" href={wa('Olá, Doc Motor! Gostaria de falar com um especialista sobre meu orçamento.')}>Falar com um especialista <MessageCircle size={17} /></a></div></main></div>
}

function App() {
  const path = window.location.pathname
  if (path === '/login') return <LoginPage />
  if (path === '/cadastro-cliente') return <ClientRegistrationPage />
  if (path === '/cadastro-parceiro') return <PartnerRegistrationPage />
  if (path === '/aguardando-aprovacao') return <PartnerStatusPage />
  if (path === '/acesso-nao-autorizado') return <StatusPage title="Acesso não autorizado." text="Seu perfil não possui permissão para esta área." href="/" />
  if (path === '/admin' || path.startsWith('/admin/')) return <DashboardPage role="ADMINISTRATOR" />
  if (path === '/parceiro') return <DashboardPage role="PARTNER" />
  if (path === '/area-do-parceiro') return <PartnerAreaPage />
  if (path === '/cliente') return <DashboardPage role="CLIENT" />
  if (path === '/recuperar-senha') return <PasswordRecoveryPage />
  if (path === '/redefinir-senha') return <ResetPasswordPage />
  if (path === '/servicos') return <CommercialServicesPage />
  if (path === '/parceiros') return <PartnerCommercialPage />
  if (path === '/cadastro-de-motor') return <CommercialServicePage serviceCode="ENGINE_REGISTRATION" title="Cadastro de motor" description="Análise da substituição do motor, com orientação sobre identificação, documentos e próximos passos." />
  if (path === '/cadastro-de-motor-sem-nota-fiscal') return <CommercialServicePage serviceCode="ENGINE_REGISTRATION" title="Cadastro de motor sem nota fiscal" description="Entenda como a ausência de nota fiscal entra na análise documental do motor e quais informações podem ser necessárias." />
  if (path === '/suspensao-rebaixada') return <CommercialServicePage serviceCode="LOWERED_SUSPENSION" title="Regularização de suspensão rebaixada" description="Orientação para veículos com suspensão rebaixada, conforme as características da alteração e os documentos disponíveis." />
  if (path === '/suspensao-elevada') return <CommercialServicePage serviceCode="LOWERED_SUSPENSION" title="Regularização de suspensão elevada" description="Avaliação orientativa para suspensão elevada ou kit lift, com encaminhamento especializado quando necessário." />
  if (path === '/modificacoes-veiculares') return <CommercialServicePage serviceCode="OTHER_MODIFICATIONS" title="Regularização de modificações veiculares" description="Avaliação de alterações nas características originais do veículo, conforme o catálogo e a configuração publicada." />
  if (path === '/rodas-e-pneus') return <CommercialServicePage serviceCode="OTHER_MODIFICATIONS" title="Regularização de rodas e pneus" description="Orientação especializada para alterações em rodas e pneus, vinculada ao catálogo de modificações veiculares." />
  if (path === '/orcamento/cadastro-de-motor') return <PublicBudgetPage serviceCode="ENGINE_REGISTRATION" title="Orçamento de cadastro de motor" />
  if (path === '/orcamento/suspensao') return <PublicBudgetPage serviceCode="LOWERED_SUSPENSION" title="Orçamento de regularização de suspensão" />
  if (path === '/orcamento/outras-modificacoes') return <PublicBudgetPage serviceCode="OTHER_MODIFICATIONS" title="Orçamento de outras modificações" />
  return <CommercialHomePage />
}

export default App
