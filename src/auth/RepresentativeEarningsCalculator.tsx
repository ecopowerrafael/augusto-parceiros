import { useMemo, useState } from 'react'
import { ArrowRight, Calculator } from 'lucide-react'
import './RepresentativeEarningsCalculator.css'

type ProjectionRow = {
  month: number
  partners: number
  partnerServices: number
  directServices: number
  totalServices: number
  monthlyCommissionCents: number
  cumulativeCommissionCents: number
}

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const formatCents = (cents: number) => money.format(cents / 100)
const integerValue = (value: string, fallback: number, max: number) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.min(max, Math.max(0, Math.trunc(parsed))) : fallback
}

export function RepresentativeEarningsCalculator({ commissionCents }: { commissionCents: number | null }) {
  const [newPartners, setNewPartners] = useState('10')
  const [servicesPerPartner, setServicesPerPartner] = useState('5')
  const [directServices, setDirectServices] = useState('10')
  const [directGrowth, setDirectGrowth] = useState(false)
  const partnerCount = integerValue(newPartners, 10, 1000)
  const serviceCount = integerValue(servicesPerPartner, 5, 1000)
  const directCount = integerValue(directServices, 10, 1000)
  const projections = useMemo<ProjectionRow[]>(() => {
    if (commissionCents == null) return []
    let cumulativeCommissionCents = 0
    return Array.from({ length: 12 }, (_, index) => {
      const month = index + 1
      const partners = partnerCount * month
      const monthlyDirectServices = directGrowth ? directCount * month : directCount
      const partnerServices = partners * serviceCount
      const totalServices = partnerServices + monthlyDirectServices
      const monthlyCommissionCents = totalServices * commissionCents
      cumulativeCommissionCents += monthlyCommissionCents
      return { month, partners, partnerServices, directServices: monthlyDirectServices, totalServices, monthlyCommissionCents, cumulativeCommissionCents }
    })
  }, [commissionCents, directCount, directGrowth, partnerCount, serviceCount])
  const projectionAt = (month: number) => projections[month - 1]
  const maxMonthlyCommission = Math.max(...projections.map((row) => row.monthlyCommissionCents), 1)
  const goalText = partnerCount === 22
    ? 'Imagine conquistar um novo parceiro por dia útil. Enquanto você conquista novos parceiros, os anteriores continuam gerando oportunidades de comissões.'
    : 'Imagine conquistar apenas um novo parceiro a cada três dias. Enquanto você conquista novos parceiros, os anteriores continuam gerando oportunidades de comissões.'
  const setNumber = (setter: (value: string) => void, value: string, fallback: number) => setter(String(integerValue(value, fallback, 1000)))

  return <section id="simulador" className="representative-earnings" aria-labelledby="representative-earnings-title">
    <div className="representative-earnings__header">
      <Calculator size={27} aria-hidden="true" />
      <p className="representative-earnings__label">PROJEÇÃO DE CRESCIMENTO</p>
      <h2 id="representative-earnings-title">Pequenas metas. Grandes possibilidades.</h2>
      <p>{goalText}</p>
      <p className="representative-earnings__note">Projeção condicionada à permanência da rede ativa, produtividade e conclusão dos serviços. Não representa garantia de renda.</p>
    </div>
    {commissionCents == null ? <p className="representative-earnings__status" role="status">A comissão vigente está indisponível para a simulação no momento.</p> : <>
      <div className="representative-earnings__top">
        <label>Novos parceiros por mês<input aria-label="Novos parceiros por mês" type="number" min="0" max="1000" step="1" value={newPartners} onChange={(event) => setNewPartners(event.target.value)} onBlur={() => setNumber(setNewPartners, newPartners, 10)} /></label>
        <label>Serviços mensais por parceiro<input aria-label="Serviços mensais por parceiro" type="number" min="0" max="1000" step="1" value={servicesPerPartner} onChange={(event) => setServicesPerPartner(event.target.value)} onBlur={() => setNumber(setServicesPerPartner, servicesPerPartner, 5)} /></label>
        <label>Serviços diretos por mês<input aria-label="Serviços diretos por mês" type="number" min="0" max="1000" step="1" value={directServices} onChange={(event) => setDirectServices(event.target.value)} onBlur={() => setNumber(setDirectServices, directServices, 10)} /></label>
        <label className="representative-earnings__checkbox"><input type="checkbox" checked={directGrowth} onChange={(event) => setDirectGrowth(event.target.checked)} /><span><strong>Crescer serviços diretos</strong><small>Hipótese de simulação: os serviços diretos iniciais também são multiplicados pelo mês.</small></span></label>
        <button className="representative-earnings__goal" type="button" onClick={() => setNewPartners('22')}>Simular um novo parceiro por dia útil <ArrowRight size={16} aria-hidden="true" /></button>
        <div className="representative-earnings__commission"><span>Comissão vigente para representantes</span><strong>{formatCents(commissionCents)} por serviço</strong><small>Aplicada somente a serviços pagos e concluídos elegíveis.</small></div>
      </div>
      <div className="representative-earnings__milestones" aria-label="Projeções acumuladas">
        {[3, 6, 12].map((month) => { const row = projectionAt(month); return <article key={month}><span>{month} meses</span><strong>{formatCents(row.monthlyCommissionCents)}</strong><small>{row.partners} parceiros ativos · {row.totalServices} serviços no mês</small></article> })}
      </div>
      <div className="representative-earnings__chart-block"><div className="representative-earnings__chart-heading"><div><strong>Evolução mensal</strong><small>Comissão mensal projetada</small></div><output aria-live="polite">{formatCents(projectionAt(12).cumulativeCommissionCents)} acumulados em 12 meses</output></div><div className="representative-earnings__chart" role="img" aria-label="Gráfico de evolução mensal das comissões">{projections.map((row) => <div className="representative-earnings__chart-column" key={row.month}><span style={{ height: `${Math.max(5, (row.monthlyCommissionCents / maxMonthlyCommission) * 100)}%` }} title={`Mês ${row.month}: ${formatCents(row.monthlyCommissionCents)}`} /><small>M{row.month}</small></div>)}</div></div>
      <div className="representative-earnings__table-wrap"><table className="representative-earnings__table"><caption>Tabela mensal de parceiros, serviços e comissões</caption><thead><tr><th>Mês</th><th>Parceiros ativos</th><th>Serviços</th><th>Comissão mensal</th><th>Total acumulado</th></tr></thead><tbody>{projections.map((row) => <tr key={row.month}><th scope="row">{row.month}</th><td>{row.partners}</td><td>{row.totalServices}<small>{row.partnerServices} rede · {row.directServices} diretos</small></td><td>{formatCents(row.monthlyCommissionCents)}</td><td>{formatCents(row.cumulativeCommissionCents)}</td></tr>)}</tbody></table></div>
      <small className="representative-earnings__disclaimer">Os valores são projeções matemáticas com base na comissão vigente dos representantes. Serviços precisam ser elegíveis, pagos e concluídos; produtividade, atribuição e regras comerciais podem variar.</small>
    </>}
  </section>
}
