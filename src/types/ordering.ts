export type DietaryType = 'veg' | 'non-veg'

export type DeliveryMode = 'desk' | 'reception' | 'pickup'

export type PaymentMethod = 'razorpay' | 'upi' | 'cod'

export type OrderStatus =
  | 'Order Placed'
  | 'Order Accepted'
  | 'Preparing'
  | 'Ready for Pickup'
  | 'Delivery Assigned'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Rejected'

export interface FoodCategory {
  id: string
  slug: string
  name: string
  description: string
  iconName: string
  accentGradient: string
  displayOrder: number
  isActive: boolean
}

export interface ProductCustomizationOption {
  id: string
  label: string
  priceDelta: number
}

export interface ProductCustomizationGroup {
  id: string
  name: string
  required: boolean
  multiSelect: boolean
  options: ProductCustomizationOption[]
}

export interface Product {
  id: string
  name: string
  slug: string
  shortDescription: string
  fullDescription: string
  categorySlug: string
  categoryName: string
  price: number
  discountedPrice: number | null
  prepTimeMinutes: number
  isAvailable: boolean
  stockQuantity: number
  rating: number
  reviewCount: number
  popularityScore: number
  dietaryType: DietaryType
  allergens: string[]
  imageGradient: string
  imageEmoji: string
  imageUrl?: string
  secondaryImageUrl?: string
  isFeatured: boolean
  isBestSeller: boolean
  isRecommended: boolean
  isTodaysSpecial: boolean
  isTrending: boolean
  isCombo: boolean
  isCorporateOffer: boolean
  customizations: ProductCustomizationGroup[]
}

export interface Building {
  id: string
  name: string
  towerName: string
  businessPark: string
  floors: number[]
  deliveryFee: number
  isDeliveryAvailable: boolean
  estimatedTransitMinutes: number
  kitchenName: string
  kitchenCapacityPerSlot: number
  openHours: string
  priceAdjustmentPercent: number
  activePromotion?: string
  assignedDeliveryTeam?: string
}

export interface SavedOfficeAddress {
  id: string
  label: string
  buildingId: string
  buildingName: string
  towerName: string
  floorNumber: string
  officeNumber: string
  companyName: string
  customerName: string
  phoneNumber: string
  deliveryInstructions: string
  deliveryMode: DeliveryMode
}

export interface SelectedCustomization {
  groupId: string
  groupName: string
  optionId: string
  optionLabel: string
  priceDelta: number
}

export interface CartItem {
  cartItemId: string
  productId: string
  productName: string
  categoryName: string
  dietaryType: DietaryType
  unitBasePrice: number
  unitEffectivePrice: number
  customizationDelta: number
  quantity: number
  prepTimeMinutes: number
  selectedCustomizations: SelectedCustomization[]
  specialInstructions: string
  imageGradient: string
  imageEmoji: string
  imageUrl?: string
}

export interface Coupon {
  code: string
  title: string
  description: string
  discountType: 'percentage' | 'flat'
  discountValue: number
  maxDiscount?: number
  minOrderAmount: number
  isActive: boolean
}

export interface CustomerReview {
  id: string
  customerName: string
  companyAndTower: string
  rating: number
  comment: string
  orderedItem: string
  dateLabel: string
}

export interface OrderItemSnapshot {
  productId: string
  productName: string
  quantity: number
  unitPrice: number
  lineTotal: number
  customizationsSummary: string
  specialInstructions: string
}

export interface OrderStatusEvent {
  previousStatus: OrderStatus | null
  newStatus: OrderStatus
  changedAt: string
  changedBy: string
  note?: string
}

export type QrZoneType =
  | 'building'
  | 'tower'
  | 'floor'
  | 'office'
  | 'desk'
  | 'reception'
  | 'meeting_room'

export interface QrCodeEntry {
  id: string
  code: string
  buildingId: string
  buildingName: string
  towerName: string
  floorNumber: string
  officeNumber: string
  zoneType: QrZoneType
  label: string
  deliveryMode: DeliveryMode
  isActive: boolean
  scanCount: number
  orderCount: number
  revenueTotal: number
  lastScannedAt?: string
  createdAt: string
}

export interface OrderRecord {
  id: string
  createdAt: string
  status: OrderStatus
  items: OrderItemSnapshot[]
  subtotal: number
  discountAmount: number
  couponCode: string | null
  deliveryFee: number
  taxAmount: number
  totalAmount: number
  paymentMethod: PaymentMethod
  deliveryMode: DeliveryMode
  qrCode?: string
  address: {
    buildingName: string
    towerName: string
    floorNumber: string
    officeNumber: string
    companyName: string
    customerName: string
    phoneNumber: string
    deliveryInstructions: string
  }
  estimatedPrepMinutes: number
  estimatedDeliveryMinutes: number
  assignedDeliveryStaff?: string
  isPriority?: boolean
  isDelayed?: boolean
  delayReason?: string
  deliverySlotId?: string
  statusHistory?: OrderStatusEvent[]
}

export interface DeliverySlot {
  id: string
  label: string
  maxCapacity: number
  bookedCount: number
  isAdminOverrideOpen: boolean
}

export type ComboType =
  | 'breakfast'
  | 'lunch'
  | 'tea_snacks'
  | 'burger_fries'
  | 'custom'
  | 'corporate'

export interface ComboItemRef {
  productId: string
  quantity: number
  isAddon?: boolean
}

export interface SmartCombo {
  id: string
  name: string
  description: string
  comboType: ComboType
  discountPercent: number
  overridePrice?: number | null
  items: ComboItemRef[]
  addonProductIds: string[]
  isActive: boolean
  isFeatured: boolean
}

export interface BusinessConfig {
  brandName: string
  minimumOrderAmount: number
  taxRatePercent: number
  whatsappBusinessNumber: string
  supportEmail: string
  openHoursLabel: string
  isOrderingPaused: boolean
  allowGuestCheckout?: boolean
  heroOfferPrefix?: string
  heroOfferHighlight?: string
  heroImageUrl?: string
  heroImageScale?: number
  heroImageOffsetX?: number
  heroImageOffsetY?: number
  promoBannerEnabled?: boolean
  promoBannerBadge?: string
  promoBannerTitlePrefix?: string
  promoBannerHighlight?: string
  promoBannerTitleSuffix?: string
  promoBannerDescription?: string
  promoBannerCtaLabel?: string
  promoBannerCode?: string
  promoBannerPrimaryImage?: string
  promoBannerSecondaryImage?: string
}
