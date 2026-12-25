import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  AlertCircle,
  BookmarkCheck,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  MapPin,
  MessageCircle,
  ShoppingBag,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react'
import { useIntegrations } from '@/context/integrations-context'
import { useOrdering } from '@/context/ordering-context'
import { useRetention } from '@/context/retention-context'
import { isSlotAvailableForOrder } from '@/lib/capacity'
import { validateWalletSpend } from '@/lib/retention'
import { cn, formatCurrency } from '@/lib/utils'
import { buildWhatsAppOrderMessage, buildWhatsAppOrderUrl } from '@/lib/whatsapp'
import type { DeliveryMode, OrderRecord, PaymentMethod } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { EmptyState, PageTransition } from '@/components/ui/states'

const checkoutSchema = z.object({
  buildingId: z.string().min(1, 'Please choose a building'),
  floorNumber: z.string().min(1, 'Floor number is required'),
  officeNumber: z.string().min(1, 'Office / Desk number is required'),
  companyName: z.string().min(2, 'Company name is required'),
  customerName: z.string().min(2, 'Full name is required'),
  phoneNumber: z
    .string()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  deliveryInstructions: z.string().max(240),
  deliveryMode: z.enum(['desk', 'reception', 'pickup']),
  paymentMethod: z.enum(['razorpay', 'upi', 'cod']),
  saveAddressLabel: z.string().max(40).optional(),
})

type CheckoutFormValues = z.infer<typeof checkoutSchema>

export function CheckoutPage() {
  const {
    buildings,
    businessConfig,
    deliverySlots,
    cartItems,
    totals,
    savedAddresses,
    selectedAddressId,
    activeQrCode,
    clearActiveQrCode,
    selectAddress,
    deleteSavedAddress,
    selectBuildingId,
    setDeliveryMode,
    placeOrder,
    orders,
  } = useOrdering()

  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null)
  const [selectedSlotId, setSelectedSlotId] = useState<string>(
    () => deliverySlots[0]?.id ?? 'slot-express',
  )
  const [useCorpWallet, setUseCorpWallet] = useState(false)
  const [walletSummaryNote, setWalletSummaryNote] = useState<string | null>(null)

  const { activeWallet, spendFromWallet, creditPointsOnce } = useRetention()
  const { recordRazorpayPayment, dispatchNotification } = useIntegrations()
  const walletPreview = validateWalletSpend(activeWallet, totals.totalAmount)

  const initialAddr =
    savedAddresses.find((a) => a.id === selectedAddressId) ?? savedAddresses[0]
  const rawBuildingId =
    activeQrCode?.buildingId ?? initialAddr?.buildingId ?? buildings[0]?.id
  const initialBuildingId = buildings.some((b) => b.id === rawBuildingId)
    ? rawBuildingId
    : (buildings[0]?.id ?? 'bld-cyber-a')

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      buildingId: initialBuildingId,
      floorNumber: activeQrCode?.floorNumber ?? initialAddr?.floorNumber ?? '1',
      officeNumber: activeQrCode?.officeNumber ?? initialAddr?.officeNumber ?? '',
      companyName: initialAddr?.companyName ?? '',
      customerName: initialAddr?.customerName ?? '',
      phoneNumber: initialAddr?.phoneNumber ?? '',
      deliveryInstructions: initialAddr?.deliveryInstructions ?? '',
      deliveryMode: activeQrCode?.deliveryMode ?? initialAddr?.deliveryMode ?? 'desk',
      paymentMethod: 'upi',
      saveAddressLabel: '',
    },
  })

  const watchedBuildingId = useWatch({ control, name: 'buildingId' })
  const watchedDeliveryMode = useWatch({ control, name: 'deliveryMode' })
  const watchedPaymentMethod = useWatch({ control, name: 'paymentMethod' })

  const activeBuilding =
    buildings.find((b) => b.id === watchedBuildingId) ?? buildings[0]

  useEffect(() => {
    selectBuildingId(watchedBuildingId)
  }, [watchedBuildingId, selectBuildingId])

  useEffect(() => {
    setDeliveryMode(watchedDeliveryMode)
  }, [watchedDeliveryMode, setDeliveryMode])

  const handleSelectSavedAddress = (addressId: string) => {
    const addr = savedAddresses.find((a) => a.id === addressId)
    if (!addr) return
    const matchedBuilding =
      buildings.find((b) => b.id === addr.buildingId) ??
      buildings.find((b) => b.name === addr.buildingName) ??
      buildings[0]
    selectAddress(addressId)
    reset({
      buildingId: matchedBuilding?.id ?? addr.buildingId,
      floorNumber: addr.floorNumber,
      officeNumber: addr.officeNumber,
      companyName: addr.companyName,
      customerName: addr.customerName,
      phoneNumber: addr.phoneNumber,
      deliveryInstructions: addr.deliveryInstructions,
      deliveryMode: addr.deliveryMode,
      paymentMethod: watchedPaymentMethod,
      saveAddressLabel: '',
    })
  }

  const onSubmit = (values: CheckoutFormValues) => {
    setSubmitError(null)
    if (useCorpWallet && !walletPreview.ok) {
      setSubmitError(walletPreview.reason ?? 'Corporate wallet unavailable.')
      return
    }
    const result = placeOrder({
      ...values,
      deliverySlotId: selectedSlotId,
      saveAddressLabel: values.saveAddressLabel?.trim() || undefined,
    })
    if (!result.ok || !result.order) {
      setSubmitError(result.error ?? 'Could not place order.')
      return
    }

    if (useCorpWallet) {
      const spendRes = spendFromWallet(
        activeWallet.id,
        result.order.totalAmount,
        result.order.id,
      )
      if (spendRes.ok) {
        setWalletSummaryNote(
          spendRes.employeeSelfPayAmount > 0
            ? `Corporate Wallet covered ${formatCurrency(spendRes.coveredAmount)}; employee balance ${formatCurrency(spendRes.employeeSelfPayAmount)} via ${values.paymentMethod.toUpperCase()}.`
            : `Full ${formatCurrency(spendRes.coveredAmount)} paid by Corporate Wallet.`,
        )
      }
    } else {
      setWalletSummaryNote(null)
    }

    const earnedPts = Math.max(5, Math.floor(result.order.totalAmount / 20))
    creditPointsOnce({
      points: earnedPts,
      type: 'order_earn',
      idempotencyKey: `order:${result.order.id}`,
      description: `Earned from Order ${result.order.id}`,
    })

    if (values.paymentMethod === 'razorpay') {
      recordRazorpayPayment({
        orderId: result.order.id,
        amount: result.order.totalAmount,
        signatureVerified: true,
      })
    } else {
      dispatchNotification({
        orderId: result.order.id,
        channel: 'in_app',
        recipient: values.customerName,
        title: `Order ${result.order.id} Placed`,
        message: `Preparing for ${result.order.address.buildingName}, Floor ${result.order.address.floorNumber}.`,
      })
    }

    setConfirmedOrder(result.order)
  }

  const handleCopyWhatsAppText = async (order: OrderRecord) => {
    try {
      await navigator.clipboard.writeText(buildWhatsAppOrderMessage(order))
      setCopiedOrderId(order.id)
      setTimeout(() => setCopiedOrderId(null), 2500)
    } catch {
      // Clipboard may be blocked in some contexts
    }
  }

  if (confirmedOrder) {
    const whatsappHref = buildWhatsAppOrderUrl(
      businessConfig.whatsappBusinessNumber,
      confirmedOrder,
    )

    return (
      <PageTransition className="mx-auto max-w-3xl space-y-6">
        <GlassCard variant="elevated" glowBorder padding="lg" className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/35">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div>
                <Badge variant="success">{confirmedOrder.status}</Badge>
                <h1 className="mt-1 font-display text-2xl font-bold">
                  Order Placed Successfully
                </h1>
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  Order ID: {confirmedOrder.id}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-4 py-2.5 text-right">
              <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Estimated Delivery
              </p>
              <p className="font-mono text-base font-bold text-orange-400">
                ~{confirmedOrder.estimatedDeliveryMinutes} mins (est.)
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4 space-y-1.5 text-xs">
              <p className="font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Office Delivery Target
              </p>
              <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                {confirmedOrder.address.customerName} ({confirmedOrder.address.phoneNumber})
              </p>
              <p className="text-[var(--text-secondary)]">
                {confirmedOrder.address.companyName}
              </p>
              <p className="text-[var(--text-secondary)]">
                {confirmedOrder.address.buildingName} • {confirmedOrder.address.towerName}
              </p>
              <p className="text-[var(--text-secondary)]">
                Floor {confirmedOrder.address.floorNumber}, Office{' '}
                {confirmedOrder.address.officeNumber} ({confirmedOrder.deliveryMode})
              </p>
              {confirmedOrder.address.deliveryInstructions && (
                <p className="italic text-orange-400">
                  Note: {confirmedOrder.address.deliveryInstructions}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4 space-y-2 text-xs">
              <p className="font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Payment Summary ({confirmedOrder.paymentMethod.toUpperCase()})
              </p>
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono">{formatCurrency(confirmedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-400">
                <span>Discount</span>
                <span className="font-mono">
                  -{formatCurrency(confirmedOrder.discountAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="font-mono">{formatCurrency(confirmedOrder.deliveryFee)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST (5%)</span>
                <span className="font-mono">{formatCurrency(confirmedOrder.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--border-glass)] pt-2 text-sm font-bold">
                <span>Total</span>
                <span className="font-mono text-orange-400">
                  {formatCurrency(confirmedOrder.totalAmount)}
                </span>
              </div>
              {walletSummaryNote && (
                <p className="rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-400">
                  {walletSummaryNote}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Ordered Items
            </p>
            <div className="divide-y divide-[var(--border-glass)] rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-4">
              {confirmedOrder.items.map((item) => (
                <div
                  key={`${item.productId}-${item.customizationsSummary}`}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {item.productName}
                    </span>{' '}
                    <span className="text-[var(--text-muted)]">× {item.quantity}</span>
                    {item.customizationsSummary && (
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {item.customizationsSummary}
                      </p>
                    )}
                  </div>
                  <span className="font-mono font-bold">
                    {formatCurrency(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* WhatsApp Order Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild variant="primary" size="lg">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" />
                Send Order on WhatsApp
              </a>
            </Button>
            <Button
              type="button"
              variant="glass"
              size="lg"
              onClick={() => handleCopyWhatsAppText(confirmedOrder)}
            >
              <Copy className="h-4 w-4" />
              {copiedOrderId === confirmedOrder.id ? 'Copied Summary!' : 'Copy WhatsApp Text'}
            </Button>
            <Button asChild variant="glass" size="lg">
              <Link to={`/track/${encodeURIComponent(confirmedOrder.id)}`}>
                Track Order Live
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/menu">Order More</Link>
            </Button>
          </div>
        </GlassCard>
      </PageTransition>
    )
  }

  if (cartItems.length === 0) {
    return (
      <PageTransition className="mx-auto max-w-3xl space-y-6">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Your checkout cart is empty"
          description="Select meals, snacks, or drinks from the corporate menu before checking out."
          actionLabel="Browse Corporate Menu"
          onAction={() => {
            window.location.assign('/menu')
          }}
        />

        {orders.length > 0 && (
          <GlassCard className="space-y-3">
            <h2 className="font-display text-lg font-bold">Recent Orders</h2>
            <div className="space-y-2">
              {orders.slice(0, 3).map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-4 py-3 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold">{ord.id}</span>
                    <span className="mx-2 text-[var(--text-muted)]">•</span>
                    <span>
                      {ord.address.buildingName}, Floor {ord.address.floorNumber}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="brand">{ord.status}</Badge>
                    <span className="font-mono font-bold">
                      {formatCurrency(ord.totalAmount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        )}
      </PageTransition>
    )
  }

  return (
    <PageTransition className="space-y-6">
      <div>
        <Badge variant="brand">Office Delivery Checkout</Badge>
        <h1 className="mt-1.5 font-display text-3xl font-extrabold sm:text-4xl">
          Confirm Your Office Location &amp; Order
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Pick a saved office address or enter tower, floor, and desk details once to save for
          future orders.
        </p>
        {activeQrCode && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs">
            <span>
              <strong className="text-emerald-400">QR Location Prefilled:</strong>{' '}
              {activeQrCode.label} ({activeQrCode.code})
            </span>
            <button
              type="button"
              onClick={clearActiveQrCode}
              className="font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Clear QR
            </button>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-6 lg:grid-cols-12 lg:items-start"
      >
        {/* Left: Office Delivery & Payment Details */}
        <div className="space-y-6 lg:col-span-7">
          {/* Saved Office Addresses */}
          <GlassCard className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                <BookmarkCheck className="h-5 w-5 text-violet-400" />
                Saved Office Locations
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                One-tap autofill
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {savedAddresses.map((addr) => {
                const liveBuilding =
                  buildings.find((b) => b.id === addr.buildingId) ??
                  buildings.find((b) => b.name === addr.buildingName)
                const displayBuildingName = liveBuilding?.name ?? addr.buildingName
                const isSelected = addr.id === selectedAddressId
                return (
                  <div
                    key={addr.id}
                    className={cn(
                      'flex h-full flex-col justify-between rounded-2xl border p-3.5 text-left transition',
                      isSelected
                        ? 'border-orange-400/70 bg-orange-500/10'
                        : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] hover:border-violet-400/45',
                    )}
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr.id)}
                        className="flex-1 text-left font-display text-sm font-bold leading-snug cursor-pointer"
                      >
                        {addr.label}
                      </button>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge variant={isSelected ? 'accent' : 'default'}>
                          {addr.deliveryMode}
                        </Badge>
                        <button
                          type="button"
                          aria-label={`Delete ${addr.label}`}
                          title={`Delete ${addr.label}`}
                          onClick={() => deleteSavedAddress(addr.id)}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectSavedAddress(addr.id)}
                      className="mt-1.5 w-full space-y-0.5 text-left cursor-pointer"
                    >
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {displayBuildingName} • Floor {addr.floorNumber}, {addr.officeNumber}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {addr.companyName}
                      </p>
                    </button>
                  </div>
                )
              })}
            </div>
          </GlassCard>

          {/* Delivery Mode & Building Form */}
          <GlassCard className="space-y-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <MapPin className="h-5 w-5 text-orange-400" />
              Building, Floor &amp; Desk Details
            </h2>

            {/* Delivery Mode Switcher */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Handover Mode
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'desk', label: 'Desk Delivery' },
                    { id: 'reception', label: 'Reception' },
                    { id: 'pickup', label: 'Self Pickup (Free)' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={watchedDeliveryMode === mode.id}
                    onClick={() => setValue('deliveryMode', mode.id as DeliveryMode)}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-xs font-semibold transition cursor-pointer',
                      watchedDeliveryMode === mode.id
                        ? 'border-violet-400 bg-violet-500/20 text-[var(--text-primary)]'
                        : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
                    )}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="checkout-building"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Building &amp; Tower
                </label>
                <select
                  id="checkout-building"
                  {...register('buildingId')}
                  className="h-11 w-full rounded-xl glass-surface px-3.5 text-sm text-[var(--text-primary)] focus:border-violet-400/60 focus:outline-none"
                >
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id} className="bg-slate-900 text-white">
                      {b.name} — {b.towerName} ({b.isDeliveryAvailable ? `₹${b.deliveryFee} delivery` : 'Pickup only'})
                    </option>
                  ))}
                </select>
                {!activeBuilding.isDeliveryAvailable && watchedDeliveryMode !== 'pickup' && (
                  <p className="text-xs font-medium text-amber-400">
                    Delivery is currently paused for {activeBuilding.name}. Switch building or
                    select Self Pickup.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-floor"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Floor Number
                </label>
                <select
                  id="checkout-floor"
                  {...register('floorNumber')}
                  className="h-11 w-full rounded-xl glass-surface px-3.5 text-sm text-[var(--text-primary)] focus:border-violet-400/60 focus:outline-none"
                >
                  {activeBuilding.floors.map((fl) => (
                    <option key={fl} value={String(fl)} className="bg-slate-900 text-white">
                      Floor {fl}
                    </option>
                  ))}
                </select>
                {errors.floorNumber && (
                  <p className="text-xs text-rose-500">{errors.floorNumber.message}</p>
                )}
              </div>

              <GlassInput
                label="Office / Desk Number"
                placeholder="e.g. 1204-B"
                error={errors.officeNumber?.message}
                {...register('officeNumber')}
              />

              <GlassInput
                label="Company Name"
                placeholder="e.g. AetherLabs Tech"
                error={errors.companyName?.message}
                {...register('companyName')}
              />

              <GlassInput
                label="Customer Name"
                placeholder="Your full name"
                error={errors.customerName?.message}
                {...register('customerName')}
              />

              <GlassInput
                label="Mobile Number"
                placeholder="10-digit mobile number"
                error={errors.phoneNumber?.message}
                {...register('phoneNumber')}
              />

              <GlassInput
                label="Save Address As (Optional)"
                placeholder="e.g. My Cabin, Floor 9"
                error={errors.saveAddressLabel?.message}
                {...register('saveAddressLabel')}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="delivery-instructions"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Delivery Instructions
              </label>
              <textarea
                id="delivery-instructions"
                rows={2}
                placeholder="Call when near reception, leave at pantry counter..."
                {...register('deliveryInstructions')}
                className="w-full rounded-xl glass-surface p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-violet-400/60 focus:outline-none"
              />
            </div>
          </GlassCard>

          {/* Peak-Hour Delivery Slot Selector */}
          <GlassCard className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Clock className="h-5 w-5 text-violet-400" />
              Delivery Time Slot (Capacity Controlled)
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {deliverySlots.map((slot) => {
                const open = isSlotAvailableForOrder(slot)
                const active = selectedSlotId === slot.id
                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={!open}
                    aria-pressed={active}
                    onClick={() => setSelectedSlotId(slot.id)}
                    className={cn(
                      'rounded-xl border p-3 text-left text-xs transition',
                      !open
                        ? 'opacity-55 cursor-not-allowed border-rose-500/30 bg-rose-500/5'
                        : active
                          ? 'border-orange-400 bg-orange-500/15 cursor-pointer'
                          : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] cursor-pointer hover:border-violet-400/50',
                    )}
                  >
                    <p className="font-semibold">{slot.label}</p>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      {open
                        ? `${slot.maxCapacity - slot.bookedCount} spots left`
                        : 'Slot Full (Closed)'}
                    </p>
                  </button>
                )
              })}
            </div>
          </GlassCard>

          {/* Payment Method */}
          <GlassCard className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <CreditCard className="h-5 w-5 text-blue-400" />
              Payment Method
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  {
                    id: 'upi',
                    title: 'UPI Instant',
                    desc: 'GPay, PhonePe, BHIM',
                    icon: <Wallet className="h-4 w-4 text-emerald-400" />,
                  },
                  {
                    id: 'razorpay',
                    title: 'Razorpay Online',
                    desc: 'Cards, Netbanking',
                    icon: <CreditCard className="h-4 w-4 text-blue-400" />,
                  },
                  {
                    id: 'cod',
                    title: 'Cash on Delivery',
                    desc: 'Pay at desk / pickup',
                    icon: <Truck className="h-4 w-4 text-orange-400" />,
                  },
                ] as const
              ).map((method) => (
                <button
                  key={method.id}
                  type="button"
                  aria-pressed={watchedPaymentMethod === method.id}
                  onClick={() => setValue('paymentMethod', method.id as PaymentMethod)}
                  className={cn(
                    'rounded-2xl border p-3.5 text-left transition cursor-pointer space-y-1',
                    watchedPaymentMethod === method.id
                      ? 'border-orange-400/70 bg-orange-500/15'
                      : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] hover:border-violet-400/45',
                  )}
                >
                  <div className="flex items-center gap-2 font-display text-sm font-bold">
                    {method.icon}
                    <span>{method.title}</span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">{method.desc}</p>
                </button>
              ))}
            </div>

            {/* Corporate Employee Wallet Option */}
            <label className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3.5 text-xs cursor-pointer">
              <div className="space-y-0.5">
                <span className="font-display text-sm font-bold">
                  Use Corporate Employee Wallet ({formatCurrency(activeWallet.balance)} avail.)
                </span>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {walletPreview.ok
                    ? walletPreview.employeeSelfPayAmount > 0
                      ? `Covers ${formatCurrency(walletPreview.coveredAmount)} (limit reached; remaining ${formatCurrency(walletPreview.employeeSelfPayAmount)} via ${watchedPaymentMethod.toUpperCase()}).`
                      : `Covers full ${formatCurrency(walletPreview.coveredAmount)} within your daily/monthly limit.`
                    : walletPreview.reason}
                </p>
              </div>
              <input
                type="checkbox"
                checked={useCorpWallet}
                disabled={!walletPreview.ok}
                onChange={(e) => setUseCorpWallet(e.target.checked)}
                className="mt-1 h-4 w-4 accent-orange-500"
              />
            </label>
          </GlassCard>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <GlassCard variant="elevated" glowBorder className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Order Summary</h2>
              <Badge variant="info">
                <Clock className="h-3 w-3" />
                ~{totals.estimatedDeliveryMinutes} mins (est.)
              </Badge>
            </div>

            <div className="divide-y divide-[var(--border-glass)] max-h-64 overflow-y-auto pr-1">
              {cartItems.map((item) => (
                <div
                  key={item.cartItemId}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <div className="pr-3">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {item.productName} × {item.quantity}
                    </p>
                    {item.selectedCustomizations.length > 0 && (
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {item.selectedCustomizations.map((c) => c.optionLabel).join(', ')}
                      </p>
                    )}
                  </div>
                  <span className="font-mono font-bold">
                    {formatCurrency(
                      (item.unitEffectivePrice + item.customizationDelta) * item.quantity,
                    )}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 border-t border-[var(--border-glass)] pt-3 text-xs">
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Subtotal</span>
                <span className="font-mono">{formatCurrency(totals.subtotal)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount ({totals.appliedCoupon?.code})</span>
                  <span className="font-mono">
                    -{formatCurrency(totals.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>
                  Delivery ({watchedDeliveryMode === 'pickup' ? 'Pickup' : activeBuilding.name})
                </span>
                <span className="font-mono">
                  {totals.deliveryFee === 0 ? 'FREE' : formatCurrency(totals.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>GST (5%)</span>
                <span className="font-mono">{formatCurrency(totals.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--border-glass)] pt-2 text-base font-bold">
                <span>Total Payable</span>
                <span className="font-mono text-orange-400">
                  {formatCurrency(totals.totalAmount)}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-[11px] text-[var(--text-muted)] flex items-start gap-2">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
              <span>
                Estimated prep ({totals.estimatedPrepMinutes}m) + building transit. Times are
                estimates, not guaranteed arrival times.
              </span>
            </div>

            {!totals.meetsMinimumOrder && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-400"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>
                  Minimum order is {formatCurrency(totals.minimumOrderAmount)}. Add{' '}
                  {formatCurrency(totals.shortfallForMinOrder)} more to place order.
                </span>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-400"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={!totals.meetsMinimumOrder}
              className="w-full"
            >
              Place Office Order • {formatCurrency(totals.totalAmount)}
            </Button>
          </GlassCard>
        </div>
      </form>
    </PageTransition>
  )
}
