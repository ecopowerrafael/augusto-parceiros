import { useEffect, useState } from 'react'
import { ArrowRight, CheckCircle2, Network, ShieldCheck } from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { useBrand } from '../brand/BrandProvider'
import { api } from '../auth/api'
import { EarningsCalculator, type EarningsExample } from './PartnerGrowthPages'
import { RepresentativeEarningsCalculator } from '../auth/RepresentativeEarningsCalculator'
import './OpportunityPages.css'

type OpportunityKind = 'franchise' | 'representative'

function useEarningsExamples() {
  const [state, setState] = useState<{ items: EarningsExample[]; loading: boolean; failed: boolean }>({ items: [], loading: true, failed: false })
  useEffect(() => { void api<{ examples?: EarningsExample[] }>('/api/budgets/partner-earnings').then((result) => setState({ items: result.examples || [], loading: false, failed: false })).catch(() => setState({ items: [], loading: false, failed: true })) }, [])
  return state
}

function useRepresentativeCommission() {
  const [commission, setCommission] = useState<number | null>(null)
  useEffect(() => { void api<{ commissionAmountCents?: number }>('/api/public/representative-program').then((result) => setCommission(Number(result.commissionAmountCents || 0))).catch(() => setCommission(null)) }, [])
  return commission
}

const content: Record<OpportunityKind, { eyebrow: string; title: string; subtitle: string; imageAlt: string; cta: string; href: string; bullets: string[] }> = {
  franchise: {
    eyebrow: 'ALTERNATIVA DIGITAL DE NEGÓCIO',
    title: 'Seu próprio negócio no ramo de despachante veicular.',
    subtitle: 'Procurando uma franquia de despachante? Conheça uma alternativa digital de negócio, sem taxa de adesão à plataforma e com operação comercial configurável.',
    imageAlt: 'Rede de parceiros do setor automotivo',
    cta: 'Quero conhecer o programa',
    href: '/cadastro-parceiro',
    bullets: ['Apresente serviços publicados a clientes e parceiros.', 'Acompanhe encaminhamentos pelo painel autorizado.', 'Use uma operação digital sem promessa de renda garantida.'],
  },
  representative: {
    eyebrow: 'REPRESENTAÇÃO COMERCIAL AUTOMOTIVA',
    title: 'Construa sua própria rede de parceiros automotivos.',
    subtitle: 'Apresente a plataforma, acompanhe indicações e consulte projeções usando a comissão específica de representantes.',
    imageAlt: 'Representação comercial automotiva',
    cta: 'Quero ser representante',
    href: '/seja-representante/cadastro',
    bullets: ['Indique parceiros e clientes conforme as regras de atribuição.', 'Acompanhe serviços elegíveis pagos e concluídos.', 'Construa sua rede pelo celular ou computador.'],
  },
}

export function OpportunityPage({ kind }: { kind: OpportunityKind }) {
  const { brand } = useBrand()
  const page = content[kind]
  const partnerEarnings = useEarningsExamples()
  const representativeCommission = useRepresentativeCommission()
  const representative = kind === 'representative'
  return <div className="opportunity-page">
    <header className="opportunity-header"><a href="/" aria-label={`${brand.siteName}, início`}><BrandLogo /></a><nav><a href="/servicos">Serviços</a><a href="/parceiros">Parceiros</a><a href="/login">Minha conta</a></nav><a className="opportunity-header-cta" href={page.href}>{page.cta}<ArrowRight size={16} /></a></header>
    <main>
      <section className="opportunity-hero"><div className="opportunity-container"><div><p className="opportunity-eyebrow">{page.eyebrow}</p><h1>{page.title}</h1><p className="opportunity-lead">{page.subtitle}</p><div className="opportunity-actions"><a className="opportunity-button opportunity-button-primary" href={page.href}>{page.cta} <ArrowRight size={17} /></a><a className="opportunity-button opportunity-button-secondary" href="#simulador">Simular ganhos</a></div><small>Cadastro sujeito à análise. A operação comercial disponível atualmente está concentrada em São Paulo.</small></div><img src="/assets/partner.png" alt={page.imageAlt} /></div></section>
      <section className="opportunity-container opportunity-intro"><div><p className="opportunity-eyebrow">COMO FUNCIONA</p><h2>Uma estrutura para apresentar documentação veicular.</h2><p>Você apresenta a solução ao público que já atende. A plataforma concentra catálogo, contratação e acompanhamento, enquanto cada serviço segue sua configuração, documentação e análise.</p></div><div className="opportunity-benefits">{page.bullets.map((text) => <article key={text}><CheckCircle2 size={20} /><span>{text}</span></article>)}</div></section>
      <section className="opportunity-container opportunity-models"><article><Network size={24} /><h2>{representative ? 'Representante comercial' : 'Alternativa à franquia tradicional'}</h2><p>{representative ? 'Construa relações com oficinas, lojas, desmanches, autopeças e clientes. A comissão é específica do programa e depende de serviço elegível pago e concluído.' : 'A plataforma pode apoiar uma atuação comercial digital, sem anunciar contrato de franquia empresarial, habilitação profissional ou disponibilidade fora do catálogo.'}</p></article><article><ShieldCheck size={24} /><h2>Condições claras</h2><p>Não há promessa de renda, aprovação ou resultado. Vistorias, taxas e despesas externas podem ser tratadas separadamente quando necessárias.</p></article></section>
      {representative ? <RepresentativeEarningsCalculator commissionCents={representativeCommission} /> : <EarningsCalculator examples={partnerEarnings.items} loading={partnerEarnings.loading} failed={partnerEarnings.failed} anchorId="simulador" />}
      <section className="opportunity-container opportunity-faq"><h2>Perguntas frequentes</h2><details><summary>Existe uma renda garantida?</summary><p>Não. Toda projeção depende da atividade comercial, atribuição, elegibilidade, pagamento e conclusão dos serviços.</p></details><details><summary>A plataforma é um órgão público?</summary><p>Não. O Despachante.Autos é uma plataforma comercial; a decisão final dos procedimentos pertence aos órgãos competentes.</p></details><details><summary>Posso atuar fora de São Paulo?</summary><p>A operação inicial está concentrada em São Paulo. Interessados de outras regiões podem demonstrar interesse na expansão, sem promessa de disponibilidade imediata.</p></details></section>
      <section className="opportunity-final"><div className="opportunity-container"><h2>{representative ? 'Pronto para construir sua rede?' : 'Quer apresentar documentação veicular aos seus clientes?'}</h2><a className="opportunity-button opportunity-button-primary" href={page.href}>{page.cta} <ArrowRight size={17} /></a></div></section>
    </main>
    <footer className="commercial-footer"><div><BrandLogo variant="footer" /><p>{brand.description}</p></div><div className="commercial-footer-links"><a href="/servicos">Serviços</a><a href="/parceiros">Programa de parceiros</a><a href="/guias">Guias e informações</a><a href="/termos-de-uso">Termos de uso</a><a href="/politica-de-privacidade">Privacidade</a></div><small>© {new Date().getFullYear()} {brand.siteName}. Informações sujeitas à análise do caso concreto.</small></footer>
  </div>
}
