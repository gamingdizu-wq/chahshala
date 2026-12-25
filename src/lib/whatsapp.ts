import { formatCurrency } from '@/lib/utils'
import type { OrderRecord } from '@/types/ordering'

/**
 * Formats an order into a structured WhatsApp message containing every required field
 * (Order ID, customer details, item snapshots, breakdown, and office delivery location).
 */
export function buildWhatsAppOrderMessage(order: OrderRecord): string {
  const itemLines = order.items
    .map((item, idx) => {
      const customNote = item.customizationsSummary ? ` (${item.customizationsSummary})` : ''
      const instrNote = item.specialInstructions ? ` [Note: ${item.specialInstructions}]` : ''
      return `${idx + 1}. ${item.productName}${customNote} × ${item.quantity} = ${formatCurrency(item.lineTotal)}${instrNote}`
    })
    .join('\n')

  const deliveryLabel =
    order.deliveryMode === 'pickup'
      ? 'Self Pickup (Kitchen Counter)'
      : `${order.address.buildingName}, ${order.address.towerName}, Floor ${order.address.floorNumber}, Office ${order.address.officeNumber}`

  return [
    `*New Order — Chahshala*`,
    `Order ID: ${order.id}`,
    `Customer: ${order.address.customerName}`,
    `Phone: ${order.address.phoneNumber}`,
    `Company: ${order.address.companyName || 'N/A'}`,
    ``,
    `*Items:*`,
    itemLines,
    ``,
    `Subtotal: ${formatCurrency(order.subtotal)}`,
    `Discount${order.couponCode ? ` (${order.couponCode})` : ''}: -${formatCurrency(order.discountAmount)}`,
    `Delivery Charge: ${formatCurrency(order.deliveryFee)}`,
    `GST (5%): ${formatCurrency(order.taxAmount)}`,
    `*Total Payable: ${formatCurrency(order.totalAmount)}*`,
    `Payment Method: ${order.paymentMethod.toUpperCase()}`,
    ``,
    `*Office Location (${order.deliveryMode.toUpperCase()}):*`,
    `Building: ${order.address.buildingName}`,
    `Tower: ${order.address.towerName}`,
    `Floor: ${order.address.floorNumber}`,
    `Office No: ${order.address.officeNumber}`,
    `Route Summary: ${deliveryLabel}`,
    `Instructions: ${order.address.deliveryInstructions || 'None'}`,
  ].join('\n')
}

export function buildWhatsAppOrderUrl(businessPhone: string, order: OrderRecord): string {
  const digits = businessPhone.replace(/\D/g, '')
  const text = encodeURIComponent(buildWhatsAppOrderMessage(order))
  return `https://wa.me/${digits}?text=${text}`
}

export function buildWhatsAppSupportUrl(businessPhone: string, buildingName?: string): string {
  const digits = businessPhone.replace(/\D/g, '')
  const message = buildingName
    ? `Hi Chahshala Support, I need assistance with an office order at ${buildingName}.`
    : `Hi Chahshala Support, I have a question about corporate food ordering.`
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}
