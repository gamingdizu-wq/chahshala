export type SubscriptionCadence = 'Daily' | 'Weekly' | 'Monthly' | 'Corporate'
export type SubscriptionMealSlot = 'Breakfast' | 'Lunch' | 'Tea & Coffee' | 'All Day'
export type SubscriptionStatus = 'Active' | 'Paused' | 'Cancelled'

export interface MealPlan {
  id: string
  name: string
  description: string
  cadence: SubscriptionCadence
  mealSlot: SubscriptionMealSlot
  mealsIncluded: number
  price: number
  sampleProductId: string
  isActive: boolean
}

export interface CustomerSubscription {
  id: string
  planId: string
  planName: string
  cadence: SubscriptionCadence
  mealSlot: SubscriptionMealSlot
  buildingId: string
  buildingName: string
  floorNumber: string
  officeNumber: string
  deliverySlot: string
  price: number
  totalMeals: number
  remainingMeals: number
  status: SubscriptionStatus
  skippedDates: string[]
  generatedDates: string[]
  createdAt: string
}

export type RepeatCadence = 'Once' | 'Daily' | 'Weekly'

export interface ScheduledOrder {
  id: string
  buildingId: string
  buildingName: string
  floorNumber: string
  officeNumber: string
  scheduledDate: string
  timeSlot: string
  repeatCadence: RepeatCadence
  productId: string
  productName: string
  quantity: number
  totalAmount: number
  reminderEnabled: boolean
  status: 'Scheduled' | 'Dispatched' | 'Cancelled'
  createdAt: string
}

export type GroupPaymentSplitMode = 'single_payer' | 'individual_split'

export interface GroupOrderParticipant {
  id: string
  participantName: string
  productId: string
  productName: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export interface GroupOrder {
  id: string
  inviteCode: string
  hostName: string
  title: string
  buildingId: string
  buildingName: string
  floorNumber: string
  officeNumber: string
  paymentSplitMode: GroupPaymentSplitMode
  deadlineAt: string
  status: 'Open' | 'Submitted' | 'Cancelled'
  submittedOrderId?: string
  participants: GroupOrderParticipant[]
  createdAt: string
}

export type CorporateOrderStatus =
  | 'Pending Approval'
  | 'Approved'
  | 'Rejected'
  | 'Fulfilled'

export interface CorporateBulkOrder {
  id: string
  companyName: string
  gstin?: string
  contactName: string
  contactPhone: string
  buildingId: string
  buildingName: string
  eventTitle: string
  eventDate: string
  timeSlot: string
  headcount: number
  packageName: string
  perPlatePrice: number
  grossAmount: number
  bulkDiscountPercent: number
  bulkDiscountAmount: number
  netAmount: number
  assignedKitchen: string
  status: CorporateOrderStatus
  createdAt: string
}
