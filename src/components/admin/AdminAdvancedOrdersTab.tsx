import { useMemo, useState } from 'react'
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Play,
  RefreshCw,
  XCircle,
} from 'lucide-react'
import { useAdvancedOrdering } from '@/context/advanced-ordering-context'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'

const KITCHENS = ['Central Kitchen', 'Tower A Express Kitchen', 'Banquet & Catering Line']

export function AdminAdvancedOrdersTab() {
  const {
    subscriptions,
    scheduledOrders,
    corporateOrders,
    generateSubscriptionMealOrder,
    updateCorporateOrderStatus,
  } = useAdvancedOrdering()

  const [serviceDate, setServiceDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const recurringRevenue = useMemo(
    () =>
      subscriptions
        .filter((s) => s.status === 'Active')
        .reduce((sum, s) => sum + s.price, 0),
    [subscriptions],
  )

  const handleDispatchSubMeal = (subId: string) => {
    const res = generateSubscriptionMealOrder(subId, serviceDate)
    setNotice(
      res.ok
        ? { ok: true, text: `Generated meal order ${res.data} for ${serviceDate}.` }
        : { ok: false, text: res.error ?? 'Could not generate order.' },
    )
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <GlassCard variant="elevated" glowBorder className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Active Subscription Value</span>
            <RefreshCw className="h-4 w-4 text-violet-400" />
          </div>
          <p className="font-mono text-2xl font-bold text-orange-400">
            {formatCurrency(recurringRevenue)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {subscriptions.filter((s) => s.status === 'Active').length} active plan(s)
          </p>
        </GlassCard>

        <GlassCard className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Scheduled Calendar Queue</span>
            <CalendarClock className="h-4 w-4 text-blue-400" />
          </div>
          <p className="font-mono text-2xl font-bold">
            {scheduledOrders.filter((s) => s.status === 'Scheduled').length}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">Upcoming timed deliveries</p>
        </GlassCard>

        <GlassCard className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Corporate Bulk Requests</span>
            <Briefcase className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-mono text-2xl font-bold">
            {corporateOrders.filter((c) => c.status === 'Pending Approval').length} Pending
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {corporateOrders.length} total corporate catering events
          </p>
        </GlassCard>
      </div>

      {notice && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            notice.ok
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-400'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Subscription Dispatch with Duplicate Guard */}
      <GlassCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">
              Active Subscriptions &amp; Daily Meal Dispatch
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Duplicate meal orders for the same date are blocked automatically.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="sub-dispatch-date" className="text-[var(--text-muted)]">
              Service Date:
            </label>
            <input
              id="sub-dispatch-date"
              type="date"
              value={serviceDate}
              onChange={(e) => setServiceDate(e.target.value)}
              className="h-9 rounded-xl glass-surface px-2.5 text-xs text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {subscriptions.map((sub) => (
            <div
              key={sub.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-xs"
            >
              <div>
                <p className="font-display font-bold">
                  {sub.planName}{' '}
                  <Badge variant={sub.status === 'Active' ? 'success' : 'warning'}>
                    {sub.status}
                  </Badge>
                </p>
                <p className="text-[var(--text-muted)]">
                  {sub.buildingName} • Floor {sub.floorNumber} • {sub.remainingMeals} meals
                  remaining
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => handleDispatchSubMeal(sub.id)}
              >
                <Play className="h-3.5 w-3.5" />
                Dispatch Meal ({serviceDate})
              </Button>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Corporate Bulk Catering Approvals */}
      <GlassCard className="space-y-4">
        <h2 className="font-display text-lg font-bold">
          Corporate Bulk Order Approvals &amp; Kitchen Assignment
        </h2>
        <div className="space-y-3">
          {corporateOrders.map((corp) => (
            <div
              key={corp.id}
              className="flex flex-col gap-3 rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3.5 lg:flex-row lg:items-center lg:justify-between text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold">{corp.id}</span>
                  <Badge
                    variant={
                      corp.status === 'Approved'
                        ? 'success'
                        : corp.status === 'Rejected'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {corp.status}
                  </Badge>
                </div>
                <p className="font-display text-sm font-bold">
                  {corp.eventTitle} — {corp.companyName} ({corp.headcount} plates)
                </p>
                <p className="text-[var(--text-muted)]">
                  {corp.eventDate} • {corp.buildingName} • Net:{' '}
                  <strong className="text-orange-400">{formatCurrency(corp.netAmount)}</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Assign kitchen for ${corp.id}`}
                  value={corp.assignedKitchen}
                  onChange={(e) =>
                    updateCorporateOrderStatus(corp.id, corp.status, e.target.value)
                  }
                  className="h-9 rounded-xl glass-surface px-2.5 text-xs text-[var(--text-primary)]"
                >
                  {KITCHENS.map((k) => (
                    <option key={k} value={k} className="bg-slate-900 text-white">
                      {k}
                    </option>
                  ))}
                </select>
                {corp.status === 'Pending Approval' && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => updateCorporateOrderStatus(corp.id, 'Approved')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      onClick={() => updateCorporateOrderStatus(corp.id, 'Rejected')}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Scheduled Orders Calendar View */}
      <GlassCard className="space-y-3">
        <h2 className="font-display text-lg font-bold">Admin Scheduling Calendar</h2>
        {scheduledOrders.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            No scheduled orders queued yet.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {scheduledOrders.map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-xs space-y-1"
              >
                <div className="flex justify-between">
                  <span className="font-mono font-bold">{s.scheduledDate}</span>
                  <Badge variant={s.status === 'Scheduled' ? 'success' : 'danger'}>
                    {s.status}
                  </Badge>
                </div>
                <p className="font-semibold">
                  {s.productName} × {s.quantity}
                </p>
                <p className="text-[var(--text-muted)]">
                  Slot {s.timeSlot} • {s.buildingName} • {s.repeatCadence}
                </p>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  )
}
