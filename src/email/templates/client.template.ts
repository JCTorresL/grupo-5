import type { Order } from '../../features/orders/orders.interface.ts'
import { escape, renderOrder } from '../orderLayout.ts'

export function clientTemplate(order: Order, id: string) {
  const subject = `Confirmación de tu pedido ${id}`
  const intro = `Hola, ${escape(order.customer.name)}. Tu pedido quedó registrado.`
  return { subject, html: renderOrder(order, subject, intro) }
}
