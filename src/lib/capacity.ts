import type { DeliverySlot, OrderStatus } from '@/types/ordering'

export const DEFAULT_DELIVERY_SLOTS: DeliverySlot[] = [
  {
    id: 'slot-express',
    label: 'Express (ASAP • 20–30 min est.)',
    maxCapacity: 25,
    bookedCount: 11,
    isAdminOverrideOpen: false,
  },
  {
    id: 'slot-lunch-peak',
    label: 'Peak Lunch (12:30 PM – 01:30 PM)',
    maxCapacity: 20,
    bookedCount: 20, // Full by default to demonstrate capacity protection!
    isAdminOverrideOpen: false,
  },
  {
    id: 'slot-afternoon',
    label: 'Afternoon Slot (02:00 PM – 03:30 PM)',
    maxCapacity: 30,
    bookedCount: 7,
    isAdminOverrideOpen: false,
  },
  {
    id: 'slot-tea-rush',
    label: 'Evening Chai Rush (04:00 PM – 05:30 PM)',
    maxCapacity: 35,
    bookedCount: 14,
    isAdminOverrideOpen: false,
  },
]

export const ORDER_TIMELINE_STEPS: OrderStatus[] = [
  'Order Placed',
  'Order Accepted',
  'Preparing',
  'Ready for Pickup',
  'Delivery Assigned',
  'Out for Delivery',
  'Delivered',
]

/**
 * Business Rule #42: full delivery slots must not accept orders without an admin override.
 */
export function isSlotAvailableForOrder(slot: DeliverySlot): boolean {
  return slot.bookedCount < slot.maxCapacity || slot.isAdminOverrideOpen
}

/**
 * Business Rule #14: calculates prep and delivery estimates considering kitchen workload.
 */
export function computeWorkloadAdjustedEstimate(params: {
  basePrepMinutes: number
  totalItemCount: number
  activeKitchenOrdersCount: number
  transitMinutes: number
}): { estimatedPrepMinutes: number; estimatedDeliveryMinutes: number } {
  const qtyPenalty = Math.min(10, Math.max(0, params.totalItemCount - 2) * 2)
  const workloadPenalty = Math.min(16, Math.max(0, params.activeKitchenOrdersCount) * 3)
  const estimatedPrepMinutes = Math.max(
    5,
    params.basePrepMinutes + qtyPenalty + workloadPenalty,
  )
  return {
    estimatedPrepMinutes,
    estimatedDeliveryMinutes: estimatedPrepMinutes + params.transitMinutes,
  }
}
