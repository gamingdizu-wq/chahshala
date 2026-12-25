import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Radio,
  Search,
} from 'lucide-react'
import { useOrdering } from '@/context/ordering-context'
import { ORDER_TIMELINE_STEPS } from '@/lib/capacity'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { cn, formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { EmptyState, PageTransition } from '@/components/ui/states'

export function OrderTrackingPage() {
  const { orderId } = useParams<{ orderId?: string }>()
  const navigate = useNavigate()
  const { orders } = useOrdering()

  const activeOrder =
    orders.find((o) => o.id === orderId) ?? orders[0] ?? null
  const [searchId, setSearchId] = useState(orderId ?? '')
  const [realtimePing, setRealtimePing] = useState(false)

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !activeOrder) return
    const channel = supabase
      .channel(`orders-live-${activeOrder.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${activeOrder.id}`,
        },
        () => {
          setRealtimePing(true)
        },
      )
      .subscribe()

    return () => {
      supabase?.removeChannel(channel)
    }
  }, [activeOrder])

  const currentStepIdx = activeOrder
    ? ORDER_TIMELINE_STEPS.indexOf(activeOrder.status)
    : -1

  return (
    <PageTransition className="mx-auto max-w-4xl space-y-6">
      <GlassCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Badge variant="info">
              <Radio className="h-3 w-3" />
              {isSupabaseConfigured
                ? realtimePing
                  ? 'Supabase Realtime Synced'
                  : 'Supabase Realtime Listening'
                : 'Live Local State Synced'}
            </Badge>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold">
              Live Order Tracking
            </h1>
          </div>
          <Button asChild variant="glass" size="sm">
            <Link to="/menu">Order More Food</Link>
          </Button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (searchId.trim()) {
              navigate(`/track/${encodeURIComponent(searchId.trim())}`)
            }
          }}
          className="flex gap-2"
        >
          <div className="flex-1">
            <GlassInput
              placeholder="Enter Order ID (e.g. AB-2026-410921)"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <Button type="submit" variant="primary">
            Track
          </Button>
        </form>

        <div className="flex flex-wrap gap-2">
          {orders.slice(0, 5).map((ord) => (
            <button
              key={ord.id}
              type="button"
              onClick={() => navigate(`/track/${encodeURIComponent(ord.id)}`)}
              className={cn(
                'rounded-full border px-3 py-1 font-mono text-xs transition cursor-pointer',
                activeOrder?.id === ord.id
                  ? 'border-orange-400 bg-orange-500/20 text-[var(--text-primary)]'
                  : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
              )}
            >
              {ord.id} ({ord.status})
            </button>
          ))}
        </div>
      </GlassCard>

      {!activeOrder ? (
        <EmptyState
          title="No order found"
          description="Place an order from the corporate menu or enter a valid Order ID above."
          actionLabel="Explore Menu"
          onAction={() => navigate('/menu')}
        />
      ) : (
        <GlassCard variant="elevated" glowBorder className="space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xl font-bold">{activeOrder.id}</span>
                <Badge variant="brand">{activeOrder.status}</Badge>
                {activeOrder.isPriority && <Badge variant="accent">Priority</Badge>}
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Placed: {new Date(activeOrder.createdAt).toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-4 py-2.5 text-right">
              <p className="text-[11px] text-[var(--text-muted)]">
                Estimated Delivery (Not Guaranteed)
              </p>
              <p className="inline-flex items-center gap-1.5 font-mono text-base font-bold text-orange-400">
                <Clock className="h-4 w-4" />
                ~{activeOrder.estimatedDeliveryMinutes} mins ({activeOrder.estimatedPrepMinutes}m prep)
              </p>
            </div>
          </div>

          {/* Delay Notification */}
          {activeOrder.isDelayed && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-300"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>Order Delayed:</strong> {activeOrder.delayReason ?? 'Kitchen peak load'}.
                Updated estimated delivery is ~{activeOrder.estimatedDeliveryMinutes} minutes.
              </span>
            </div>
          )}

          {/* Visual 7-Step Order Timeline */}
          {activeOrder.status === 'Cancelled' || activeOrder.status === 'Rejected' ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm font-semibold text-rose-400">
              This order was {activeOrder.status}.
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-7">
              {ORDER_TIMELINE_STEPS.map((step, idx) => {
                const completed = currentStepIdx >= idx
                return (
                  <div
                    key={step}
                    className={cn(
                      'rounded-xl border p-2.5 text-center text-[11px] font-semibold transition',
                      completed
                        ? 'border-emerald-400/60 bg-emerald-500/15 text-[var(--text-primary)]'
                        : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] text-[var(--text-muted)]',
                    )}
                  >
                    <CheckCircle2
                      className={cn(
                        'mx-auto mb-1 h-4 w-4',
                        completed ? 'text-emerald-400' : 'opacity-30',
                      )}
                    />
                    <span>{step}</span>
                  </div>
                )
              })}
            </div>
          )}

          {/* Location & Ordered Items */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4 text-xs space-y-1.5">
              <p className="font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Delivery Destination
              </p>
              <p className="flex items-center gap-1.5 font-semibold text-sm">
                <MapPin className="h-4 w-4 text-orange-400" />
                {activeOrder.address.buildingName}
              </p>
              <p>
                {activeOrder.address.towerName} • Floor {activeOrder.address.floorNumber},
                Office {activeOrder.address.officeNumber}
              </p>
              {activeOrder.assignedDeliveryStaff && (
                <p className="text-emerald-400">
                  Runner: {activeOrder.assignedDeliveryStaff}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4 text-xs space-y-1.5">
              <p className="font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Ordered Items &amp; Total
              </p>
              {activeOrder.items.map((item) => (
                <div key={`${item.productId}-${item.customizationsSummary}`} className="flex justify-between">
                  <span>
                    {item.productName} × {item.quantity}
                  </span>
                  <span className="font-mono font-semibold">
                    {formatCurrency(item.lineTotal)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between border-t border-[var(--border-glass)] pt-2 font-bold text-sm">
                <span>Total Paid ({activeOrder.paymentMethod.toUpperCase()})</span>
                <span className="font-mono text-orange-400">
                  {formatCurrency(activeOrder.totalAmount)}
                </span>
              </div>
            </div>
          </div>
        </GlassCard>
      )}
    </PageTransition>
  )
}
