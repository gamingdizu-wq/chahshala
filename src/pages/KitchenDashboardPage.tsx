import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Gauge,
  Unlock,
} from 'lucide-react'
import { useOrdering } from '@/context/ordering-context'
import { isSlotAvailableForOrder } from '@/lib/capacity'
import { cn } from '@/lib/utils'
import type { OrderStatus } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { EmptyState, PageTransition } from '@/components/ui/states'

type KitchenTab = 'active' | 'ready' | 'completed' | 'capacity'

export function KitchenDashboardPage() {
  const {
    orders,
    buildings,
    deliverySlots,
    updateOrderStatus,
    toggleOrderPriority,
    reportOrderDelay,
    toggleSlotOverride,
    updateSlotCapacity,
  } = useOrdering()

  const [tab, setTab] = useState<KitchenTab>('active')
  const [notice, setNotice] = useState<string | null>(null)
  const [delayReasons, setDelayReasons] = useState<Record<string, string>>({})

  const incoming = useMemo(
    () => orders.filter((o) => o.status === 'Order Placed'),
    [orders],
  )
  const accepted = useMemo(
    () => orders.filter((o) => o.status === 'Order Accepted'),
    [orders],
  )
  const preparing = useMemo(
    () => orders.filter((o) => o.status === 'Preparing'),
    [orders],
  )
  const readyOrders = useMemo(
    () => orders.filter((o) => o.status === 'Ready for Pickup'),
    [orders],
  )
  const completedOrders = useMemo(
    () => orders.filter((o) => o.status === 'Delivered'),
    [orders],
  )

  const totalCapacity = buildings.reduce(
    (s, b) => s + b.kitchenCapacityPerSlot,
    0,
  )
  const activeKitchenLoad = incoming.length + accepted.length + preparing.length
  const workloadPct = Math.min(
    100,
    Math.round((activeKitchenLoad / Math.max(1, totalCapacity)) * 100),
  )

  const handleTransition = (orderId: string, nextStatus: OrderStatus) => {
    const res = updateOrderStatus(orderId, nextStatus, 'Kitchen Display')
    if (res.ok) {
      setNotice(`Order ${orderId} moved to "${nextStatus}".`)
    } else {
      setNotice(res.error ?? 'Could not update order.')
    }
  }

  const handleDelay = (orderId: string) => {
    const reason = delayReasons[orderId] || 'Peak lunch queue delay'
    reportOrderDelay(orderId, 10, reason)
    setNotice(`Reported +10 min delay for ${orderId} and notified customer.`)
  }

  const activeQueue = [...incoming, ...accepted, ...preparing].sort((a, b) => {
    if (Boolean(a.isPriority) !== Boolean(b.isPriority)) {
      return a.isPriority ? -1 : 1
    }
    return a.createdAt.localeCompare(b.createdAt)
  })

  return (
    <PageTransition className="space-y-6">
      {/* Header & Workload KPIs */}
      <GlassCard variant="elevated" glowBorder className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/20 text-orange-400 border border-orange-500/35">
            <ChefHat className="h-6 w-6" />
          </span>
          <div>
            <Badge variant="brand">Kitchen Display System</Badge>
            <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
              Kitchen Queue &amp; Preparation Timers
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3 py-2 text-center">
            <p className="text-[10px] uppercase text-[var(--text-muted)]">Incoming</p>
            <p className="font-mono text-xl font-bold text-amber-400">{incoming.length}</p>
          </div>
          <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3 py-2 text-center">
            <p className="text-[10px] uppercase text-[var(--text-muted)]">Preparing</p>
            <p className="font-mono text-xl font-bold text-violet-400">
              {accepted.length + preparing.length}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3 py-2 text-center">
            <p className="text-[10px] uppercase text-[var(--text-muted)]">Ready</p>
            <p className="font-mono text-xl font-bold text-emerald-400">
              {readyOrders.length}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3 py-2 text-center">
            <p className="text-[10px] uppercase text-[var(--text-muted)]">Workload</p>
            <p className="font-mono text-xl font-bold text-blue-400">{workloadPct}%</p>
          </div>
        </div>
      </GlassCard>

      {/* Kitchen Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Kitchen views">
        {(
          [
            { id: 'active', label: `Active Queue (${activeQueue.length})` },
            { id: 'ready', label: `Ready for Pickup (${readyOrders.length})` },
            { id: 'completed', label: `Completed (${completedOrders.length})` },
            { id: 'capacity', label: `Peak-Hour Slots (${deliverySlots.length})` },
          ] as const
        ).map((item) => (
          <Button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            size="sm"
            variant={tab === item.id ? 'brand' : 'glass'}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-xl border border-violet-500/40 bg-violet-500/10 px-4 py-2.5 text-xs text-[var(--text-primary)]"
        >
          {notice}
        </p>
      )}

      {/* Active Queue */}
      {tab === 'active' &&
        (activeQueue.length === 0 ? (
          <EmptyState
            icon={<ChefHat className="h-7 w-7" />}
            title="Kitchen queue is clear"
            description="No incoming or preparing orders right now. New corporate orders will appear here automatically."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {activeQueue.map((ord) => (
            <GlassCard
              key={ord.id}
              className={cn(
                'flex flex-col justify-between gap-4',
                ord.isPriority && 'border-orange-400/75 shadow-[var(--shadow-glow-accent)]',
              )}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-base font-bold">{ord.id}</span>
                      <Badge variant="brand">{ord.status}</Badge>
                      {ord.isPriority && <Badge variant="accent">PRIORITY</Badge>}
                      {ord.isDelayed && <Badge variant="danger">Delayed</Badge>}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {ord.address.buildingName} • Floor {ord.address.floorNumber}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-xs font-semibold text-blue-400">
                    <Clock className="h-3.5 w-3.5" />
                    {ord.estimatedPrepMinutes}m prep
                  </span>
                </div>

                {/* Dish Quantities & Special Instructions */}
                <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 space-y-1.5 text-xs">
                  {ord.items.map((item) => (
                    <div key={`${ord.id}-${item.productId}`} className="space-y-0.5">
                      <p className="font-bold">
                        {item.quantity} × {item.productName}
                      </p>
                      {item.customizationsSummary && (
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {item.customizationsSummary}
                        </p>
                      )}
                      {item.specialInstructions && (
                        <p className="text-[11px] font-semibold text-orange-400">
                          Note: {item.specialInstructions}
                        </p>
                      )}
                    </div>
                  ))}
                  {ord.address.deliveryInstructions && (
                    <p className="border-t border-[var(--border-glass)] pt-1.5 text-[11px] italic text-amber-400">
                      Order note: {ord.address.deliveryInstructions}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[var(--border-glass)] pt-3">
                <div className="flex flex-wrap gap-2">
                  {ord.status === 'Order Placed' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => handleTransition(ord.id, 'Order Accepted')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Accept Order
                    </Button>
                  )}
                  {ord.status === 'Order Accepted' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => handleTransition(ord.id, 'Preparing')}
                    >
                      <Flame className="h-3.5 w-3.5" />
                      Start Preparing
                    </Button>
                  )}
                  {ord.status === 'Preparing' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => handleTransition(ord.id, 'Ready for Pickup')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Ready
                    </Button>
                  )}

                  <Button
                    type="button"
                    size="sm"
                    variant="glass"
                    onClick={() => toggleOrderPriority(ord.id)}
                  >
                    {ord.isPriority ? 'Unmark Priority' : 'Mark Priority'}
                  </Button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Delay reason (optional)"
                    value={delayReasons[ord.id] ?? ''}
                    onChange={(e) =>
                      setDelayReasons((prev) => ({ ...prev, [ord.id]: e.target.value }))
                    }
                    className="h-8 flex-1 rounded-lg glass-surface px-2.5 text-xs text-[var(--text-primary)]"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelay(ord.id)}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                    +10m Delay
                  </Button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
        ))}

      {tab === 'ready' &&
        (readyOrders.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-7 w-7" />}
            title="No orders waiting for pickup"
            description="Orders marked Ready will show up here for delivery runners."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {readyOrders.map((ord) => (
            <GlassCard key={ord.id} className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="font-mono font-bold text-sm">{ord.id}</span>
                <Badge variant="success">Ready for Pickup</Badge>
              </div>
              <p>
                {ord.address.customerName} • {ord.address.buildingName}, Floor{' '}
                {ord.address.floorNumber}
              </p>
              <p className="text-[var(--text-muted)]">
                Runner: {ord.assignedDeliveryStaff ?? 'Awaiting runner claim'}
              </p>
            </GlassCard>
          ))}
        </div>
        ))}

      {tab === 'completed' &&
        (completedOrders.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-7 w-7" />}
            title="No completed orders yet"
            description="Delivered orders for this shift will appear here."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
          {completedOrders.map((ord) => (
            <GlassCard key={ord.id} className="flex justify-between items-center text-xs">
              <div>
                <span className="font-mono font-bold">{ord.id}</span>
                <p className="text-[var(--text-muted)]">
                  {ord.address.buildingName} • {ord.items.length} item(s)
                </p>
              </div>
              <Badge variant="success">Delivered</Badge>
            </GlassCard>
          ))}
        </div>
        ))}

      {tab === 'capacity' && (
        <div className="grid gap-4 md:grid-cols-2">
          {deliverySlots.map((slot) => {
            const open = isSlotAvailableForOrder(slot)
            return (
              <GlassCard key={slot.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Gauge className="h-4 w-4 shrink-0 text-blue-400" />
                    <span className="font-display text-sm font-bold">{slot.label}</span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    Capacity: <strong className="font-mono">{slot.bookedCount}</strong> /{' '}
                    <strong className="font-mono">{slot.maxCapacity}</strong> orders
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Max Capacity:
                    </span>
                    <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-0.5">
                      <button
                        type="button"
                        aria-label={`Decrease capacity for ${slot.label}`}
                        onClick={() => updateSlotCapacity(slot.id, Math.max(1, slot.maxCapacity - 1))}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold hover:bg-[var(--bg-card)] cursor-pointer"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        aria-label={`Max capacity for ${slot.label}`}
                        value={slot.maxCapacity}
                        onChange={(e) => {
                          const val = Number(e.target.value)
                          if (Number.isFinite(val) && val >= 1) {
                            updateSlotCapacity(slot.id, Math.min(200, Math.round(val)))
                          }
                        }}
                        className="h-6 w-12 bg-transparent text-center font-mono text-xs font-bold text-[var(--text-primary)] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`Increase capacity for ${slot.label}`}
                        onClick={() => updateSlotCapacity(slot.id, Math.min(200, slot.maxCapacity + 1))}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold hover:bg-[var(--bg-card)] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <Badge variant={open ? 'success' : 'danger'}>
                    {slot.isAdminOverrideOpen
                      ? 'Admin Override Open'
                      : open
                        ? 'Accepting Orders'
                        : 'Full (Auto-Closed)'}
                  </Badge>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={slot.isAdminOverrideOpen ? 'danger' : 'brand'}
                  onClick={() => toggleSlotOverride(slot.id)}
                  className="shrink-0 self-start sm:self-center"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  {slot.isAdminOverrideOpen ? 'Close Override' : 'Override Open'}
                </Button>
              </GlassCard>
            )
          })}
        </div>
      )}
    </PageTransition>
  )
}
