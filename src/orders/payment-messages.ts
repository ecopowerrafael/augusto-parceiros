export type PaymentPresentationKind = 'success' | 'pending' | 'declined' | 'technical' | 'cancelled' | 'refunded' | 'chargeback'

export type PaymentPresentation = {
  kind: PaymentPresentationKind
  icon: string
  title: string
  description: string
  guidance: string
  retryable: boolean
  celebrate: boolean
}

type PaymentMessageInput = { status?: unknown; statusDetail?: unknown; errorCode?: unknown; financialStatus?: unknown }

const normalize = (value: unknown) => String(value || '').trim().toUpperCase()

const declinedByDetail: Record<string, string> = {
  OTHE: 'O pagamento foi recusado pelo provedor. Confira os dados e tente novamente.',
  CALL: 'A operadora precisa autorizar esta transação. Use outro cartão ou fale com a operadora.',
  FUND: 'O cartão não possui saldo ou limite suficiente. Confira o limite ou use outro cartão.',
  SECU: 'O código de segurança não foi aceito. Confira os dados do cartão e tente novamente.',
  EXPI: 'A data de vencimento não foi aceita. Confira os dados ou use outro cartão.',
  FORM: 'Os dados do cartão não foram aceitos. Confira o preenchimento e tente novamente.',
  CARD: 'Os dados do cartão estão incompletos. Revise o formulário e tente novamente.',
  INST: 'As parcelas escolhidas não estão disponíveis para este cartão.',
  DUPL: 'O provedor identificou uma tentativa duplicada. Aguarde a atualização antes de tentar novamente.',
  LOCK: 'Este cartão está temporariamente bloqueado para a transação. Use outro cartão.',
  CTNA: 'Este tipo de cartão não é aceito para a transação.',
  ATTE: 'O limite de tentativas do cartão foi atingido. Use outro cartão ou tente mais tarde.',
  BLAC: 'A transação não foi autorizada pelos controles de segurança do provedor.',
  UNSU: 'Este meio de pagamento não é compatível com a transação.'
}

export function getPaymentPresentation({ status, statusDetail, errorCode, financialStatus }: PaymentMessageInput): PaymentPresentation {
  const financial = normalize(financialStatus)
  const normalizedStatus = normalize(status)
  const detail = normalize(statusDetail)
  const error = normalize(errorCode)
  if (financial === 'PAID' || normalizedStatus === 'APPROVED' && ['ACCREDITED', 'APPROVED', 'PROCESSED'].includes(detail)) return { kind: 'success', icon: '✓', title: 'Pagamento confirmado!', description: 'Sua solicitação foi recebida.', guidance: 'Envie seus documentos e acompanhe o andamento da regularização.', retryable: false, celebrate: true }
  if (['REFUNDED'].includes(normalizedStatus) || ['REFUNDED'].includes(detail)) return { kind: 'refunded', icon: '↩', title: 'Pagamento estornado', description: 'Este pagamento foi estornado.', guidance: 'Fale com a equipe para receber orientação sobre os próximos passos.', retryable: false, celebrate: false }
  if (['CHARGEBACK', 'DISPUTED', 'IN_DISPUTE'].includes(normalizedStatus)) return { kind: 'chargeback', icon: '!', title: 'Pagamento em contestação', description: 'O pagamento está em análise pelo provedor.', guidance: 'Aguarde a conclusão da análise ou fale com a equipe.', retryable: false, celebrate: false }
  if (['CANCELLED', 'CANCELED'].includes(normalizedStatus)) return { kind: 'cancelled', icon: '×', title: 'Pagamento cancelado', description: 'Esta tentativa de pagamento foi cancelada.', guidance: 'Você pode iniciar uma nova tentativa quando o pedido estiver disponível.', retryable: true, celebrate: false }
  if (declinedByDetail[detail] || ['REJECTED', 'DECLINED'].includes(normalizedStatus) || error === 'MERCADO_PAGO_PAYMENT_DECLINED') return { kind: 'declined', icon: '!', title: 'Pagamento recusado', description: declinedByDetail[detail] || 'O pagamento não foi autorizado pelo provedor.', guidance: 'Confira os dados ou tente novamente com outro meio de pagamento.', retryable: true, celebrate: false }
  if (['FAILED', 'ERROR'].includes(normalizedStatus) || error === 'MERCADO_PAGO_ORDER_FAILED' || error === 'MERCADO_PAGO_ORDER_STATUS_FAILED') return { kind: 'technical', icon: '!', title: 'Não foi possível concluir o pagamento', description: 'Houve uma falha de comunicação com o provedor de pagamentos.', guidance: 'A tentativa foi preservada. Aguarde ou tente novamente quando o sistema estiver disponível.', retryable: true, celebrate: false }
  if (['PENDING', 'IN_PROCESS', 'IN_REVIEW', 'ACTION_REQUIRED', 'PROCESSED', 'CONT', 'PROCESSING'].includes(normalizedStatus) || ['PENDING', 'IN_PROCESS', 'IN_REVIEW', 'CONT', 'PROCESSING'].includes(detail)) return { kind: 'pending', icon: '…', title: 'Pagamento em processamento', description: 'O provedor ainda não confirmou o pagamento.', guidance: 'Aguarde a confirmação e use “Verificar pagamento” para atualizar o estado.', retryable: false, celebrate: false }
  return { kind: 'technical', icon: 'i', title: 'Pagamento aguardando confirmação', description: 'Ainda não foi possível confirmar o resultado desta tentativa.', guidance: 'A tentativa foi preservada para reconciliação; não será criada outra cobrança automaticamente.', retryable: false, celebrate: false }
}
