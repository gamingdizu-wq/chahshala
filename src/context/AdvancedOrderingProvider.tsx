import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { BUILDINGS } from '@/data/catalog'
import { useOrdering } from '@/context/ordering-context'
import {
  calculateCorporateBulkPricing,
  canGenerateSubscriptionMeal,
  CORPORATE_PACKAGES,
  DEFAULT_MEAL_PLANS,
  isGroupOrderOpen,
  isScheduleBeforeCutoff,
} from '@/lib/advanced-ordering'
import { roundCurrency } from '@/lib/pricing'
import {
  AdvancedOrderingContext,
  type AdvancedOrderingContextValue,
} from '@/context/advanced-ordering-context'
import type {
  CorporateBulkOrder,
  CustomerSubscription,
  GroupOrder,
  MealPlan,
  ScheduledOrder,
} from '@/types/advanced-ordering'
import type { OrderRecord } from '@/types/ordering'

const KEYS = {
  plans: 'aetherbite-meal-plans-v1',
  subs: 'aetherbite-subscriptions-v1',
  scheduled: 'aetherbite-scheduled-orders-v1',
  groups: 'aetherbite-group-orders-v1',
  corporate: 'aetherbite-corporate-orders-v1',
}

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage error
  }
}

function futureIsoHours(hours: number): string {
  return new Date(Date.now() + hours * 3600_000).toISOString()
}

function tomorrowDateStr(): string {
  const dt = new Date(Date.now() + 86400_000)
  return dt.toISOString().slice(0, 10)
}

const DEFAULT_SUBSCRIPTIONS: CustomerSubscription[] = [
  {
    id: 'SUB-2026-101',
    planId: 'plan-weekly-lunch',
    planName: 'Executive Weekly Lunch (5 Days)',
    cadence: 'Weekly',
    mealSlot: 'Lunch',
    buildingId: 'bld-cyber-a',
    buildingName: 'Cyber Park Tower A',
    floorNumber: '12',
    officeNumber: '1204-B',
    deliverySlot: '12:45 PM — Corporate Lunch',
    price: 1149,
    totalMeals: 5,
    remainingMeals: 4,
    status: 'Active',
    skippedDates: [],
    generatedDates: [],
    createdAt: new Date(Date.now() - 86400_000).toISOString(),
  },
]

const DEFAULT_GROUPS: GroupOrder[] = [
  {
    id: 'GRP-TEAM-901',
    inviteCode: 'GRP-TEAM-901',
    hostName: 'Ananya Verma',
    title: 'Engineering Sprint Lunch — Tower A',
    buildingId: 'bld-cyber-a',
    buildingName: 'Cyber Park Tower A',
    floorNumber: '12',
    officeNumber: '1204-B',
    paymentSplitMode: 'single_payer',
    deadlineAt: futureIsoHours(4),
    status: 'Open',
    participants: [
      {
        id: 'gp-1',
        participantName: 'Ananya Verma',
        productId: 'prod-101',
        productName: 'Smoked Peri-Peri Paneer Bowl',
        quantity: 1,
        unitPrice: 239,
        lineTotal: 239,
      },
    ],
    createdAt: new Date().toISOString(),
  },
]

const DEFAULT_CORPORATE: CorporateBulkOrder[] = [
  {
    id: 'CORP-2026-301',
    companyName: 'FinEdge Solutions',
    gstin: '27AAACF1234K1Z5',
    contactName: 'Siddharth Rao',
    contactPhone: '9876509900',
    buildingId: 'bld-cyber-a',
    buildingName: 'Cyber Park Tower A',
    eventTitle: 'Quarterly Townhall Catering',
    eventDate: tomorrowDateStr(),
    timeSlot: '12:45 PM — Corporate Lunch',
    headcount: 30,
    packageName: 'Executive Thali & Beverage Catering',
    perPlatePrice: 295,
    grossAmount: 8850,
    bulkDiscountPercent: 15,
    bulkDiscountAmount: 1327.5,
    netAmount: 7522.5,
    assignedKitchen: 'Central Kitchen',
    status: 'Pending Approval',
    createdAt: new Date().toISOString(),
  },
]

export function AdvancedOrderingProvider({ children }: { children: ReactNode }) {
  const { products, businessConfig, recordExternalOrder } = useOrdering()

  const [mealPlans, setMealPlans] = useState<MealPlan[]>(() =>
    readStorage(KEYS.plans, DEFAULT_MEAL_PLANS),
  )
  const [subscriptions, setSubscriptions] = useState<CustomerSubscription[]>(() =>
    readStorage(KEYS.subs, DEFAULT_SUBSCRIPTIONS),
  )
  const [scheduledOrders, setScheduledOrders] = useState<ScheduledOrder[]>(() =>
    readStorage(KEYS.scheduled, []),
  )
  const [groupOrders, setGroupOrders] = useState<GroupOrder[]>(() =>
    readStorage(KEYS.groups, DEFAULT_GROUPS),
  )
  const [corporateOrders, setCorporateOrders] = useState<CorporateBulkOrder[]>(() =>
    readStorage(KEYS.corporate, DEFAULT_CORPORATE),
  )

  useEffect(() => writeStorage(KEYS.plans, mealPlans), [mealPlans])
  useEffect(() => writeStorage(KEYS.subs, subscriptions), [subscriptions])
  useEffect(() => writeStorage(KEYS.scheduled, scheduledOrders), [scheduledOrders])
  useEffect(() => writeStorage(KEYS.groups, groupOrders), [groupOrders])
  useEffect(() => writeStorage(KEYS.corporate, corporateOrders), [corporateOrders])

  const subscribeToPlan = useCallback<AdvancedOrderingContextValue['subscribeToPlan']>(
    (params) => {
      const plan = mealPlans.find((p) => p.id === params.planId && p.isActive)
      if (!plan) return { ok: false, error: 'Selected meal plan is unavailable.' }
      const building = BUILDINGS.find((b) => b.id === params.buildingId) ?? BUILDINGS[0]
      const nextSub: CustomerSubscription = {
        id: `SUB-${Date.now()}`,
        planId: plan.id,
        planName: plan.name,
        cadence: plan.cadence,
        mealSlot: plan.mealSlot,
        buildingId: building.id,
        buildingName: building.name,
        floorNumber: params.floorNumber,
        officeNumber: params.officeNumber,
        deliverySlot: params.deliverySlot,
        price: plan.price,
        totalMeals: plan.mealsIncluded,
        remainingMeals: plan.mealsIncluded,
        status: 'Active',
        skippedDates: [],
        generatedDates: [],
        createdAt: new Date().toISOString(),
      }
      setSubscriptions((prev) => [nextSub, ...prev])
      return { ok: true, data: nextSub }
    },
    [mealPlans],
  )

  const toggleSubscriptionPause = useCallback((subscriptionId: string) => {
    setSubscriptions((prev) =>
      prev.map((s) => {
        if (s.id !== subscriptionId || s.status === 'Cancelled') return s
        return { ...s, status: s.status === 'Active' ? 'Paused' : 'Active' }
      }),
    )
  }, [])

  const skipSubscriptionDate = useCallback((subscriptionId: string, date: string) => {
    if (!date) return
    setSubscriptions((prev) =>
      prev.map((s) => {
        if (s.id !== subscriptionId || s.skippedDates.includes(date)) return s
        return { ...s, skippedDates: [...s.skippedDates, date] }
      }),
    )
  }, [])

  const updateSubscriptionSlot = useCallback(
    (subscriptionId: string, deliverySlot: string) => {
      setSubscriptions((prev) =>
        prev.map((s) => (s.id === subscriptionId ? { ...s, deliverySlot } : s)),
      )
    },
    [],
  )

  const renewSubscription = useCallback((subscriptionId: string) => {
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.id === subscriptionId
          ? {
              ...s,
              status: 'Active',
              remainingMeals: s.remainingMeals + s.totalMeals,
            }
          : s,
      ),
    )
  }, [])

  const cancelSubscription = useCallback((subscriptionId: string) => {
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.id === subscriptionId ? { ...s, status: 'Cancelled' } : s,
      ),
    )
  }, [])

  const generateSubscriptionMealOrder = useCallback<
    AdvancedOrderingContextValue['generateSubscriptionMealOrder']
  >(
    (subscriptionId, serviceDate) => {
      const sub = subscriptions.find((s) => s.id === subscriptionId)
      if (!sub) return { ok: false, error: 'Subscription not found.' }
      const check = canGenerateSubscriptionMeal(sub, serviceDate)
      if (!check.ok) {
        return { ok: false, error: check.reason }
      }
      const plan = mealPlans.find((p) => p.id === sub.planId)
      const product =
        products.find((p) => p.id === plan?.sampleProductId) ?? products[0]
      const building =
        BUILDINGS.find((b) => b.id === sub.buildingId) ?? BUILDINGS[0]
      const perMealValue = roundCurrency(sub.price / Math.max(1, sub.totalMeals))
      const orderId = `AB-SUB-${Math.floor(100000 + Math.random() * 900000)}`

      const order: OrderRecord = {
        id: orderId,
        createdAt: new Date().toISOString(),
        status: 'Order Accepted',
        items: [
          {
            productId: product.id,
            productName: `${sub.planName} (${product.name})`,
            quantity: 1,
            unitPrice: perMealValue,
            lineTotal: perMealValue,
            customizationsSummary: `${sub.deliverySlot} • ${serviceDate}`,
            specialInstructions: 'Subscription scheduled meal',
          },
        ],
        subtotal: perMealValue,
        discountAmount: 0,
        couponCode: null,
        deliveryFee: 0,
        taxAmount: 0,
        totalAmount: perMealValue,
        paymentMethod: 'upi',
        deliveryMode: 'desk',
        address: {
          buildingName: building.name,
          towerName: building.towerName,
          floorNumber: sub.floorNumber,
          officeNumber: sub.officeNumber,
          companyName: 'Subscription Member',
          customerName: 'Subscriber',
          phoneNumber: '9876501234',
          deliveryInstructions: `Subscription ${sub.id} • ${sub.deliverySlot}`,
        },
        estimatedPrepMinutes: product.prepTimeMinutes,
        estimatedDeliveryMinutes:
          product.prepTimeMinutes + building.estimatedTransitMinutes,
      }

      setSubscriptions((prev) =>
        prev.map((s) =>
          s.id === sub.id
            ? {
                ...s,
                remainingMeals: Math.max(0, s.remainingMeals - 1),
                generatedDates: [...s.generatedDates, serviceDate],
              }
            : s,
        ),
      )
      recordExternalOrder(order)
      return { ok: true, data: orderId }
    },
    [mealPlans, products, recordExternalOrder, subscriptions],
  )

  const upsertMealPlan = useCallback((plan: MealPlan) => {
    setMealPlans((prev) => {
      const exists = prev.some((p) => p.id === plan.id)
      if (exists) return prev.map((p) => (p.id === plan.id ? plan : p))
      return [plan, ...prev]
    })
  }, [])

  // Scheduled Orders
  const createScheduledOrder = useCallback<
    AdvancedOrderingContextValue['createScheduledOrder']
  >(
    (params) => {
      const cutoffCheck = isScheduleBeforeCutoff(
        params.scheduledDate,
        params.timeSlot,
      )
      if (!cutoffCheck.ok) {
        return { ok: false, error: cutoffCheck.reason }
      }
      const product = products.find((p) => p.id === params.productId)
      if (!product || !product.isAvailable) {
        return { ok: false, error: 'Selected dish is currently unavailable.' }
      }
      const building =
        BUILDINGS.find((b) => b.id === params.buildingId) ?? BUILDINGS[0]
      const unitPrice = product.discountedPrice ?? product.price
      const next: ScheduledOrder = {
        id: `SCH-${Date.now()}`,
        buildingId: building.id,
        buildingName: building.name,
        floorNumber: params.floorNumber,
        officeNumber: params.officeNumber,
        scheduledDate: params.scheduledDate,
        timeSlot: params.timeSlot,
        repeatCadence: params.repeatCadence,
        productId: product.id,
        productName: product.name,
        quantity: params.quantity,
        totalAmount: roundCurrency(unitPrice * params.quantity),
        reminderEnabled: params.reminderEnabled,
        status: 'Scheduled',
        createdAt: new Date().toISOString(),
      }
      setScheduledOrders((prev) => [next, ...prev])
      return { ok: true, data: next }
    },
    [products],
  )

  const cancelScheduledOrder = useCallback<
    AdvancedOrderingContextValue['cancelScheduledOrder']
  >(
    (scheduledOrderId) => {
      const target = scheduledOrders.find((s) => s.id === scheduledOrderId)
      if (!target) return { ok: false, error: 'Scheduled order not found.' }
      const cutoffCheck = isScheduleBeforeCutoff(
        target.scheduledDate,
        target.timeSlot,
      )
      if (!cutoffCheck.ok) {
        return {
          ok: false,
          error: `Cancellation window closed: ${cutoffCheck.reason}`,
        }
      }
      setScheduledOrders((prev) =>
        prev.map((s) =>
          s.id === scheduledOrderId ? { ...s, status: 'Cancelled' } : s,
        ),
      )
      return { ok: true }
    },
    [scheduledOrders],
  )

  // Group Orders
  const createGroupOrder = useCallback<
    AdvancedOrderingContextValue['createGroupOrder']
  >((params) => {
    const building =
      BUILDINGS.find((b) => b.id === params.buildingId) ?? BUILDINGS[0]
    const code = `GRP-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
    const group: GroupOrder = {
      id: code,
      inviteCode: code,
      hostName: params.hostName.trim(),
      title: params.title.trim(),
      buildingId: building.id,
      buildingName: building.name,
      floorNumber: params.floorNumber,
      officeNumber: params.officeNumber,
      paymentSplitMode: params.paymentSplitMode,
      deadlineAt: params.deadlineAt,
      status: 'Open',
      participants: [],
      createdAt: new Date().toISOString(),
    }
    setGroupOrders((prev) => [group, ...prev])
    return { ok: true, data: group }
  }, [])

  const addGroupParticipantItem = useCallback<
    AdvancedOrderingContextValue['addGroupParticipantItem']
  >(
    (params) => {
      const group = groupOrders.find((g) => g.id === params.groupOrderId)
      if (!group) return { ok: false, error: 'Group order not found.' }
      const openCheck = isGroupOrderOpen(group)
      if (!openCheck.ok) return { ok: false, error: openCheck.reason }

      const product = products.find((p) => p.id === params.productId)
      if (!product || !product.isAvailable) {
        return { ok: false, error: 'Selected dish is unavailable.' }
      }
      const unitPrice = product.discountedPrice ?? product.price
      const qty = Math.max(1, params.quantity)

      setGroupOrders((prev) =>
        prev.map((g) =>
          g.id === group.id
            ? {
                ...g,
                participants: [
                  ...g.participants,
                  {
                    id: `gp-${Date.now()}`,
                    participantName: params.participantName.trim(),
                    productId: product.id,
                    productName: product.name,
                    quantity: qty,
                    unitPrice,
                    lineTotal: roundCurrency(unitPrice * qty),
                  },
                ],
              }
            : g,
        ),
      )
      return { ok: true }
    },
    [groupOrders, products],
  )

  const submitGroupOrder = useCallback<
    AdvancedOrderingContextValue['submitGroupOrder']
  >(
    (groupOrderId) => {
      const group = groupOrders.find((g) => g.id === groupOrderId)
      if (!group) return { ok: false, error: 'Group order not found.' }
      if (group.status !== 'Open') {
        return { ok: false, error: `Group order is already ${group.status}.` }
      }
      if (group.participants.length === 0) {
        return { ok: false, error: 'Add at least one participant meal first.' }
      }
      const building =
        BUILDINGS.find((b) => b.id === group.buildingId) ?? BUILDINGS[0]
      const subtotal = roundCurrency(
        group.participants.reduce((s, p) => s + p.lineTotal, 0),
      )
      const taxAmount = roundCurrency(
        (subtotal * businessConfig.taxRatePercent) / 100,
      )
      const totalAmount = roundCurrency(
        subtotal + building.deliveryFee + taxAmount,
      )
      const orderId = `AB-GRP-${Math.floor(100000 + Math.random() * 900000)}`

      const order: OrderRecord = {
        id: orderId,
        createdAt: new Date().toISOString(),
        status: 'Order Placed',
        items: group.participants.map((p) => ({
          productId: p.productId,
          productName: `${p.productName} (${p.participantName})`,
          quantity: p.quantity,
          unitPrice: p.unitPrice,
          lineTotal: p.lineTotal,
          customizationsSummary: `Group: ${group.title}`,
          specialInstructions: '',
        })),
        subtotal,
        discountAmount: 0,
        couponCode: null,
        deliveryFee: building.deliveryFee,
        taxAmount,
        totalAmount,
        paymentMethod: 'upi',
        deliveryMode: 'reception',
        address: {
          buildingName: building.name,
          towerName: building.towerName,
          floorNumber: group.floorNumber,
          officeNumber: group.officeNumber,
          companyName: group.title,
          customerName: group.hostName,
          phoneNumber: '9876501234',
          deliveryInstructions: `Group Order (${group.paymentSplitMode})`,
        },
        estimatedPrepMinutes: 22,
        estimatedDeliveryMinutes: 22 + building.estimatedTransitMinutes,
      }

      setGroupOrders((prev) =>
        prev.map((g) =>
          g.id === group.id
            ? { ...g, status: 'Submitted', submittedOrderId: orderId }
            : g,
        ),
      )
      recordExternalOrder(order)
      return { ok: true, data: orderId }
    },
    [businessConfig.taxRatePercent, groupOrders, recordExternalOrder],
  )

  // Corporate Bulk Orders
  const createCorporateBulkOrder = useCallback<
    AdvancedOrderingContextValue['createCorporateBulkOrder']
  >((params) => {
    if (params.headcount < 10) {
      return { ok: false, error: 'Minimum corporate catering quantity is 10 plates.' }
    }
    const pkg =
      CORPORATE_PACKAGES.find((p) => p.id === params.packageId) ??
      CORPORATE_PACKAGES[0]
    const building =
      BUILDINGS.find((b) => b.id === params.buildingId) ?? BUILDINGS[0]
    const pricing = calculateCorporateBulkPricing(params.headcount, pkg.perPlatePrice)
    const entry: CorporateBulkOrder = {
      id: `CORP-${Date.now()}`,
      companyName: params.companyName.trim(),
      gstin: params.gstin?.trim() || undefined,
      contactName: params.contactName.trim(),
      contactPhone: params.contactPhone.trim(),
      buildingId: building.id,
      buildingName: building.name,
      eventTitle: params.eventTitle.trim(),
      eventDate: params.eventDate,
      timeSlot: params.timeSlot,
      headcount: params.headcount,
      packageName: pkg.name,
      perPlatePrice: pkg.perPlatePrice,
      ...pricing,
      assignedKitchen: 'Central Kitchen',
      status: 'Pending Approval',
      createdAt: new Date().toISOString(),
    }
    setCorporateOrders((prev) => [entry, ...prev])
    return { ok: true, data: entry }
  }, [])

  const updateCorporateOrderStatus = useCallback(
    (
      corporateOrderId: string,
      status: CorporateBulkOrder['status'],
      assignedKitchen?: string,
    ) => {
      setCorporateOrders((prev) =>
        prev.map((c) =>
          c.id === corporateOrderId
            ? {
                ...c,
                status,
                assignedKitchen: assignedKitchen ?? c.assignedKitchen,
              }
            : c,
        ),
      )
    },
    [],
  )

  const value = useMemo<AdvancedOrderingContextValue>(
    () => ({
      mealPlans,
      subscriptions,
      scheduledOrders,
      groupOrders,
      corporateOrders,
      subscribeToPlan,
      toggleSubscriptionPause,
      skipSubscriptionDate,
      updateSubscriptionSlot,
      renewSubscription,
      cancelSubscription,
      generateSubscriptionMealOrder,
      upsertMealPlan,
      createScheduledOrder,
      cancelScheduledOrder,
      createGroupOrder,
      addGroupParticipantItem,
      submitGroupOrder,
      createCorporateBulkOrder,
      updateCorporateOrderStatus,
    }),
    [
      mealPlans,
      subscriptions,
      scheduledOrders,
      groupOrders,
      corporateOrders,
      subscribeToPlan,
      toggleSubscriptionPause,
      skipSubscriptionDate,
      updateSubscriptionSlot,
      renewSubscription,
      cancelSubscription,
      generateSubscriptionMealOrder,
      upsertMealPlan,
      createScheduledOrder,
      cancelScheduledOrder,
      createGroupOrder,
      addGroupParticipantItem,
      submitGroupOrder,
      createCorporateBulkOrder,
      updateCorporateOrderStatus,
    ],
  )

  return (
    <AdvancedOrderingContext.Provider value={value}>
      {children}
    </AdvancedOrderingContext.Provider>
  )
}
