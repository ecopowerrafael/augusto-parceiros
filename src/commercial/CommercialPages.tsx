import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CheckCircle2, MessageCircle } from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { whatsappLink } from '../whatsapp'

type CatalogService = { code: string; name: string; slug?: string; short_description?: string | null; detailed_description?: string | null }

const serviceDefinitions = [
  { code: 'ENGINE_REGISTRATION', title: 'Cadastro de motor', description: 'Análise da substituição do motor, com orientação sobre identificação, documentos e próximos passos.', image: '/assets/service-motor.png', route: '/cadastro-de-motor' },
  { code: 'LOWERED_SUSPENSION', title: 'Regularização de suspensão', description: 'Orientação para veículos com suspensão rebaixada, elevada ou modificada, conforme a análise do caso.', image: '/assets/service-suspensao.png', route: '/suspensao-rebaixada' },
  { code: 'OTHER_MODIFICATIONS', title: 'Outras modificações veiculares', description: 'Avaliação de alterações como cor, combustível, blindagem, potência e outras modificações do catálogo.', image: '/assets/service-modificados.png', route: '/modificacoes-veiculares' },
  { code: 'WHEELS_TIRES', title: 'Rodas e pneus', description: 'Orientação especializada para alterações em rodas e pneus. A disponibilidade depende da configuração publicada.', image: '/assets/service-rodas.png', route: '/rodas-e-pneus' },
]

const wa = whatsappLink

function PageMeta({ title, description }: { title: string; description: string }) {
  useEffect(() => {
    document.title = `${title} | Doc Motor`
    const meta = document.querySelector('meta[name="description"]') || document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'description' }))
    meta.setAttribute('content', description)
    const canonical = document.querySelector('link[rel="canonical"]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'canonical' }))
    canonical.setAttribute('href', `${window.location.origin}${window.location.pathname}`)
  }, [title, description])
  return null
}

function CommercialHeader() {
  return <header className="commercial-header"><a href="/" aria-label="Doc Motor, início"><BrandLogo /></a><nav aria-label="Navegação comercial"><a href="/servicos">Serviços</a><a href="/#como-funciona">Como funciona</a><a href="/parceiros">Seja parceiro</a><a href="/#faq">Dúvidas</a><a className="commercial-header-cta" href="/servicos">Fazer meu orçamento <ArrowRight size={16} /></a></nav></header>
}

function CommercialFooter() {
  return <footer className="commercial-footer"><div><BrandLogo /><p>Documentação veicular com clareza, responsabilidade e direção.</p></div><div className="commercial-footer-links"><a href="/servicos">Serviços</a><a href="/parceiros">Seja parceiro</a><a href="/#contato">Contato</a><a href="/area-do-parceiro">Área do parceiro</a></div><small>© 2026 Doc Motor. A análise não representa garantia de aprovação pelo Detran.</small></footer>
}

function useCatalog() {
  const [catalog, setCatalog] = useState<CatalogService[] | null>(null)
  useEffect(() => { void fetch('/api/services/catalog').then((response) => response.ok ? response.json() as Promise<{ items: CatalogService[] }> : Promise.reject(new Error('catalog unavailable'))).then((body) => setCatalog(body.items || [])).catch(() => setCatalog([])) }, [])
  return catalog
}

export function CommercialServicesPage() {
  const catalog = useCatalog()
  const published = useMemo(() => new Set((catalog || []).map((item) => item.code)), [catalog])
  return <div className="commercial-page"><PageMeta title="Serviços de documentação veicular" description="Conheça os serviços Doc Motor para regularização de motores, suspensão e modificações veiculares." /><CommercialHeader /><main className="commercial-container"><section className="commercial-hero"><p className="commercial-eyebrow">SERVIÇOS DOC MOTOR</p><h1>Comece pelo seu caso.</h1><p>Escolha o serviço que mais se aproxima da alteração realizada. A análise usa as configurações publicadas e orienta quando o caso precisa de atendimento especializado.</p></section><section className="commercial-service-list" aria-label="Serviços disponíveis">{serviceDefinitions.map((service) => { const available = catalog !== null && published.has(service.code); return <article className="commercial-service-tile" key={service.code}><img src={service.image} alt="" loading="lazy" /><div><span className="commercial-service-code">{available ? 'DISPONÍVEL PARA ANÁLISE' : 'ATENDIMENTO ESPECIALIZADO'}</span><h2>{service.title}</h2><p>{service.description}</p>{available ? <a className="commercial-button commercial-button-primary" href={service.route}>Fazer meu orçamento <ArrowRight size={17} /></a> : <a className="commercial-button commercial-button-secondary" href={wa(`Olá, Doc Motor! Gostaria de falar sobre ${service.title}.`)}>Falar com um especialista <MessageCircle size={17} /></a>}</div></article> })}</section></main><CommercialFooter /></div>
}

export function CommercialServicePage({ serviceCode, title, description }: { serviceCode: string; title: string; description: string }) {
  const catalog = useCatalog(); const available = Boolean(catalog?.some((item) => item.code === serviceCode))
  return <div className="commercial-page"><PageMeta title={title} description={description} /><CommercialHeader /><main className="commercial-container"><section className="commercial-detail-hero"><p className="commercial-eyebrow">ORÇAMENTO DE SERVIÇO</p><h1>{title}</h1><p>{description}</p><div className="commercial-actions">{available ? <a className="commercial-button commercial-button-primary" href={serviceCode === 'ENGINE_REGISTRATION' ? '/orcamento/cadastro-de-motor' : serviceCode === 'LOWERED_SUSPENSION' ? '/orcamento/suspensao' : '/orcamento/outras-modificacoes'}>Fazer meu orçamento <ArrowRight size={17} /></a> : <a className="commercial-button commercial-button-primary" href={wa(`Olá, Doc Motor! Preciso de orientação sobre ${title}.`)}>Falar com um especialista <MessageCircle size={17} /></a>}<a className="commercial-button commercial-button-secondary" href="/servicos">Ver outros serviços</a></div></section><section className="commercial-detail-grid"><div><h2>Como funciona</h2><ol><li><CheckCircle2 />Informe os dados que você já possui.</li><li><CheckCircle2 />Receba uma análise orientativa.</li><li><CheckCircle2 />Veja a composição do orçamento quando aplicável.</li><li><CheckCircle2 />Converse com um especialista se o caso exigir avaliação individual.</li></ol></div><aside><strong>Importante</strong><p>As regras, documentos e valores dependem da configuração publicada e da análise do caso concreto. Não prometemos aprovação pelo Detran.</p></aside></section></main><CommercialFooter /></div>
}

export function PartnerCommercialPage() {
  return <div className="commercial-page"><PageMeta title="Seja parceiro Doc Motor" description="Transforme documentação veicular em uma nova fonte de renda com a parceria Doc Motor." /><CommercialHeader /><main className="commercial-container"><section className="commercial-partner-hero"><p className="commercial-eyebrow">PARA EMPRESAS DO SETOR AUTOMOTIVO</p><h1>Transforme documentação veicular em uma nova fonte de renda.</h1><p>Desmanches, autopeças, oficinas e empresas automotivas podem apresentar uma solução mais completa aos seus clientes. Cadastre seu interesse e aguarde a avaliação administrativa.</p><a className="commercial-button commercial-button-primary" href="/cadastro-parceiro">Quero ser parceiro Doc Motor <ArrowRight size={17} /></a></section><section className="commercial-detail-grid"><div><h2>Uma parceria com orientação</h2><p>Você indica o atendimento e a equipe Doc Motor conduz a análise documental conforme as condições aprovadas. A futura área do parceiro será liberada após aprovação.</p></div><aside><strong>Sem promessas indevidas</strong><p>Condições comerciais, comissões e acesso à plataforma dependem da análise e aprovação administrativa.</p></aside></section></main><CommercialFooter /></div>
}
