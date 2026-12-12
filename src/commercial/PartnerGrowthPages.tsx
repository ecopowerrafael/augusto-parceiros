import { useEffect, useState } from 'react'
import { ArrowRight, Calculator, ChevronDown, ClipboardCheck, Headphones, Link2, Monitor, Repeat2, Store, Wallet } from 'lucide-react'
import { api } from '../auth/api'
import { BrandLogo } from '../components/BrandLogo'
import { useBrand } from '../brand/BrandProvider'
import './PartnerGrowthPages.css'

type PartnerVariant = 'general' | 'desmanches' | 'oficinas' | 'comercios' | 'empreendedores'
type Mode = 'commercial' | 'affiliate'
type EarningsExample = { serviceCode: string; serviceName: string; scenario: string; commissionCents: number; mode: Mode }
type CatalogService = { code: string; name: string }

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const formatCents = (cents: number) => money.format(cents / 100)
const modes = { commercial: 'Parceiro comercial', affiliate: 'Parceiro afiliado' }
const serviceLinks = [
  { code: 'ENGINE_REGISTRATION', label: 'Cadastro de motor', href: '/cadastro-de-motor', image: '/assets/service-motor.png' },
  { code: 'LOWERED_SUSPENSION', label: 'Regularização de suspensão', href: '/suspensao-rebaixada', image: '/assets/service-suspensao.png' },
  { code: 'OTHER_MODIFICATIONS', label: 'Modificações veiculares', href: '/modificacoes-veiculares', image: '/assets/service-modificados.png' },
]
const variants: Record<PartnerVariant, { audience: string; title: string; description: string; image: string }> = {
  general: {
    audience: 'Programa de parceiros',
    title: 'Transforme seus clientes em novas oportunidades de renda.',
    description: 'Ofereça serviços de documentação veicular aos seus clientes ou ganhe comissões pelas suas indicações. A equipe acompanha a regularização e você acompanha os resultados.',
    image: '/assets/partner.png',
  },
  desmanches: {
    audience: 'Para desmanches, autopeças e vendedores de motores',
    title: 'Da venda do motor à regularização.',
    description: 'Ajude quem compra motores de procedência lícita a cuidar da documentação. Apresente o serviço junto à venda e acompanhe cada encaminhamento pelo painel.',
    image: '/assets/service-motor.png',
  },
  oficinas: {
    audience: 'Para oficinas e centros automotivos',
    title: 'Amplie o atendimento da sua oficina.',
    description: 'Depois do serviço mecânico, ofereça apoio para regularizar motor, suspensão e outras modificações elegíveis. Sua equipe pode orçar no painel ou indicar pelo link.',
    image: '/assets/service-suspensao.png',
  },
  comercios: {
    audience: 'Para estabelecimentos comerciais',
    title: 'Ofereça documentação veicular aos seus clientes.',
    description: 'Aproveite o atendimento no balcão e pelo celular para apresentar uma nova solução. Faça orçamentos pelo painel ou envie seu link para o cliente começar quando puder.',
    image: '/assets/hero.png',
  },
  empreendedores: {
    audience: 'Para afiliados e empreendedores',
    title: 'Ganhe comissões pelas suas indicações.',
    description: 'Compartilhe seu link com a sua rede, mesmo sem um estabelecimento físico. Veja no painel quais clientes chegaram pela sua indicação e acompanhe os serviços.',
    image: '/assets/partner.png',
  },
}
const benefits = [
  { Icon: Repeat2, title: 'Ganhos recorrentes', text: 'Novos serviços elegíveis podem render ganhos enquanto a indicação estiver vinculada.' },
  { Icon: Wallet, title: 'Carteira digital', text: 'Consulte os créditos, acompanhe o extrato e solicite o saque do saldo disponível.' },
  { Icon: Link2, title: 'Link exclusivo', text: 'Compartilhe seu link por mensagem, nas redes sociais ou no atendimento.' },
  { Icon: ClipboardCheck, title: 'Serviços acompanhados', text: 'Veja orçamentos, pedidos e etapas da regularização no painel.' },
  { Icon: Headphones, title: 'Atendimento humanizado', text: 'Conte com a equipe para orientar o cliente durante o serviço contratado.' },
  { Icon: Monitor, title: 'Operação digital', text: 'Faça orçamentos e acompanhe serviços pelo celular ou computador.' },
]

function usePublicResource<T>(path: string, key: string) {
  const [state, setState] = useState<{ loading: boolean; failed: boolean; items: T[] }>({ loading: true, failed: false, items: [] })
  useEffect(() => {
    const controller = new AbortController()
    void api(path, { signal: controller.signal }).then((body) => {
      if (!controller.signal.aborted) setState({ loading: false, failed: false, items: Array.isArray(body[key]) ? body[key] : [] })
    }).catch(() => {
      if (!controller.signal.aborted) setState({ loading: false, failed: true, items: [] })
    })
    return () => controller.abort()
  }, [path, key])
  return state
}

function usePartnerCta() {
  const [activePartner, setActivePartner] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    void api('/api/auth/me', { signal: controller.signal }).then(({ user }) => {
      if (!controller.signal.aborted) setActivePartner(user?.role === 'PARTNER' && user.status === 'ACTIVE')
    }).catch(() => undefined)
    return () => controller.abort()
  }, [])
  return activePartner ? { href: '/parceiro', label: 'Ir para meu painel' } : { href: '/cadastro-parceiro', label: 'Quero ser parceiro' }
}

function EarningsCalculator({ examples, loading, failed }: { examples: EarningsExample[]; loading: boolean; failed: boolean }) {
  const [selection, setSelection] = useState({ mode: '', service: '' })
  const [quantity, setQuantity] = useState('10')
  const availableModes = (Object.keys(modes) as Mode[]).filter((mode) => examples.some((example) => example.mode === mode))
  const mode = availableModes.find((item) => item === selection.mode) ?? availableModes[0]
  const services = examples.filter((example) => example.mode === mode)
  const selected = services.find((example) => example.serviceCode === selection.service) ?? services[0]
  const count = Math.min(1000, Math.max(0, Math.trunc(Number(quantity) || 0)))
  return <section id="calculadora-ganhos" className="partner-program__calculator" aria-labelledby="partner-earnings-title">
    <div>
      <Calculator size={27} aria-hidden="true" />
      <h2 id="partner-earnings-title">Calcule seus ganhos</h2>
      <p>Escolha uma modalidade e veja quanto serviços pagos e concluídos podem render com a comissão padrão vigente.</p>
    </div>
    <div className="partner-program__calculation">
      {selected && mode ? <>
        <label>Modalidade<select value={mode} onChange={(event) => setSelection({ mode: event.target.value, service: selected.serviceCode })}>
          {availableModes.map((item) => <option key={item} value={item}>{modes[item]}</option>)}
        </select></label>
        <label>Serviço<select value={selected.serviceCode} onChange={(event) => setSelection({ mode, service: event.target.value })}>
          {services.map((example) => <option key={example.serviceCode} value={example.serviceCode}>{example.serviceName}</option>)}
        </select></label>
        <label>Serviços concluídos por mês<input type="number" min="0" max="1000" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} onBlur={() => setQuantity(String(count))} /></label>
        <div className="partner-program__estimate">
          <span>Estimativa mensal</span>
          <output aria-live="polite">{formatCents(selected.commissionCents * count)}</output>
          <small>{formatCents(selected.commissionCents)} por serviço · {selected.scenario}.</small>
        </div>
        <small>Os valores podem variar conforme o caso e as condições comerciais da parceria.</small>
      </> : <p role="status">{loading ? 'Consultando as condições comerciais…' : failed ? 'Não foi possível consultar as condições comerciais agora.' : 'Ainda não há exemplos com condições comerciais disponíveis para simulação.'}</p>}
    </div>
  </section>
}

export function PartnerGrowthPage({ variant }: { variant: PartnerVariant }) {
  const { brand } = useBrand()
  const content = variants[variant]
  const catalog = usePublicResource<CatalogService>('/api/services/catalog', 'items')
  const earnings = usePublicResource<EarningsExample>('/api/budgets/partner-earnings', 'examples')
  const cta = usePartnerCta()
  const availableServices = serviceLinks.filter((service) => catalog.items.some((item) => item.code === service.code))
  const steps = [
    'Envie seu cadastro e aguarde a análise.',
    variant === 'empreendedores' ? 'Compartilhe seu link de indicação.' : 'Faça um orçamento ou compartilhe seu link de indicação.',
    'Acompanhe os serviços e seus ganhos pelo painel.',
  ]
  const faq = [
    ['Quanto posso ganhar como parceiro?', <>Os ganhos dependem do serviço e da modalidade. {earnings.items.length > 0 ? <>Veja os valores padrão vigentes na <a href="#calculadora-ganhos">calculadora de ganhos</a>. Condições personalizadas aparecem no painel.</> : 'Consulte as condições comerciais no painel após a aprovação.'}</>],
    ['Quando minha comissão será liberada?', 'Nas modalidades com crédito em carteira, a comissão é liberada depois que o serviço pago é marcado como concluído. Isso reduz o risco de estornos e chargebacks.'],
    ['Quanto tempo leva para aprovar meu cadastro?', 'A análise normalmente leva de 1 a 3 dias, conforme a demanda.'],
    ['Preciso ter uma empresa?', 'Você pode atuar como afiliado ou empreendedor sem um estabelecimento físico. O cadastro aceita CPF ou CNPJ e passa por análise.'],
    ['Preciso ter experiência com documentação veicular?', 'A plataforma orienta o atendimento e a equipe operacional explica ao cliente quais documentos e etapas são necessários.'],
    ['Como funciona meu link de indicação?', 'O link identifica sua indicação e permite vincular automaticamente o cliente à sua parceria no cadastro, conforme as regras de atribuição.'],
    ['Continuo ganhando se meu cliente contratar outro serviço?', 'Sim, quando o cliente ainda estiver atribuído à parceria e o novo serviço for elegível, pago e concluído. Consulte os vínculos e resultados no painel.'],
    ['Como recebo meus ganhos?', 'Os créditos feitos pela plataforma ficam na carteira digital, com extrato e opção de solicitar saque. No pagamento líquido, você recebe seus honorários diretamente do cliente e paga à plataforma apenas o valor líquido.'],
    ['Preciso cuidar dos processos no Detran?', 'A equipe executa as etapas incluídas no serviço contratado. Você e seu cliente acompanham o andamento e recebem orientação sobre os documentos necessários.'],
    ['Posso vender diretamente aos meus clientes?', 'Sim. Pelo painel, você pode gerar orçamentos e enviar um link de pagamento ao cliente ou usar o pagamento líquido, quando disponível.'],
    ['Quais serviços posso oferecer?', <>{availableServices.length > 0 && <>{availableServices.map((service) => service.label).join(', ')}. </>}Confira a disponibilidade no <a href="/servicos">catálogo publicado</a>.</>],
  ] as const
  const action = <a className="partner-program__cta" href={cta.href}>{cta.label}<ArrowRight size={18} aria-hidden="true" /></a>
  return <div className="commercial-page partner-program">
    <header className="partner-program__header">
      <div className="partner-program__container">
        <a href="/" aria-label={`${brand.siteName}, início`}><BrandLogo /></a>
        <nav aria-label="Navegação comercial"><a href="/servicos">Serviços</a><a href="/parceiros">Programa de parceiros</a>{cta.href !== '/parceiro' && <a href="/login?next=%2Fparceiro">Entrar</a>}</nav>
        {action}
      </div>
    </header>
    <main>
      <section className="partner-program__hero">
        <div className="partner-program__container">
          <div>
            <p className="partner-program__label">{content.audience}</p>
            <h1>{content.title}</h1>
            <p className="partner-program__intro">{content.description}</p>
            <div className="partner-program__actions">{action}<a href="#calculadora-ganhos">Simular ganhos <ArrowRight size={16} aria-hidden="true" /></a></div>
          </div>
          <img src={content.image} alt="" />
        </div>
      </section>
      <div className="partner-program__container">
        <section className="partner-program__section">
          <h2>Escolha como atender seus clientes</h2>
          <div className="partner-program__modes">
            <article><Store size={25} aria-hidden="true" /><div><h3>{modes.commercial}</h3><p>Ofereça serviços diretamente aos seus clientes. Faça orçamentos pelo painel e escolha como encaminhar o pagamento.</p></div></article>
            <article><Link2 size={25} aria-hidden="true" /><div><h3>{modes.affiliate}</h3><p>Compartilhe seu link exclusivo. O cliente inicia o atendimento e você pode receber comissão pelos serviços elegíveis.</p></div></article>
          </div>
        </section>
        <EarningsCalculator examples={earnings.items} loading={earnings.loading} failed={earnings.failed} />
        <section className="partner-program__section">
          <h2>O que você ganha com a parceria</h2>
          <div className="partner-program__benefits">{benefits.map(({ Icon, title, text }) =>
            <article key={title}><Icon size={21} aria-hidden="true" /><div><h3>{title}</h3><p>{text}</p></div></article>,
          )}</div>
        </section>
        <section className="partner-program__section">
          <h2>Serviços que você pode apresentar</h2>
          {availableServices.length > 0
            ? <div className="partner-program__services">{availableServices.map((service) =>
              <a key={service.code} href={service.href}><img loading="lazy" src={service.image} alt="" /><span>{service.label}<ArrowRight size={17} aria-hidden="true" /></span></a>,
            )}</div>
            : <p>{catalog.loading ? 'Consultando o catálogo…' : catalog.failed ? 'O catálogo está temporariamente indisponível.' : 'Confira os serviços publicados no catálogo.'}</p>}
          <a className="partner-program__text-link" href="/servicos">Ver catálogo completo <ArrowRight size={16} aria-hidden="true" /></a>
        </section>
        <section className="partner-program__section">
          <h2>Como começar</h2>
          <ol className="partner-program__steps">{steps.map((step, index) => <li key={step}><span aria-hidden="true">{index + 1}</span>{step}</li>)}</ol>
        </section>
        <section className="partner-program__section partner-program__faq">
          <h2>Dúvidas frequentes</h2>
          <div>{faq.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={19} aria-hidden="true" /></summary><p>{answer}</p></details>)}</div>
        </section>
        <section className="partner-program__final"><h2>Comece a oferecer documentação veicular</h2>{action}</section>
      </div>
    </main>
    <footer className="commercial-footer">
      <div><BrandLogo variant="footer" /><p>Plataforma de documentação veicular e apoio comercial.</p></div>
      <div className="commercial-footer-links"><a href="/servicos">Serviços</a><a href="/termos-de-uso">Termos de uso</a><a href="/politica-de-privacidade">Privacidade</a></div>
      <small>© {new Date().getFullYear()} {brand.siteName}. Informações sujeitas à análise do caso concreto.</small>
    </footer>
  </div>
}
