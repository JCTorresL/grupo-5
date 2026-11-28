import type { Order } from '../features/orders/orders.interface.ts'

const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
export const escape = (value: string | number) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export function renderOrder(order: Order, subject: string, intro: string) {
  const rows = order.products.map(item => `<tr><td>${escape(item.name)} · ${escape(item.color)} · talla ${escape(item.size)}<br>${escape(item.sku)}</td><td>${escape(item.quantity)}</td><td>${money.format(item.unitPrice)}</td></tr>`).join('')
  const method = order.fulfillmentMethod === 'recogida en tienda' ? 'Recogida en tienda' : 'Envío a domicilio'
  return `<div style="font:16px Arial,sans-serif;color:#243541;max-width:580px">
    <h2>${subject}</h2><p>${intro}</p>
    <table cellpadding="6" style="text-align:left"><tr><th>Producto</th><th>Unidades</th><th>Precio unitario</th></tr>${rows}</table>
    <p>Subtotal: ${money.format(order.productsSubtotal)}<br>Envío: ${money.format(order.deliveryFee)}<br><strong>Total: ${money.format(order.totalPrice)}</strong></p>
    <p>${method} · ${escape(order.dispatchBranch.name)}${order.fulfillmentMethod === 'entregado' ? '<br>Dirección: ' + escape(order.customer.address) : ''}</p></div>`
}
