import React from 'react'
import { createRoot } from 'react-dom/client'
import { PartnerFinancialDashboard, type FinancialReport } from '../../../src/wallet/PartnerFinancialDashboard'
import '../../../src/styles.css'

// Somente demonstração local: nenhuma conexão com o banco, provedor ou pagamento.
const data: FinancialReport = {
  environment: 'TEST', period: { key: 'month', from: '2026-12-01', to: '2026-12-09', timeZone: 'America/Sao_Paulo' },
  company: { name: 'Oficina Horizonte · Demonstração', role: 'OWNER' }, wallet: { balanceCents: 16000, reservedCents: 0, spendableCents: 16000 },
  metrics: { earnedCents: 32000, walletCents: 16000, externalCents: 16000, withdrawnCents: 0, expectedCents: 7500, contracted: 3, completed: 2, averageCents: 16000 },
  monthly: [{ month: '2026-12', walletCents: 16000, externalCents: 16000 }],
  history: { page: 1, total: 2, totalPages: 1, kind: 'all', items: [
    { id: 'external:demo', type: 'EXTERNAL_SETTLED', title: 'Honorários recebidos externamente', description: 'Valor retido pelo parceiro ao pagar o pedido sem os honorários.', amountCents: 16000, walletImpact: false, occurredAt: '2026-12-08 16:20:00', orderId: 'demo-net', commercialNumber: 'OS-DEMO-000002', serviceName: 'Outras modificações', contractingMode: 'PARTNER_NET_PAYMENT' },
    { id: 'ledger:demo', type: 'COMMISSION_CREDIT', title: 'Honorários creditados na carteira', description: null, amountCents: 16000, walletImpact: true, occurredAt: '2026-12-05 14:30:00', orderId: 'demo-link', commercialNumber: 'OS-DEMO-000001', serviceName: 'Cadastro de motor', contractingMode: 'PARTNER_CUSTOMER_PAYMENT_LINK' },
  ] },
  orders: [
    { id: 'demo-pending', number: 'OS-DEMO-000003', service: 'Regularização de suspensão', plate: 'AAA1A23', financialStatus: 'PAID', operationalStatus: 'DOCUMENTATION_PENDING' },
    { id: 'demo-net', number: 'OS-DEMO-000002', service: 'Outras modificações', plate: 'BBB2B34', financialStatus: 'PAID', operationalStatus: 'COMPLETED' },
  ],
}
window.fetch = async (input) => {
  const url = new URL(String(input), window.location.origin)
  if (url.pathname === '/api/wallet/report') return new Response(JSON.stringify({ ...data, history: { ...data.history, kind: url.searchParams.get('kind') || 'all' } }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } })
}
createRoot(document.getElementById('root')!).render(<PartnerFinancialDashboard user={{ id: 'partner-demo', role: 'PARTNER', status: 'ACTIVE', name: 'Ana Demonstração', email: 'ana@example.invalid' }} view={new URLSearchParams(window.location.search).get('view') === 'wallet' ? 'wallet' : 'dashboard'} />)
