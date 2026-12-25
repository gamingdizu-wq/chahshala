import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  MapPin,
  Navigation,
  PackageCheck,
  Phone,
  ShieldCheck,
  Truck,
} from 'lucide-react'
import { DELIVERY_STAFF_ROSTER } from '@/data/catalog'
import { useOrdering } from '@/context/ordering-context'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { EmptyState, PageTransition } from '@/components/ui/states'

export function DeliveryDashboardPage() {
  const { orders, updateOrderStatus, assignDeliveryStaff } = useOrdering()
  const [selectedRunner, setSelectedRunner] = useState<string>(DELIVERY_STAFF_ROSTER[0])
  const [notice, setNotice] = useState<string | null>(null)

  const assignedOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.assignedDeliveryStaff === selectedRunner &&
          ['Ready for Pickup', 'Delivery Assigned', 'Out for Delivery'].includes(
            o.status,
          ),
      ),
    [orders, selectedRunner],
  )

  const claimableReadyOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'Ready for Pickup' && !o.assignedDeliveryStaff,
      ),
    [orders],
  )

  const runnerHistory = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.assignedDeliveryStaff === selectedRunner && o.status === 'Delivered',
      ),
    [orders, selectedRunner],
  )

  const handleAcceptDelivery = (orderId: string) => {
    assignDeliveryStaff(orderId, selectedRunner)
    const res = updateOrderStatus(orderId, 'Delivery Assigned', selectedRunner)
    setNotice(
      res.ok
        ? `Accepted delivery for ${orderId}.`
        : res.error ?? 'Could not accept delivery.',
    )
  }

  return (
    <PageTransition className="space-y-6">
      <GlassCard variant="elevated" glowBorder className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-400 border border-blue-500/35">
            <Truck className="h-6 w-6" />
          </span>
          <div>
            <Badge variant="info">Delivery Staff Workspace</Badge>
            <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
              Assigned Desk &amp; Tower Deliveries
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Scoped to active delivery runner: {selectedRunner}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="space-y-1">
            <label
              htmlFor="runner-select"
              className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]"
            >
              Active Delivery Staff
            </label>
            <select
              id="runner-select"
              value={selectedRunner}
              onChange={(e) => setSelectedRunner(e.target.value)}
              className="h-10 rounded-xl glass-surface px-3 text-xs text-[var(--text-primary)]"
            >
              {DELIVERY_STAFF_ROSTER.map((staff) => (
                <option key={staff} value={staff} className="bg-slate-900 text-white">
                  {staff}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-4 py-2 text-center">
            <p className="text-[10px] uppercase text-[var(--text-muted)]">Completed</p>
            <p className="font-mono text-lg font-bold text-emerald-400">
              {runnerHistory.length}
            </p>
          </div>
        </div>
      </GlassCard>

      {notice && (
        <p role="status" className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-400">
          {notice}
        </p>
      )}

      {/* Assigned Active Deliveries */}
      <section aria-labelledby="assigned-deliveries-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="assigned-deliveries-heading" className="font-display text-xl font-bold">
            My Assigned Deliveries ({assignedOrders.length})
          </h2>
          <Badge variant="brand">
            <ShieldCheck className="h-3 w-3" />
            Runner Scoped
          </Badge>
        </div>

        {assignedOrders.length === 0 ? (
          <EmptyState
            title="No active deliveries assigned"
            description="Claim a Ready for Pickup order below or switch runner profile to inspect assigned runs."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {assignedOrders.map((ord) => (
              <GlassCard key={ord.id} glowBorder className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-base">{ord.id}</span>
                      <Badge variant="info">{ord.status}</Badge>
                    </div>
                    <p className="mt-1 font-display text-sm font-bold">
                      {ord.address.customerName}
                    </p>
                    <p className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                      <Phone className="h-3 w-3" />
                      {ord.address.phoneNumber}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge variant={ord.paymentMethod === 'cod' ? 'warning' : 'success'}>
                      {ord.paymentMethod === 'cod'
                        ? `Collect COD ${formatCurrency(ord.totalAmount)}`
                        : `${ord.paymentMethod.toUpperCase()} Paid`}
                    </Badge>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-xs space-y-1">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <MapPin className="h-3.5 w-3.5 text-orange-400" />
                    {ord.address.buildingName} • Floor {ord.address.floorNumber} • Office{' '}
                    {ord.address.officeNumber}
                  </p>
                  {ord.address.deliveryInstructions && (
                    <p className="italic text-orange-400">
                      Instructions: {ord.address.deliveryInstructions}
                    </p>
                  )}
                  <p className="text-[var(--text-muted)] pt-1">
                    Items: {ord.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {ord.status === 'Ready for Pickup' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => handleAcceptDelivery(ord.id)}
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      Mark Picked Up
                    </Button>
                  )}
                  {ord.status === 'Delivery Assigned' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        updateOrderStatus(ord.id, 'Out for Delivery', selectedRunner)
                        setNotice(`Order ${ord.id} is Out for Delivery.`)
                      }}
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      Out for Delivery
                    </Button>
                  )}
                  {ord.status === 'Out for Delivery' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        updateOrderStatus(ord.id, 'Delivered', selectedRunner)
                        setNotice(`Order ${ord.id} confirmed Delivered!`)
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirm Delivered
                    </Button>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </section>

      {/* Unassigned Ready Orders to Claim */}
      {claimableReadyOrders.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold">
            Ready for Pickup — Available to Claim
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {claimableReadyOrders.map((ord) => (
              <GlassCard key={ord.id} className="flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-mono font-bold">{ord.id}</span>
                  <p className="text-[var(--text-muted)]">
                    {ord.address.buildingName}, Floor {ord.address.floorNumber}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="brand"
                  onClick={() => handleAcceptDelivery(ord.id)}
                >
                  Accept Delivery
                </Button>
              </GlassCard>
            ))}
          </div>
        </section>
      )}

      {/* Delivery History */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold">
          Delivery History ({runnerHistory.length})
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          {runnerHistory.map((ord) => (
            <GlassCard key={ord.id} className="text-xs space-y-1">
              <div className="flex justify-between">
                <span className="font-mono font-bold">{ord.id}</span>
                <Badge variant="success">Delivered</Badge>
              </div>
              <p className="text-[var(--text-muted)]">
                {ord.address.customerName} • {ord.address.buildingName}
              </p>
              <p className="font-mono font-semibold text-orange-400">
                {formatCurrency(ord.totalAmount)}
              </p>
            </GlassCard>
          ))}
        </div>
      </section>
    </PageTransition>
  )
}
