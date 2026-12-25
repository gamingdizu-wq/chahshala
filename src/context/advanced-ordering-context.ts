import { createContext, useContext } from 'react'
import type {
  CorporateBulkOrder,
  CorporateOrderStatus,
  CustomerSubscription,
  GroupOrder,
  GroupPaymentSplitMode,
  MealPlan,
  RepeatCadence,
  ScheduledOrder,
} from '@/types/advanced-ordering'

export interface ActionResult<T = undefined> {
  ok: boolean
  data?: T
  error?: string
}

export interface AdvancedOrderingContextValue {
  mealPlans: MealPlan[]
  subscriptions: CustomerSubscription[]
  scheduledOrders: ScheduledOrder[]
  groupOrders: GroupOrder[]
  corporateOrders: CorporateBulkOrder[]
  // Subscriptions
  subscribeToPlan: (params: {
    planId: string
    buildingId: string
    floorNumber: string
    officeNumber: string
    deliverySlot: string
  }) => ActionResult<CustomerSubscription>
  toggleSubscriptionPause: (subscriptionId: string) => void
  skipSubscriptionDate: (subscriptionId: string, date: string) => void
  updateSubscriptionSlot: (subscriptionId: string, deliverySlot: string) => void
  renewSubscription: (subscriptionId: string) => void
  cancelSubscription: (subscriptionId: string) => void
  generateSubscriptionMealOrder: (
    subscriptionId: string,
    serviceDate: string,
  ) => ActionResult<string>
  upsertMealPlan: (plan: MealPlan) => void
  // Scheduled Orders
  createScheduledOrder: (params: {
    buildingId: string
    floorNumber: string
    officeNumber: string
    scheduledDate: string
    timeSlot: string
    repeatCadence: RepeatCadence
    productId: string
    quantity: number
    reminderEnabled: boolean
  }) => ActionResult<ScheduledOrder>
  cancelScheduledOrder: (scheduledOrderId: string) => ActionResult
  // Group Orders
  createGroupOrder: (params: {
    hostName: string
    title: string
    buildingId: string
    floorNumber: string
    officeNumber: string
    paymentSplitMode: GroupPaymentSplitMode
    deadlineAt: string
  }) => ActionResult<GroupOrder>
  addGroupParticipantItem: (params: {
    groupOrderId: string
    participantName: string
    productId: string
    quantity: number
  }) => ActionResult
  submitGroupOrder: (groupOrderId: string) => ActionResult<string>
  // Corporate Bulk Orders
  createCorporateBulkOrder: (params: {
    companyName: string
    gstin?: string
    contactName: string
    contactPhone: string
    buildingId: string
    eventTitle: string
    eventDate: string
    timeSlot: string
    headcount: number
    packageId: string
  }) => ActionResult<CorporateBulkOrder>
  updateCorporateOrderStatus: (
    corporateOrderId: string,
    status: CorporateOrderStatus,
    assignedKitchen?: string,
  ) => void
}

export const AdvancedOrderingContext = createContext<
  AdvancedOrderingContextValue | undefined
>(undefined)

export function useAdvancedOrdering(): AdvancedOrderingContextValue {
  const ctx = useContext(AdvancedOrderingContext)
  if (!ctx) {
    throw new Error(
      'useAdvancedOrdering must be used within an AdvancedOrderingProvider',
    )
  }
  return ctx
}
