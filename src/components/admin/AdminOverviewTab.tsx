import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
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
import { useOrdering } from '@/context/ordering-context'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'

type DateFilter = 'today' | '7d' | 'all'

export function AdminOverviewTab({
  onJumpToOrders,
  onJumpToProducts,
}: {
  onJumpToOrders: () => void
  onJumpToProducts: () => void
}) {
  const { orders, products } = useOrdering()
  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [referenceNow] = useState(() => Date.now())

  const filteredOrders = useMemo(() => {
    if (dateFilter === 'all') return orders
    const cutoffHours = dateFilter === 'today' ? 24 : 24 * 7
    return orders.filter(
      (o) => referenceNow - new Date(o.createdAt).getTime() <= cutoffHours * 3600_000,
    )
  }, [orders, dateFilter, referenceNow])

  const metrics = useMemo(() => {
    const activeOrders = filteredOrders.filter(
      (o) => o.status !== 'Cancelled' && o.status !== 'Rejected',
    )
    const totalRevenue = activeOrders.reduce((s, o) => s + o.totalAmount, 0)
    const pendingCount = filteredOrders.filter((o) => o.status === 'Order Placed').length
    const preparingCount = filteredOrders.filter((o) =>
      ['Order Accepted', 'Preparing', 'Ready for Pickup'].includes(o.status),
    ).length
    const completedCount = filteredOrders.filter((o) => o.status === 'Delivered').length
    const cancelledCount = filteredOrders.filter(
      (o) => o.status === 'Cancelled' || o.status === 'Rejected',
    ).length
    const avgOrderValue = activeOrders.length > 0 ? totalRevenue / activeOrders.length : 0

    const uniquePhones = new Set(filteredOrders.map((o) => o.address.phoneNumber))
    const lowStockProducts = products.filter((p) => p.stockQuantity <= 15)

    // Building-wise revenue
    const buildingMap = new Map<string, { building: string; revenue: number; orders: number }>()
    for (const o of activeOrders) {
      const key = o.address.buildingName
      const existing = buildingMap.get(key) ?? { building: key, revenue: 0, orders: 0 }
      existing.revenue = Math.round((existing.revenue + o.totalAmount) * 100) / 100
      existing.orders += 1
      buildingMap.set(key, existing)
    }

    // Top-selling products
    const productSales = new Map<
      string,
      { name: string; quantity: number; revenue: number }
    >()
    for (const o of activeOrders) {
      for (const item of o.items) {
        const prev = productSales.get(item.productId) ?? {
          name: item.productName,
          quantity: 0,
          revenue: 0,
        }
        prev.quantity += item.quantity
        prev.revenue = Math.round((prev.revenue + item.lineTotal) * 100) / 100
        productSales.set(item.productId, prev)
      }
    }

    // Timeline buckets by hour/day label
    const timelineMap = new Map<string, { label: string; revenue: number; orders: number }>()
    for (const o of [...activeOrders].reverse()) {
      const dt = new Date(o.createdAt)
      const label = dt.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })
      const prev = timelineMap.get(label) ?? { label, revenue: 0, orders: 0 }
      prev.revenue = Math.round((prev.revenue + o.totalAmount) * 100) / 100
      prev.orders += 1
      timelineMap.set(label, prev)
    }

    return {
      totalRevenue,
      totalOrders: filteredOrders.length,
      pendingCount,
      preparingCount,
      completedCount,
      cancelledCount,
      avgOrderValue,
      activeCustomers: uniquePhones.size,
      lowStockProducts,
      buildingRevenue: Array.from(buildingMap.values()),
      topProducts: Array.from(productSales.values())
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5),
      timelineSeries: Array.from(timelineMap.values()),
    }
  }, [filteredOrders, products])

  return (
    <div className="space-y-6">
      {/* Filter Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold">Live Business Overview</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Metrics calculated directly from live orders, stock, and building deliveries.
          </p>
        </div>

        <div className="flex items-center gap-2" role="group" aria-label="Overview date range">
          {(
            [
              { id: 'today', label: 'Last 24h' },
              { id: '7d', label: 'Last 7 Days' },
              { id: 'all', label: 'All Time' },
            ] as const
          ).map((f) => (
            <Button
              key={f.id}
              type="button"
              size="sm"
              variant={dateFilter === f.id ? 'brand' : 'glass'}
              onClick={() => setDateFilter(f.id)}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard variant="elevated" glowBorder className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Net Order Revenue</span>
            <IndianRupee className="h-4 w-4 text-orange-400" />
          </div>
          <p className="font-mono text-2xl font-bold text-[var(--text-primary)]">
            {formatCurrency(metrics.totalRevenue)}
          </p>
          <p className="text-[11px] text-emerald-400">
            Avg order value: {formatCurrency(metrics.avgOrderValue)}
          </p>
        </GlassCard>

        <GlassCard className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total Orders</span>
            <ShoppingBag className="h-4 w-4 text-violet-400" />
          </div>
          <p className="font-mono text-2xl font-bold">{metrics.totalOrders}</p>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <Badge variant="warning">{metrics.pendingCount} Pending</Badge>
            <Badge variant="info">{metrics.preparingCount} In Kitchen</Badge>
          </div>
        </GlassCard>

        <GlassCard className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Fulfillment Status</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-mono text-2xl font-bold">{metrics.completedCount} Delivered</p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {metrics.cancelledCount} cancelled or rejected
          </p>
        </GlassCard>

        <GlassCard className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Customers &amp; Inventory</span>
            <Users className="h-4 w-4 text-blue-400" />
          </div>
          <p className="font-mono text-2xl font-bold">{metrics.activeCustomers} Active</p>
          <p className="text-[11px] text-amber-400">
            {metrics.lowStockProducts.length} low-stock product alert(s)
          </p>
        </GlassCard>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Order Revenue Trend</h3>
            <Badge variant="brand">Live Series</Badge>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.timelineSeries}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D14836" stopOpacity={0.55} />
                    <stop offset="95%" stopColor="#D14836" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(13, 18, 36, 0.92)',
                    borderColor: 'rgba(39, 121, 167, 0.45)',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#D14836"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold">
              <Building2 className="h-4 w-4 text-blue-400" />
              Building-Wise Revenue
            </h3>
            <Badge variant="info">By Tower</Badge>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.buildingRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis
                  dataKey="building"
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  tickFormatter={(v: string) => v.replace('Cyber Park ', '')}
                />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(13, 18, 36, 0.92)',
                    borderColor: 'rgba(59, 130, 246, 0.4)',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="revenue" fill="#2779a7" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Bottom Row: Top Products, Low Stock & Recent Orders */}
      <div className="grid gap-6 lg:grid-cols-3">
        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold">
              <Package className="h-4 w-4 text-orange-400" />
              Top-Selling Dishes
            </h3>
            <Button type="button" size="sm" variant="ghost" onClick={onJumpToProducts}>
              Catalog
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="space-y-2">
            {metrics.topProducts.map((tp) => (
              <div
                key={tp.name}
                className="flex items-center justify-between rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
              >
                <div className="pr-2">
                  <p className="font-semibold text-[var(--text-primary)]">{tp.name}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{tp.quantity} units sold</p>
                </div>
                <span className="font-mono font-bold text-orange-400">
                  {formatCurrency(tp.revenue)}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              Low-Stock Alerts (≤ 15)
            </h3>
            <Button type="button" size="sm" variant="ghost" onClick={onJumpToProducts}>
              Restock
            </Button>
          </div>
          <div className="space-y-2">
            {metrics.lowStockProducts.map((lp) => (
              <div
                key={lp.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
              >
                <span className="font-semibold">{lp.name}</span>
                <Badge variant={lp.stockQuantity === 0 ? 'danger' : 'warning'}>
                  {lp.stockQuantity} left
                </Badge>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold">
              <Clock className="h-4 w-4 text-blue-400" />
              Recent Orders
            </h3>
            <Button type="button" size="sm" variant="ghost" onClick={onJumpToOrders}>
              Manage All
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="space-y-2">
            {filteredOrders.slice(0, 4).map((ord) => (
              <div
                key={ord.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-mono font-bold">{ord.id}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {ord.address.customerName} • {ord.address.buildingName}
                  </p>
                </div>
                <div className="text-right">
                  <Badge variant="brand">{ord.status}</Badge>
                  <p className="mt-1 font-mono font-bold">
                    {formatCurrency(ord.totalAmount)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  )
}
