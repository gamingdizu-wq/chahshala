import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Copy,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Share2,
  SkipForward,
  Users,
} from 'lucide-react'
import { BUILDINGS } from '@/data/catalog'
import { useAdvancedOrdering } from '@/context/advanced-ordering-context'
import { useOrdering } from '@/context/ordering-context'
import {
  calculateCorporateBulkPricing,
  CORPORATE_PACKAGES,
  SCHEDULE_TIME_SLOTS,
} from '@/lib/advanced-ordering'
import { cn, formatCurrency } from '@/lib/utils'
import type {
  GroupPaymentSplitMode,
  RepeatCadence,
} from '@/types/advanced-ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { PageTransition } from '@/components/ui/states'

type AdvancedTab = 'subscriptions' | 'scheduled' | 'group' | 'corporate'

function defaultFutureDate(daysAhead = 1): string {
  return new Date(Date.now() + daysAhead * 86400_000).toISOString().slice(0, 10)
}

export function AdvancedOrderingPage() {
  const [searchParams] = useSearchParams()
  const groupCodeParam = searchParams.get('group')
  const { products, selectedBuilding } = useOrdering()
  const {
    mealPlans,
    subscriptions,
    scheduledOrders,
    groupOrders,
    corporateOrders,
    subscribeToPlan,
    toggleSubscriptionPause,
    skipSubscriptionDate,
    renewSubscription,
    cancelSubscription,
    createScheduledOrder,
    cancelScheduledOrder,
    createGroupOrder,
    addGroupParticipantItem,
    submitGroupOrder,
    createCorporateBulkOrder,
  } = useAdvancedOrdering()

  const [tab, setTab] = useState<AdvancedTab>(() =>
    groupCodeParam ? 'group' : 'subscriptions',
  )
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  // Subscription state
  const [subBuildingId, setSubBuildingId] = useState(selectedBuilding.id)
  const [subFloor, setSubFloor] = useState('12')
  const [subOffice, setSubOffice] = useState('1204-B')
  const [subSlot, setSubSlot] = useState<string>(SCHEDULE_TIME_SLOTS[1].label)
  const [skipDateInput, setSkipDateInput] = useState(() => defaultFutureDate(1))

  // Scheduled order state
  const [schDate, setSchDate] = useState(() => defaultFutureDate(1))
  const [schSlot, setSchSlot] = useState<string>(SCHEDULE_TIME_SLOTS[1].id)
  const [schRepeat, setSchRepeat] = useState<RepeatCadence>('Once')
  const [schProductId, setSchProductId] = useState('prod-101')
  const [schQty, setSchQty] = useState('1')
  const [schReminder, setSchReminder] = useState(true)

  // Group order state
  const [grpTitle, setGrpTitle] = useState('')
  const [grpHost, setGrpHost] = useState('')
  const [grpOffice, setGrpOffice] = useState('1401 Boardroom')
  const [grpSplit, setGrpSplit] = useState<GroupPaymentSplitMode>('single_payer')
  const [participantName, setParticipantName] = useState('')
  const [participantProdId, setParticipantProdId] = useState('prod-101')
  const [copiedGroupId, setCopiedGroupId] = useState<string | null>(null)

  // Corporate bulk state
  const [corpCompany, setCorpCompany] = useState('')
  const [corpGstin, setCorpGstin] = useState('')
  const [corpContact, setCorpContact] = useState('')
  const [corpPhone, setCorpPhone] = useState('')
  const [corpEvent, setCorpEvent] = useState('')
  const [corpDate, setCorpDate] = useState(() => defaultFutureDate(2))
  const [corpHeadcount, setCorpHeadcount] = useState('25')
  const [corpPkgId, setCorpPkgId] = useState<string>(CORPORATE_PACKAGES[1].id)

  const availableProducts = useMemo(
    () => products.filter((p) => p.isAvailable && p.stockQuantity > 0),
    [products],
  )

  const selectedPkg =
    CORPORATE_PACKAGES.find((p) => p.id === corpPkgId) ?? CORPORATE_PACKAGES[0]
  const bulkEstimate = calculateCorporateBulkPricing(
    Math.max(10, Number(corpHeadcount) || 10),
    selectedPkg.perPlatePrice,
  )

  const handleSubscribe = (planId: string) => {
    const res = subscribeToPlan({
      planId,
      buildingId: subBuildingId,
      floorNumber: subFloor,
      officeNumber: subOffice,
      deliverySlot: subSlot,
    })
    setNotice(
      res.ok
        ? { ok: true, text: `Subscribed to ${res.data?.planName}!` }
        : { ok: false, text: res.error ?? 'Subscription failed.' },
    )
  }

  const handleCreateSchedule = (e: FormEvent) => {
    e.preventDefault()
    const res = createScheduledOrder({
      buildingId: subBuildingId,
      floorNumber: subFloor,
      officeNumber: subOffice,
      scheduledDate: schDate,
      timeSlot: schSlot,
      repeatCadence: schRepeat,
      productId: schProductId,
      quantity: Math.max(1, Number(schQty) || 1),
      reminderEnabled: schReminder,
    })
    setNotice(
      res.ok
        ? { ok: true, text: `Scheduled order ${res.data?.id} confirmed.` }
        : { ok: false, text: res.error ?? 'Could not schedule order.' },
    )
  }

  const handleCreateGroup = (e: FormEvent) => {
    e.preventDefault()
    const res = createGroupOrder({
      hostName: grpHost || 'Team Lead',
      title: grpTitle || 'Team Lunch Order',
      buildingId: subBuildingId,
      floorNumber: subFloor,
      officeNumber: grpOffice,
      paymentSplitMode: grpSplit,
      deadlineAt: new Date(Date.now() + 3 * 3600_000).toISOString(),
    })
    if (res.ok && res.data) {
      setGrpTitle('')
      setNotice({
        ok: true,
        text: `Group order ${res.data.inviteCode} created! Share the invite link with colleagues.`,
      })
    }
  }

  const handleCopyGroupInvite = async (code: string) => {
    const url = `${window.location.origin}/plans?group=${encodeURIComponent(code)}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedGroupId(code)
      setTimeout(() => setCopiedGroupId(null), 2000)
    } catch {
      // Ignore clipboard failures
    }
  }

  const handleJoinGroup = (groupId: string) => {
    const res = addGroupParticipantItem({
      groupOrderId: groupId,
      participantName: participantName || 'Colleague',
      productId: participantProdId,
      quantity: 1,
    })
    setNotice(
      res.ok
        ? { ok: true, text: 'Added selection to group order!' }
        : { ok: false, text: res.error ?? 'Could not join group.' },
    )
  }

  const handleCorporateSubmit = (e: FormEvent) => {
    e.preventDefault()
    const res = createCorporateBulkOrder({
      companyName: corpCompany,
      gstin: corpGstin,
      contactName: corpContact,
      contactPhone: corpPhone,
      buildingId: subBuildingId,
      eventTitle: corpEvent,
      eventDate: corpDate,
      timeSlot: SCHEDULE_TIME_SLOTS[1].label,
      headcount: Number(corpHeadcount) || 10,
      packageId: corpPkgId,
    })
    if (res.ok && res.data) {
      setCorpCompany('')
      setCorpEvent('')
      setNotice({
        ok: true,
        text: `Corporate bulk request ${res.data.id} submitted for Admin approval.`,
      })
    } else {
      setNotice({ ok: false, text: res.error ?? 'Submission failed.' })
    }
  }

  return (
    <PageTransition className="space-y-6">
      <div className="space-y-2">
        <Badge variant="brand">Advanced Corporate Ordering</Badge>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
          Meal Subscriptions, Scheduled, Group &amp; Bulk Catering
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Automate daily office meals, schedule future time slots, collect team lunch choices,
          or book corporate catering with bulk savings.
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Advanced ordering modes">
        {(
          [
            {
              id: 'subscriptions',
              label: `Meal Subscriptions (${subscriptions.length})`,
              icon: <RefreshCw className="h-3.5 w-3.5" />,
            },
            {
              id: 'scheduled',
              label: `Scheduled Orders (${scheduledOrders.length})`,
              icon: <CalendarClock className="h-3.5 w-3.5" />,
            },
            {
              id: 'group',
              label: `Group Orders (${groupOrders.length})`,
              icon: <Users className="h-3.5 w-3.5" />,
            },
            {
              id: 'corporate',
              label: `Corporate Bulk (${corporateOrders.length})`,
              icon: <Briefcase className="h-3.5 w-3.5" />,
            },
          ] as const
        ).map((item) => (
          <Button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            variant={tab === item.id ? 'brand' : 'glass'}
            size="sm"
            onClick={() => setTab(item.id)}
          >
            {item.icon}
            {item.label}
          </Button>
        ))}
      </div>

      {notice && (
        <div
          role="status"
          className={cn(
            'rounded-xl border px-4 py-2.5 text-xs font-medium',
            notice.ok
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-400',
          )}
        >
          {notice.text}
        </div>
      )}

      {/* TAB 1: MEAL SUBSCRIPTIONS */}
      {tab === 'subscriptions' && (
        <div className="space-y-6">
          <GlassCard className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <label
                htmlFor="sub-bld"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Office Building
              </label>
              <select
                id="sub-bld"
                value={subBuildingId}
                onChange={(e) => setSubBuildingId(e.target.value)}
                className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
              >
                {BUILDINGS.map((b) => (
                  <option key={b.id} value={b.id} className="bg-slate-900 text-white">
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <GlassInput
              label="Floor"
              value={subFloor}
              onChange={(e) => setSubFloor(e.target.value)}
            />
            <GlassInput
              label="Office / Desk"
              value={subOffice}
              onChange={(e) => setSubOffice(e.target.value)}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="sub-slot"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Delivery Slot
              </label>
              <select
                id="sub-slot"
                value={subSlot}
                onChange={(e) => setSubSlot(e.target.value)}
                className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
              >
                {SCHEDULE_TIME_SLOTS.map((s) => (
                  <option key={s.id} value={s.label} className="bg-slate-900 text-white">
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </GlassCard>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {mealPlans
              .filter((p) => p.isActive)
              .map((plan) => (
                <GlassCard key={plan.id} glowBorder className="flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="brand">{plan.cadence}</Badge>
                      <Badge variant="info">{plan.mealsIncluded} Meals</Badge>
                    </div>
                    <h2 className="font-display text-lg font-bold">{plan.name}</h2>
                    <p className="text-xs text-[var(--text-muted)]">{plan.description}</p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--border-glass)] pt-3">
                    <span className="font-mono text-lg font-bold text-orange-400">
                      {formatCurrency(plan.price)}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => handleSubscribe(plan.id)}
                    >
                      Subscribe
                    </Button>
                  </div>
                </GlassCard>
              ))}
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold">Your Subscriptions</h2>
            {subscriptions.map((sub) => (
              <GlassCard key={sub.id} className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold">{sub.planName}</span>
                    <Badge
                      variant={
                        sub.status === 'Active'
                          ? 'success'
                          : sub.status === 'Paused'
                            ? 'warning'
                            : 'danger'
                      }
                    >
                      {sub.status}
                    </Badge>
                    <Badge variant="accent">{sub.remainingMeals} meals left</Badge>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {sub.buildingName} • Floor {sub.floorNumber}, {sub.officeNumber} •{' '}
                    {sub.deliverySlot}
                  </p>
                  {sub.skippedDates.length > 0 && (
                    <p className="text-[11px] text-amber-400">
                      Skipped dates: {sub.skippedDates.join(', ')}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    aria-label={`Skip date for ${sub.planName}`}
                    value={skipDateInput}
                    onChange={(e) => setSkipDateInput(e.target.value)}
                    className="h-9 rounded-xl glass-surface px-2.5 text-xs text-[var(--text-primary)]"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="glass"
                    onClick={() => skipSubscriptionDate(sub.id, skipDateInput)}
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    Skip Date
                  </Button>
                  {sub.status !== 'Cancelled' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="glass"
                      onClick={() => toggleSubscriptionPause(sub.id)}
                    >
                      {sub.status === 'Active' ? (
                        <>
                          <PauseCircle className="h-3.5 w-3.5" />
                          Pause
                        </>
                      ) : (
                        <>
                          <PlayCircle className="h-3.5 w-3.5" />
                          Resume
                        </>
                      )}
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="brand"
                    onClick={() => renewSubscription(sub.id)}
                  >
                    Renew
                  </Button>
                  {sub.status !== 'Cancelled' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      onClick={() => cancelSubscription(sub.id)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: SCHEDULED ORDERS */}
      {tab === 'scheduled' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-lg font-bold">Schedule a Future Meal</h2>
            <form onSubmit={handleCreateSchedule} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <GlassInput
                  label="Delivery Date"
                  type="date"
                  required
                  value={schDate}
                  onChange={(e) => setSchDate(e.target.value)}
                />
                <GlassInput
                  label="Quantity"
                  type="number"
                  min={1}
                  value={schQty}
                  onChange={(e) => setSchQty(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="sch-slot"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Time Slot (45-min cutoff enforced)
                </label>
                <select
                  id="sch-slot"
                  value={schSlot}
                  onChange={(e) => setSchSlot(e.target.value)}
                  className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                >
                  {SCHEDULE_TIME_SLOTS.map((s) => (
                    <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="sch-prod"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Select Dish
                </label>
                <select
                  id="sch-prod"
                  value={schProductId}
                  onChange={(e) => setSchProductId(e.target.value)}
                  className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                >
                  {availableProducts.map((p) => (
                    <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                      {p.name} ({formatCurrency(p.discountedPrice ?? p.price)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="sch-repeat"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Repeat Cadence
                </label>
                <select
                  id="sch-repeat"
                  value={schRepeat}
                  onChange={(e) => setSchRepeat(e.target.value as RepeatCadence)}
                  className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                >
                  <option value="Once" className="bg-slate-900 text-white">
                    One-time Schedule
                  </option>
                  <option value="Daily" className="bg-slate-900 text-white">
                    Daily Workday Repeat
                  </option>
                  <option value="Weekly" className="bg-slate-900 text-white">
                    Weekly Repeat
                  </option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={schReminder}
                  onChange={(e) => setSchReminder(e.target.checked)}
                  className="accent-orange-500"
                />
                <span>Send 15-minute pre-delivery reminder notification</span>
              </label>

              <Button type="submit" variant="primary" className="w-full">
                <Plus className="h-4 w-4" />
                Schedule Order
              </Button>
            </form>
          </GlassCard>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-lg font-bold">Upcoming Scheduled Orders</h2>
            {scheduledOrders.length === 0 ? (
              <GlassCard className="text-xs text-[var(--text-muted)] py-8 text-center">
                No scheduled orders yet. Use the form to book breakfast, lunch, or coffee breaks.
              </GlassCard>
            ) : (
              scheduledOrders.map((ord) => (
                <GlassCard key={ord.id} className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold">{ord.id}</span>
                      <Badge variant={ord.status === 'Scheduled' ? 'success' : 'danger'}>
                        {ord.status}
                      </Badge>
                      <Badge variant="brand">{ord.repeatCadence}</Badge>
                    </div>
                    <p className="mt-1 font-display text-sm font-bold">
                      {ord.productName} × {ord.quantity}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {ord.scheduledDate} at {ord.timeSlot} • {ord.buildingName}, Floor{' '}
                      {ord.floorNumber}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-orange-400">
                      {formatCurrency(ord.totalAmount)}
                    </span>
                    {ord.status === 'Scheduled' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const res = cancelScheduledOrder(ord.id)
                          if (!res.ok) {
                            setNotice({
                              ok: false,
                              text: res.error ?? 'Could not cancel.',
                            })
                          }
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </GlassCard>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GROUP ORDERS */}
      {tab === 'group' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-lg font-bold">Start a Team Group Order</h2>
            <form onSubmit={handleCreateGroup} className="space-y-3">
              <GlassInput
                label="Group Order Title"
                required
                placeholder="e.g. Product Design Friday Lunch"
                value={grpTitle}
                onChange={(e) => setGrpTitle(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <GlassInput
                  label="Host Name"
                  required
                  placeholder="Ananya Verma"
                  value={grpHost}
                  onChange={(e) => setGrpHost(e.target.value)}
                />
                <GlassInput
                  label="Room / Desk"
                  required
                  value={grpOffice}
                  onChange={(e) => setGrpOffice(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="grp-split"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Payment Split Mode
                </label>
                <select
                  id="grp-split"
                  value={grpSplit}
                  onChange={(e) => setGrpSplit(e.target.value as GroupPaymentSplitMode)}
                  className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                >
                  <option value="single_payer" className="bg-slate-900 text-white">
                    Single-Person Host Payment
                  </option>
                  <option value="individual_split" className="bg-slate-900 text-white">
                    Individual Employee Payments
                  </option>
                </select>
              </div>
              <Button type="submit" variant="primary" className="w-full">
                <Share2 className="h-4 w-4" />
                Create Shareable Group Order
              </Button>
            </form>
          </GlassCard>

          <div className="space-y-4 lg:col-span-7">
            <GlassCard padding="sm" className="grid gap-3 sm:grid-cols-2">
              <GlassInput
                label="Your Name (to add item)"
                placeholder="e.g. Rohan"
                value={participantName}
                onChange={(e) => setParticipantName(e.target.value)}
              />
              <div className="space-y-1.5">
                <label
                  htmlFor="grp-prod"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Pick Your Meal
                </label>
                <select
                  id="grp-prod"
                  value={participantProdId}
                  onChange={(e) => setParticipantProdId(e.target.value)}
                  className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                >
                  {availableProducts.map((p) => (
                    <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                      {p.name} ({formatCurrency(p.discountedPrice ?? p.price)})
                    </option>
                  ))}
                </select>
              </div>
            </GlassCard>

            {groupOrders.map((grp) => {
              const groupTotal = grp.participants.reduce((s, p) => s + p.lineTotal, 0)
              return (
                <GlassCard
                  key={grp.id}
                  className={cn(
                    'space-y-3',
                    groupCodeParam === grp.inviteCode && 'border-orange-400/70',
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-orange-400">
                          {grp.inviteCode}
                        </span>
                        <Badge variant={grp.status === 'Open' ? 'success' : 'brand'}>
                          {grp.status}
                        </Badge>
                        <Badge variant="info">
                          {grp.paymentSplitMode === 'single_payer'
                            ? 'Host Pays'
                            : 'Individual Pay'}
                        </Badge>
                      </div>
                      <h3 className="mt-1 font-display text-base font-bold">{grp.title}</h3>
                      <p className="text-xs text-[var(--text-muted)]">
                        Host: {grp.hostName} • {grp.buildingName}, Floor {grp.floorNumber}
                      </p>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant="glass"
                      onClick={() => handleCopyGroupInvite(grp.inviteCode)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copiedGroupId === grp.inviteCode ? 'Copied Link!' : 'Copy Invite Link'}
                    </Button>
                  </div>

                  <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-xs space-y-1">
                    {grp.participants.length === 0 ? (
                      <p className="text-[var(--text-muted)]">No participant selections yet.</p>
                    ) : (
                      grp.participants.map((p) => (
                        <div key={p.id} className="flex justify-between">
                          <span>
                            <strong>{p.participantName}</strong>: {p.productName} × {p.quantity}
                          </span>
                          <span className="font-mono">{formatCurrency(p.lineTotal)}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="font-mono text-sm font-bold">
                      Group Subtotal: {formatCurrency(groupTotal)}
                    </span>
                    {grp.status === 'Open' ? (
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="glass"
                          onClick={() => handleJoinGroup(grp.id)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add My Selection
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            const res = submitGroupOrder(grp.id)
                            setNotice(
                              res.ok
                                ? {
                                    ok: true,
                                    text: `Group order submitted! Order ID: ${res.data}`,
                                  }
                                : { ok: false, text: res.error ?? 'Failed to submit.' },
                            )
                          }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Submit Group Order
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-emerald-400">
                        Submitted ({grp.submittedOrderId})
                      </span>
                    )}
                  </div>
                </GlassCard>
              )
            })}
          </div>
        </div>
      )}

      {/* TAB 4: CORPORATE BULK CATERING */}
      {tab === 'corporate' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-lg font-bold">
              Request Corporate Bulk Catering (10+ Plates)
            </h2>
            <form onSubmit={handleCorporateSubmit} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <GlassInput
                  label="Company Name"
                  required
                  placeholder="e.g. Apex Capital"
                  value={corpCompany}
                  onChange={(e) => setCorpCompany(e.target.value)}
                />
                <GlassInput
                  label="Company GSTIN (Optional)"
                  placeholder="27AAACF1234K1Z5"
                  value={corpGstin}
                  onChange={(e) => setCorpGstin(e.target.value)}
                />
                <GlassInput
                  label="Contact Person"
                  required
                  value={corpContact}
                  onChange={(e) => setCorpContact(e.target.value)}
                />
                <GlassInput
                  label="Contact Phone"
                  required
                  value={corpPhone}
                  onChange={(e) => setCorpPhone(e.target.value)}
                />
                <GlassInput
                  label="Event / Meeting Title"
                  required
                  placeholder="Quarterly All-Hands"
                  value={corpEvent}
                  onChange={(e) => setCorpEvent(e.target.value)}
                />
                <GlassInput
                  label="Event Date"
                  type="date"
                  required
                  value={corpDate}
                  onChange={(e) => setCorpDate(e.target.value)}
                />
                <GlassInput
                  label="Headcount (Min 10)"
                  type="number"
                  min={10}
                  required
                  value={corpHeadcount}
                  onChange={(e) => setCorpHeadcount(e.target.value)}
                />
                <div className="space-y-1.5">
                  <label
                    htmlFor="corp-pkg"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    Catering Package
                  </label>
                  <select
                    id="corp-pkg"
                    value={corpPkgId}
                    onChange={(e) => setCorpPkgId(e.target.value)}
                    className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                  >
                    {CORPORATE_PACKAGES.map((pkg) => (
                      <option key={pkg.id} value={pkg.id} className="bg-slate-900 text-white">
                        {pkg.name} ({formatCurrency(pkg.perPlatePrice)}/plate)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span>Gross Estimate</span>
                  <span className="font-mono">{formatCurrency(bulkEstimate.grossAmount)}</span>
                </div>
                <div className="flex justify-between text-emerald-400">
                  <span>Bulk Discount ({bulkEstimate.bulkDiscountPercent}%)</span>
                  <span className="font-mono">
                    -{formatCurrency(bulkEstimate.bulkDiscountAmount)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-sm pt-1">
                  <span>Estimated Payable</span>
                  <span className="font-mono text-orange-400">
                    {formatCurrency(bulkEstimate.netAmount)}
                  </span>
                </div>
              </div>

              <Button type="submit" variant="primary" className="w-full">
                Submit Corporate Catering Request
              </Button>
            </form>
          </GlassCard>

          <div className="space-y-3 lg:col-span-6">
            <h2 className="font-display text-lg font-bold">Corporate Requests &amp; Approvals</h2>
            {corporateOrders.map((corp) => (
              <GlassCard key={corp.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold">{corp.id}</span>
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
                <p className="font-display text-base font-bold">
                  {corp.eventTitle} — {corp.companyName}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {corp.headcount} plates • {corp.packageName} • {corp.eventDate} ({corp.buildingName})
                </p>
                <div className="flex items-center justify-between pt-1 text-xs">
                  <span>Kitchen: {corp.assignedKitchen}</span>
                  <span className="font-mono font-bold text-orange-400">
                    {formatCurrency(corp.netAmount)} ({corp.bulkDiscountPercent}% bulk off)
                  </span>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      )}
    </PageTransition>
  )
}
