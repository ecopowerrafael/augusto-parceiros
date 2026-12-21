import { useEffect, useState } from 'react'
import { ArrowRight, CarFront, CheckCircle2, ClipboardCheck, Clock3, FileCheck2, Menu, ShieldCheck, UserRound, X } from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { MobileServiceCard, MobileServiceShell } from '../components/ui/DesignSystem'
import { useBrand, type BrandConfig } from '../brand/BrandProvider'
import { guidanceRoutes, isDespachanteSeo, landingRoutes, seoPage, seoRoutes } from '../brand/seo'
import { EditorialContent, EditorialFaq } from './EditorialContent'

type CatalogService = { code: string; name: string; slug?: string; short_description?: string | null; detailed_description?: string | null }
type CatalogState = { status: 'loading' | 'available' | 'failed'; items: CatalogService[] }
type ServiceDefinition = { code: string; title: string; description: string; image: string; budgetRoute?: string; benefits: string[]; faq: Array<[string, string]>; actionable?: boolean }
const LEGACY_HOME_TITLE = 'Regularize seu veículo com segurança.'
const LEGACY_HOME_SUBTITLE = 'Consulte valores, contrate online e acompanhe sua regularização.'
const DESPACHANTE_HOME_TITLE = 'Seu despachante de veículos online'
const DESPACHANTE_HOME_SUBTITLE = 'Resolva a documentação do seu carro, moto ou caminhão sem sair de casa, com atendimento especializado em regularização veicular.'

const serviceDefinitions: ServiceDefinition[] = [
  { code: 'ENGINE_REGISTRATION', title: 'Cadastro de motor', description: 'Trocou o motor do seu veículo? Consulte a viabilidade e solicite a regularização online.', image: '/assets/service-suspensao.png', budgetRoute: '/orcamento/cadastro-de-motor', benefits: ['Preenchimento manual ou consulta assistida quando disponível.', 'Orientação sobre identificação e documentos.', 'Valores apresentados antes de prosseguir.'], faq: [['Posso cadastrar um motor usado?', 'A possibilidade depende da origem, identificação, compatibilidade e documentos disponíveis.'], ['E se eu não tiver nota fiscal?', 'A ausência da nota fiscal é analisada dentro do formulário de cadastro de motor, junto das demais informações e documentos disponíveis.']] },
  { code: 'LOWERED_SUSPENSION', title: 'Regularizar suspensão', description: 'Modificou a altura ou a suspensão do seu veículo? Descubra como regularizar a alteração.', image: '/assets/service-motor.png', budgetRoute: '/orcamento/suspensao', benefits: ['Formulário organizado por etapas.', 'Checklists conforme as respostas.', 'Análise especializada quando necessária.'], faq: [['A suspensão pode ser regularizada?', 'A possibilidade depende das características do veículo, da alteração e da documentação. O orçamento não representa aprovação oficial.']] },
  { code: 'OTHER_MODIFICATIONS', title: 'Modificações veiculares', description: 'Consulte as possibilidades de regularização para as modificações realizadas em seu veículo.', image: '/assets/service-modificados.png', budgetRoute: '/orcamento/outras-modificacoes', benefits: ['Modificações disponíveis no catálogo publicado.', 'Detalhes específicos por alteração.', 'Rodas e pneus tratados sem cobrança duplicada.'], faq: [['Quais alterações podem ser avaliadas?', 'A lista depende do catálogo publicado e das características do veículo.']] },
  { code: 'VEHICLE_TRANSFER', title: 'Transferência de veículo', description: 'Inicie a comunicação de venda e receba orientação para a transferência digital do veículo em São Paulo.', image: '/assets/hero.png', budgetRoute: '/orcamento/transferencia-de-veiculo', benefits: ['Honorário inicial referente à comunicação de venda.', 'Orientação sobre conta Gov.br prata ou ouro.', 'Débitos, taxas e vistorias tratados separadamente quando necessários.'], faq: [['O valor inclui a transferência completa?', 'Não. O honorário inicial corresponde à comunicação de venda. Taxas públicas, débitos, vistorias e demais etapas são avaliados separadamente.'], ['Preciso de conta Gov.br?', 'Para este fluxo, é necessário ter acesso a uma conta Gov.br nível prata ou ouro.']] },
  { code: 'CONSULTATIONS', title: 'Consultas', description: 'Consultas e emissão de documento.', image: '/assets/hero.png', budgetRoute: '/consultas', benefits: [], faq: [], actionable: true },
]

const partnerCopy = 'Ofereça aos seus clientes uma solução digital de regularização veicular e conheça as oportunidades do programa de parceiros Doc Motor.'


export function CommercialHeader() {
  const { brand } = useBrand()
  const [open, setOpen] = useState(false)
  const [requestContext, setRequestContext] = useState<{ plate: string; href: string; label: 'Acompanhar pedido' | 'Continuar pedido' } | null>(null)
  const [loggedClient, setLoggedClient] = useState(false)
  const close = () => setOpen(false)
  useEffect(() => {
    if (!open) {
      setLoggedClient(false)
      setRequestContext(null)
      return
    }
    let active = true
    setLoggedClient(false)
    setRequestContext(null)
    void fetch('/api/auth/me', { credentials: 'include' }).then(async (response) => {
      if (!response.ok) return null
      return response.json() as Promise<{ user?: { role?: string; status?: string } }>
    }).then(async (session) => {
      const user = session?.user
      if (!user || user.role !== 'CLIENT' || user.status !== 'ACTIVE') { if (active) { setLoggedClient(false); setRequestContext(null) }; return }
      if (active) setLoggedClient(true)
      const response = await fetch('/api/budgets?page=1&pageSize=10', { credentials: 'include' })
      if (!response.ok) { if (active) setRequestContext(null); return }
      const body = await response.json() as { items?: Array<{ id?: string; status?: string; vehiclePlate?: string; linkedOrder?: { id?: string } }> }
      const item = (body.items || []).find((candidate) => ['AVAILABLE', 'ANALYSIS_REQUIRED', 'CONVERTED'].includes(String(candidate.status)) && candidate.id && candidate.vehiclePlate)
      if (!active || !item?.id || !item.vehiclePlate) { if (active) setRequestContext(null); return }
      const orderId = item.linkedOrder?.id
      setRequestContext({ plate: item.vehiclePlate, href: orderId ? `/cliente/pedido/${encodeURIComponent(orderId)}` : `/cliente/orcamento/${encodeURIComponent(item.id)}`, label: orderId ? 'Acompanhar pedido' : 'Continuar pedido' })
    }).catch(() => { if (active) { setLoggedClient(false); setRequestContext(null) } })
    return () => { active = false }
  }, [open])
  const trackingHref = loggedClient ? '/cliente' : '/login?next=%2Fcliente'
  return <header className="commercial-header luxury-header"><a href="/" aria-label={`${brand.siteName}, início`} onClick={close}><BrandLogo /></a><button className="commercial-mobile-menu" type="button" aria-expanded={open} aria-controls="commercial-navigation" aria-label={open ? 'Fechar menu' : 'Abrir menu'} onClick={() => setOpen((value) => !value)}>{open ? <X size={22} /> : <Menu size={22} />}</button><nav id="commercial-navigation" className={open ? 'is-open' : ''} aria-label="Navegação comercial"><a href="/servicos" onClick={close}>Serviços</a><a href="/#como-funciona" onClick={close}>Como funciona</a><a href="/#faq" onClick={close}>Dúvidas</a><a href="/parceiros" onClick={close}>Seja parceiro</a><a href="/login" onClick={close}>Minha conta</a><a className="commercial-mobile-tracking" href={trackingHref} onClick={close}>Acompanhar pedidos</a>{requestContext && <div className="commercial-mobile-request" aria-label="Última solicitação"><span>{requestContext.plate}</span><a className={`commercial-button commercial-button-secondary${requestContext.label === 'Acompanhar pedido' ? ' commercial-mobile-follow-button' : ''}`} href={requestContext.href} onClick={close}>{requestContext.label}</a></div>}<a className="commercial-header-cta" href="/servicos" onClick={close}>Iniciar regularização <ArrowRight size={16} /></a></nav></header>
}

export function CommercialFooter() {
  const { brand } = useBrand()
  const isHome = typeof window !== 'undefined' && window.location.pathname === '/'
  const footerBanner = brand.footerBanner || '/assets/rodape.png'
  return <>{isHome && <section className="commercial-footer-banner" aria-label={`Conteúdo editorial de ${brand.siteName}`}><img src={footerBanner} alt={`Conteúdo editorial de ${brand.siteName}`} loading="lazy" decoding="async" /></section>}<footer className="commercial-footer luxury-footer"><div><BrandLogo variant="footer" /><p>{brand.description}</p></div><div className="commercial-footer-links"><a href="/servicos">Serviços</a><a href="/consultas">Consultas</a><a href="/parceiros">Seja parceiro</a><a href="/#contato">Contato</a><a href="/area-do-parceiro">Painel do parceiro</a><a href="/login">Minha conta</a><a href="/termos-de-uso">Termos de uso</a><a href="/politica-de-privacidade">Privacidade</a>{isDespachanteSeo() && <><a href="/guias">Guias e informações</a><a href="/guia-veicular">Guia veicular</a><a href="/ferramentas">Ferramentas gratuitas</a></>}</div><small>© {new Date().getFullYear()} {brand.siteName}. Informações sujeitas à análise do caso concreto.</small></footer></>
}

function useCatalog(): CatalogState {
  const [state, setState] = useState<CatalogState>({ status: 'loading', items: [] })
  useEffect(() => {
    let active = true
    void fetch('/api/services/catalog').then((response) => response.ok ? response.json() as Promise<{ items: CatalogService[] }> : Promise.reject(new Error('catalog unavailable'))).then((body) => { if (active) setState({ status: 'available', items: body.items || [] }) }).catch(() => { if (active) setState({ status: 'failed', items: [] }) })
    return () => { active = false }
  }, [])
  return state
}

function serviceAvailable(catalog: CatalogState, code: string) { return catalog.status === 'available' && catalog.items.some((item) => item.code === code) }
function ServiceAvailability({ catalog, code }: { catalog: CatalogState; code: string }) { if (catalog.status === 'loading') return <span className="commercial-service-code luxury-skeleton" aria-label="Consultando disponibilidade" />; if (catalog.status === 'failed') return <span className="commercial-service-code commercial-service-code-warning">DISPONIBILIDADE TEMPORARIAMENTE INDISPONÍVEL</span>; const available = serviceAvailable(catalog, code); return <span className={`commercial-service-code${available ? ' luxury-service-code-available' : ''}`}>{available ? 'DISPONÍVEL PARA ORÇAMENTO' : 'ATENDIMENTO ESPECIALIZADO'}</span> }
function ServiceCta({ definition, catalog }: { definition: ServiceDefinition; catalog: CatalogState }) { if (definition.code === 'CONSULTATIONS') return <a className="commercial-button commercial-button-primary" href={definition.budgetRoute}>Consultar opções <ArrowRight size={17} /></a>; if (definition.actionable === false) return null; if (catalog.status === 'failed') return <a className="commercial-button commercial-button-secondary" href="/servicos">Atualizar disponibilidade</a>; if (catalog.status !== 'available') return <span className="commercial-button commercial-button-secondary" aria-live="polite">Consultando serviços…</span>; if (!serviceAvailable(catalog, definition.code)) return <span className="commercial-service-unavailable">Atendimento especializado para este serviço.</span>; return <a className="commercial-button commercial-button-primary" href={definition.budgetRoute}>Consultar valores <ArrowRight size={17} /></a> }
function ServiceCard({ definition, catalog }: { definition: ServiceDefinition; catalog: CatalogState }) { return <MobileServiceCard className="luxury-service-card"><div className="luxury-service-image"><img src={definition.image} alt="" loading="lazy" decoding="async" /></div><div className="luxury-service-content">{definition.actionable === false ? <span className="commercial-service-code luxury-service-code-static">CONSULTAS</span> : <ServiceAvailability catalog={catalog} code={definition.code} />}<h3>{definition.title}</h3><p>{definition.description}</p><ServiceCta definition={definition} catalog={catalog} /></div></MobileServiceCard> }

function FaqList() {
  const faqs: Array<[string, string]> = [
    ['Posso cadastrar meu motor totalmente online?', 'Sim! O procedimento de cadastro e regularização são 100% onlines. Exceto vistorias quando necessário que podem ser realizados próximo da sua residência.'],
    ['Preciso viajar para outra cidade?', 'Você não precisa se deslocar até nossa empresa. Quando necessária, a vistoria poderá ser realizada em sua cidade ou na empresa habilitada mais próxima, de acordo com a disponibilidade local e as exigências aplicáveis.'],
    ['Preciso criar uma conta para consultar os valores?', 'Não. Você pode consultar a viabilidade e os valores antes de criar sua conta. O cadastro será necessário para contratar e acompanhar sua regularização.'],
    ['Como acompanho minha regularização?', 'Você poderá acessar sua conta para consultar o andamento, enviar documentos e acompanhar as movimentações registradas.'],
    ['O pagamento é seguro?', 'Os pagamentos são processados pelo Mercado Pago, por meio das opções disponibilizadas no momento da contratação.'],
    ['O resultado da consulta garante a aprovação?', 'A consulta verifica a viabilidade conforme os dados informados e as regras aplicáveis. A conclusão depende da documentação, das vistorias quando necessárias e da aprovação pelo órgão competente.'],
  ]
  return <div className="luxury-faq-list">{faqs.map(([question, answer]) => <details key={question}><summary>{question}<ArrowRight size={17} /></summary><p>{answer}</p></details>)}</div>
}

function HomeHero({ brand }: { brand: BrandConfig }) { const despachanteDefault = isDespachanteSeo() && brand.siteName === 'Despachante.Autos'; const title = despachanteDefault && (!brand.home.title || brand.home.title === LEGACY_HOME_TITLE) ? DESPACHANTE_HOME_TITLE : brand.home.title || 'Seu veículo regularizado.'; const highlightText = brand.home.highlightText || ''; const subtitle = despachanteDefault && (!brand.home.subtitle || brand.home.subtitle === LEGACY_HOME_SUBTITLE) ? DESPACHANTE_HOME_SUBTITLE : brand.home.subtitle || brand.description; const ctaLabel = brand.home.ctaLabel || 'Conheça nossos serviços'; const ctaPath = brand.home.ctaPath || '/servicos'; return <section className="luxury-hero"><div className="luxury-hero-content"><p className="commercial-eyebrow">{brand.slogan || 'DOCUMENTAÇÃO VEICULAR DIGITAL'}</p><h1><span>{title}</span>{highlightText && <span className="luxury-hero-highlight"><em>{highlightText}</em></span>}</h1><p className="luxury-hero-lead">{subtitle}</p><div className="commercial-actions"><a className="commercial-button commercial-button-primary" href={ctaPath}>{ctaLabel} <ArrowRight size={17} /></a><a className="commercial-button commercial-button-secondary" href="#servicos">Ver todos os serviços</a></div><div className="luxury-trust-row"><span><ShieldCheck size={17} /> Contratação segura</span><span><UserRound size={17} /> Atendimento humanizado</span><span><Clock3 size={17} /> Acompanhamento digital</span></div></div><div className="luxury-hero-visual">{brand.heroMobile ? <picture><source media="(max-width: 640px)" srcSet={brand.heroMobile} /><img src={brand.heroDesktop || '/assets/hero doc motor.png'} alt={`Destaque de ${brand.siteName}`} loading="eager" decoding="async" /></picture> : <img src={brand.heroDesktop || '/assets/hero doc motor.png'} alt={`Destaque de ${brand.siteName}`} loading="eager" decoding="async" />}</div></section> }

export function CommercialHomePage() {
  const { brand } = useBrand()
  const catalog = useCatalog()
  const visible = brand.home.visibleSections
  const services = brand.home.featuredServiceCodes.length ? serviceDefinitions.filter((service) => brand.home.featuredServiceCodes.includes(service.code)) : serviceDefinitions
  return <div className="commercial-page luxury-home"><CommercialHeader /><main><HomeHero brand={brand} />{visible.services && <section className="luxury-section luxury-services" id="servicos"><div className="luxury-section-heading"><p className="commercial-eyebrow">NOSSOS SERVIÇOS</p><h2>O que você precisa regularizar?</h2><p>Uma jornada digital para você entender o próximo passo com segurança e sem complicação.</p></div><div className="luxury-service-grid">{services.map((service) => <ServiceCard key={service.code} definition={service} catalog={catalog} />)}</div></section>}<section className="luxury-section luxury-process" id="como-funciona"><div className="luxury-section-heading"><p className="commercial-eyebrow">COMO FUNCIONA</p><h2>Regularizar seu veículo ficou mais simples.</h2></div><div className="luxury-process-grid">{[['01', 'Informe os dados do seu veículo.', CarFront], ['02', 'Consulte a viabilidade e os valores.', ClipboardCheck], ['03', 'Contrate online com segurança.', ShieldCheck], ['04', 'Envie documentos e acompanhe tudo.', FileCheck2]].map(([number, text, Icon]) => <div className="luxury-process-step" key={String(number)}><span>{String(number)}</span><Icon size={26} /><p>{String(text)}</p></div>)}</div></section><section className="luxury-section luxury-differentials"><div className="luxury-section-heading"><p className="commercial-eyebrow">POR QUE {brand.siteName.toUpperCase()}</p><h2>Mais facilidade.<br />Menos burocracia.</h2></div><div className="luxury-differential-grid"><p><CheckCircle2 />Transparência nos valores antes da contratação.</p><p><CheckCircle2 />Acompanhamento digital das movimentações registradas.</p><p><CheckCircle2 />Pagamentos processados com segurança pelo Mercado Pago.</p></div></section>{visible.faq && <section className="luxury-section luxury-faq" id="faq"><div className="luxury-section-heading"><p className="commercial-eyebrow">DÚVIDAS FREQUENTES</p><h2>Antes de começar, tire suas dúvidas.</h2></div><FaqList /></section>}{visible.contact && <section className="luxury-partner" id="contato"><div><p className="commercial-eyebrow">PARA EMPRESAS</p><h2>Transforme documentação veicular em novas oportunidades.</h2><p>{partnerCopy.replace('Doc Motor', brand.siteName)}</p></div><a className="commercial-button commercial-button-secondary" href="/parceiros">Conhecer o programa de parceiros <ArrowRight size={17} /></a></section>}</main><CommercialFooter /></div>
}

export function CommercialServicesPage() { const catalog = useCatalog(); return <MobileServiceShell className="commercial-page luxury-home"><CommercialHeader /><main className="commercial-container luxury-services-page"><section className="luxury-page-hero"><p className="commercial-eyebrow">NOSSOS SERVIÇOS</p><h1>O que você precisa regularizar?</h1><p>Escolha seu serviço e consulte valores antes de criar uma conta.</p></section><div className="luxury-service-grid">{serviceDefinitions.map((service) => <ServiceCard key={service.code} definition={service} catalog={catalog} />)}</div></main><CommercialFooter /></MobileServiceShell> }

export function CommercialServicePage({ serviceCode, title, description }: { serviceCode: string; title: string; description: string }) {
  const catalog = useCatalog()
  const { brand } = useBrand()
  const page = seoPage(brand)
  const definition = serviceDefinitions.find((item) => item.code === serviceCode) || serviceDefinitions[0]
  const faq = page.faq ?? definition.faq.map(([question, answer]) => ({ question, answer }))
  return <div className="commercial-page luxury-home">
    <CommercialHeader />
    <main className="commercial-container">
      <section className="luxury-detail-hero">
        <div>
          <ServiceAvailability catalog={catalog} code={definition.code} />
          <h1>{page.h1 || title}</h1>
          <p>{page.subtitle || description}</p>
          <div className="commercial-actions"><ServiceCta definition={definition} catalog={catalog} /></div>
        </div>
        <img src={definition.image} alt="" />
      </section>
      <section className="commercial-detail-grid">
        <div>
          <EditorialContent page={page} showFaq={false} />
          <h2>O que você encontra</h2>
          <ul className="commercial-benefits">{definition.benefits.map((benefit) => <li key={benefit}><CheckCircle2 />{benefit}</li>)}</ul>
          <h2>Como funciona</h2>
          <ol><li>Informe os dados do veículo para começar.</li><li>Confira o resultado e os próximos passos.</li><li>Fale com a equipe quando for necessária uma análise especializada.</li></ol>
        </div>
        <aside><strong>Importante</strong><p>As regras, documentos e valores dependem da configuração publicada e da análise do caso concreto. O resultado não representa aprovação oficial.</p><p>Nenhuma vistoria está incluída no orçamento. Quando necessária, ela deve ser contratada e paga separadamente.</p></aside>
      </section>
      <EditorialFaq faq={faq} />
      {isDespachanteSeo() && <nav className="commercial-editorial" aria-label="Serviços relacionados">
        <a href="/servicos">Ver todos os serviços</a>
        {window.location.pathname.replace(/\/+$/, '') !== '/cadastro-de-motor-sem-nota-fiscal' && serviceCode === 'ENGINE_REGISTRATION' && <a href="/cadastro-de-motor-sem-nota-fiscal">Cadastro de motor sem nota fiscal</a>}
        {serviceCode === 'LOWERED_SUSPENSION' && <a href={window.location.pathname.startsWith('/suspensao-elevada') ? '/suspensao-rebaixada' : '/suspensao-elevada'}>Outra alteração de suspensão</a>}
        {window.location.pathname.startsWith('/cadastro-de-motor-sem-nota-fiscal') && <a href="/cadastro-de-motor">Ver o guia geral de cadastro de motor</a>}
      </nav>}
    </main>
    <CommercialFooter />
  </div>
}

function GuideLinks({ paths }: { paths: string[] }) {
  return <ul>{paths.map((path) => <li key={path}><a href={path}>{seoRoutes[path as keyof typeof seoRoutes]}</a></li>)}</ul>
}

export function GuidesIndexPage() {
  const { brand } = useBrand()
  const page = seoPage(brand, '/guias')
  return <div className="commercial-page luxury-home">
    <CommercialHeader />
    <main className="commercial-container">
      <section className="luxury-page-hero"><h1>{page.h1}</h1><p>{page.subtitle}</p></section>
      <EditorialContent page={page} />
      <section className="commercial-editorial">
        <h2>Atendimento e regularização online</h2>
        <GuideLinks paths={landingRoutes} />
        <h2>Documentação do veículo</h2>
        <GuideLinks paths={['/cadastro-de-motor-sem-nota-fiscal', ...guidanceRoutes]} />
        <a className="commercial-button commercial-button-primary" href="/servicos">Ver catálogo de serviços <ArrowRight size={17} /></a>
      </section>
    </main>
    <CommercialFooter />
  </div>
}

export function SeoLandingPage({ path }: { path: string }) {
  const { brand } = useBrand()
  const page = seoPage(brand, path)
  const catalog = useCatalog()
  const available = serviceDefinitions.filter((service) => serviceAvailable(catalog, service.code))
  return <div className="commercial-page luxury-home">
    <CommercialHeader />
    <main className="commercial-container luxury-services-page">
      <section className="luxury-page-hero">
        <p className="commercial-eyebrow">Documentação veicular</p>
        <h1>{page.h1}</h1>
        <p>{page.subtitle}</p>
        <a className="commercial-button commercial-button-primary" href="/servicos">Ver catálogo de serviços <ArrowRight size={17} /></a>
      </section>
      <EditorialContent page={page} showFaq={false} />
      <section className="commercial-editorial">
        <h2>Serviços para começar online</h2>
        <p>O catálogo atende cadastro de motor, suspensão e outras modificações conforme a disponibilidade publicada.</p>
        {available.length > 0 && <div className="luxury-service-grid">{available.map((service) => <ServiceCard key={service.code} definition={service} catalog={catalog} />)}</div>}
      </section>
      <EditorialFaq faq={page.faq} />
      <nav className="commercial-editorial" aria-label="Mais guias"><a href="/guias">Todos os guias e informações</a></nav>
    </main>
    <CommercialFooter />
  </div>
}

export function CommercialGuidePage({ path }: { path: string }) {
  const { brand } = useBrand()
  const page = seoPage(brand, path)
  return <div className="commercial-page luxury-home">
    <CommercialHeader />
    <main className="commercial-container">
      <section className="luxury-page-hero">
        <p className="commercial-eyebrow">Guia de documentação veicular</p>
        <h1>{page.h1}</h1>
        <p>{page.subtitle}</p>
      </section>
      <EditorialContent page={page} />
      <section className="commercial-editorial">
        <p>Este guia é informativo. Confira os serviços disponíveis para orçamento no catálogo.</p>
        <div className="commercial-actions">
          <a className="commercial-button commercial-button-primary" href="/servicos">Ver serviços com orçamento <ArrowRight size={17} /></a>
          {page.source && <a href={page.source}>Consultar o procedimento oficial</a>}
        </div>
      </section>
    </main>
    <CommercialFooter />
  </div>
}

export function PartnerCommercialPage() { const { brand } = useBrand(); return <div className="commercial-page luxury-home"><CommercialHeader /><main className="commercial-container"><section className="luxury-detail-hero luxury-partner-detail"><div><p className="commercial-eyebrow">PROGRAMA DE PARCEIROS</p><h1>Transforme documentação veicular em novas oportunidades.</h1><p>{partnerCopy.replace('Doc Motor', brand.siteName)}</p><div className="commercial-actions"><a className="commercial-button commercial-button-primary" href="/cadastro-parceiro">Conhecer o programa <ArrowRight size={17} /></a><a className="commercial-button commercial-button-secondary" href="/area-do-parceiro">Minha conta</a></div></div><img src="/assets/partner.png" alt={`Profissionais do setor automotivo e veículos — ${brand.siteName}`} /></section><section className="commercial-detail-grid"><div><h2>Uma solução para o seu cliente</h2><ol><li>Cadastre seu interesse.</li><li>Apresente os serviços aos seus clientes.</li><li>Solicite orçamentos pelos canais disponíveis.</li><li>Acompanhe o relacionamento após a aprovação administrativa.</li></ol><h2>Públicos atendidos</h2><p>Desmanches, autopeças, vendedores de motores, oficinas, retíficas, lojas de rodas e pneus, empresas de suspensão, preparadores e lojistas de veículos.</p></div><aside><strong>Condições comerciais</strong><p>Comissões e condições dependem da política comercial vigente e da aprovação administrativa. O cadastro não representa aprovação automática.</p></aside></section></main><CommercialFooter /></div> }

export function LegacyCommercialRedirect({ to }: { to: string }) { useEffect(() => { window.location.replace(to) }, [to]); return <main className="commercial-redirect"><p>Redirecionando para o cadastro de motor…</p></main> }
