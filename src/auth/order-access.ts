export type OrderAccessRole = 'CLIENT' | 'PARTNER' | 'ADMINISTRATOR'

export function orderPathForRole(role: OrderAccessRole, orderId: string) {
  const encodedOrderId = encodeURIComponent(orderId)
  if (role === 'CLIENT') return `/cliente/pedido/${encodedOrderId}`
  if (role === 'PARTNER') return `/parceiro/servico/${encodedOrderId}`
  return `/admin/servicos-solicitados?order=${encodedOrderId}`
}
