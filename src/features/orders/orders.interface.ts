export const fulfillmentMethods = ["entregado", "recogida en tienda"] as const;
export const orderStatuses = ["registrado", "en preparación", "listo", "entregado", "cancelado"] as const;
export const paymentStatuses = ["pendiente", "pagado", "reembolsado"] as const;

export interface Order {
  conversationId: string;
  fulfillmentMethod: typeof fulfillmentMethods[number];
  orderStatus: typeof orderStatuses[number];
  paymentStatus: typeof paymentStatuses[number];
  createdAt: string;
  products: OrderItem[];
  currency: "COP";
  productsSubtotal: number;
  deliveryFee: number;
  totalPrice: number;
  customer: Customer;
  dispatchBranch: DispatchBranch;
}

export type OrderUpdate = Partial<Pick<Order, 'customer' | 'orderStatus' | 'paymentStatus'>>;

export interface DispatchBranch {
  id: string;
  name: string;
  email: string;
}

export interface OrderItem {
  sku: string;
  name: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
}

export interface Customer {
  name: string;
  email: string;
  phone: string;
  address: string;
}
