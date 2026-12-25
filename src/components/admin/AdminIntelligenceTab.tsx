import { useMemo, useState } from 'react'
import {
  Activity,
  Brain,
  Clock,
  Download,
  Flame,
  Info,
  PackageSearch,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useOperations } from '@/context/operations-context'
import { useOrdering } from '@/context/ordering-context'
import {
  computeDeliverySlaMetrics,
  computeForecastSeries,
  computePeakHourCurve,
  computeProductIntelligence,
  generateOperationalRecommendations,
} from '@/lib/analytics'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'

type VelocityFilter = 'All' | 'Top Mover' | 'Steady' | 'Slow Moving'

function exportAnalyticsCsv(rows: string[][]) {
  const csv = rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'aetherbite-intelligence-report.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export function AdminIntelligenceTab({
  onJumpToCombos,
  onJumpToOperations,
}: {
  onJumpToCombos?: () => void
  onJumpToOperations?: () => void
}) {
  const { orders, products, buildings } = useOrdering()
  const { inventoryItems } = useOperations()
  const [velocityFilter, setVelocityFilter] = useState<VelocityFilter>('All')

  const forecast = useMemo(() => computeForecastSeries(orders), [orders])
  const productIntel = useMemo(
    () => computeProductIntelligence(products, orders),
    [products, orders],
  )
  const peakHours = useMemo(() => computePeakHourCurve(orders), [orders])
  const sla = useMemo(
    () => computeDeliverySlaMetrics(orders, buildings),
    [orders, buildings],
  )

  const recommendations = useMemo(
    () =>
      generateOperationalRecommendations({
        productIntel,
        peakHours,
        inventoryItems,
        sla,
      }),
    [productIntel, peakHours, inventoryItems, sla],
  )

  const slowMovingCount = useMemo(
    () => productIntel.filter((p) => p.velocityTag === 'Slow Moving').length,
    [productIntel],
  )

  const filteredProducts = useMemo(() => {
    const base =
      velocityFilter === 'All'
        ? productIntel
        : productIntel.filter((p) => p.velocityTag === velocityFilter)
    return base.slice(0, 12)
  }, [productIntel, velocityFilter])

  const handleExportCsv = () => {
    exportAnalyticsCsv([
      ['Product', 'Category', 'Units Sold', 'Actual Revenue', 'Est. Margin %', 'Velocity'],
      ...productIntel.map((p) => [
        p.name,
        p.categoryName,
        String(p.unitsSold),
        String(p.actualRevenue),
        `${p.estimatedMarginPercent}%`,
        p.velocityTag,
      ]),
    ])
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-950 dark:text-white">
            AI Intelligence, Forecasting &amp; SLA Analytics
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Sales velocity, peak-hour load curves, estimated product margins, and building SLA tracking.
          </p>
        </div>

        <Button size="sm" variant="glass" onClick={handleExportCsv}>
          <Download className="h-3.5 w-3.5" />
          Export Intelligence CSV
        </Button>
      </div>

      <GlassCard className="flex items-start gap-3 border-violet-400/35 bg-violet-500/10 p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
        <p className="text-xs text-slate-700 dark:text-slate-200">
          <strong>Actuals vs. Forecasts:</strong> Recorded order figures represent{' '}
          <strong>Actual Sales</strong> from your ledger. Next-7-day revenue values marked with{' '}
          <code>*</code> are <strong>Heuristic Moving-Average Projections</strong> based on active day throughput and weekday campus patterns — not guaranteed future revenue.
        </p>
      </GlassCard>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Actual Valid Sales
            </span>
            <Badge variant="success" className="shrink-0 whitespace-nowrap">
              Actual
            </Badge>
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-950 dark:text-white">
            {formatCurrency(forecast.actualTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Avg active day: {formatCurrency(forecast.avgDailyActual)}
          </p>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Projected Next 7 Days
            </span>
            <Badge variant="info" className="shrink-0 whitespace-nowrap">
              Forecast *
            </Badge>
          </div>
          <p className="mt-1 text-2xl font-bold text-violet-600 dark:text-violet-300">
            {formatCurrency(forecast.projectedNext7DaysTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Weighted weekday demand heuristic
          </p>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Campus SLA Performance
            </span>
            <Clock className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-950 dark:text-white">
            {sla.overallOnTimePercent}% On-Time
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Avg ETA {sla.avgQuotedMinutes} mins · {sla.delayedCount} delayed
          </p>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Slow-Moving Menu SKUs
            </span>
            <PackageSearch className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-950 dark:text-white">
            {slowMovingCount} SKUs
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Candidates for combo bundling
          </p>
        </GlassCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-950 dark:text-white">
              <TrendingUp className="h-4 w-4 text-violet-500" />
              Actual Revenue vs. 7-Day Forecast *
            </h3>
            <Badge variant="info">Moving Avg</Badge>
          </div>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecast.series}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="dayLabel" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="actualRevenue"
                  name="Actual Sales (INR)"
                  stroke="#2779a7"
                  fill="#2779a7"
                  fillOpacity={0.28}
                  connectNulls={false}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="projectedRevenue"
                  name="Projected Forecast* (INR)"
                  stroke="#ECD06F"
                  fill="#ECD06F"
                  fillOpacity={0.24}
                  strokeDasharray="5 5"
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-950 dark:text-white">
              <Flame className="h-4 w-4 text-[#D14836]" />
              Peak-Hour Campus Demand Windows
            </h3>
            <Badge variant="warning">Prep Staffing</Badge>
          </div>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={peakHours}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="windowLabel" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="orderCount"
                  name="Orders"
                  fill="#D14836"
                  radius={[8, 8, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      <GlassCard className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-950 dark:text-white">
            <Brain className="h-4 w-4 text-violet-500" />
            AI Operational Recommendations
          </h3>
          <Badge variant="brand">
            <Sparkles className="h-3 w-3" />
            {recommendations.length} insights
          </Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {recommendations.map((rec) => (
            <div
              key={rec.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 dark:bg-slate-900/40"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="info">{rec.category}</Badge>
                  <Badge
                    variant={rec.confidence === 'High Signal' ? 'success' : 'default'}
                  >
                    {rec.confidence}
                  </Badge>
                </div>
                <p className="font-semibold text-sm text-slate-950 dark:text-white">
                  {rec.title}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {rec.rationale}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-2.5">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {rec.suggestedAction}
                </span>
                {rec.category === 'Combos' && onJumpToCombos && (
                  <Button size="sm" variant="glass" onClick={onJumpToCombos}>
                    Open Combos
                  </Button>
                )}
                {rec.category === 'Inventory' && onJumpToOperations && (
                  <Button size="sm" variant="glass" onClick={onJumpToOperations}>
                    Restock
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="space-y-4 overflow-x-auto p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-950 dark:text-white">
            <Activity className="h-4 w-4 text-emerald-500" />
            Product Velocity &amp; Estimated Profitability
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Top Mover', 'Steady', 'Slow Moving'] as VelocityFilter[]).map(
              (tag) => (
                <Button
                  key={tag}
                  size="sm"
                  variant={velocityFilter === tag ? 'primary' : 'glass'}
                  onClick={() => setVelocityFilter(tag)}
                >
                  {tag}
                </Button>
              ),
            )}
          </div>
        </div>

        <table className="w-full min-w-[660px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/15 text-xs uppercase text-slate-500 dark:text-slate-400">
              <th className="py-2 pr-3">Product</th>
              <th className="py-2 pr-3">Category</th>
              <th className="py-2 pr-3">Units Sold</th>
              <th className="py-2 pr-3">Actual Revenue</th>
              <th className="py-2 pr-3">Est. Margin</th>
              <th className="py-2">Velocity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filteredProducts.map((row) => (
              <tr key={row.productId}>
                <td className="py-2.5 pr-3 font-medium text-slate-950 dark:text-white">
                  {row.name}
                </td>
                <td className="py-2.5 pr-3 text-xs">{row.categoryName}</td>
                <td className="py-2.5 pr-3 font-mono">{row.unitsSold}</td>
                <td className="py-2.5 pr-3 font-semibold">
                  {formatCurrency(row.actualRevenue)}
                </td>
                <td className="py-2.5 pr-3 text-xs">
                  ~{row.estimatedMarginPercent}% ({formatCurrency(row.estimatedGrossProfit)} est.)
                </td>
                <td className="py-2.5">
                  <Badge
                    variant={
                      row.velocityTag === 'Top Mover'
                        ? 'success'
                        : row.velocityTag === 'Steady'
                          ? 'info'
                          : 'warning'
                    }
                  >
                    {row.velocityTag}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>

      <GlassCard className="overflow-x-auto p-5">
        <h3 className="mb-3 text-base font-semibold text-slate-950 dark:text-white">
          Building Delivery SLA Breakdown
        </h3>
        <table className="w-full min-w-[580px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/15 text-xs uppercase text-slate-500 dark:text-slate-400">
              <th className="py-2 pr-3">Building</th>
              <th className="py-2 pr-3">Orders</th>
              <th className="py-2 pr-3">Delivered</th>
              <th className="py-2 pr-3">Delayed</th>
              <th className="py-2 pr-3">Avg ETA</th>
              <th className="py-2">On-Time SLA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {sla.byBuilding.map((b) => (
              <tr key={b.buildingName}>
                <td className="py-2.5 pr-3 font-medium text-slate-950 dark:text-white">
                  {b.buildingName}
                </td>
                <td className="py-2.5 pr-3">{b.totalOrders}</td>
                <td className="py-2.5 pr-3">{b.deliveredOrders}</td>
                <td className="py-2.5 pr-3">{b.delayedOrders}</td>
                <td className="py-2.5 pr-3">~{b.avgEstimatedMinutes} mins</td>
                <td className="py-2.5">
                  <Badge variant={b.onTimeRatePercent >= 90 ? 'success' : 'warning'}>
                    {b.onTimeRatePercent}%
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
    </div>
  )
}
