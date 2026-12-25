import type { Building, CartItem, Coupon, DeliveryMode } from '@/types/ordering'

export interface CartTotals {
  itemCount: number
  subtotal: number
  discountAmount: number
  couponError: string | null
  appliedCoupon: Coupon | null
  deliveryFee: number
  taxAmount: number
  totalAmount: number
  minimumOrderAmount: number
  shortfallForMinOrder: number
  meetsMinimumOrder: boolean
  estimatedPrepMinutes: number
  estimatedDeliveryMinutes: number
}

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100
}

export function calculateCartTotals(params: {
  items: CartItem[]
  couponCode: string | null
  coupons: Coupon[]
  building: Building | undefined
  deliveryMode: DeliveryMode
  minimumOrderAmount: number
  taxRatePercent: number
}): CartTotals {
  const {
    items,
    couponCode,
    coupons,
    building,
    deliveryMode,
    minimumOrderAmount,
    taxRatePercent,
  } = params

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = roundCurrency(
    items.reduce(
      (sum, item) =>
        sum + (item.unitEffectivePrice + item.customizationDelta) * item.quantity,
      0,
    ),
  )

  let appliedCoupon: Coupon | null = null
  let couponError: string | null = null
  let discountAmount = 0

  if (couponCode) {
    const normalized = couponCode.trim().toUpperCase()
    const match = coupons.find((c) => c.code.toUpperCase() === normalized && c.isActive)
    if (!match) {
      couponError = `Coupon "${normalized}" is not valid or has expired.`
    } else if (subtotal < match.minOrderAmount) {
      couponError = `Add ₹${Math.ceil(match.minOrderAmount - subtotal)} more to use ${match.code}.`
    } else {
      appliedCoupon = match
      if (match.discountType === 'percentage') {
        const raw = (subtotal * match.discountValue) / 100
        discountAmount = roundCurrency(
          match.maxDiscount ? Math.min(raw, match.maxDiscount) : raw,
        )
      } else {
        discountAmount = roundCurrency(Math.min(match.discountValue, subtotal))
      }
    }
  }

  const deliveryFee =
    items.length === 0 || deliveryMode === 'pickup' ? 0 : (building?.deliveryFee ?? 0)

  const taxableBase = Math.max(0, subtotal - discountAmount)
  const taxAmount = roundCurrency((taxableBase * taxRatePercent) / 100)
  const totalAmount = roundCurrency(taxableBase + deliveryFee + taxAmount)

  const shortfallForMinOrder = Math.max(0, roundCurrency(minimumOrderAmount - subtotal))
  const meetsMinimumOrder = items.length > 0 && subtotal >= minimumOrderAmount

  const maxPrep = items.reduce((max, item) => Math.max(max, item.prepTimeMinutes), 0)
  const quantityLoadMinutes = Math.min(10, Math.max(0, itemCount - 2) * 2)
  const estimatedPrepMinutes = items.length === 0 ? 0 : maxPrep + quantityLoadMinutes
  const transitMinutes =
    deliveryMode === 'pickup' ? 0 : (building?.estimatedTransitMinutes ?? 8)
  const estimatedDeliveryMinutes =
    items.length === 0 ? 0 : estimatedPrepMinutes + transitMinutes

  return {
    itemCount,
    subtotal,
    discountAmount,
    couponError,
    appliedCoupon,
    deliveryFee,
    taxAmount,
    totalAmount,
    minimumOrderAmount,
    shortfallForMinOrder,
    meetsMinimumOrder,
    estimatedPrepMinutes,
    estimatedDeliveryMinutes,
  }
}
