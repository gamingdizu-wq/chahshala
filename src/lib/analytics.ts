import { roundCurrency } from '@/lib/pricing'
import type { Building, OrderRecord, Product } from '@/types/ordering'
import type { InventoryItem } from '@/types/operations'

export interface ForecastPoint {
  dayLabel: string
  actualRevenue: number | null
  projectedRevenue: number | null
  projectedOrders: number
  isForecast: boolean
}

export interface ProductIntelligenceRow {
  productId: string
  name: string
  categoryName: string
  unitsSold: number
  actualRevenue: number
  estimatedUnitCost: number
  estimatedMarginPercent: number
  estimatedGrossProfit: number
  velocityTag: 'Top Mover' | 'Steady' | 'Slow Moving'
}

export interface PeakHourBucket {
  windowLabel: string
  hourRange: string
  orderCount: number
  revenue: number
  loadLevel: 'High' | 'Moderate' | 'Low'
}

export interface BuildingSlaRow {
  buildingName: string
  totalOrders: number
  deliveredOrders: number
  delayedOrders: number
  onTimeRatePercent: number
  avgEstimatedMinutes: number
}

export interface OperationalRecommendation {
  id: string
  category: 'Inventory' | 'Combos' | 'Kitchen' | 'Delivery'
  title: string
  rationale: string
  suggestedAction: string
  confidence: 'Heuristic' | 'High Signal'
}

function estimateFoodCostRatio(categoryName: string): number {
  const lower = categoryName.toLowerCase()
  if (lower.includes('coffee') || lower.includes('beverage') || lower.includes('chai')) {
    return 0.24
  }
  if (lower.includes('dessert') || lower.includes('pastry')) {
    return 0.32
  }
  if (lower.includes('combo') || lower.includes('thali')) {
    return 0.42
  }
  return 0.36
}

/**
 * Computes historical daily revenue from actual valid orders and projects the next
 * 7 days using a weighted moving-average heuristic. Actuals and forecasts remain separate fields.
 */
export function computeForecastSeries(
  orders: OrderRecord[],
  referenceIso?: string,
): {
  series: ForecastPoint[]
  actualTotal: number
  projectedNext7DaysTotal: number
  avgDailyActual: number
} {
  const validOrders = orders.filter(
    (o) => o.status !== 'Cancelled' && o.status !== 'Rejected',
  )

  const baseDate = referenceIso
    ? new Date(referenceIso)
    : validOrders[0]
      ? new Date(validOrders[0].createdAt)
      : new Date('2026-12-06T12:00:00.000Z')

  const dayMs = 86_400_000
  const actualBuckets: { label: string; revenue: number; count: number }[] = []

  for (let offset = -6; offset <= 0; offset += 1) {
    const d = new Date(baseDate.getTime() + offset * dayMs)
    const key = d.toISOString().slice(0, 10)
    const label = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })
    const dayOrders = validOrders.filter((o) => o.createdAt.slice(0, 10) === key)
    const dayRev = roundCurrency(
      dayOrders.reduce((sum, o) => sum + o.totalAmount, 0),
    )
    actualBuckets.push({ label, revenue: dayRev, count: dayOrders.length })
  }

  const nonZeroDays = actualBuckets.filter((b) => b.revenue > 0)
  const actualTotal = roundCurrency(
    validOrders.reduce((sum, o) => sum + o.totalAmount, 0),
  )
  const avgDailyActual = roundCurrency(
    nonZeroDays.length > 0
      ? nonZeroDays.reduce((s, b) => s + b.revenue, 0) / nonZeroDays.length
      : actualTotal,
  )
  const avgOrdersPerActiveDay =
    nonZeroDays.length > 0
      ? nonZeroDays.reduce((s, b) => s + b.count, 0) / nonZeroDays.length
      : Math.max(1, validOrders.length)

  const series: ForecastPoint[] = actualBuckets.map((b) => ({
    dayLabel: b.label,
    actualRevenue: b.revenue,
    projectedRevenue: null,
    projectedOrders: b.count,
    isForecast: false,
  }))

  // Corporate demand weights: weekdays stronger than weekend campus days
  const weekdayFactors = [1.08, 1.12, 1.05, 1.1, 0.96, 0.62, 0.58]
  let projectedNext7DaysTotal = 0

  for (let step = 1; step <= 7; step += 1) {
    const d = new Date(baseDate.getTime() + step * dayMs)
    const label = `${d.toLocaleDateString('en-IN', { weekday: 'short' })}*`
    const factor = weekdayFactors[(d.getDay() + 6) % 7] ?? 1
    const projectedRevenue = roundCurrency(avgDailyActual * factor)
    const projectedOrders = Math.max(1, Math.round(avgOrdersPerActiveDay * factor))
    projectedNext7DaysTotal = roundCurrency(projectedNext7DaysTotal + projectedRevenue)

    series.push({
      dayLabel: label,
      actualRevenue: null,
      projectedRevenue,
      projectedOrders,
      isForecast: true,
    })
  }

  return {
    series,
    actualTotal,
    projectedNext7DaysTotal,
    avgDailyActual,
  }
}

export function computeProductIntelligence(
  products: Product[],
  orders: OrderRecord[],
): ProductIntelligenceRow[] {
  const validOrders = orders.filter(
    (o) => o.status !== 'Cancelled' && o.status !== 'Rejected',
  )
  const salesMap = new Map<string, { units: number; revenue: number }>()

  for (const order of validOrders) {
    for (const item of order.items) {
      const prev = salesMap.get(item.productId) ?? { units: 0, revenue: 0 }
      salesMap.set(item.productId, {
        units: prev.units + item.quantity,
        revenue: roundCurrency(prev.revenue + item.lineTotal),
      })
    }
  }

  const rows: ProductIntelligenceRow[] = products.map((product) => {
    const stats = salesMap.get(product.id) ?? { units: 0, revenue: 0 }
    const effectivePrice = product.discountedPrice ?? product.price
    const costRatio = estimateFoodCostRatio(product.categoryName)
    const estimatedUnitCost = roundCurrency(effectivePrice * costRatio)
    const estimatedMarginPercent = Math.round((1 - costRatio) * 100)
    const estimatedGrossProfit = roundCurrency(
      Math.max(0, stats.revenue - stats.units * estimatedUnitCost),
    )

    let velocityTag: ProductIntelligenceRow['velocityTag'] = 'Slow Moving'
    if (stats.units >= 2 || product.popularityScore >= 92) {
      velocityTag = stats.units > 0 ? 'Top Mover' : 'Steady'
    } else if (stats.units === 1 || product.popularityScore >= 78) {
      velocityTag = 'Steady'
    }

    return {
      productId: product.id,
      name: product.name,
      categoryName: product.categoryName,
      unitsSold: stats.units,
      actualRevenue: stats.revenue,
      estimatedUnitCost,
      estimatedMarginPercent,
      estimatedGrossProfit,
      velocityTag,
    }
  })

  return rows.sort((a, b) => b.actualRevenue - a.actualRevenue || b.unitsSold - a.unitsSold)
}

export function computePeakHourCurve(
  orders: OrderRecord[],
  useUtc = false,
): PeakHourBucket[] {
  const windows: {
    windowLabel: string
    hourRange: string
    minHour: number
    maxHour: number
  }[] = [
    { windowLabel: 'Early / Morning', hourRange: '06:00–11:59', minHour: 6, maxHour: 11 },
    { windowLabel: 'Lunch Rush', hourRange: '12:00–14:59', minHour: 12, maxHour: 14 },
    { windowLabel: 'Chai & Snacks', hourRange: '15:00–17:59', minHour: 15, maxHour: 17 },
    { windowLabel: 'Evening Dinner', hourRange: '18:00–23:59', minHour: 18, maxHour: 23 },
  ]

  const validOrders = orders.filter(
    (o) => o.status !== 'Cancelled' && o.status !== 'Rejected',
  )

  return windows.map((w) => {
    const matched = validOrders.filter((o) => {
      const d = new Date(o.createdAt)
      const hour = useUtc ? d.getUTCHours() : d.getHours()
      return hour >= w.minHour && hour <= w.maxHour
    })
    const orderCount = matched.length
    const revenue = roundCurrency(matched.reduce((s, o) => s + o.totalAmount, 0))
    const loadLevel: PeakHourBucket['loadLevel'] =
      orderCount >= 2 ? 'High' : orderCount === 1 ? 'Moderate' : 'Low'
    return {
      windowLabel: w.windowLabel,
      hourRange: w.hourRange,
      orderCount,
      revenue,
      loadLevel,
    }
  })
}

export function computeDeliverySlaMetrics(
  orders: OrderRecord[],
  buildings: Building[],
): {
  overallOnTimePercent: number
  avgQuotedMinutes: number
  delayedCount: number
  byBuilding: BuildingSlaRow[]
} {
  const activeOrCompleted = orders.filter(
    (o) => o.status !== 'Cancelled' && o.status !== 'Rejected',
  )
  const delayedCount = activeOrCompleted.filter((o) => Boolean(o.isDelayed)).length
  const overallOnTimePercent =
    activeOrCompleted.length === 0
      ? 100
      : Math.round(
          ((activeOrCompleted.length - delayedCount) / activeOrCompleted.length) * 100,
        )
  const avgQuotedMinutes =
    activeOrCompleted.length === 0
      ? 0
      : Math.round(
          activeOrCompleted.reduce((s, o) => s + o.estimatedDeliveryMinutes, 0) /
            activeOrCompleted.length,
        )

  const byBuilding: BuildingSlaRow[] = buildings.map((b) => {
    const bOrders = activeOrCompleted.filter(
      (o) => o.address.buildingName === b.name,
    )
    const deliveredOrders = bOrders.filter((o) => o.status === 'Delivered').length
    const delayedOrders = bOrders.filter((o) => Boolean(o.isDelayed)).length
    const onTimeRatePercent =
      bOrders.length === 0
        ? 100
        : Math.round(((bOrders.length - delayedOrders) / bOrders.length) * 100)
    const avgEstimatedMinutes =
      bOrders.length === 0
        ? b.estimatedTransitMinutes + 12
        : Math.round(
            bOrders.reduce((s, o) => s + o.estimatedDeliveryMinutes, 0) /
              bOrders.length,
          )

    return {
      buildingName: b.name,
      totalOrders: bOrders.length,
      deliveredOrders,
      delayedOrders,
      onTimeRatePercent,
      avgEstimatedMinutes,
    }
  })

  return {
    overallOnTimePercent,
    avgQuotedMinutes,
    delayedCount,
    byBuilding,
  }
}

export function generateOperationalRecommendations(params: {
  productIntel: ProductIntelligenceRow[]
  peakHours: PeakHourBucket[]
  inventoryItems: InventoryItem[]
  sla: ReturnType<typeof computeDeliverySlaMetrics>
}): OperationalRecommendation[] {
  const recs: OperationalRecommendation[] = []

  const lowStock = params.inventoryItems.filter(
    (item) => item.currentStock <= item.reorderLevel,
  )
  if (lowStock.length > 0) {
    recs.push({
      id: 'rec-inv-low',
      category: 'Inventory',
      title: `Restock ${lowStock[0].name} before next rush`,
      rationale: `${lowStock.length} inventory SKU(s) are at or below reorder level (${lowStock[0].currentStock} ${lowStock[0].unit} left).`,
      suggestedAction: 'Raise a purchase order under Inventory & Finance.',
      confidence: 'High Signal',
    })
  }

  const slowMovers = params.productIntel.filter((p) => p.velocityTag === 'Slow Moving')
  const topMover = params.productIntel[0]
  if (slowMovers.length > 0 && topMover) {
    recs.push({
      id: 'rec-combo-slow',
      category: 'Combos',
      title: `Pair slow-moving "${slowMovers[0].name}" with "${topMover.name}"`,
      rationale: `${slowMovers.length} menu item(s) show zero/low recent order velocity while ${topMover.name} leads demand.`,
      suggestedAction: 'Create a discounted Desk Combo in Combos & Offers.',
      confidence: 'Heuristic',
    })
  }

  const peakWindow = [...params.peakHours].sort(
    (a, b) => b.orderCount - a.orderCount,
  )[0]
  if (peakWindow && peakWindow.orderCount > 0) {
    recs.push({
      id: 'rec-kitchen-peak',
      category: 'Kitchen',
      title: `Pre-batch prep before ${peakWindow.windowLabel} (${peakWindow.hourRange})`,
      rationale: `Highest recorded campus order concentration (${peakWindow.orderCount} orders) falls in this window.`,
      suggestedAction: 'Open extra runner slot or stagger bulk deliveries.',
      confidence: 'High Signal',
    })
  }

  if (params.sla.delayedCount > 0) {
    recs.push({
      id: 'rec-delivery-sla',
      category: 'Delivery',
      title: `Investigate ${params.sla.delayedCount} delayed order(s)`,
      rationale: `Current on-time SLA sits at ${params.sla.overallOnTimePercent}% (avg quoted ETA ${params.sla.avgQuotedMinutes} mins).`,
      suggestedAction: 'Assign dedicated elevator runner during lunch slots.',
      confidence: 'High Signal',
    })
  }

  return recs
}
