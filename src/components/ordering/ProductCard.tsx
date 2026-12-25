import { useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  Clock,
  Eye,
  Gift,
  Heart,
  ShoppingCart,
  Star,
  Wheat,
  Zap,
} from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import { useOrdering } from '@/context/ordering-context'
import type { Product } from '@/types/ordering'
import { Button } from '@/components/ui/button'

export interface ProductCardProps {
  product: Product
  onInspect: (product: Product) => void
}

export function ProductCard({ product, onInspect }: ProductCardProps) {
  const navigate = useNavigate()
  const { favouriteIds, toggleFavourite, addToCart, setCartOpen } = useOrdering()
  const isFavourite = favouriteIds.includes(product.id)
  const effectivePrice = product.discountedPrice ?? product.price
  const hasDiscount =
    product.discountedPrice !== null && product.discountedPrice < product.price
  const discountPercent = hasDiscount
    ? Math.round(((product.price - effectivePrice) / product.price) * 100)
    : 0
  const hasCustomizations = product.customizations.length > 0

  const handleQuickAction = () => {
    if (!product.isAvailable || product.stockQuantity <= 0) return
    if (hasCustomizations) {
      onInspect(product)
      return
    }
    addToCart(product)
    setCartOpen(true)
  }

  const handleDirectOrder = () => {
    if (!product.isAvailable || product.stockQuantity <= 0) return
    const defaultCustomizations = product.customizations.flatMap((group) =>
      group.required && group.options.length > 0
        ? [
            {
              groupId: group.id,
              groupName: group.name,
              optionId: group.options[0].id,
              optionLabel: group.options[0].label,
              priceDelta: group.options[0].priceDelta,
            },
          ]
        : [],
    )
    addToCart(product, {
      quantity: 1,
      selectedCustomizations: defaultCustomizations,
    })
    setCartOpen(false)
    navigate('/checkout')
  }

  return (
    <div
      className={cn(
        'group/card relative h-full transition-all duration-300 hover:-translate-y-1',
        !product.isAvailable && 'opacity-80',
      )}
    >
      {/* Top-right Favorite Heart nestled in the card's curved notch */}
      <button
        type="button"
        aria-label={
          isFavourite
            ? `Remove ${product.name} from favourites`
            : `Add ${product.name} to favourites`
        }
        aria-pressed={isFavourite}
        onClick={() => toggleFavourite(product.id)}
        className={cn(
          'absolute right-0.5 top-0.5 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border shadow-sm transition cursor-pointer',
          isFavourite
            ? 'border-[#E84B24]/30 bg-[var(--bg-coral)] text-[var(--primary-deep)]'
            : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--primary-deep)]',
        )}
      >
        <Heart className={cn('h-4 w-4', isFavourite && 'fill-[var(--primary-deep)] text-[var(--primary-deep)]')} />
      </button>

      {/* Main Gradient Card Body with Inverted Top-Right Corner Notch */}
      <div className="flex h-full flex-col justify-between gap-3 rounded-[22px] border border-[#F97316]/15 bg-gradient-to-b from-[#FFFDF9] via-[#FFF8F2] to-[#FFF0E6] p-4 shadow-[0_12px_30px_rgba(155,27,43,0.07)] transition-all duration-300 group-hover/card:border-[#E63946]/30 group-hover/card:shadow-[0_18px_40px_rgba(230,57,70,0.14)] [mask-image:radial-gradient(circle_at_calc(100%-22px)_22px,transparent_28px,black_29px)]">
        <div className="space-y-3">
          {/* Open Studio Dish Area (Premium Layered Foodie Gradient Shape + Food Photography) */}
          <div className="relative h-48 w-full pt-7">
            {/* Soft Warm Studio Aura */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 bottom-1 top-6 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.32)_0%,rgba(249,115,22,0.16)_52%,transparent_75%)] blur-md transition-transform duration-500 group-hover/card:scale-110"
            />
            {/* Sculpted Premium Gradient Shape Behind Item */}
            <svg
              aria-hidden="true"
              viewBox="0 0 280 180"
              className="pointer-events-none absolute inset-x-2 bottom-0 top-4 m-auto h-[90%] w-[92%] transition-transform duration-500 group-hover/card:scale-[1.04]"
              fill="none"
            >
              <defs>
                <linearGradient id={`item-shape-${product.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.42" />
                  <stop offset="50%" stopColor="#F97316" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#E63946" stopOpacity="0.24" />
                </linearGradient>
                <linearGradient id={`item-ring-${product.id}`} x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#FB7185" stopOpacity="0.35" />
                </linearGradient>
              </defs>
              <path
                d="M52 34C96 8 188 6 232 44C276 82 268 144 214 164C160 184 74 176 34 138C-6 100 8 60 52 34Z"
                fill={`url(#item-shape-${product.id})`}
              />
              <path
                d="M62 42C102 20 182 18 220 50C258 82 252 136 204 154C156 172 80 164 46 130C12 96 22 64 62 42Z"
                stroke={`url(#item-ring-${product.id})`}
                strokeWidth="1.5"
              />
            </svg>

            {/* Top-left floating Veg / Non-Veg + Discount pills */}
            <div className="pointer-events-none absolute left-0 right-12 top-0 z-10 flex flex-wrap items-center gap-1.5">
              <span
                title={product.dietaryType === 'veg' ? 'Veg' : 'Non-Veg'}
                className={cn(
                  'inline-flex h-7 w-7 items-center justify-center rounded-full border',
                  product.dietaryType === 'veg'
                    ? 'border-[var(--success)]/35 bg-[var(--bg-mint)]'
                    : 'border-[var(--primary-deep)]/30 bg-[var(--bg-coral)]',
                )}
              >
                <img
                  src={
                    product.dietaryType === 'veg'
                      ? '/images/icons/veg-leaf.png'
                      : '/images/icons/nonveg-drumstick.png'
                  }
                  alt={product.dietaryType === 'veg' ? 'Veg' : 'Non-Veg'}
                  className="h-4 w-4 object-contain"
                />
              </span>

              {hasDiscount && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--secondary)]/50 bg-[var(--bg-yellow)] px-2.5 py-1 text-[11px] font-bold text-[var(--primary-deep)]">
                  <Gift className="h-3 w-3" />
                  {discountPercent}% OFF
                </span>
              )}

              {!product.isAvailable && (
                <span className="inline-flex items-center rounded-full bg-[var(--primary-deep)] px-2.5 py-1 text-[11px] font-bold text-white">
                  Unavailable
                </span>
              )}
            </div>

            {/* Clickable Dish Visual */}
            <button
              type="button"
              onClick={() => onInspect(product)}
              className="group relative flex h-full w-full items-center justify-center cursor-pointer focus-visible:outline-none"
            >
              {product.secondaryImageUrl ? (
                <div className="relative z-[1] flex h-full w-full items-center justify-center gap-1 px-1">
                  <img
                    src={product.imageUrl || '/images/paneer-bowl.png'}
                    alt={product.name}
                    loading="lazy"
                    className="max-h-[84%] max-w-[44%] w-auto h-auto object-contain drop-shadow-[0_12px_18px_rgba(68,38,16,0.18)] transition duration-300 group-hover:scale-105"
                  />
                  <span className="z-[2] flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-white/95 font-display text-xs font-extrabold text-[var(--primary)] shadow-sm">
                    +
                  </span>
                  <img
                    src={product.secondaryImageUrl}
                    alt={`${product.name} item 2`}
                    loading="lazy"
                    className="max-h-[84%] max-w-[48%] w-auto h-auto object-contain drop-shadow-[0_12px_18px_rgba(68,38,16,0.18)] transition duration-300 group-hover:scale-105"
                  />
                </div>
              ) : (
                <img
                  src={product.imageUrl || '/images/paneer-bowl.png'}
                  alt={product.name}
                  loading="lazy"
                  className="relative z-[1] h-full w-full object-contain drop-shadow-[0_14px_20px_rgba(68,38,16,0.18)] dark:drop-shadow-[0_16px_24px_rgba(0,0,0,0.55)] transition duration-300 group-hover:scale-105"
                />
              )}

              <span className="pointer-events-none absolute bottom-1 right-1 z-10 inline-flex items-center gap-1.5 rounded-full bg-slate-900/85 px-3 py-1 text-[11px] font-medium text-white opacity-0 translate-y-1 shadow-md ring-1 ring-white/15 backdrop-blur-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                <Eye className="h-3.5 w-3.5" />
                View Details
              </span>
            </button>
          </div>

          {/* Title, Description, Prep Pill & Rating, Allergen Pill */}
          <div className="space-y-2.5">
            <div>
              <button
                type="button"
                onClick={() => onInspect(product)}
                className="flex min-h-[3rem] w-full items-start text-left font-display text-[17px] font-bold leading-snug text-[#2A0A10] hover:text-[#D92638] transition cursor-pointer"
              >
                <span className="line-clamp-2">{product.name}</span>
              </button>
              <p className="mt-1 line-clamp-2 min-h-[2.25rem] text-xs text-[var(--text-secondary)] leading-relaxed">
                {product.shortDescription}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-main)] px-2.5 py-1 font-semibold text-[var(--text-primary)]">
                <Clock className="h-3.5 w-3.5 text-[var(--primary)]" />
                {product.prepTimeMinutes} min prep
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-main)] px-2.5 py-1 font-bold text-[var(--text-primary)]">
                <Star className="h-3.5 w-3.5 fill-[var(--secondary)] text-[var(--secondary)]" />
                {product.rating}
                <span className="font-normal text-[var(--text-muted)]">
                  ({product.reviewCount})
                </span>
              </span>
            </div>

            {product.allergens.length > 0 && (
              <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-coral)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]">
                <Wheat className="h-3 w-3 shrink-0 text-[var(--secondary)]" />
                <span className="truncate">Allergens: {product.allergens.join(', ')}</span>
              </div>
            )}
          </div>
        </div>

        {/* Price & Dual Action CTA Footer (Stacked cleanly to prevent price/button overlap) */}
        <div className="space-y-2.5 pt-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-xl font-extrabold text-[var(--primary-deep)] sm:text-2xl">
              {formatCurrency(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="font-mono text-xs font-medium line-through text-[var(--text-muted)]">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {product.isAvailable && product.stockQuantity > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={handleDirectOrder}
                aria-label={`Order ${product.name} directly`}
                className="flex-1 whitespace-nowrap rounded-full border-0 bg-gradient-to-r from-[#2A0A10] to-[#6B1222] px-3 text-xs font-bold text-[#FFFDF7] shadow-sm transition-all duration-200 hover:from-[#F59E0B] hover:to-[#FBBF24] hover:text-[#2A0A10]"
              >
                <Zap className="h-3 w-3" />
                Order
              </Button>
            )}

            <Button
              type="button"
              size="sm"
              variant={product.isAvailable ? 'primary' : 'outline'}
              disabled={!product.isAvailable || product.stockQuantity <= 0}
              onClick={handleQuickAction}
              className={cn(
                'flex-1 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-all duration-200',
                product.isAvailable
                  ? 'border-0 bg-gradient-to-r from-[#E63946] to-[#F97316] text-white shadow-[0_8px_18px_rgba(230,57,70,0.28)] hover:from-[#C81E2E] hover:to-[#EA580C]'
                  : 'disabled:opacity-100 disabled:border-[var(--border)] disabled:bg-stone-100 disabled:text-[var(--text-secondary)]',
              )}
            >
              {!product.isAvailable ? (
                'Sold Out'
              ) : hasCustomizations ? (
                <>
                  <ShoppingCart className="h-3.5 w-3.5" />
                  Customize
                  <ChevronRight className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  <ShoppingCart className="h-3.5 w-3.5" />
                  Add
                  <ChevronRight className="h-3.5 w-3.5" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
