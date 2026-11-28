import type { Order } from '../../features/orders/orders.interface.ts'
import { escape, renderOrder } from '../orderLayout.ts'

export function branchTemplate(order: Order, id: string) {
  const subject = `Pedido ${id} para preparar`
  const intro = `Preparar para ${escape(order.customer.name)}. Teléfono de contacto: ${escape(order.customer.phone)}.`
  return { subject, html: renderOrder(order, subject, intro) }
}
