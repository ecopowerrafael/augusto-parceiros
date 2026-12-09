import React from 'react'
import { createRoot } from 'react-dom/client'
import { AdminOrderDetailPage } from '../../../src/orders/AdminOrderDetailPage'
import '../../../src/styles.css'

// Fixture local, sem banco, documentos privados ou chamadas a provedores.
const payload = {
  order: { id: 'test-order', commercialNumber: 'OS-DEMONSTRAÇÃO-29', serviceName: 'Cadastro de motor', vehiclePlate: 'ABC1D23', clientName: 'Cliente Fictício', financialStatus: 'PAID', operationalStatus: 'IN_PROCESSING', totalCents: 11200, contractingMode: 'PARTNER_NET_PAYMENT', partner: { trade_name: 'Parceiro Fictício' }, representative: { name: 'Representante Fictício' }, financialSnapshot: { grossCommercialCents: 16000, partnerHonorariaCents: 4800, externallyRetainedCents: 4800 }, commissionSnapshot: { representative: { userId: 'rep-test', enabled: true, amountCents: 7500 } }, pricingSnapshot: { items: [{ name: 'Serviço contratado', total_cents: 16000 }] } },
  requests: [
    { id: 'crlv', documentCode: 'VEHICLE_REGISTRATION', documentName: 'CRLV — Documento do veículo', requirementType: 'REQUIRED', status: 'APPROVED' },
    { id: 'cnh', documentCode: 'OWNER_IDENTIFICATION', documentName: 'CNH — Identificação do proprietário', requirementType: 'REQUIRED', status: 'APPROVED' },
    { id: 'power', documentCode: 'POWER_OF_ATTORNEY_SIGNED', documentName: 'Procuração assinada', requirementType: 'REQUIRED', status: 'RECEIVED', requiresSignature: true },
  ],
  documents: [], payments: [], events: [{ id: 'event-1', event_type: 'PAYMENT_CONFIRMED', created_at: '2026-12-09 12:00:00' }], tasks: [{ id: 'task-1', title: 'Conferir procuração assinada', status: 'OPEN' }], ledger: [], transitions: ['PROTOCOLLED', 'COMPLETED', 'SUSPENDED'], operationalData: { data: { partes: { nome: 'Proprietário Fictício' } }, sourceMetadata: {}, humanReviewStatus: 'REVIEWED' }, checklist: { pendingCount: 0, futurePendingCount: 0 }, journey: {}, nextAction: { label: 'Conferir os documentos recebidos', detail: 'A procuração assinada aguarda conferência administrativa.' },
}
window.fetch = async (input) => {
  const url = String(input)
  const body = url.includes('/api/orders/admin/test-order') ? payload : url.includes('/documents/operational') ? { documents: [], requests: payload.requests, recipients: [] } : {}
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
}
createRoot(document.getElementById('root')!).render(<AdminOrderDetailPage user={{ id: 'admin-test', name: 'Administrador Fictício', email: 'test@example.test', role: 'ADMINISTRATOR', status: 'ACTIVE' }} orderId="test-order" />)
