import { describe, expect, it } from 'vitest'
import { orderPathForRole } from './order-access'

describe('orderPathForRole', () => {
  it('uses the client order route', () => expect(orderPathForRole('CLIENT', 'order-1')).toBe('/cliente/pedido/order-1'))
  it('uses the partner service route', () => expect(orderPathForRole('PARTNER', 'order-1')).toBe('/parceiro/servico/order-1'))
  it('preserves the administrative route', () => expect(orderPathForRole('ADMINISTRATOR', 'order-1')).toBe('/admin/servicos-solicitados?order=order-1'))
  it('encodes the order id', () => expect(orderPathForRole('CLIENT', 'order/1')).toBe('/cliente/pedido/order%2F1'))
})
