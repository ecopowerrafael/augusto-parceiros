import { useEffect, useState } from 'react'
import { BrandLogo } from '../components/BrandLogo'
import { useBrand } from '../brand/BrandProvider'
import { ServiceResultView } from '../simulator/ServiceResultView'
import './budgets.css'

type BudgetResponse = { budget?: { serviceName?: string; result?: Record<string, unknown>; status?: string; commercialNumber?: string; issuedAt?: string; validUntil?: string }; manualContact?: Record<string, unknown> }

export function BudgetRecoveryPage({ token }: { token: string }) {
  const { brand } = useBrand()
  const [data, setData] = useState<BudgetResponse | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { void fetch(`/api/budgets/public/${encodeURIComponent(token)}`, { credentials: 'include' }).then(async (response) => { const body = await response.json().catch(() => ({})); if (!response.ok) throw new Error(body.error === 'BUDGET_EXPIRED' ? 'Este orçamento expirou e não está mais disponível.' : body.error === 'BUDGET_NOT_FOUND' ? 'Orçamento não encontrado ou cancelado.' : 'Não foi possível recuperar o orçamento.'); setData(body) }).catch((reason) => setError(reason instanceof Error ? reason.message : 'Não foi possível recuperar o orçamento.')) }, [token])
  if (error) return <div className="commercial-budget-page"><header className="commercial-budget-header"><a href="/" aria-label={`${brand.siteName}, início`}><BrandLogo /></a></header><main className="commercial-budget-main"><section className="result-warning"><h1>Orçamento indisponível</h1><p>{error}</p><a className="auth-button auth-button-link" href="/servicos">Voltar aos serviços</a></section></main></div>
  if (!data?.budget) return <main className="commercial-budget-page"><header className="commercial-budget-header"><a href="/" aria-label={`${brand.siteName}, início`}><BrandLogo /></a></header><main className="commercial-budget-main"><p className="auth-muted">Carregando orçamento…</p></main></main>
  const result = data.budget.result || {}; const fields = Array.isArray(result.fields) ? result.fields as Array<Record<string, unknown>> : []
  return <div className="commercial-budget-page"><header className="commercial-budget-header"><a href="/" aria-label={`${brand.siteName}, início`}><BrandLogo /></a><a className="text-link" href="/servicos">← Ver serviços</a></header><main className="commercial-budget-main"><div className="commercial-budget-intro"><span>RECUPERAÇÃO DE ORÇAMENTO</span><h1>{data.budget.serviceName || `Orçamento ${brand.siteName}`}</h1><p>Este documento foi recuperado a partir do snapshot original.</p></div><ServiceResultView serviceName={data.budget.serviceName || `Orçamento ${brand.siteName}`} simulation={{ ...result, __presentationMode: 'budget', __budget: { commercialNumber: data.budget.commercialNumber, publicToken: token, issuedAt: data.budget.issuedAt, validUntil: data.budget.validUntil } }} fields={fields} manualContact={data.manualContact} presentationMode="budget" /></main></div>
}
