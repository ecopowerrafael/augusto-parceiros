export const financialStatusLabels: Record<string, string> = {
  PENDING: 'Pagamento pendente',
  PAID: 'Pagamento confirmado',
  REFUNDED: 'Pagamento estornado',
  CHARGEBACK: 'Pagamento contestado',
  DISPUTED: 'Pagamento em contestação',
}

export const paymentAttemptStatusLabels: Record<string, string> = {
  PENDING: 'Aguardando confirmação',
  ACTION_REQUIRED: 'Ação necessária',
  PROCESSED: 'Processado pelo provedor',
  APPROVED: 'Pagamento aprovado',
  REJECTED: 'Pagamento recusado',
  FAILED: 'Falha no pagamento',
  CANCELLED: 'Pagamento cancelado',
  CANCELED: 'Pagamento cancelado',
  REFUNDED: 'Pagamento estornado',
  CHARGEBACK: 'Pagamento contestado',
}

export const operationalStatusLabels: Record<string, string> = {
  AWAITING_PAYMENT: 'Aguardando pagamento',
  PAID: 'Pagamento confirmado',
  DOCUMENTATION_PENDING: 'Aguardando documentos',
  DOCUMENTS_RECEIVED: 'Documentos recebidos',
  IN_ANALYSIS: 'Em análise',
  IN_PROCESSING: 'Em processamento',
  AWAITING_INSPECTION: 'Aguardando vistoria',
  AWAITING_CSV: 'Aguardando CSV',
  PROTOCOLLED: 'Protocolado no Detran',
  COMPLETED: 'Concluído',
  SUSPENDED: 'Suspenso',
  DENIED: 'Indeferido',
  CANCELLED: 'Cancelado',
}

export const orderEventLabels: Record<string, string> = {
  ORDER_CREATED: 'Pedido criado',
  PAYMENT_CONFIRMED: 'Pagamento confirmado',
  PAYMENT_REFUNDED: 'Pagamento estornado',
  PAYMENT_CHARGEBACK: 'Pagamento contestado',
  STATUS_CHANGED: 'Atualização de andamento',
  DOCUMENT_RECEIVED: 'Documento recebido',
  DOCUMENT_SENT: 'Documento enviado para análise',
  DOCUMENT_APPROVED: 'Documento aprovado',
  DOCUMENT_REPLACEMENT_REQUIRED: 'Solicitação de substituição',
  DOCUMENT_REJECTED: 'Documento recusado',
  DOCUMENT_REQUESTED: 'Documento solicitado',
  POWER_OF_ATTORNEY_GENERATED: 'Procuração gerada',
}

export function financialStatusLabel(value: unknown) {
  return financialStatusLabels[String(value || '').toUpperCase()] || 'Situação financeira não informada'
}

export function paymentAttemptStatusLabel(value: unknown, method?: unknown) {
  if (String(method || '').toUpperCase() === 'PIX' && String(value || '').toUpperCase() === 'ACTION_REQUIRED') return 'Aguardando pagamento'
  return paymentAttemptStatusLabels[String(value || '').toUpperCase()] || 'Tentativa em acompanhamento'
}

export function operationalStatusLabel(value: unknown) {
  return operationalStatusLabels[String(value || '').toUpperCase()] || 'Em acompanhamento'
}

export function commercialOperationalStatusLabel(financialStatus: unknown, operationalStatus: unknown) {
  if (String(financialStatus || '').toUpperCase() === 'PAID' && String(operationalStatus || '').toUpperCase() === 'AWAITING_PAYMENT') return 'Aguardando análise'
  return operationalStatusLabel(operationalStatus)
}

export function orderEventLabel(value: unknown) {
  return orderEventLabels[String(value || '').toUpperCase()] || 'Movimentação do pedido'
}
