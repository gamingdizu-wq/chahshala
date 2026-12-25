import { useMemo, useState } from 'react'
import { Check, Layers, Minus, Plus, Sparkles, Tag } from 'lucide-react'
import { useOrdering } from '@/context/ordering-context'
import { calculateCustomComboPrice } from '@/lib/recommendations'
import { cn, formatCurrency } from '@/lib/utils'
import type { Product } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { PageTransition } from '@/components/ui/states'

export function ComboBuilderPage() {
  const { combos, products, addComboToCart, addCustomComboToCart } = useOrdering()

  const [selectedAddons, setSelectedAddons] = useState<Record<string, string[]>>({})
  const [customQuantities, setCustomQuantities] = useState<Record<string, number>>({})
  const [customComboName, setCustomComboName] = useState('My Custom Office Meal')
  const [feedback, setFeedback] = useState<string | null>(null)

  const availableProducts = useMemo(
    () => products.filter((p) => p.isAvailable && p.stockQuantity > 0),
    [products],
  )

  const customSelectedEntries = useMemo(() => {
    const list: { product: Product; quantity: number }[] = []
    for (const prod of availableProducts) {
      const qty = customQuantities[prod.id] ?? 0
      if (qty > 0) {
        list.push({ product: prod, quantity: qty })
      }
    }
    return list
  }, [availableProducts, customQuantities])

  const customPricing = useMemo(
    () => calculateCustomComboPrice(customSelectedEntries),
    [customSelectedEntries],
  )

  const toggleComboAddon = (comboId: string, addonId: string) => {
    setSelectedAddons((prev) => {
      const current = prev[comboId] ?? []
      const exists = current.includes(addonId)
      return {
        ...prev,
        [comboId]: exists
          ? current.filter((id) => id !== addonId)
          : [...current, addonId],
      }
    })
  }

  const handleAddCurated = (comboId: string) => {
    const res = addComboToCart(comboId, selectedAddons[comboId] ?? [])
    if (!res.ok) {
      setFeedback(res.error ?? 'Could not add combo.')
    } else {
      setFeedback('Combo added to your cart with bundle savings!')
    }
  }

  const handleAddCustom = () => {
    const res = addCustomComboToCart(customComboName, customSelectedEntries)
    if (!res.ok) {
      setFeedback(res.error ?? 'Select at least 2 items.')
    } else {
      setCustomQuantities({})
      setFeedback('Custom combo added to your cart!')
    }
  }

  return (
    <PageTransition className="space-y-10">
      <div className="space-y-2">
        <Badge variant="accent">
          <Sparkles className="h-3 w-3" />
          Smart Combo Builder
        </Badge>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
          Curated Combos &amp; Custom Meal Builder
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Compare individual item totals against bundled combo prices and build your own 2+ item
          office combo for automatic 12%–18% savings.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-400"
        >
          {feedback}
        </div>
      )}

      {/* Curated Combos */}
      <section aria-labelledby="curated-combos-heading" className="space-y-4">
        <h2 id="curated-combos-heading" className="font-display text-2xl font-bold">
          Curated Office Combos
        </h2>

        <div className="grid gap-5 lg:grid-cols-2">
          {combos
            .filter((c) => c.isActive)
            .map((combo) => {
              const chosenAddons = selectedAddons[combo.id] ?? []
              const itemsWithProducts = combo.items
                .map((ref) => {
                  const prod = products.find((p) => p.id === ref.productId)
                  return prod ? { product: prod, quantity: ref.quantity } : null
                })
                .filter((x): x is { product: Product; quantity: number } => Boolean(x))

              const addonEntries = chosenAddons
                .map((id) => products.find((p) => p.id === id))
                .filter((p): p is Product => Boolean(p))
                .map((product) => ({ product, quantity: 1 }))

              const pricing = calculateCustomComboPrice(
                [...itemsWithProducts, ...addonEntries],
                combo.discountPercent,
                combo.overridePrice,
              )

              const allAvailable = itemsWithProducts.every(
                (i) => i.product.isAvailable && i.product.stockQuantity >= i.quantity,
              )

              return (
                <GlassCard
                  key={combo.id}
                  variant="elevated"
                  glowBorder
                  className="flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="brand" className="uppercase">
                        {combo.comboType.replace('_', ' ')}
                      </Badge>
                      <Badge variant="accent">
                        Save {formatCurrency(pricing.savings)} ({pricing.discountPercent}% OFF)
                      </Badge>
                    </div>

                    <div>
                      <h3 className="font-display text-lg font-bold">{combo.name}</h3>
                      <p className="text-xs text-[var(--text-muted)]">{combo.description}</p>
                    </div>

                    {/* Included Items */}
                    <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 space-y-1.5 text-xs">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        Included Items
                      </p>
                      {itemsWithProducts.map(({ product, quantity }) => (
                        <div key={product.id} className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2">
                            <img
                              src={product.imageUrl || '/images/paneer-bowl.png'}
                              alt=""
                              className="h-5 w-5 shrink-0 rounded-md bg-[var(--bg-peach)]/40 object-contain p-0.5"
                            />
                            <span>
                              {product.name} × {quantity}
                            </span>
                          </span>
                          <span className="font-mono text-[var(--text-muted)]">
                            {formatCurrency(
                              (product.discountedPrice ?? product.price) * quantity,
                            )}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Optional Combo Add-ons */}
                    {combo.addonProductIds.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          Optional Combo Add-ons
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {combo.addonProductIds.map((addonId) => {
                            const addon = products.find((p) => p.id === addonId)
                            if (!addon || !addon.isAvailable) return null
                            const active = chosenAddons.includes(addonId)
                            return (
                              <button
                                key={addonId}
                                type="button"
                                aria-pressed={active}
                                onClick={() => toggleComboAddon(combo.id, addonId)}
                                className={cn(
                                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer',
                                  active
                                    ? 'border-orange-400 bg-orange-500/15 text-[var(--text-primary)]'
                                    : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
                                )}
                              >
                                {active && <Check className="h-3 w-3 text-orange-400" />}
                                <span>
                                  +{addon.name} (
                                  {formatCurrency(addon.discountedPrice ?? addon.price)})
                                </span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Individual vs Combo Comparison */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-glass)] pt-3">
                    <div className="text-xs">
                      <span className="text-[var(--text-muted)]">Individual: </span>
                      <span className="font-mono line-through text-[var(--text-muted)]">
                        {formatCurrency(pricing.individualTotal)}
                      </span>
                      <span className="mx-2 text-[var(--text-muted)]">→</span>
                      <span className="font-mono text-lg font-bold text-orange-400">
                        {formatCurrency(pricing.comboPrice)}
                      </span>
                    </div>

                    <Button
                      type="button"
                      variant="primary"
                      disabled={!allAvailable}
                      onClick={() => handleAddCurated(combo.id)}
                    >
                      {allAvailable ? 'Add Combo to Cart' : 'Item Unavailable'}
                    </Button>
                  </div>
                </GlassCard>
              )
            })}
        </div>
      </section>

      {/* Custom Combo Builder */}
      <section aria-labelledby="custom-combo-heading" className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div>
            <Badge variant="brand">
              <Layers className="h-3 w-3" />
              Build Your Own
            </Badge>
            <h2 id="custom-combo-heading" className="mt-1.5 font-display text-2xl font-bold">
              Custom Combo Studio
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Pick 2 items for <strong>12% off</strong> or 3+ items for{' '}
              <strong>18% off</strong> automatically.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {availableProducts.map((prod) => {
              const qty = customQuantities[prod.id] ?? 0
              const unitPrice = prod.discountedPrice ?? prod.price
              return (
                <GlassCard
                  key={prod.id}
                  padding="sm"
                  className={cn(
                    'flex items-center justify-between gap-3',
                    qty > 0 && 'border-orange-400/60',
                  )}
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <img
                      src={prod.imageUrl || '/images/paneer-bowl.png'}
                      alt={prod.name}
                      className="h-10 w-10 shrink-0 rounded-xl bg-[var(--bg-peach)]/40 object-contain p-1"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold">{prod.name}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {prod.categoryName} •{' '}
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {formatCurrency(unitPrice)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex items-center rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-0.5 shrink-0">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      aria-label={`Remove one ${prod.name} from custom combo`}
                      onClick={() =>
                        setCustomQuantities((prev) => ({
                          ...prev,
                          [prod.id]: Math.max(0, (prev[prod.id] ?? 0) - 1),
                        }))
                      }
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-6 text-center font-mono text-xs font-bold">{qty}</span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      aria-label={`Add one ${prod.name} to custom combo`}
                      onClick={() =>
                        setCustomQuantities((prev) => ({
                          ...prev,
                          [prod.id]: (prev[prod.id] ?? 0) + 1,
                        }))
                      }
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                </GlassCard>
              )
            })}
          </div>
        </div>

        {/* Custom Combo Live Price Comparison Card */}
        <div className="lg:col-span-4 lg:sticky lg:top-24">
          <GlassCard variant="elevated" glowBorder className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Custom Bundle Summary</h3>
              <Badge variant={customPricing.discountPercent > 0 ? 'success' : 'default'}>
                <Tag className="h-3 w-3" />
                {customPricing.discountPercent}% OFF
              </Badge>
            </div>

            <GlassInput
              label="Combo Name"
              value={customComboName}
              onChange={(e) => setCustomComboName(e.target.value)}
            />

            {customSelectedEntries.length === 0 ? (
              <p className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-muted)]">
                Add at least 2 items from the left to compare individual vs. combo pricing.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {customSelectedEntries.map(({ product, quantity }) => (
                  <div key={product.id} className="flex justify-between">
                    <span>
                      {product.name} × {quantity}
                    </span>
                    <span className="font-mono">
                      {formatCurrency(
                        (product.discountedPrice ?? product.price) * quantity,
                      )}
                    </span>
                  </div>
                ))}

                <div className="border-t border-[var(--border-glass)] pt-2 space-y-1">
                  <div className="flex justify-between text-[var(--text-muted)]">
                    <span>Individual Total</span>
                    <span className="font-mono line-through">
                      {formatCurrency(customPricing.individualTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-400">
                    <span>Combo Savings ({customPricing.discountPercent}%)</span>
                    <span className="font-mono">
                      -{formatCurrency(customPricing.savings)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold pt-1">
                    <span>Combo Price</span>
                    <span className="font-mono text-orange-400">
                      {formatCurrency(customPricing.comboPrice)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <Button
              type="button"
              variant="primary"
              size="lg"
              disabled={customSelectedEntries.reduce((s, e) => s + e.quantity, 0) < 2}
              onClick={handleAddCustom}
              className="w-full"
            >
              Build &amp; Add Combo • {formatCurrency(customPricing.comboPrice)}
            </Button>
          </GlassCard>
        </div>
      </section>
    </PageTransition>
  )
}
