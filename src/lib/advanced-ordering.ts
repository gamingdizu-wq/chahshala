import { roundCurrency } from '@/lib/pricing'
import type {
  CustomerSubscription,
  GroupOrder,
  MealPlan,
} from '@/types/advanced-ordering'

export const SCHEDULE_TIME_SLOTS = [
  { id: '08:30', label: '08:30 AM — Morning Breakfast', cutoffHour: 7, cutoffMinute: 45 },
  { id: '12:45', label: '12:45 PM — Corporate Lunch', cutoffHour: 12, cutoffMinute: 0 },
  { id: '16:30', label: '04:30 PM — Chai & Snacks', cutoffHour: 15, cutoffMinute: 45 },
  { id: '19:30', label: '07:30 PM — Late-Shift Dinner', cutoffHour: 18, cutoffMinute: 45 },
] as const

export const DEFAULT_MEAL_PLANS: MealPlan[] = [
  {
    id: 'plan-daily-chai',
    name: 'Daily Barista & Chai Pass',
    description: '10 hot masala chai flasks or cold brews delivered across 10 workdays.',
    cadence: 'Daily',
    mealSlot: 'Tea & Coffee',
    mealsIncluded: 10,
    price: 890,
    sampleProductId: 'prod-105',
    isActive: true,
  },
  {
    id: 'plan-weekly-lunch',
    name: 'Executive Weekly Lunch (5 Days)',
    description: '5 chef-curated protein bowls or homestyle thalis Mon–Fri to your desk.',
    cadence: 'Weekly',
    mealSlot: 'Lunch',
    mealsIncluded: 5,
    price: 1149,
    sampleProductId: 'prod-101',
    isActive: true,
  },
  {
    id: 'plan-monthly-pro',
    name: 'Corporate Monthly Meal Plan (22 Days)',
    description: 'Full 22-workday lunch subscription with priority kitchen slot.',
    cadence: 'Monthly',
    mealSlot: 'Lunch',
    mealsIncluded: 22,
    price: 4690,
    sampleProductId: 'prod-109',
    isActive: true,
  },
  {
    id: 'plan-breakfast-wk',
    name: 'Power Breakfast Weekly (5 Days)',
    description: 'Energizing morning breakfast boxes delivered before 9:00 AM.',
    cadence: 'Weekly',
    mealSlot: 'Breakfast',
    mealsIncluded: 5,
    price: 725,
    sampleProductId: 'prod-110',
    isActive: true,
  },
]

export const CORPORATE_PACKAGES = [
  { id: 'pkg-snack-box', name: 'Boardroom Snack & Coffee Box', perPlatePrice: 210 },
  { id: 'pkg-exec-thali', name: 'Executive Thali & Beverage Catering', perPlatePrice: 295 },
  { id: 'pkg-gourmet-bowl', name: 'Artisan Protein & Biryani Buffet', perPlatePrice: 360 },
] as const

/**
 * Checks whether a scheduled date & slot is still open before its cutoff window.
 */
export function isScheduleBeforeCutoff(
  scheduledDate: string,
  slotId: string,
  now = new Date(),
): { ok: boolean; reason?: string } {
  const slot = SCHEDULE_TIME_SLOTS.find((s) => s.id === slotId)
  if (!slot) {
    return { ok: false, reason: 'Invalid delivery time slot.' }
  }
  const [year, month, day] = scheduledDate.split('-').map(Number)
  if (!year || !month || !day) {
    return { ok: false, reason: 'Invalid date.' }
  }
  const cutoff = new Date(year, month - 1, day, slot.cutoffHour, slot.cutoffMinute, 0, 0)
  if (now.getTime() >= cutoff.getTime()) {
    return {
      ok: false,
      reason: `Cutoff time (${String(slot.cutoffHour).padStart(2, '0')}:${String(slot.cutoffMinute).padStart(2, '0')}) for ${scheduledDate} has passed.`,
    }
  }
  return { ok: true }
}

/**
 * Business Rule #37: prevents generating duplicate subscription orders for the same date.
 */
export function canGenerateSubscriptionMeal(
  subscription: CustomerSubscription,
  serviceDate: string,
): { ok: boolean; reason?: string } {
  if (subscription.status !== 'Active') {
    return { ok: false, reason: `Subscription is ${subscription.status}.` }
  }
  if (subscription.remainingMeals <= 0) {
    return { ok: false, reason: 'No remaining meals left in this plan. Please renew.' }
  }
  if (subscription.skippedDates.includes(serviceDate)) {
    return { ok: false, reason: `${serviceDate} was skipped by the customer.` }
  }
  if (subscription.generatedDates.includes(serviceDate)) {
    return {
      ok: false,
      reason: `Meal order for ${serviceDate} was already generated (duplicate prevented).`,
    }
  }
  return { ok: true }
}

/**
 * Business Rule #38: prevents joining or modifying a group order after its deadline.
 */
export function isGroupOrderOpen(
  group: GroupOrder,
  now = new Date(),
): { ok: boolean; reason?: string } {
  if (group.status !== 'Open') {
    return { ok: false, reason: `Group order is ${group.status}.` }
  }
  if (now.getTime() >= new Date(group.deadlineAt).getTime()) {
    return { ok: false, reason: 'Group order deadline has passed.' }
  }
  return { ok: true }
}

export function calculateCorporateBulkPricing(headcount: number, perPlatePrice: number) {
  const grossAmount = roundCurrency(headcount * perPlatePrice)
  const bulkDiscountPercent = headcount >= 50 ? 20 : headcount >= 25 ? 15 : headcount >= 10 ? 10 : 0
  const bulkDiscountAmount = roundCurrency((grossAmount * bulkDiscountPercent) / 100)
  const netAmount = roundCurrency(grossAmount - bulkDiscountAmount)
  return {
    grossAmount,
    bulkDiscountPercent,
    bulkDiscountAmount,
    netAmount,
  }
}
