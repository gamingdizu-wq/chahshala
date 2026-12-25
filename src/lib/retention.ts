import { roundCurrency } from '@/lib/pricing'
import type { OrderRecord } from '@/types/ordering'
import type {
  CorporateWallet,
  LoyaltyTier,
  LoyaltyTransaction,
} from '@/types/retention'

export function computeLoyaltyTier(lifetimeEarned: number): LoyaltyTier {
  if (lifetimeEarned >= 1500) return 'Platinum'
  if (lifetimeEarned >= 500) return 'Gold'
  return 'Silver'
}

/**
 * Business Rule #40: prevents duplicate loyalty point credits for the same idempotencyKey.
 */
export function canCreditLoyaltyOnce(
  transactions: LoyaltyTransaction[],
  idempotencyKey: string,
): boolean {
  return !transactions.some((tx) => tx.idempotencyKey === idempotencyKey)
}

/**
 * Business Rule #39: enforces active wallet status, balance, daily limit, and monthly limit.
 */
export function validateWalletSpend(
  wallet: CorporateWallet,
  requestedAmount: number,
): {
  ok: boolean
  coveredAmount: number
  employeeSelfPayAmount: number
  reason?: string
} {
  if (!wallet.isActive) {
    return {
      ok: false,
      coveredAmount: 0,
      employeeSelfPayAmount: requestedAmount,
      reason: 'Corporate wallet is currently frozen by company admin.',
    }
  }
  if (requestedAmount <= 0) {
    return { ok: true, coveredAmount: 0, employeeSelfPayAmount: 0 }
  }

  const remainingDaily = Math.max(0, roundCurrency(wallet.dailyLimit - wallet.dailySpent))
  const remainingMonthly = Math.max(0, roundCurrency(wallet.monthlyLimit - wallet.monthlySpent))
  const maxSpendable = Math.min(wallet.balance, remainingDaily, remainingMonthly)

  if (maxSpendable <= 0) {
    return {
      ok: false,
      coveredAmount: 0,
      employeeSelfPayAmount: requestedAmount,
      reason:
        wallet.balance <= 0
          ? 'Corporate wallet balance is ₹0.'
          : remainingDaily <= 0
            ? 'Daily corporate meal spending limit reached.'
            : 'Monthly corporate meal spending limit reached.',
    }
  }

  const coveredAmount = roundCurrency(Math.min(requestedAmount, maxSpendable))
  const employeeSelfPayAmount = roundCurrency(Math.max(0, requestedAmount - coveredAmount))

  return {
    ok: true,
    coveredAmount,
    employeeSelfPayAmount,
  }
}

export interface CustomerRetentionMetric {
  phone: string
  name: string
  company: string
  orderCount: number
  clv: number
  daysSinceLastOrder: number
  isInactive: boolean
  isRepeatCustomer: boolean
}

export function computeRetentionInsights(
  orders: OrderRecord[],
  inactivityThresholdDays = 14,
  nowMs = Date.now(),
) {
  const byCustomer = new Map<
    string,
    {
      phone: string
      name: string
      company: string
      orderCount: number
      clv: number
      lastOrderMs: number
    }
  >()

  for (const ord of orders) {
    if (ord.status === 'Cancelled' || ord.status === 'Rejected') continue
    const key = ord.address.phoneNumber || ord.address.customerName
    const ordMs = new Date(ord.createdAt).getTime()
    const existing = byCustomer.get(key)
    if (!existing) {
      byCustomer.set(key, {
        phone: ord.address.phoneNumber,
        name: ord.address.customerName,
        company: ord.address.companyName,
        orderCount: 1,
        clv: ord.totalAmount,
        lastOrderMs: ordMs,
      })
    } else {
      existing.orderCount += 1
      existing.clv = roundCurrency(existing.clv + ord.totalAmount)
      existing.lastOrderMs = Math.max(existing.lastOrderMs, ordMs)
    }
  }

  const list: CustomerRetentionMetric[] = Array.from(byCustomer.values()).map((c) => {
    const days = Math.max(0, Math.floor((nowMs - c.lastOrderMs) / 86400_000))
    return {
      phone: c.phone,
      name: c.name,
      company: c.company,
      orderCount: c.orderCount,
      clv: c.clv,
      daysSinceLastOrder: days,
      isInactive: days >= inactivityThresholdDays,
      isRepeatCustomer: c.orderCount >= 2,
    }
  })

  const totalCustomers = list.length
  const repeatCustomers = list.filter((c) => c.isRepeatCustomer).length
  const repeatRatePercent =
    totalCustomers > 0 ? Math.round((repeatCustomers / totalCustomers) * 100) : 0
  const avgClv =
    totalCustomers > 0
      ? roundCurrency(list.reduce((s, c) => s + c.clv, 0) / totalCustomers)
      : 0

  return {
    customers: list.sort((a, b) => b.clv - a.clv),
    inactiveCustomers: list.filter((c) => c.isInactive),
    repeatRatePercent,
    avgClv,
  }
}
