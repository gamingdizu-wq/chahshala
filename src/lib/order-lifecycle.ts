import type { OrderRecord, OrderStatus } from '@/types/ordering'

/**
 * Valid finite-state machine transitions for corporate orders.
 * Enforces Business Rules #10 and #11 (e.g., Delivered orders cannot return to Preparing).
 */
export const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  'Order Placed': ['Order Accepted', 'Rejected', 'Cancelled'],
  'Order Accepted': ['Preparing', 'Cancelled'],
  Preparing: ['Ready for Pickup', 'Cancelled'],
  'Ready for Pickup': ['Delivery Assigned', 'Out for Delivery', 'Delivered', 'Cancelled'],
  'Delivery Assigned': ['Out for Delivery', 'Delivered', 'Cancelled'],
  'Out for Delivery': ['Delivered'],
  Delivered: [],
  Cancelled: [],
  Rejected: [],
}

export const TERMINAL_ORDER_STATUSES: OrderStatus[] = [
  'Delivered',
  'Cancelled',
  'Rejected',
]

export function canTransitionOrderStatus(
  current: OrderStatus,
  next: OrderStatus,
): boolean {
  if (current === next) return false
  return ALLOWED_STATUS_TRANSITIONS[current].includes(next)
}

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return TERMINAL_ORDER_STATUSES.includes(status)
}

export function buildOrderStatusWhatsAppUrl(order: OrderRecord): string {
  const digits = order.address.phoneNumber.replace(/\D/g, '')
  const formattedPhone = digits.length === 10 ? `91${digits}` : digits
  const message = [
    `Hi ${order.address.customerName},`,
    `Update on your Chahshala order *${order.id}*:`,
    `Status: *${order.status}*`,
    `Building: ${order.address.buildingName}, Floor ${order.address.floorNumber}, Office ${order.address.officeNumber}`,
    `Estimated delivery: ~${order.estimatedDeliveryMinutes} mins`,
  ].join('\n')
  return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`
}
