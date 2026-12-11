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

const declinedByDetail: Record<string, { title: string; description: string }> = {
  OTHE: { title: 'Pagamento não aprovado', description: 'Não foi possível aprovar o pagamento com este cartão. Utilize outro cartão ou outra forma de pagamento.' },
  CALL: { title: 'Pagamento requer autorização', description: 'Entre em contato com o banco emissor para autorizar esta compra ou utilize outro cartão.' },
  FUND: { title: 'Saldo ou limite insuficiente', description: 'Seu cartão não possui saldo ou limite suficiente. Utilize outro cartão ou pague via Pix.' },
  SECU: { title: 'Dados do cartão incorretos', description: 'Confira os dados do cartão, especialmente o código de segurança, e tente novamente.' },
  EXPI: { title: 'Pagamento recusado', description: 'A data de vencimento não foi aceita. Confira os dados ou use outro cartão.' },
  FORM: { title: 'Pagamento recusado', description: 'Os dados do cartão não foram aceitos. Confira o preenchimento e tente novamente.' },
  CARD: { title: 'Pagamento recusado', description: 'Os dados do cartão estão incompletos. Revise o formulário e tente novamente.' },
  INST: { title: 'Pagamento recusado', description: 'As parcelas escolhidas não estão disponíveis para este cartão.' },
  DUPL: { title: 'Pagamento recusado', description: 'O provedor identificou uma tentativa duplicada. Aguarde a atualização antes de tentar novamente.' },
  LOCK: { title: 'Pagamento recusado', description: 'Este cartão está temporariamente bloqueado para a transação. Use outro cartão.' },
  CTNA: { title: 'Pagamento recusado', description: 'Este tipo de cartão não é aceito para a transação.' },
  ATTE: { title: 'Pagamento recusado', description: 'O limite de tentativas do cartão foi atingido. Use outro cartão ou tente mais tarde.' },
  BLAC: { title: 'Pagamento recusado', description: 'A transação não foi autorizada pelos controles de segurança do provedor.' },
  UNSU: { title: 'Pagamento recusado', description: 'Este meio de pagamento não é compatível com a transação.' }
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
  const declined = declinedByDetail[detail]
  if (declined || ['REJECTED', 'DECLINED'].includes(normalizedStatus) || error === 'MERCADO_PAGO_PAYMENT_DECLINED') return { kind: 'declined', icon: '!', title: declined?.title || 'Pagamento recusado', description: declined?.description || 'O pagamento não foi autorizado pelo provedor.', guidance: 'Confira os dados ou tente novamente com outro meio de pagamento.', retryable: true, celebrate: false }
  if (error === 'MERCADO_PAGO_ORDER_UNCERTAIN') return { kind: 'technical', icon: '!', title: 'Não foi possível confirmar o pagamento', description: 'Aguarde a verificação da situação antes de realizar uma nova tentativa.', guidance: 'Verifique o pagamento para consultar o resultado com segurança.', retryable: false, celebrate: false }
  if (error === 'MERCADO_PAGO_CONFIGURATION_ERROR') return { kind: 'technical', icon: '!', title: 'Pagamento indisponível', description: 'A integração de pagamentos não está autorizada para esta instalação.', guidance: 'Fale com a equipe antes de tentar novamente.', retryable: true, celebrate: false }
  if (error === 'MERCADO_PAGO_INVALID_REQUEST') return { kind: 'declined', icon: '!', title: 'Dados do pagamento inválidos', description: 'Os dados do pagamento não foram aceitos. Confira o formulário e tente novamente.', guidance: 'Revise os dados informados ou escolha outra forma de pagamento.', retryable: true, celebrate: false }
  if (['FAILED', 'ERROR'].includes(normalizedStatus) || error === 'MERCADO_PAGO_ORDER_FAILED' || error === 'MERCADO_PAGO_ORDER_STATUS_FAILED') return { kind: 'technical', icon: '!', title: 'Não foi possível concluir o pagamento', description: 'Houve uma falha de comunicação com o provedor de pagamentos.', guidance: 'Tente novamente em instantes ou escolha outra forma de pagamento.', retryable: true, celebrate: false }
  if (['PENDING', 'IN_PROCESS', 'IN_REVIEW', 'ACTION_REQUIRED', 'PROCESSED', 'CONT', 'PROCESSING'].includes(normalizedStatus) || ['PENDING', 'IN_PROCESS', 'IN_REVIEW', 'CONT', 'PROCESSING'].includes(detail)) return { kind: 'pending', icon: '…', title: 'Pagamento em processamento', description: 'O provedor ainda não confirmou o pagamento.', guidance: 'Aguarde a confirmação e use “Verificar pagamento” para atualizar o estado.', retryable: false, celebrate: false }
  return { kind: 'technical', icon: 'i', title: 'Pagamento aguardando confirmação', description: 'Ainda não foi possível confirmar o resultado desta tentativa.', guidance: 'Aguarde a verificação antes de realizar uma nova tentativa; nenhuma cobrança adicional será criada automaticamente.', retryable: false, celebrate: false }
}
