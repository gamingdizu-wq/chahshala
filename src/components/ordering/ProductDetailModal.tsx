import { useMemo, useState } from 'react'
import { AlertCircle, Clock, Heart, Minus, Plus, Star } from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import { useOrdering } from '@/context/ordering-context'
import type { Product, SelectedCustomization } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassModal } from '@/components/ui/modal'

export interface ProductDetailModalProps {
  product: Product | null
  onClose: () => void
}

function getDefaultSelections(product: Product): SelectedCustomization[] {
  const defaults: SelectedCustomization[] = []
  for (const group of product.customizations) {
    if (group.required && group.options.length > 0) {
      const first = group.options[0]
      defaults.push({
        groupId: group.id,
        groupName: group.name,
        optionId: first.id,
        optionLabel: first.label,
        priceDelta: first.priceDelta,
      })
    }
  }
  return defaults
}

function ProductDetailContent({
  product,
  onClose,
}: {
  product: Product
  onClose: () => void
}) {
  const { addToCart, setCartOpen, favouriteIds, toggleFavourite } = useOrdering()
  const [quantity, setQuantity] = useState(1)
  const [selected, setSelected] = useState<SelectedCustomization[]>(() =>
    getDefaultSelections(product),
  )
  const [instructions, setInstructions] = useState('')

  const customizationDelta = useMemo(
    () => selected.reduce((sum, item) => sum + item.priceDelta, 0),
    [selected],
  )

  const basePrice = product.discountedPrice ?? product.price
  const totalUnitPrice = basePrice + customizationDelta
  const lineTotal = totalUnitPrice * quantity
  const isFavourite = favouriteIds.includes(product.id)

  const handleToggleOption = (
    groupId: string,
    groupName: string,
    multiSelect: boolean,
    optionId: string,
    optionLabel: string,
    priceDelta: number,
  ) => {
    setSelected((prev) => {
      if (!multiSelect) {
        const filtered = prev.filter((item) => item.groupId !== groupId)
        return [
          ...filtered,
          { groupId, groupName, optionId, optionLabel, priceDelta },
        ]
      }
      const exists = prev.some(
        (item) => item.groupId === groupId && item.optionId === optionId,
      )
      if (exists) {
        return prev.filter(
          (item) => !(item.groupId === groupId && item.optionId === optionId),
        )
      }
      return [...prev, { groupId, groupName, optionId, optionLabel, priceDelta }]
    })
  }

  const handleAdd = () => {
    if (!product.isAvailable || product.stockQuantity <= 0) return
    addToCart(product, {
      quantity,
      selectedCustomizations: selected,
      specialInstructions: instructions,
    })
    onClose()
    setCartOpen(true)
  }

  return (
    <div className="space-y-5">
      <div
        className={cn(
          'relative flex items-center justify-between rounded-2xl border border-[var(--border-glass)] bg-gradient-to-br p-4',
          product.imageGradient,
        )}
      >
        <div className="flex items-center gap-3">
          <img
            src={product.imageUrl || '/images/paneer-bowl.jpg'}
            alt={product.name}
            className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-md"
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant={product.dietaryType === 'veg' ? 'veg' : 'nonveg'}
                aria-label={product.dietaryType === 'veg' ? 'Vegetarian' : 'Non-Vegetarian'}
                title={product.dietaryType === 'veg' ? 'Vegetarian' : 'Non-Vegetarian'}
                className="h-7 w-7 justify-center p-0"
              />
              <Badge variant={product.isAvailable ? 'success' : 'danger'}>
                {product.isAvailable ? 'Available Now' : 'Currently Sold Out'}
              </Badge>
            </div>
            <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {product.rating} ({product.reviewCount} reviews)
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-blue-400" />
                {product.prepTimeMinutes} min prep
              </span>
            </div>
          </div>
        </div>

        <Button
          type="button"
          variant="glass"
          size="icon"
          aria-label={isFavourite ? 'Remove from favourites' : 'Save to favourites'}
          onClick={() => toggleFavourite(product.id)}
        >
          <Heart className={cn('h-4 w-4', isFavourite && 'fill-rose-500 text-rose-500')} />
        </Button>
      </div>

      <div className="space-y-2">
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {product.fullDescription}
        </p>
        {product.allergens.length > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              <strong>Allergen Info:</strong> Contains {product.allergens.join(', ')}
            </span>
          </div>
        )}
      </div>

      {product.customizations.map((group) => (
        <div key={group.id} className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              {group.name}
            </h3>
            <Badge variant={group.required ? 'brand' : 'default'}>
              {group.required ? 'Required' : 'Optional'}
            </Badge>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {group.options.map((opt) => {
              const active = selected.some(
                (s) => s.groupId === group.id && s.optionId === opt.id,
              )
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    handleToggleOption(
                      group.id,
                      group.name,
                      group.multiSelect,
                      opt.id,
                      opt.label,
                      opt.priceDelta,
                    )
                  }
                  className={cn(
                    'flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition cursor-pointer',
                    active
                      ? 'border-orange-400/70 bg-orange-500/15 text-[var(--text-primary)]'
                      : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-violet-400/40',
                  )}
                >
                  <span>{opt.label}</span>
                  <span className="font-mono text-[11px] font-semibold">
                    {opt.priceDelta > 0 ? `+${formatCurrency(opt.priceDelta)}` : 'Included'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ))}

      <div className="space-y-1.5">
        <label
          htmlFor="dish-special-instructions"
          className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]"
        >
          Special Kitchen Instructions (Optional)
        </label>
        <textarea
          id="dish-special-instructions"
          rows={2}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="e.g. Less oil, cutlery included, extra napkins..."
          className="w-full rounded-xl glass-surface p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-violet-400/60 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-3 border-t border-[var(--border-glass)] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              aria-label="Decrease quantity"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              <Minus className="h-3.5 w-3.5" />
            </Button>
            <span className="w-8 text-center font-mono text-sm font-bold">{quantity}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              aria-label="Increase quantity"
              onClick={() => setQuantity((q) => q + 1)}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="text-xs text-[var(--text-muted)]">
            Item total:{' '}
            <span className="font-mono text-base font-bold text-[var(--text-primary)]">
              {formatCurrency(lineTotal)}
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="primary"
          size="lg"
          disabled={!product.isAvailable || product.stockQuantity <= 0}
          onClick={handleAdd}
        >
          {product.isAvailable
            ? `Add to Cart • ${formatCurrency(lineTotal)}`
            : 'Currently Unavailable'}
        </Button>
      </div>
    </div>
  )
}

export function ProductDetailModal({ product, onClose }: ProductDetailModalProps) {
  if (!product) {
    return null
  }

  return (
    <GlassModal
      open={Boolean(product)}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={product.name}
      description={`${product.categoryName} • ${product.prepTimeMinutes} mins preparation`}
      className="max-w-xl max-h-[90vh] overflow-y-auto"
    >
      <ProductDetailContent key={product.id} product={product} onClose={onClose} />
    </GlassModal>
  )
}
