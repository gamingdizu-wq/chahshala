import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { COUPONS } from '@/data/catalog'
import { useOrdering } from '@/context/ordering-context'
import { computeComplementarySuggestions } from '@/lib/recommendations'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/states'

export function CartDrawer() {
  const navigate = useNavigate()
  const {
    products,
    cartItems,
    totals,
    isCartOpen,
    setCartOpen,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    couponCode,
    applyCoupon,
    removeCoupon,
    selectedBuilding,
    deliveryMode,
  } = useOrdering()

  const pairings = computeComplementarySuggestions({
    products,
    cartItems,
    limit: 2,
  })

  const [couponInput, setCouponInput] = useState('')
  const [couponFeedback, setCouponFeedback] = useState<{
    ok: boolean
    message: string
  } | null>(null)

  const handleApplyCoupon = (codeToApply?: string) => {
    const code = codeToApply ?? couponInput
    const res = applyCoupon(code)
    setCouponFeedback(res)
    if (res.ok) {
      setCouponInput('')
    }
  }

  const handleProceed = () => {
    setCartOpen(false)
    navigate('/checkout')
  }

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Slide-over Glass Drawer */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="glass-surface-strong relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-glass)] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-glass)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/30">
                  <ShoppingBag className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold">Your Office Cart</h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'} •{' '}
                    {selectedBuilding.name}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="glass"
                size="icon"
                aria-label="Close cart"
                onClick={() => setCartOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {cartItems.length === 0 ? (
                <EmptyState
                  title="Your cart is empty"
                  description="Add snacks, corporate thalis, or barista coffee from the menu to start your office order."
                  actionLabel="Browse Menu"
                  onAction={() => {
                    setCartOpen(false)
                    navigate('/menu')
                  }}
                />
              ) : (
                <>
                  {/* Minimum Order Notice */}
                  {!totals.meetsMinimumOrder && (
                    <div
                      role="status"
                      className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        Add{' '}
                        <strong>{formatCurrency(totals.shortfallForMinOrder)}</strong> more
                        to meet the {formatCurrency(totals.minimumOrderAmount)} minimum
                        order requirement.
                      </span>
                    </div>
                  )}

                  {/* Items */}
                  <div className="space-y-3">
                    {cartItems.map((item) => {
                      const unitPrice = item.unitEffectivePrice + item.customizationDelta
                      const lineTotal = unitPrice * item.quantity
                      return (
                        <div
                          key={item.cartItemId}
                          className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5">
                              <img
                                src={item.imageUrl || '/images/paneer-bowl.jpg'}
                                alt={item.productName}
                                className="h-11 w-11 shrink-0 rounded-xl border border-[var(--border-glass)] object-cover"
                              />
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <Badge
                                    variant={item.dietaryType === 'veg' ? 'veg' : 'nonveg'}
                                    aria-label={item.dietaryType === 'veg' ? 'Veg' : 'Non-Veg'}
                                    title={item.dietaryType === 'veg' ? 'Veg' : 'Non-Veg'}
                                    className="h-6 w-6 justify-center p-0"
                                  />
                                  <span className="font-display text-sm font-bold leading-tight">
                                    {item.productName}
                                  </span>
                                </div>
                                {item.selectedCustomizations.length > 0 && (
                                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                                    {item.selectedCustomizations
                                      .map((c) => c.optionLabel)
                                      .join(' • ')}
                                  </p>
                                )}
                                {item.specialInstructions && (
                                  <p className="mt-0.5 text-[11px] italic text-orange-400">
                                    Note: {item.specialInstructions}
                                  </p>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              aria-label={`Remove ${item.productName}`}
                              onClick={() => removeFromCart(item.cartItemId)}
                              className="rounded-lg p-1 text-[var(--text-muted)] hover:text-rose-500 transition cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <div className="inline-flex items-center rounded-xl border border-[var(--border-glass)] bg-[var(--bg-elevated)] p-0.5">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                aria-label={`Decrease ${item.productName} quantity`}
                                onClick={() =>
                                  updateQuantity(item.cartItemId, item.quantity - 1)
                                }
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="w-7 text-center font-mono text-xs font-bold">
                                {item.quantity}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                aria-label={`Increase ${item.productName} quantity`}
                                onClick={() =>
                                  updateQuantity(item.cartItemId, item.quantity + 1)
                                }
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>

                            <span className="font-mono text-sm font-bold">
                              {formatCurrency(lineTotal)}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Coupon Section */}
                  <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        <Tag className="h-3.5 w-3.5 text-orange-400" />
                        Promo Coupon
                      </span>
                      {couponCode && (
                        <button
                          type="button"
                          onClick={() => {
                            removeCoupon()
                            setCouponFeedback(null)
                          }}
                          className="text-xs font-semibold text-rose-400 hover:underline cursor-pointer"
                        >
                          Remove ({couponCode})
                        </button>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        aria-label="Coupon code"
                        placeholder="Enter code (e.g. OFFICE15)"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        className="h-9 flex-1 rounded-xl glass-surface px-3 text-xs uppercase text-[var(--text-primary)] placeholder:normal-case placeholder:text-[var(--text-muted)] focus:outline-none"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="brand"
                        onClick={() => handleApplyCoupon()}
                      >
                        Apply
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {COUPONS.map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => handleApplyCoupon(c.code)}
                          className="rounded-full border border-[var(--border-glass)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-orange-400 hover:border-orange-400/50 cursor-pointer"
                        >
                          {c.code}
                        </button>
                      ))}
                    </div>

                    {couponFeedback && (
                      <p
                        className={`text-xs font-medium ${
                          couponFeedback.ok ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {couponFeedback.message}
                      </p>
                    )}
                  </div>

                  {/* Smart Complementary Cart Pairings */}
                  {pairings.length > 0 && (
                    <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3.5 space-y-2">
                      <span className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Pairs Great With Your Order
                      </span>
                      <div className="space-y-2">
                        {pairings.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-glass)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 flex items-center gap-2">
                              <img
                                src={p.imageUrl || '/images/paneer-bowl.jpg'}
                                alt=""
                                className="h-8 w-8 shrink-0 rounded-lg object-cover"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-semibold">{p.name}</p>
                                <p className="font-mono text-[11px] text-[#D14836]">
                                  {formatCurrency(p.discountedPrice ?? p.price)}
                                </p>
                              </div>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="glass"
                              onClick={() => addToCart(p)}
                            >
                              + Add
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Breakdown & Checkout CTA */}
            {cartItems.length > 0 && (
              <div className="border-t border-[var(--border-glass)] bg-[var(--bg-elevated-strong)] px-5 py-4 space-y-3">
                <div className="space-y-1.5 text-xs">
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
                      Delivery ({deliveryMode === 'pickup' ? 'Pickup' : selectedBuilding.name})
                    </span>
                    <span className="font-mono">
                      {totals.deliveryFee === 0 ? 'FREE' : formatCurrency(totals.deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>GST (5%)</span>
                    <span className="font-mono">{formatCurrency(totals.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border-glass)] pt-2 text-sm font-bold text-[var(--text-primary)]">
                    <span>Total Payable</span>
                    <span className="font-mono text-base text-orange-400">
                      {formatCurrency(totals.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearCart}
                  >
                    Clear
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    disabled={!totals.meetsMinimumOrder}
                    onClick={handleProceed}
                    className="flex-1"
                  >
                    Checkout
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
