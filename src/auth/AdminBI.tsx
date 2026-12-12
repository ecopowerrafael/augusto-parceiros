import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, Banknote, BarChart3, ChartNoAxesCombined, ChevronLeft, ChevronRight, CircleDollarSign, Filter, Info, Landmark, ListFilter, RefreshCw, Users, Wallet, X } from 'lucide-react'
import { api, type ApiResult } from './api'
import { useBrand } from '../brand/BrandProvider'
import './admin-bi.css'

type Row = { label: string } & Record<string, number|null>
type Ranking = {label:string;contracts:number;revenue:number;conversion:number;earnings:number}
type Report = {
  period: { from:string; to:string }; environment:string; monthly:boolean
  stats: Record<string,number|null>
  cash: Row[]|null; byService: {label:string; revenue:number}[]|null; methods: {label:string; revenue:number}[]|null
  origins: {label:string; contracts:number}[]|null; registrationsByTime: Row[]|null; activity: Row[]|null
  rankings: Record<string,Ranking[]|null>
  unavailable?:string[]; requestId?:string
}
type Item = { id:string; label:string; cents:number|null }
type List = { items:Item[]; more:boolean; area:string }
type Filters = Record<string,string>
const periods = { today:'Hoje',yesterday:'Ontem','7days':'Últimos 7 dias','30days':'Últimos 30 dias',month:'Este mês',previousMonth:'Mês anterior',year:'Este ano',custom:'Personalizado' }
const modes = { CLIENT_CHECKOUT:'Cliente',PARTNER_CUSTOMER_PAYMENT_LINK:'Link do parceiro',PARTNER_NET_PAYMENT:'Pagamento líquido' }
const names:Record<string,string> = {
  gross:'Recebimentos brutos',own:'Receita própria',result:'Resultado operacional',ticket:'Ticket médio',pending:'A receber',
  taxes:'Taxas públicas',thirdParty:'Terceiros',honoraria:'Honorários na plataforma',commissions:'Comissões previstas',
  fees:'Tarifas Mercado Pago',external:'Honorários externos',refunds:'Estornos',disputes:'Chargebacks',
  obligations:'Obrigações em carteira',free:'Saldo disponível',reserved:'Saldo reservado',withdrawn:'Saques pagos',
  partnerCredits:'Honorários creditados',repCredits:'Comissões creditadas',payments:'Pagamentos confirmados',
  approvals:'Parceiros em análise',review:'Documentos para revisão',inProgress:'Pedidos em aberto',requests:'Solicitações de saque',
  unpaid:'Pagamentos pendentes',due:'Documentos a vencer em 7 dias',failures:'Falhas de envio no período',
  partners:'Parceiros ativos',newPartners:'Novos parceiros',agents:'Representantes ativos',newAgents:'Novos representantes',
  direct:'Novos clientes diretos',referred:'Novos clientes indicados',conversion:'Conversão',contracted:'Contratados',completed:'Concluídos',
  quotes:'Orçamentos',converted:'Contratações',paidQuotes:'Pagamentos',doneQuotes:'Conclusões',
  missingFees:'Sem tarifa registrada',unclassified:'Valores sem composição completa',
  DIRECT:'Direto',AFFILIATE_REFERRAL:'Indicação de parceiro',PARTNER_QUOTE:'Orçamento do parceiro',REPRESENTATIVE:'Indicação direta do representante',
  UNKNOWN:'Sem identificação',CARD:'Cartão',PIX:'Pix',
}
const links:Record<string,string> = { withdrawals:'saques',budgets:'orcamentos',notifications:'notificacoes',agents:'representantes',newAgents:'representantes',direct:'clientes',referred:'clientes' }
const format = new Intl.NumberFormat('pt-BR',{currency:'BRL',style:'currency'})
const brl = (value:number|null) => value===null?'—':format.format(value/100)
const dateLabel = (iso:string) => iso.split('-').reverse().join('/')
const base = '/api/admin/bi?'
const search = (filters:Filters) => new URLSearchParams(Object.entries(filters).filter(([,v])=>v)).toString()

function useReport<T extends ApiResult>(path:string,delay=0,revision=0):{ data?:T; failed?:boolean }{
  const [result,setResult]=useState<{ path:string; data?:T; failed?:boolean }>()
  useEffect(()=>{
    if(!path)return
    const controller=new AbortController()
    const timer=window.setTimeout(()=>{
      api<T>(base+path,{signal:controller.signal}).then(data=>{
        if(!controller.signal.aborted) setResult({path,data})
      }).catch(()=>{if(!controller.signal.aborted) setResult({path,failed:true})})
    },delay)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[path,delay,revision])
  return result?.path===path?result:{}
}

function Lookup({field,title,value,onChange}:{field:string;title:string;value:string;onChange:(id:string)=>void}){
  const [term,setTerm]=useState('')
  const [selected,setSelected]=useState<Item>()
  const [open,setOpen]=useState(false)
  const {data,failed}=useReport<List>(open?search({lookup:field,search:term}):'',220)
  return <div className="bi-lookup" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}} onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}>
    <label>{title}<input type="search" placeholder="Todos" maxLength={80} value={value?selected?.label||'':term} onFocus={e=>{setOpen(true);e.target.select()}} onChange={e=>{onChange('');setTerm(e.target.value);setOpen(true)}} /></label>
    {open&&<div className="bi-options"><button type="button" onClick={()=>{onChange('');setTerm('');setOpen(false)}}>Todos</button>
      {data?.items.map(item=><button type="button" key={item.id} onClick={()=>{setSelected(item);onChange(item.id);setTerm('');setOpen(false)}}>{item.label}</button>)}
      {failed?'Consulta indisponível':!data?'Buscando…':!data.items.length?'Nenhum resultado':data.items.length===30?'Digite para refinar a busca':''}
    </div>}
  </div>
}

function Card({title,note,children}:{title:string;note?:string;children:ReactNode}){
  return <section className="bi-card"><h3>{title}</h3>{note&&<small>{note}</small>}{children}</section>
}

function Bars<K extends string>({rows,field,currency=false}:{rows:({label:string}&Record<K,number>)[]|null;field:K;currency?:boolean}){
  if(rows===null)return <p>Gráfico indisponível.</p>
  const max=Math.max(1,...rows.map(r=>Math.abs(r[field])))
  return rows.length?<div className="bi-bars">{rows.map((row,i)=><div key={i}>
    <span>{names[row.label]||row.label}</span><b>{currency?brl(row[field]):row[field]}</b>
    <i><em style={{width:Math.abs(row[field])/max*100+'%'}}/></i>
  </div>)}</div>:<p>Sem registros no período.</p>
}

function Trend({rows,series,currency=false}:{rows:Row[]|null;series:Record<string,string>;currency?:boolean}){
  if(rows===null)return <p>Gráfico indisponível.</p>
  if(!rows.length)return <p>Sem registros no período.</p>
  const keys=Object.keys(series)
  const values=rows.flatMap(r=>keys.map(k=>r[k]??0))
  const min=Math.min(0,...values),max=Math.max(1,...values)
  const x=(i:number)=>rows.length===1?260:12+496*i/(rows.length-1)
  const y=(v:number|null)=>14+(max-(v??0))*134/(max-min)
  const print=(v:number|null)=>v===null?'—':currency?brl(v):String(v)
  return <>
    <div className="bi-legend">{keys.map(k=><span key={k}>{series[k]}</span>)}</div>
    <svg className="bi-chart" viewBox="0 0 520 174" role="img" aria-label={Object.values(series).join(' e ')}>
      {[0,1,2,3,4].map(i=><line key={i} x1="12" x2="508" y1={14+33.5*i} y2={14+33.5*i} stroke="#e5ebf3" strokeDasharray="4 4"/>)}
      {min<0&&<line x1="12" x2="508" y1={y(0)} y2={y(0)} stroke="#8693a8"/>}
      {keys.map((k,j)=><g key={k} fill={['var(--bi-accent)','var(--bi-gold)','#13897c'][j]}>
        {rows.map((row,i)=>row[k]!=null&&<g key={i}>
          {i>0&&rows[i-1][k]!=null&&<line x1={x(i-1)} y1={y(rows[i-1][k])} x2={x(i)} y2={y(row[k])} stroke={['var(--bi-accent)','var(--bi-gold)','#13897c'][j]} strokeWidth="3"/>}
          <circle cx={x(i)} cy={y(row[k])} r={rows.length>32?2.5:4}><title>{dateLabel(row.label)} · {series[k]} · {print(row[k])}</title></circle>
        </g>)}
      </g>)}
      {rows.map((row,i)=>i%Math.ceil(rows.length/6)===0&&<text key={i} x={x(i)} y="170" textAnchor={i===0?'start':i>=rows.length-2?'end':'middle'}>{row.label.length===7?row.label.slice(5)+'/'+row.label.slice(2,4):dateLabel(row.label).slice(0,5)}</text>)}
    </svg>
    <details><summary>Valores por data</summary><div className="bi-series">{rows.map(r=><div key={r.label}><b>{dateLabel(r.label)}</b>{keys.map(k=><span key={k}>{print(r[k])}</span>)}</div>)}</div></details>
  </>
}

function Detail({metric,query,close}:{metric:string;query:string;close:()=>void}){
  const modal=useRef<HTMLDialogElement>(null)
  const [page,setPage]=useState(1)
  const key=metric==='ticket'?'gross':metric==='conversion'?'converted':metric
  const {data,failed}=useReport<List>(query+'&detail='+key+'&page='+page)
  useEffect(()=>{const dialog=modal.current;dialog?.showModal();return ()=>dialog?.close()},[])
  return <dialog className="bi-dialog" ref={modal} onCancel={close} aria-label={names[key]}>
    <header><h3>{names[key]}</h3><button type="button" aria-label="Fechar" onClick={close}><X size={17}/></button></header>
    {failed?<p role="alert">Falha ao carregar detalhes.</p>:!data?<p>Carregando…</p>:<>
      <div className="bi-list">{!data.items.length&&<p>Nenhum registro encontrado.</p>}{data.items.map((r,i)=><a key={i} href={'/admin/'+(data.area==='orders'?'servicos-solicitados/'+encodeURIComponent(r.id):links[key]||links[data.area]||'parceiros')}>
        <span>{r.label}</span>{r.cents!==null&&<b>{brl(r.cents)}</b>}<ArrowUpRight size={15}/>
      </a>)}</div>
      <footer><button disabled={page===1} onClick={()=>setPage(page-1)}><ChevronLeft size={16}/>Anterior</button>Página {page}<button disabled={!data.more} onClick={()=>setPage(page+1)}>Próxima<ChevronRight size={16}/></button></footer>
    </>}
  </dialog>
}

const defaults={period:'month'}
export function AdminBI(){
  const {brand}=useBrand()
  const [filters,setFilters]=useState<Filters>(defaults)
  const [metric,open]=useState('')
  const [sort,sortBy]=useState('revenue')
  const [refresh,reload]=useState(0)
  const [expanded,toggle]=useState(false)
  const update=(field:string,value:string)=>setFilters(prev=>({...prev,[field]:value}))
  const query=search({...filters,sort})
  const invalid=filters.period==='custom'&&(!filters.from||!filters.to||filters.from>filters.to)
  const {data,failed}=useReport<Report>(invalid?'':query,0,refresh)
  const stats=data?.stats||{}
  const unavailable=(key:string)=>data?.unavailable?.includes(key)
  const value=(key:string,monetary=true)=>unavailable(key)?'Indisponível':monetary?brl(stats[key]):stats[key]??'—'
  const metricRow=(key:string,monetary=true)=><button type="button" className="bi-row" key={key} disabled={unavailable(key)} onClick={()=>open(key)}>
    <span>{names[key]}</span><b>{value(key,monetary)}</b><ChevronRight size={14}/></button>
  const blocks=[
    ['Receita e repasses',['taxes','thirdParty','honoraria','commissions','fees','external']],
    ['Carteiras e saques',['obligations','free','reserved','withdrawn','partnerCredits','repCredits']],
    ['Cobranças e reversões',['pending','refunds','disputes','payments','missingFees','unclassified']],
  ] as const
  const metrics=[
    ['gross',Banknote,'Entradas na plataforma'],['own',Landmark,'Após taxas públicas e terceiros'],
    ['result',ChartNoAxesCombined,stats.missingFees?'Parcial · faltam tarifas':'Antes de custos indiretos'],['ticket',CircleDollarSign,'Por pagamento confirmado'],
  ] as const
  const interval=data?.monthly?'Mensal':'Diário'
  const group=(label:string,Icon:typeof Users)=><h2><Icon size={19}/>{label}</h2>
  return <div className="admin-bi">
    <header className="bi-head">
      <div><small>{brand.siteName} · Administração</small><h1>Visão executiva</h1></div>
      <div className="bi-controls">
        <select value={filters.period} aria-label="Período" onChange={e=>setFilters({...filters,period:e.target.value,from:'',to:''})}>
          {Object.entries(periods).map(([k,v])=><option key={k} value={k}>{v}</option>)}
        </select>
        <button type="button" aria-expanded={expanded} onClick={()=>toggle(!expanded)}><Filter size={15}/>Filtros {['service','partner','representative','mode'].filter(k=>filters[k]).length||''}</button>
        <button type="button" aria-label="Atualizar" onClick={()=>reload(refresh+1)}><RefreshCw size={15}/></button>
      </div>
    </header>
    {filters.period==='custom'&&<div className="bi-controls">{['from','to'].map((k,i)=><label key={k}>{i?'Até':'De'}<input type="date" min="2020-01-01" max="2099-12-31" value={filters[k]||''} onChange={e=>update(k,e.target.value)}/></label>)}</div>}
    <div className="bi-filters" hidden={!expanded}>
      {Object.entries({service:'Serviço',partner:'Parceiro',representative:'Representante'}).map(([k,title])=><Lookup key={k} field={k} title={title} value={filters[k]} onChange={id=>update(k,id)}/>)}
      <label>Contratação<select value={filters.mode||''} onChange={e=>update('mode',e.target.value)}><option value="">Todas</option>{Object.entries(modes).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
      <button onClick={()=>{setFilters(defaults);toggle(false)}}>Limpar</button>
    </div>
    {invalid?<p>Escolha as datas de início e fim em ordem cronológica.</p>:failed?<p role="alert">Não foi possível consultar o painel. Confira o período e tente atualizar.</p>:!data?<p role="status">Carregando indicadores…</p>:<>
      <div className="bi-meta"><span>{dateLabel(data.period.from)} – {dateLabel(data.period.to)} · São Paulo · {data.environment==='PRODUCTION'?'Produção':'Teste'}</span>
        <details><summary><Info size={14}/> Critérios de cálculo</summary><p>Entradas brutas pela confirmação do pagamento. Receita própria exclui taxas públicas e terceiros. Resultado operacional deduz honorários financiados pela plataforma, comissões previstas e tarifas registradas. Não representa lucro líquido. Reversões pela data do evento, separadas do resultado. Retenções externas não entram no caixa.</p>
        <p>Carteiras e pendências mostram a posição atual. Saldo livre mais reservas compõe a obrigação. Saques pagos e créditos líquidos de reversões seguem a data do lançamento. Carteiras e saques usam apenas os titulares selecionados. Cadastros e falhas de envio abrangem toda a instalação no período.</p>
        <p>Contratações e conclusões usam suas próprias datas. Funil e rankings acompanham os orçamentos emitidos no período até hoje. A modalidade filtra a conversão, pois o orçamento ainda não tem modalidade. Gráficos mostram apenas datas com movimento.</p></details>
      </div>
      {!!data.unavailable?.length&&<p role="status" className="bi-warning">Alguns indicadores estão indisponíveis. Atualize o painel para tentar novamente. Referência {data.requestId}</p>}
      <div className="bi-kpis">{metrics.map(([k,Icon,note])=><button key={k} disabled={unavailable(k)} onClick={()=>open(k)}>
        <span><Icon size={18}/>{names[k]}<ArrowUpRight size={14}/></span><strong>{value(k)}</strong><small>{unavailable(k)?'Falha na consulta':note}</small>
      </button>)}</div>
      {stats.payments===0&&<p>Nenhum recebimento confirmado no período.</p>}
      {!!stats.unclassified&&<p role="status">Receita e resultado indisponíveis por falta de detalhamento em {stats.unclassified} pagamento(s). Os repasses exibem apenas valores identificados.</p>}
      <div className="bi-pair bi-main">
        <Card title="Fluxo de recebimentos" note={interval+' · valores em reais'}><Trend rows={data.cash} series={{gross:'Entradas',operating:'Resultado operacional'}} currency/></Card>
        <Card title="Central operacional" note="Posição atual e falhas do período">{['approvals','review','inProgress','requests','unpaid','due','failures'].map(k=>metricRow(k,false))}</Card>
      </div>
      {group('Composição financeira',Wallet)}
      <div className="bi-trio">{blocks.map(([title,keys])=><Card key={title} title={title}>{keys.map(k=>metricRow(k,!['payments','missingFees','unclassified'].includes(k)))}</Card>)}</div>
      <div className="bi-trio">
        <Card title="Recebimentos por serviço" note="Até 10 maiores entradas"><Bars rows={data.byService} field="revenue" currency/></Card>
        <Card title="Entradas e obrigações" note="Composição dos recebimentos"><Bars field="value" currency rows={unavailable('gross')?null:['result','taxes','thirdParty','honoraria','commissions','fees'].filter(k=>stats[k]!=null).map(k=>({label:k,value:stats[k]??0}))}/></Card>
        <Card title="Meios de pagamento" note="Valores confirmados"><Bars rows={data.methods} field="revenue" currency/></Card>
      </div>
      {group('Relacionamento e conversão',Users)}
      <div className="bi-trio">
        <Card title="Clientes e rede">{['partners','newPartners','agents','newAgents','direct','referred'].map(k=>metricRow(k,false))}</Card>
        <Card title="Funil de orçamentos" note="Orçamentos emitidos no período">
          {unavailable('conversion')?<p>Conversão indisponível.</p>:<>
            <button className="bi-rate" onClick={()=>open('conversion')}>{stats.conversion===null?'—':stats.conversion.toLocaleString('pt-BR')+'%'} <span>de conversão</span></button>
            {['quotes','converted','paidQuotes','doneQuotes'].map(k=><div key={k}>{metricRow(k,false)}<div className="bi-track"><em style={{width:100*(stats[k]||0)/(stats.quotes||1)+'%'}}/></div></div>)}
          </>}
        </Card>
        <Card title="Origem das contratações"><Bars rows={data.origins} field="contracts"/>{['contracted','completed'].map(k=>metricRow(k,false))}</Card>
      </div>
      <div className="bi-pair">
        <Card title="Evolução de cadastros" note={interval}><Trend rows={data.registrationsByTime} series={{clients:'Clientes',partners:'Parceiros',agents:'Representantes'}}/></Card>
        <Card title="Desempenho comercial" note={interval}><Trend rows={data.activity} series={{contracts:'Contratados',completed:'Concluídos'}}/></Card>
      </div>
      <div className="bi-head">{group('Destaques da rede',BarChart3)}<div className="bi-controls"><ListFilter size={16}/><select aria-label="Ordenar rankings" value={sort} onChange={e=>sortBy(e.target.value)}>
        {Object.entries({revenue:'Faturamento',contracts:'Serviços',conversion:'Conversão',earnings:'Repasses'}).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select></div></div>
      <div className="bi-pair">{Object.entries(data.rankings).map(([kind,rows])=><Card key={kind} title={kind==='partner'?'Parceiros':'Representantes'} note="Top 10 · por orçamento emitido no período">
        {rows===null?<p>Ranking indisponível.</p>:!rows.length?<p>Sem registros no período.</p>:<table><thead><tr><th>Nome</th><th>Serviços</th><th>Recebido</th><th>Conv.</th><th>{kind==='partner'?'Honorários':'Comissões'}</th></tr></thead>
          <tbody>{rows.map((r,i)=><tr key={i}><td>{r.label}</td><td>{r.contracts}</td><td>{brl(r.revenue)}</td><td>{r.conversion}%</td><td>{brl(r.earnings)}</td></tr>)}</tbody></table>}
      </Card>)}</div>
      {metric&&<Detail metric={metric} query={query} close={()=>open('')}/>}
    </>}
  </div>
}
