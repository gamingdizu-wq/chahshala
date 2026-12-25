import { useMemo, useState } from 'react'
import {
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Download,
  MessageCircle,
  Printer,
  Search,
  Truck,
  XCircle,
} from 'lucide-react'
import { DELIVERY_STAFF_ROSTER } from '@/data/catalog'
import { useAuth } from '@/context/auth-context'
import { useOrdering } from '@/context/ordering-context'
import {
  ALLOWED_STATUS_TRANSITIONS,
  buildOrderStatusWhatsAppUrl,
  isTerminalOrderStatus,
} from '@/lib/order-lifecycle'
import { formatCurrency } from '@/lib/utils'
import type { OrderRecord, OrderStatus } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { GlassModal } from '@/components/ui/modal'
import { EmptyState } from '@/components/ui/states'

function playChime() {
  if (typeof window === 'undefined') return
  try {
    const AudioCtx = window.AudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.35)
  } catch {
    // Ignore audio context restriction
  }
}

function getStatusVariant(
  status: OrderStatus,
): 'accent' | 'brand' | 'info' | 'success' | 'warning' | 'danger' {
  switch (status) {
    case 'Order Placed':
      return 'warning'
    case 'Order Accepted':
    case 'Preparing':
      return 'brand'
    case 'Ready for Pickup':
    case 'Delivery Assigned':
    case 'Out for Delivery':
      return 'info'
    case 'Delivered':
      return 'success'
    case 'Cancelled':
    case 'Rejected':
      return 'danger'
  }
}

export function AdminOrdersTab() {
  const { canManageBuilding } = useAuth()
  const {
    orders,
    buildings,
    updateOrderStatus,
    updateOrderEstimate,
    assignDeliveryStaff,
    businessConfig,
  } = useOrdering()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orders.filter((ord) => {
      const matchedBuilding = buildings.find(
        (b) => b.name === ord.address.buildingName,
      )
      if (matchedBuilding && !canManageBuilding(matchedBuilding.id)) {
        return false
      }
      if (statusFilter === 'active' && isTerminalOrderStatus(ord.status)) {
        return false
      }
      if (statusFilter !== 'all' && statusFilter !== 'active' && ord.status !== statusFilter) {
        return false
      }
      if (!q) return true
      const hay = `${ord.id} ${ord.address.customerName} ${ord.address.phoneNumber} ${ord.address.buildingName} ${ord.address.companyName}`.toLowerCase()
      return hay.includes(q)
    })
  }, [buildings, canManageBuilding, orders, search, statusFilter])

  const handleStatusChange = (orderId: string, nextStatus: OrderStatus) => {
    const res = updateOrderStatus(orderId, nextStatus, 'Admin Dashboard')
    if (!res.ok) {
      setFeedback(res.error ?? 'Transition blocked.')
      return
    }
    setFeedback(`Order ${orderId} updated to "${nextStatus}".`)
    if (soundEnabled) playChime()
  }

  const handleExportCsv = () => {
    const header = [
      'Order ID',
      'Created At',
      'Status',
      'Customer',
      'Phone',
      'Building',
      'Floor',
      'Office',
      'Payment',
      'Subtotal',
      'Discount',
      'Delivery',
      'Tax',
      'Total',
    ]
    const rows = filteredOrders.map((o) => [
      o.id,
      o.createdAt,
      o.status,
      o.address.customerName,
      o.address.phoneNumber,
      o.address.buildingName,
      o.address.floorNumber,
      o.address.officeNumber,
      o.paymentMethod,
      o.subtotal,
      o.discountAmount,
      o.deliveryFee,
      o.taxAmount,
      o.totalAmount,
    ])
    const csv = [header, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `aetherbite-orders-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <GlassCard className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold">
              Real-Time Order Management
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Accept, prepare, assign delivery runners, adjust ETA estimates, and print GST
              invoices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={soundEnabled ? 'brand' : 'glass'}
              onClick={() => {
                const next = !soundEnabled
                setSoundEnabled(next)
                if (next) playChime()
              }}
            >
              {soundEnabled ? (
                <>
                  <Bell className="h-3.5 w-3.5" />
                  Sound On
                </>
              ) : (
                <>
                  <BellOff className="h-3.5 w-3.5" />
                  Muted
                </>
              )}
            </Button>

            <Button type="button" size="sm" variant="glass" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-7">
            <GlassInput
              label="Search Orders"
              placeholder="Search Order ID, customer, phone, building..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="space-y-1.5 md:col-span-5">
            <label
              htmlFor="admin-order-status-filter"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Status Filter
            </label>
            <select
              id="admin-order-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="all" className="bg-slate-900 text-white">
                All Orders ({orders.length})
              </option>
              <option value="active" className="bg-slate-900 text-white">
                Active / In Progress
              </option>
              <option value="Order Placed" className="bg-slate-900 text-white">
                Order Placed
              </option>
              <option value="Order Accepted" className="bg-slate-900 text-white">
                Order Accepted
              </option>
              <option value="Preparing" className="bg-slate-900 text-white">
                Preparing
              </option>
              <option value="Ready for Pickup" className="bg-slate-900 text-white">
                Ready for Pickup
              </option>
              <option value="Out for Delivery" className="bg-slate-900 text-white">
                Out for Delivery
              </option>
              <option value="Delivered" className="bg-slate-900 text-white">
                Delivered
              </option>
              <option value="Cancelled" className="bg-slate-900 text-white">
                Cancelled
              </option>
              <option value="Rejected" className="bg-slate-900 text-white">
                Rejected
              </option>
            </select>
          </div>
        </div>

        {feedback && (
          <p className="rounded-xl border border-violet-500/35 bg-violet-500/10 px-3 py-2 text-xs text-[var(--text-primary)]">
            {feedback}
          </p>
        )}
      </GlassCard>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <EmptyState
          title="No orders match this filter"
          description="Try clearing the search query or switching the status dropdown."
          actionLabel="Show all orders"
          onAction={() => {
            setSearch('')
            setStatusFilter('all')
          }}
        />
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const nextStatuses = ALLOWED_STATUS_TRANSITIONS[order.status]
            return (
              <GlassCard key={order.id} className="space-y-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-bold">{order.id}</span>
                      <Badge variant={getStatusVariant(order.status)}>{order.status}</Badge>
                      <Badge variant="default">{order.paymentMethod.toUpperCase()}</Badge>
                      <Badge variant="info">{order.deliveryMode.toUpperCase()}</Badge>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      <strong>{order.address.customerName}</strong> ({order.address.phoneNumber}) •{' '}
                      {order.address.companyName}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {order.address.buildingName}, {order.address.towerName}, Floor{' '}
                      {order.address.floorNumber}, Office {order.address.officeNumber}
                    </p>
                    {order.address.deliveryInstructions && (
                      <p className="text-xs italic text-orange-400">
                        Instructions: {order.address.deliveryInstructions}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-lg font-bold text-orange-400 mr-2">
                      {formatCurrency(order.totalAmount)}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="glass"
                      onClick={() => setInvoiceOrder(order)}
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Invoice
                    </Button>
                    <Button asChild size="sm" variant="glass">
                      <a
                        href={buildOrderStatusWhatsAppUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                        WhatsApp
                      </a>
                    </Button>
                  </div>
                </div>

                {/* Items */}
                <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-xs space-y-1">
                  {order.items.map((item) => (
                    <div
                      key={`${order.id}-${item.productId}-${item.customizationsSummary}`}
                      className="flex justify-between"
                    >
                      <span>
                        {item.productName} × {item.quantity}
                        {item.customizationsSummary ? ` (${item.customizationsSummary})` : ''}
                      </span>
                      <span className="font-mono font-semibold">
                        {formatCurrency(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Controls: Delivery Staff + ETA + Status Transitions */}
                <div className="grid gap-3 border-t border-[var(--border-glass)] pt-3 lg:grid-cols-12 lg:items-center">
                  <div className="flex flex-wrap items-center gap-2 lg:col-span-5">
                    <Truck className="h-4 w-4 text-blue-400 shrink-0" />
                    <select
                      aria-label={`Assign delivery staff for ${order.id}`}
                      value={order.assignedDeliveryStaff ?? ''}
                      onChange={(e) => assignDeliveryStaff(order.id, e.target.value)}
                      className="h-9 flex-1 rounded-xl glass-surface px-2.5 text-xs text-[var(--text-primary)]"
                    >
                      <option value="" className="bg-slate-900 text-white">
                        Unassigned Runner
                      </option>
                      {DELIVERY_STAFF_ROSTER.map((staff) => (
                        <option key={staff} value={staff} className="bg-slate-900 text-white">
                          {staff}
                        </option>
                      ))}
                    </select>

                    <div className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                      <Clock className="h-3.5 w-3.5 text-orange-400" />
                      <input
                        type="number"
                        min={5}
                        max={90}
                        aria-label={`Estimated delivery minutes for ${order.id}`}
                        value={order.estimatedDeliveryMinutes}
                        onChange={(e) =>
                          updateOrderEstimate(
                            order.id,
                            order.estimatedPrepMinutes,
                            Number(e.target.value) || 15,
                          )
                        }
                        className="h-9 w-16 rounded-xl glass-surface px-2 text-center font-mono text-xs text-[var(--text-primary)]"
                      />
                      <span>m ETA</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 lg:col-span-7 lg:justify-end">
                    {nextStatuses.length === 0 ? (
                      <span className="text-xs text-[var(--text-muted)]">
                        Final state ({order.status}) — no further transitions allowed
                      </span>
                    ) : (
                      nextStatuses.map((next) => {
                        const isNegative = next === 'Cancelled' || next === 'Rejected'
                        return (
                          <Button
                            key={next}
                            type="button"
                            size="sm"
                            variant={isNegative ? 'danger' : 'primary'}
                            onClick={() => handleStatusChange(order.id, next)}
                          >
                            {isNegative ? (
                              <XCircle className="h-3.5 w-3.5" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            {next}
                          </Button>
                        )
                      })
                    )}
                  </div>
                </div>

                {/* Status History Trail */}
                {order.statusHistory && order.statusHistory.length > 0 && (
                  <div className="text-[11px] text-[var(--text-muted)]">
                    <span className="font-semibold text-[var(--text-secondary)]">
                      History:{' '}
                    </span>
                    {order.statusHistory
                      .map((ev) => `${ev.newStatus} (${ev.changedBy})`)
                      .join(' → ')}
                  </div>
                )}
              </GlassCard>
            )
          })}
        </div>
      )}

      {/* Printable Invoice Modal */}
      <GlassModal
        open={Boolean(invoiceOrder)}
        onOpenChange={(open) => {
          if (!open) setInvoiceOrder(null)
        }}
        title={invoiceOrder ? `Tax Invoice • ${invoiceOrder.id}` : 'Invoice'}
        description={businessConfig.brandName}
        className="max-w-lg"
      >
        {invoiceOrder && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3.5 space-y-1">
              <p className="font-bold text-sm">{invoiceOrder.address.customerName}</p>
              <p>{invoiceOrder.address.companyName}</p>
              <p>
                {invoiceOrder.address.buildingName}, Floor {invoiceOrder.address.floorNumber},
                Office {invoiceOrder.address.officeNumber}
              </p>
              <p>Phone: {invoiceOrder.address.phoneNumber}</p>
            </div>

            <div className="divide-y divide-[var(--border-glass)]">
              {invoiceOrder.items.map((item) => (
                <div
                  key={`${item.productId}-${item.customizationsSummary}`}
                  className="flex justify-between py-2"
                >
                  <span>
                    {item.productName} × {item.quantity}
                  </span>
                  <span className="font-mono font-bold">
                    {formatCurrency(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1 border-t border-[var(--border-glass)] pt-3">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono">{formatCurrency(invoiceOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Discount</span>
                <span className="font-mono">
                  -{formatCurrency(invoiceOrder.discountAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="font-mono">{formatCurrency(invoiceOrder.deliveryFee)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST ({businessConfig.taxRatePercent}%)</span>
                <span className="font-mono">{formatCurrency(invoiceOrder.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--border-glass)] pt-2 text-sm font-bold">
                <span>Grand Total</span>
                <span className="font-mono text-orange-400">
                  {formatCurrency(invoiceOrder.totalAmount)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setInvoiceOrder(null)}>
                Close
              </Button>
              <Button type="button" variant="primary" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print Invoice
              </Button>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  )
}
