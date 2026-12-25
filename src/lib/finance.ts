import { roundCurrency } from '@/lib/pricing'
import type { OrderRecord } from '@/types/ordering'
import type {
  ExpenseRecord,
  InventoryItem,
  PurchaseEntry,
  RefundRecord,
  WastageRecord,
} from '@/types/operations'

export interface ProfitAndLossSummary {
  grossSales: number
  discountsTotal: number
  deliveryFeesTotal: number
  gstCollected: number
  refundsTotal: number
  netSales: number
  cogsTotal: number
  wastageLoss: number
  grossProfit: number
  operatingExpenses: number
  netProfit: number
  cashCollections: number
  upiCollections: number
  onlineCollections: number
}

/**
 * Business Rule #24: Prevents inventory stock from becoming negative.
 */
export function validateInventoryDelta(
  item: InventoryItem,
  delta: number,
): { ok: boolean; nextStock: number; error?: string } {
  const nextStock = roundCurrency(item.currentStock + delta)
  if (nextStock < 0) {
    return {
      ok: false,
      nextStock: item.currentStock,
      error: `Cannot reduce "${item.name}" below 0 ${item.unit} (available: ${item.currentStock} ${item.unit}).`,
    }
  }
  return { ok: true, nextStock }
}

export function computeProfitAndLoss(params: {
  orders: OrderRecord[]
  refunds: RefundRecord[]
  expenses: ExpenseRecord[]
  purchases: PurchaseEntry[]
  wastage: WastageRecord[]
}): ProfitAndLossSummary {
  const validOrders = params.orders.filter(
    (o) => o.status !== 'Cancelled' && o.status !== 'Rejected',
  )

  const grossSales = roundCurrency(
    validOrders.reduce((s, o) => s + o.totalAmount, 0),
  )
  const discountsTotal = roundCurrency(
    validOrders.reduce((s, o) => s + o.discountAmount, 0),
  )
  const deliveryFeesTotal = roundCurrency(
    validOrders.reduce((s, o) => s + o.deliveryFee, 0),
  )
  const gstCollected = roundCurrency(
    validOrders.reduce((s, o) => s + o.taxAmount, 0),
  )
  const refundsTotal = roundCurrency(
    params.refunds.reduce((s, r) => s + r.amount, 0),
  )
  const netSales = roundCurrency(Math.max(0, grossSales - refundsTotal))

  const cashCollections = roundCurrency(
    validOrders
      .filter((o) => o.paymentMethod === 'cod')
      .reduce((s, o) => s + o.totalAmount, 0),
  )
  const upiCollections = roundCurrency(
    validOrders
      .filter((o) => o.paymentMethod === 'upi')
      .reduce((s, o) => s + o.totalAmount, 0),
  )
  const onlineCollections = roundCurrency(
    validOrders
      .filter((o) => o.paymentMethod === 'razorpay')
      .reduce((s, o) => s + o.totalAmount, 0),
  )

  const purchaseCogs = roundCurrency(
    params.purchases.reduce((s, p) => s + p.totalCost, 0),
  )
  const wastageLoss = roundCurrency(
    params.wastage.reduce((s, w) => s + w.estimatedLoss, 0),
  )
  const foodPurchaseExpenses = roundCurrency(
    params.expenses
      .filter((e) => e.category === 'Food Purchasing')
      .reduce((s, e) => s + e.amount, 0),
  )
  const cogsTotal = roundCurrency(
    purchaseCogs + wastageLoss + foodPurchaseExpenses,
  )
  const grossProfit = roundCurrency(netSales - cogsTotal)

  const operatingExpenses = roundCurrency(
    params.expenses
      .filter((e) => e.category !== 'Food Purchasing')
      .reduce((s, e) => s + e.amount, 0),
  )
  const netProfit = roundCurrency(grossProfit - operatingExpenses)

  return {
    grossSales,
    discountsTotal,
    deliveryFeesTotal,
    gstCollected,
    refundsTotal,
    netSales,
    cogsTotal,
    wastageLoss,
    grossProfit,
    operatingExpenses,
    netProfit,
    cashCollections,
    upiCollections,
    onlineCollections,
  }
}

export function splitGstAmount(taxableAmount: number, gstRatePercent = 5) {
  const totalGst = roundCurrency((taxableAmount * gstRatePercent) / 100)
  const cgstAmount = roundCurrency(totalGst / 2)
  const sgstAmount = roundCurrency(totalGst - cgstAmount)
  const totalAmount = roundCurrency(taxableAmount + cgstAmount + sgstAmount)
  return { cgstAmount, sgstAmount, totalAmount }
}
