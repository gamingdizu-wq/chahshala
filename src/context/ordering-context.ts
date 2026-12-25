import { createContext, useContext } from 'react'
import type { CartTotals } from '@/lib/pricing'
import type {
  Building,
  BusinessConfig,
  CartItem,
  Coupon,
  DeliveryMode,
  DeliverySlot,
  FoodCategory,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  Product,
  QrCodeEntry,
  QrZoneType,
  SavedOfficeAddress,
  SelectedCustomization,
  SmartCombo,
} from '@/types/ordering'

export interface CheckoutSubmission {
  buildingId: string
  floorNumber: string
  officeNumber: string
  companyName: string
  customerName: string
  phoneNumber: string
  deliveryInstructions: string
  deliveryMode: DeliveryMode
  paymentMethod: PaymentMethod
  deliverySlotId?: string
  saveAddressLabel?: string
}

export interface OrderingContextValue {
  products: Product[]
  categories: FoodCategory[]
  buildings: Building[]
  businessConfig: BusinessConfig
  cartItems: CartItem[]
  totals: CartTotals
  favouriteIds: string[]
  savedAddresses: SavedOfficeAddress[]
  selectedAddressId: string
  selectedBuilding: Building
  deliveryMode: DeliveryMode
  couponCode: string | null
  orders: OrderRecord[]
  isCartOpen: boolean
  setCartOpen: (open: boolean) => void
  addToCart: (
    product: Product,
    options?: {
      quantity?: number
      selectedCustomizations?: SelectedCustomization[]
      specialInstructions?: string
    },
  ) => void
  removeFromCart: (cartItemId: string) => void
  updateQuantity: (cartItemId: string, quantity: number) => void
  clearCart: () => void
  toggleFavourite: (productId: string) => void
  applyCoupon: (code: string) => { ok: boolean; message: string }
  removeCoupon: () => void
  selectAddress: (addressId: string) => void
  selectBuildingId: (buildingId: string) => void
  setDeliveryMode: (mode: DeliveryMode) => void
  saveOfficeAddress: (address: Omit<SavedOfficeAddress, 'id'>) => SavedOfficeAddress
  deleteSavedAddress: (addressId: string) => void
  reorderFromOrder: (order: OrderRecord) => { addedCount: number; skippedNames: string[] }
  placeOrder: (submission: CheckoutSubmission) => {
    ok: boolean
    order?: OrderRecord
    error?: string
  }
  // Phase 4 Admin Operations
  updateOrderStatus: (
    orderId: string,
    nextStatus: OrderStatus,
    actor?: string,
    note?: string,
  ) => { ok: boolean; error?: string }
  updateOrderEstimate: (
    orderId: string,
    estimatedPrepMinutes: number,
    estimatedDeliveryMinutes: number,
  ) => void
  assignDeliveryStaff: (orderId: string, staffName: string) => void
  upsertProduct: (product: Product) => void
  deleteProduct: (productId: string) => void
  toggleProductAvailability: (productId: string) => void
  upsertCategory: (category: FoodCategory) => void
  deleteCategory: (categoryId: string) => { ok: boolean; error?: string }
  reorderCategory: (categoryId: string, direction: 'up' | 'down') => void
  updateBusinessConfig: (patch: Partial<BusinessConfig>) => void
  // Phase 5 QR Ordering & Analytics
  qrCodes: QrCodeEntry[]
  activeQrCode: QrCodeEntry | null
  activateQrCode: (code: string) => { ok: boolean; qr?: QrCodeEntry; error?: string }
  clearActiveQrCode: () => void
  createQrCode: (input: {
    buildingId: string
    floorNumber: string
    officeNumber: string
    zoneType: QrZoneType
    label: string
    deliveryMode: DeliveryMode
  }) => QrCodeEntry
  bulkGenerateQrCodes: (input: {
    buildingId: string
    floorNumber: string
    zoneType: QrZoneType
    prefix: string
    startNumber: number
    count: number
    deliveryMode: DeliveryMode
  }) => QrCodeEntry[]
  toggleQrCodeActive: (qrId: string) => void
  regenerateQrCodeToken: (qrId: string) => void
  deleteQrCode: (qrId: string) => void
  // Phase 6 Smart Combos & Coupons
  combos: SmartCombo[]
  addComboToCart: (
    comboId: string,
    addonProductIds?: string[],
  ) => { ok: boolean; error?: string }
  addCustomComboToCart: (
    name: string,
    items: { product: Product; quantity: number }[],
  ) => { ok: boolean; error?: string }
  upsertCombo: (combo: SmartCombo) => void
  deleteCombo: (comboId: string) => void
  coupons: Coupon[]
  upsertCoupon: (coupon: Coupon, previousCode?: string) => void
  toggleCouponActive: (code: string) => void
  deleteCoupon: (code: string) => void
  // Phase 9 Multi-Building Management
  upsertBuilding: (building: Building) => void
  toggleBuildingDelivery: (buildingId: string) => void
  deleteBuilding: (buildingId: string) => { ok: boolean; error?: string }
  // Phase 10 Kitchen, Delivery & Capacity Management
  deliverySlots: DeliverySlot[]
  toggleOrderPriority: (orderId: string) => void
  reportOrderDelay: (orderId: string, extraMinutes: number, reason: string) => void
  toggleSlotOverride: (slotId: string) => void
  updateSlotCapacity: (slotId: string, maxCapacity: number) => void
  // Cross-module order recording (subscriptions, group orders, etc.)
  recordExternalOrder: (order: OrderRecord) => void
}

export const OrderingContext = createContext<OrderingContextValue | undefined>(undefined)

export function useOrdering(): OrderingContextValue {
  const ctx = useContext(OrderingContext)
  if (!ctx) {
    throw new Error('useOrdering must be used within an OrderingProvider')
  }
  return ctx
}
