import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  ChefHat,
  Clock,
  Flame,
  Headphones,
  LayoutGrid,
  MapPin,
  MessageCircle,
  PackageCheck,
  Search,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useIntegrations } from '@/context/integrations-context'
import { useOrdering } from '@/context/ordering-context'
import {
  computeSmartRecommendations,
  getMealPeriodForHour,
  type MealPeriod,
} from '@/lib/recommendations'
import { cn, formatCurrency } from '@/lib/utils'
import { buildWhatsAppSupportUrl } from '@/lib/whatsapp'
import type { Product } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { PageTransition } from '@/components/ui/states'
import { ProductCard } from '@/components/ordering/ProductCard'
import { ProductDetailModal } from '@/components/ordering/ProductDetailModal'
import {
  FloatingChilli,
  FloatingCoriander,
  FloatingLeaf,
  FloatingLemon,
  FloatingTomato,
  FoodImage,
} from '@/components/decorative/FoodDecorations'

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  'fast-food': '/images/hero-burger.png',
  burgers: '/images/hero-burger.png',
  snacks: '/images/samosa.png',
  tea: '/images/masala-chai.png',
  coffee: '/images/croissant-cold-brew.png',
  'cold-drinks': '/images/orange-juice.png',
  breakfast: '/images/poha-omelette.png',
  pizza: '/images/pizza-slice.png',
  'healthy-meals': '/images/chicken-protein-box.png',
  'healthy-food': '/images/chicken-protein-box.png',
  'corporate-meals': '/images/executive-thali.png',
  'meal-combos': '/images/dum-biryani.png',
  biryani: '/images/dum-biryani.png',
  sandwiches: '/images/sourdough-melt.png',
  bakery: '/images/croissant-cold-brew.png',
  desserts: '/images/chocolate-brownie.png',
  lunch: '/images/executive-thali.png',
  dinner: '/images/dum-biryani.png',
  'indian-food': '/images/paneer-bowl.png',
  'special-offers': '/images/pizza-slice.png',
  maggi: '/images/maggi.png',
  patties: '/images/patties.png',
  pasta: '/images/pasta.png',
  momos: '/images/momos.png',
  noodles: '/images/noodles.png',
  rice: '/images/fried-rice.png',
  'wrap-roll': '/images/wrap-roll.png',
  shakes: '/images/shakes.png',
  'vada-pav': '/images/vada-pav.png',
  'fruit-salad': '/images/fruit-salad.png',
}

interface StaggerHeadlineProps {
  id?: string
  line1: string
  line2: string
  className?: string
  line2ClassName?: string
}

function StaggerHeadline({
  id,
  line1,
  line2,
  className = 'text-[#2A0A10]',
  line2ClassName = 'bg-gradient-to-r from-[#C81E2E] via-[#E63946] to-[#F97316] bg-clip-text text-transparent',
}: StaggerHeadlineProps) {
  return (
    <h2
      id={id}
      className={cn(
        'mx-auto w-full max-w-5xl font-mega text-[2.65rem] font-black uppercase tracking-[-0.03em] sm:text-[4.25rem] lg:text-[5.25rem] xl:text-[5.75rem] leading-[0.86]',
        className,
      )}
    >
      <motion.span
        initial={{ opacity: 0, x: -72, scale: 0.86 }}
        whileInView={{ opacity: 1, x: 0, scale: 1 }}
        viewport={{ once: false, amount: 0.25 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18, mass: 0.8 }}
        className="block text-left"
      >
        {line1}
      </motion.span>{' '}
      <motion.span
        initial={{ opacity: 0, x: 72, y: 16, scale: 0.86 }}
        whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
        viewport={{ once: false, amount: 0.25 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18, mass: 0.8, delay: 0.08 }}
        className={cn('mt-1.5 block text-right', line2ClassName)}
      >
        {line2}
      </motion.span>
    </h2>
  )
}

interface ProductShelfProps {
  id: string
  badge: string
  badgeVariant?: 'accent' | 'brand' | 'info' | 'success' | 'warning'
  title: string
  subtitle: string
  products: Product[]
  viewAllTo?: string
  onInspect: (product: Product) => void
}

function ProductShelf({
  id,
  badge,
  badgeVariant = 'brand',
  title,
  subtitle,
  products,
  viewAllTo = '/menu',
  onInspect,
}: ProductShelfProps) {
  return (
    <section aria-labelledby={id} className="space-y-6 px-4 sm:px-8 lg:px-12">
      <div className="space-y-3 text-center">
        <div className="flex justify-center">
          <Badge variant={badgeVariant}>{badge}</Badge>
        </div>
        <StaggerHeadline
          id={id}
          line1={title.split(' ').slice(0, 1).join(' ')}
          line2={title.split(' ').slice(1).join(' ')}
          className="text-[#2A0A10]"
          line2ClassName="bg-gradient-to-r from-[#C81E2E] via-[#E63946] to-[#F97316] bg-clip-text text-transparent"
        />
        <div className="flex flex-col items-center justify-center gap-3 pt-1">
          <p className="max-w-2xl font-editorial text-xl text-[var(--text-secondary)]">{subtitle}</p>
          <Button asChild variant="glass" size="sm" className="shrink-0 rounded-full border-[#111111]/15 px-5 font-bold uppercase tracking-wider">
            <Link to={viewAllTo}>
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} onInspect={onInspect} />
        ))}
      </div>
    </section>
  )
}

export function HomePage() {
  const {
    products,
    categories,
    buildings,
    businessConfig,
    selectedBuilding,
    selectBuildingId,
    orders,
    favouriteIds,
    cartItems,
    coupons,
  } = useOrdering()
  const { announcements, reviews } = useIntegrations()
  const activeAnnouncements = useMemo(
    () => announcements.filter((a) => a.isActive),
    [announcements],
  )
  const approvedReviews = useMemo(
    () => reviews.filter((r) => r.isApproved).slice(0, 6),
    [reviews],
  )
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null)
  const [quickSearch, setQuickSearch] = useState('')
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [curatedTab, setCuratedTab] = useState<
    'bestsellers' | 'recommended' | 'trending' | 'combos' | 'corporate'
  >('bestsellers')
  const [mealPeriod, setMealPeriod] = useState<MealPeriod>(() =>
    getMealPeriodForHour(new Date().getHours()),
  )

  const handleCopyCoupon = (code: string) => {
    void navigator.clipboard?.writeText(code)
    setCopiedCode(code)
    window.setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? null : prev))
    }, 1800)
  }

  const smartRecommendations = useMemo(
    () =>
      computeSmartRecommendations({
        products,
        orders,
        favouriteIds,
        buildingName: selectedBuilding.name,
        cartItems,
        mealPeriod,
        limit: 4,
      }),
    [products, orders, favouriteIds, selectedBuilding.name, cartItems, mealPeriod],
  )

  const featuredProducts = useMemo(
    () => products.filter((p) => p.isFeatured).slice(0, 4),
    [products],
  )
  const bestSellers = useMemo(() => {
    const featuredIds = new Set(featuredProducts.map((p) => p.id))
    const distinct = products.filter((p) => p.isBestSeller && !featuredIds.has(p.id))
    return (distinct.length >= 4
      ? distinct
      : [...distinct, ...products.filter((p) => p.isBestSeller && featuredIds.has(p.id))]
    ).slice(0, 4)
  }, [products, featuredProducts])
  const todaysSpecials = useMemo(
    () => products.filter((p) => p.isTodaysSpecial).slice(0, 4),
    [products],
  )
  const trendingProducts = useMemo(() => {
    const seenIds = new Set([
      ...featuredProducts.map((p) => p.id),
      ...bestSellers.map((p) => p.id),
    ])
    const distinct = products.filter((p) => p.isTrending && !seenIds.has(p.id))
    return (distinct.length >= 4
      ? distinct
      : [...distinct, ...products.filter((p) => p.isTrending && seenIds.has(p.id))]
    ).slice(0, 4)
  }, [products, featuredProducts, bestSellers])
  const mealCombos = useMemo(
    () => products.filter((p) => p.isCombo).slice(0, 4),
    [products],
  )
  const corporateOffers = useMemo(
    () => products.filter((p) => p.isCorporateOffer).slice(0, 4),
    [products],
  )

  const latestOrder = orders[0]

  return (
    <PageTransition className="space-y-8 sm:space-y-10">
      {activeAnnouncements[0] && (
        <GlassCard className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-orange-400/25 bg-white/75 px-4 py-2 shadow-sm dark:bg-slate-900/70">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="warning">{activeAnnouncements[0].badge}</Badge>
            <span className="font-semibold text-[var(--text-primary)]">
              {activeAnnouncements[0].title}:
            </span>
            <span className="text-[var(--text-secondary)]">
              {activeAnnouncements[0].message}
            </span>
          </div>
          <Button asChild size="sm" variant="glass" className="h-7 rounded-full px-3 text-[11px]">
            <Link to="/support">Help &amp; Notices</Link>
          </Button>
        </GlassCard>
      )}
      {/* 1. Foodie Color Psychology Hero (Crimson Red + Zesty Orange + Golden Yellow) */}
      <section
        aria-labelledby="hero-heading"
        className="relative overflow-hidden px-4 pt-8 pb-14 text-white sm:px-8 sm:pt-12 sm:pb-20 lg:px-12 lg:pt-14 lg:pb-24 shadow-[var(--shadow-hover)]"
        style={{
          background:
            'radial-gradient(circle at 74% 48%, #F97316 0%, #D92638 46%, #7F1222 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#FBBF24]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 bottom-0 h-[320px] w-[320px] rounded-full bg-[#F97316]/25 blur-3xl"
        />

        <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12">
          {/* Left Column: Eyebrow, Mega Typography, Editorial Serif Copy, Pill CTAs & Search */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="min-w-0 space-y-6 lg:col-span-6"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#E5BF48]">
                <ChefHat className="h-3.5 w-3.5 text-[#213B32]" />
                Fresh • Tasty • Delivered
              </div>
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-white/80">
                {businessConfig.openHoursLabel}
              </span>
            </div>

            <h1
              id="hero-heading"
              className="font-mega text-[clamp(2.35rem,10.5vw,3.3rem)] font-black uppercase tracking-[-0.03em] text-[#FFFDF7] sm:text-[5.2rem] lg:text-[6.2rem] xl:text-[6.8rem] leading-[0.86]"
            >
              <motion.span
                initial={{ opacity: 0, x: -72, scale: 0.86 }}
                whileInView={{ opacity: 1, x: 0, scale: 1 }}
                viewport={{ once: false, amount: 0.25 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18, mass: 0.8 }}
                className="block drop-shadow-[0_6px_22px_rgba(59,13,24,0.35)]"
              >
                Fresh Food
              </motion.span>{' '}
              <motion.span
                initial={{ opacity: 0, x: 72, y: 16, scale: 0.86 }}
                whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                viewport={{ once: false, amount: 0.25 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18, mass: 0.8, delay: 0.08 }}
                className="relative mt-1 block bg-gradient-to-r from-[#FFF3C4] via-[#FBBF24] to-[#FB923C] bg-clip-text text-transparent drop-shadow-[0_8px_24px_rgba(127,18,34,0.45)]"
              >
                Delivered
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.25 }}
              transition={{ duration: 0.5, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-xl font-editorial text-xl text-white/85 sm:text-2xl leading-snug"
            >
              Delicious meals at your office desk. Order now and enjoy fresh, flavourful food
              delivered straight to you.
            </motion.p>

            {/* Primary Conversion CTA */}
            <div className="flex flex-wrap items-center gap-3">
              <Button
                asChild
                size="lg"
                className="w-full sm:w-auto rounded-full border-0 bg-[#213B32] px-7 text-xs font-extrabold uppercase tracking-widest text-white shadow-[0_12px_26px_rgba(33,59,50,0.35)] hover:bg-[#132B24]"
              >
                <Link to="/menu">
                  Explore Menu
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            {/* Clean Pill Search Bar */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center rounded-2xl sm:rounded-full border border-white/15 bg-white p-1.5 shadow-[var(--shadow)]">
              <div className="flex flex-1 items-center gap-2 px-3">
                <Search className="h-4 w-4 shrink-0 text-[#737373]" />
                <input
                  aria-label="Find Food Fast"
                  type="text"
                  placeholder="Search for biryani, paneer bowls, coffee..."
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  className="h-10 w-full bg-transparent text-sm text-[#111111] placeholder:text-[#737373] focus:outline-none"
                />
              </div>
              <Button asChild size="md" className="rounded-full border-0 bg-[#111111] px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#213B32]">
                <Link
                  to={
                    quickSearch.trim()
                      ? `/menu?search=${encodeURIComponent(quickSearch.trim())}`
                      : '/menu'
                  }
                >
                  Search
                </Link>
              </Button>
            </div>

            {/* Compact Building Selector */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pt-1 text-xs">
              <label
                htmlFor="hero-building-select"
                className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-white/80"
              >
                <MapPin className="h-3.5 w-3.5 text-[#E5BF48]" />
                Delivery Building:
              </label>
              <select
                id="hero-building-select"
                value={selectedBuilding.id}
                onChange={(e) => selectBuildingId(e.target.value)}
                className="h-8 rounded-full border border-white/25 bg-white px-3 py-0 text-xs font-semibold leading-8 text-[#111111] focus:outline-none"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id} className="bg-white text-[#111111]">
                    {b.name} {b.isDeliveryAvailable ? `(${formatCurrency(b.deliveryFee)})` : '(Pickup Only)'}
                  </option>
                ))}
              </select>
              <Link to="/combos" className="whitespace-nowrap font-bold uppercase tracking-wider text-[#95C5DB] hover:underline">
                Smart Combos →
              </Link>
              <Link to="/checkout" className="whitespace-nowrap font-bold uppercase tracking-wider text-[#E5BF48] hover:underline">
                Checkout →
              </Link>
            </div>

            {latestOrder && (
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-[#E5BF48]">
                    Recent Order {latestOrder.id}:
                  </span>{' '}
                  <span className="text-white/90">
                    {latestOrder.status} • {formatCurrency(latestOrder.totalAmount)}
                  </span>
                </div>
                <Link to="/checkout" className="font-bold uppercase tracking-wider text-[#213B32] hover:underline">
                  View receipt
                </Link>
              </div>
            )}
          </motion.div>

          {/* Right Column: Hero Dish Visual + Mustard-Gold Circle + Tilted Magenta-Pink Sticker */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="relative flex items-center justify-center lg:col-span-6"
          >
            <div className="relative flex w-full max-w-[560px] items-center justify-center py-10 sm:py-12">
              {/* Organic White Blob + Hand-Drawn Offset Outline & Wavy Accents (Reference img2) */}
              <svg
                aria-hidden="true"
                viewBox="0 0 520 420"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[330px] w-[360px] -translate-x-1/2 -translate-y-1/2 sm:h-[410px] sm:w-[460px] lg:h-[440px] lg:w-[500px]"
                fill="none"
              >
                {/* Main crisp white organic blob */}
                <path
                  d="M115 92C176 42 292 38 368 86C444 134 468 232 418 304C368 376 238 394 148 354C58 314 54 142 115 92Z"
                  fill="#FFFFFF"
                />
                {/* Hand-drawn offset outline loop (mustard-gold) */}
                <path
                  d="M98 108C164 46 306 34 388 88C466 140 478 250 422 318C366 386 226 402 136 356C48 310 34 170 98 108Z"
                  stroke="#E5BF48"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                {/* Secondary sky-blue organic pebble (top-left) */}
                <path
                  d="M52 126C72 96 116 98 128 126C140 154 114 188 82 184C50 180 32 156 52 126Z"
                  fill="#95C5DB"
                  fillOpacity="0.9"
                />
                <path
                  d="M46 132C68 94 120 92 134 126"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {/* Wavy accent lines (top-right) */}
                <path
                  d="M366 64C378 54 390 74 402 64C414 54 426 74 438 64"
                  stroke="#213B32"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path
                  d="M374 80C386 70 398 90 410 80C422 70 434 90 446 80"
                  stroke="#213B32"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                {/* Small magenta-pink accent pebble (bottom-left) */}
                <path
                  d="M68 318C88 302 124 312 126 334C128 356 96 368 74 354C52 340 48 334 68 318Z"
                  fill="#213B32"
                  fillOpacity="0.92"
                />
              </svg>

              {/* Top-left floating basil pair + red chilli */}
              <FloatingLeaf
                variant="basil-pair"
                width={74}
                height={74}
                rotation={-18}
                animationSpeed="slow"
                animationDelay="0s"
                zIndex={10}
                className="left-4 top-12 sm:left-8 sm:top-14"
              />
              <FloatingChilli
                variant="red"
                width={56}
                height={56}
                rotation={28}
                animationSpeed="normal"
                animationDelay="0.7s"
                zIndex={10}
                className="left-20 top-6 sm:left-28 sm:top-8"
              />

              {/* Subtle behind-bowl tomato wedge */}
              <FloatingTomato
                variant="wedge"
                width={54}
                height={54}
                rotation={-22}
                animationSpeed="slow"
                animationDelay="1.3s"
                zIndex={2}
                className="left-2 top-44 hidden sm:block"
              />

              {/* Main Hero Dish Visual */}
              <FoodImage
                src={businessConfig.heroImageUrl || '/images/hero-burger.png'}
                alt="Gourmet burger and golden fries platter"
                priority
                style={{
                  transform: `translate(${businessConfig.heroImageOffsetX ?? 0}px, ${businessConfig.heroImageOffsetY ?? 0}px) scale(${(businessConfig.heroImageScale ?? 100) / 100})`,
                }}
                className="relative z-[5] mx-auto h-72 w-full max-w-[460px] sm:h-[360px] lg:h-[400px] drop-shadow-[0_24px_30px_rgba(68,38,16,0.22)] transition-transform duration-300"
              />

              {/* Right-mid fresh lemon slice */}
              <FloatingLemon
                variant="lemon"
                width={62}
                height={62}
                rotation={16}
                animationSpeed="slow"
                animationDelay="1.5s"
                zIndex={10}
                className="right-2 top-28 sm:right-4 sm:top-32"
              />

              {/* Bottom-left juicy tomato slice */}
              <FloatingTomato
                variant="slice"
                width={68}
                height={68}
                rotation={-12}
                animationSpeed="normal"
                animationDelay="0.4s"
                zIndex={10}
                className="left-2 bottom-6 sm:left-6 sm:bottom-8"
              />

              {/* Bottom-right cherry tomato, coriander sprig, mint leaf & green chilli */}
              <FloatingCoriander
                width={58}
                height={58}
                rotation={12}
                animationSpeed="normal"
                animationDelay="1.8s"
                zIndex={10}
                className="right-20 bottom-2 sm:right-28 sm:bottom-3"
              />
              <FloatingTomato
                variant="cherry"
                width={50}
                height={50}
                rotation={14}
                animationSpeed="slow"
                animationDelay="1.0s"
                zIndex={10}
                className="right-10 bottom-8 sm:right-14 sm:bottom-10"
              />
              <FloatingLeaf
                variant="mint"
                width={58}
                height={58}
                rotation={32}
                animationSpeed="normal"
                animationDelay="2.1s"
                zIndex={10}
                className="right-2 bottom-20 sm:right-4 sm:bottom-24"
              />
              <FloatingChilli
                variant="green"
                width={48}
                height={48}
                rotation={-24}
                animationSpeed="slow"
                animationDelay="2.5s"
                zIndex={1}
                className="right-24 top-8 hidden sm:block"
              />

              {/* Top-Right Tilted Magenta-Pink Sticker Badge (Hotel 6000 Signature) */}
              <div className="absolute right-2 top-5 z-20 sm:right-6 sm:top-6">
                <div className="-rotate-6 rounded-2xl bg-[#213B32] px-5 py-3 text-center text-white shadow-[0_14px_28px_rgba(0,0,0,0.3)] transition hover:rotate-0">
                  <p className="font-editorial text-sm tracking-wide text-white/95">
                    {businessConfig.heroOfferPrefix || 'UP TO'}
                  </p>
                  <p className="font-display text-lg font-black uppercase leading-tight text-white sm:text-xl">
                    {businessConfig.heroOfferHighlight || '50% OFF'}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Cropped Giant Display Wordmark at Bottom Edge */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, y: 48, scale: 0.92 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: false, amount: 0.15 }}
          transition={{ type: 'spring', stiffness: 180, damping: 20, mass: 0.9 }}
          className="pointer-events-none select-none font-watermark text-[13vw] sm:text-[7.5rem] lg:text-[9.5rem] font-black uppercase tracking-tighter text-white/10 leading-[0.72] -mb-16 sm:-mb-24 mt-6 text-center"
        >
          CHAHSHALA
        </motion.div>
      </section>

      {/* 2. Trust & Delivery Benefits Horizontal Pill Panel */}
      <section aria-label="Delivery and trust benefits" className="px-4 sm:px-8 lg:px-12">
        <div className="w-full rounded-2xl lg:rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-5 py-4 shadow-[var(--shadow)]">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[var(--border)]">
            {[
              {
                icon: Clock,
                title: 'Fast Delivery',
                subtitle: 'Within 30 minutes',
              },
              {
                icon: ShieldCheck,
                title: 'Secure Payment',
                subtitle: '100% secure checkout',
              },
              {
                icon: Star,
                title: 'Top Rated',
                subtitle: 'Customer satisfaction',
              },
              {
                icon: Headphones,
                title: '24/7 Support',
                subtitle: 'Always here for you',
              },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-3.5 lg:justify-center lg:px-5"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--primary)]/20 bg-[var(--bg-coral)] text-[var(--primary)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-sm font-bold text-[var(--text-heading)]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">{item.subtitle}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 3. Foodie Color-Psychology Category Section (Energetic Yellow -> Comfort Orange -> Appetite Red) */}
      <section
        aria-labelledby="categories-heading"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 35%, #FBBF24 0%, #F97316 36%, #D92638 74%, #881326 100%)',
        }}
        className="relative overflow-hidden px-4 py-10 sm:px-8 sm:py-14 lg:px-12 shadow-[var(--shadow)]"
      >
        {/* Subtle warm golden-orange studio glow */}
        <div
          aria-hidden="true"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 45%, rgba(255, 243, 196, 0.32) 0%, rgba(249, 115, 22, 0.14) 45%, transparent 75%)',
          }}
          className="pointer-events-none absolute inset-0"
        />
        <div className="relative z-10 space-y-8">
          <div className="space-y-4 text-center">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#FBBF24]">
                <LayoutGrid className="h-3.5 w-3.5" />
                Eat &amp; Sip
              </span>
              <Button asChild size="sm" className="rounded-full border-0 bg-[#111111] px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FBBF24] hover:text-[#111111]">
                <Link to="/menu">
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
            <StaggerHeadline
              id="categories-heading"
              line1="Explore Our"
              line2="Delicious Menu"
              className="text-[#FFFDF7] drop-shadow-[0_6px_22px_rgba(127,18,34,0.45)]"
              line2ClassName="text-[#FFE58F] drop-shadow-[0_6px_18px_rgba(127,18,34,0.35)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {categories
              .filter((c) => c.isActive)
              .map((cat) => {
                const imgSrc = CATEGORY_IMAGE_MAP[cat.slug] ?? '/images/paneer-bowl.png'
                return (
                  <Link
                    key={cat.id}
                    to={`/menu?category=${encodeURIComponent(cat.slug)}`}
                    aria-label={`${cat.name} — ${cat.description}`}
                    className="group min-w-0"
                  >
                    <div className="flex h-full flex-col justify-between rounded-[22px] border border-[#F97316]/15 bg-gradient-to-b from-[#FFFDF9] via-[#FFF8F2] to-[#FFEDE0] p-3.5 sm:p-5 transition-all duration-300 hover:-translate-y-1.5 hover:border-[#E63946]/30 hover:shadow-[0_18px_38px_rgba(127,18,34,0.22)]">
                      <div className="relative flex h-32 items-center justify-center py-2">
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-2 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.34)_0%,rgba(249,115,22,0.16)_56%,transparent_76%)] blur-sm transition-transform duration-300 group-hover:scale-110"
                        />
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 220 140"
                          className="pointer-events-none absolute inset-1 m-auto h-[92%] w-[92%] transition-transform duration-300 group-hover:scale-105"
                          fill="none"
                        >
                          <path
                            d="M44 26C82 6 154 6 186 36C218 66 212 114 170 128C128 142 60 136 28 106C-4 76 6 46 44 26Z"
                            fill="rgba(249, 115, 22, 0.14)"
                            stroke="rgba(251, 191, 36, 0.55)"
                            strokeWidth="1.25"
                          />
                        </svg>
                        <img
                          src={imgSrc}
                          alt={cat.name}
                          loading="lazy"
                          className="relative z-[1] h-full w-full object-contain drop-shadow-[0_12px_16px_rgba(42,10,16,0.18)] transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="mt-3 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-extrabold text-[#2A0A10] group-hover:text-[#D92638] transition">
                            {cat.name}
                          </h3>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-[#525252]">
                            {cat.description}
                          </p>
                        </div>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#2A0A10] to-[#6B1222] text-white shadow-sm transition-all duration-300 group-hover:translate-x-1 group-hover:from-[#E63946] group-hover:to-[#F97316]">
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      </div>
                    </div>
                  </Link>
                )
              })}
          </div>
        </div>
      </section>

      {/* 3. Featured Food Products */}
      <ProductShelf
        id="featured-heading"
        badge="Chef Spotlight"
        badgeVariant="brand"
        title="Featured Food Products"
        subtitle="Signature bowls, barista pairings, and stone-baked favorites crafted for office teams."
        products={featuredProducts}
        onInspect={setInspectedProduct}
      />

      {/* 4. Simplified Curated Picks Switcher (Best-Sellers, For You, Trending, Combos, Corporate Lunch) */}
      <section aria-labelledby="curated-heading" className="space-y-6 px-4 sm:px-8 lg:px-12">
        <div className="space-y-4 text-center">
          <div className="flex justify-center">
            <Badge variant="accent">
              <Award className="h-3 w-3" />
              Curated For You • {selectedBuilding.name}
            </Badge>
          </div>
          <StaggerHeadline
            id="curated-heading"
            line1="Quick Menu"
            line2="Picks"
            className="text-[#2A0A10]"
            line2ClassName="bg-gradient-to-r from-[#C81E2E] via-[#E63946] to-[#F97316] bg-clip-text text-transparent"
          />

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1" role="tablist" aria-label="Curated collections">
            {(
              [
                { id: 'bestsellers', label: 'Best-Selling Products' },
                { id: 'recommended', label: 'Personalized Recommendations' },
                { id: 'trending', label: 'Trending Across Towers' },
                { id: 'combos', label: 'Meal Combos' },
                { id: 'corporate', label: 'Corporate Lunch Offers' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={curatedTab === tab.id}
                onClick={() => setCuratedTab(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  curatedTab === tab.id
                    ? 'bg-[var(--primary)] text-white shadow-sm'
                    : 'border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--primary)]/40 hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {curatedTab === 'recommended' && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Meal period">
            {(['breakfast', 'lunch', 'evening', 'dinner'] as const).map((period) => (
              <Button
                key={period}
                type="button"
                size="sm"
                variant={mealPeriod === period ? 'brand' : 'glass'}
                onClick={() => setMealPeriod(period)}
                className="capitalize"
              >
                {period}
              </Button>
            ))}
          </div>
        )}

        {curatedTab === 'recommended' ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {smartRecommendations.map(({ product, primaryReason }) => (
              <div key={product.id} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <Badge variant="brand">{primaryReason}</Badge>
                </div>
                <ProductCard product={product} onInspect={setInspectedProduct} />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(curatedTab === 'bestsellers'
              ? bestSellers
              : curatedTab === 'trending'
                ? trendingProducts
                : curatedTab === 'combos'
                  ? mealCombos
                  : corporateOffers
            ).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onInspect={setInspectedProduct}
              />
            ))}
          </div>
        )}
      </section>

      {/* 6. Hotel 6000 Mustard-Gold Frame + Scalloped Postage Stamp Promotional Banner */}
      <section aria-labelledby="specials-heading" className="space-y-6">
        {businessConfig.promoBannerEnabled !== false && (
          <div className="relative overflow-hidden bg-[#E5BF48] p-4 sm:p-8 lg:px-12 shadow-[var(--shadow-hover)]">
            <div className="stamp-card relative bg-white px-6 py-8 text-[#111111] sm:px-12 sm:py-12">
              <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-7">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#E5BF48]">
                    <Flame className="h-3.5 w-3.5 text-[#213B32]" />
                    {businessConfig.promoBannerBadge || 'Limited First-Order Offer'}
                  </span>
                  <h2 className="font-mega text-3xl font-black uppercase leading-[0.95] tracking-tight text-[#2A0A10] sm:text-4xl lg:text-5xl">
                    {businessConfig.promoBannerTitlePrefix ?? 'Get'}{' '}
                    <span className="bg-gradient-to-r from-[#C81E2E] via-[#E63946] to-[#F97316] bg-clip-text text-transparent">
                      {businessConfig.promoBannerHighlight || '50% OFF'}
                    </span>
                    <br />
                    {businessConfig.promoBannerTitleSuffix ?? 'on Your First Order!'}
                  </h2>
                  <p className="max-w-lg font-editorial text-lg text-[#525252] sm:text-xl leading-snug">
                    {businessConfig.promoBannerDescription ||
                      'Freshly cooked office bowls, artisan cold-pressed drinks, and executive combos delivered warm to your tower desk within 30 minutes.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Button
                      asChild
                      size="lg"
                      className="rounded-full border-0 bg-[#111111] px-7 text-xs font-extrabold uppercase tracking-widest text-white shadow-[0_12px_24px_rgba(0,0,0,0.18)] hover:bg-[#213B32]"
                    >
                      <Link to="/menu">
                        {businessConfig.promoBannerCtaLabel || 'Claim 50% OFF Now'}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    {businessConfig.promoBannerCode ? (
                      <span className="rounded-full border border-[#111111]/20 bg-[#FCF5DB] px-4 py-2 font-mono text-xs font-bold text-[#111111]">
                        Use Code: {businessConfig.promoBannerCode}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="relative flex items-center justify-center lg:col-span-5">
                  <div className="relative flex items-center justify-center">
                    <FoodImage
                      src={businessConfig.promoBannerPrimaryImage || '/images/paneer-bowl.png'}
                      alt="Signature promotional bowl"
                      className="h-52 w-52 sm:h-64 sm:w-64 drop-shadow-[0_22px_30px_rgba(17,17,17,0.22)]"
                    />
                    <FoodImage
                      src={businessConfig.promoBannerSecondaryImage || '/images/orange-juice.png'}
                      alt="Fresh promotional beverage"
                      className="-ml-10 mt-8 h-36 w-36 sm:h-44 sm:w-44 drop-shadow-[0_18px_24px_rgba(0,0,0,0.3)]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col items-center gap-2 px-4 pt-2 text-center sm:px-8 lg:px-12">
          <div className="space-y-2">
            <div className="flex justify-center">
              <Badge variant="accent">
                <Flame className="h-3 w-3" />
                Limited Daily Deals
              </Badge>
            </div>
            <StaggerHeadline
              id="specials-heading"
              line1="Today's"
              line2="Special Offers"
              className="mt-2.5 text-[#2A0A10]"
              line2ClassName="bg-gradient-to-r from-[#C81E2E] via-[#E63946] to-[#F97316] bg-clip-text text-transparent"
            />
            <p className="mx-auto mt-2 max-w-xl font-editorial text-lg text-[var(--text-secondary)]">
              Apply active coupon codes in your cart for instant corporate discounts.
            </p>
          </div>
        </div>

        <div className="grid gap-3 px-4 sm:grid-cols-3 sm:px-8 lg:px-12">
          {coupons
            .filter((c) => c.isActive)
            .map((coupon) => {
            const isCopied = copiedCode === coupon.code
            return (
              <GlassCard
                key={coupon.code}
                variant="interactive"
                padding="sm"
                className="space-y-2 border border-[var(--border)] bg-[var(--bg-card)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg border border-[var(--primary)]/25 bg-[var(--bg-peach)] px-2.5 py-0.5 font-mono text-xs font-extrabold tracking-wide text-[var(--primary-hover)]">
                    {coupon.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(coupon.code)}
                    className="rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-[var(--primary)]/40 hover:text-[var(--primary)] cursor-pointer"
                  >
                    {isCopied ? 'Copied!' : 'Copy code'}
                  </button>
                </div>
                <p className="font-display text-sm font-bold text-[var(--text-heading)]">
                  {coupon.title}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">{coupon.description}</p>
              </GlassCard>
            )
          })}
        </div>

        <div className="grid gap-5 px-4 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:px-12">
          {todaysSpecials.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onInspect={setInspectedProduct}
            />
          ))}
        </div>
      </section>

      {/* 7. Customer Reviews (Warm Ivory Surface) */}
      <section
        aria-labelledby="reviews-heading"
        className="mx-4 rounded-[28px] border border-[var(--border)] bg-[var(--bg-cream)] px-5 py-8 sm:mx-8 sm:px-8 sm:py-10 lg:mx-12 space-y-6"
      >
        <div className="text-center">
          <div className="flex justify-center">
            <Badge variant="success">Verified Tower Reviews</Badge>
          </div>
          <StaggerHeadline
            id="reviews-heading"
            line1="What Office"
            line2="Teams Say"
            className="mt-2.5 text-[#2A0A10]"
            line2ClassName="bg-gradient-to-r from-[#C81E2E] via-[#E63946] to-[#F97316] bg-clip-text text-transparent"
          />
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {approvedReviews.map((rev) => (
            <GlassCard key={rev.id} className="flex h-full flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5 text-[var(--secondary)]" aria-label={`${rev.rating} out of 5 stars`}>
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-[var(--secondary)]" />
                    ))}
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{rev.dateLabel}</span>
                </div>
                <p className="min-h-[4.25rem] font-editorial text-lg text-[var(--text-secondary)] leading-snug">
                  &ldquo;{rev.comment}&rdquo;
                </p>
              </div>
              <div className="border-t border-[var(--border)] pt-3">
                <p className="font-display text-sm font-bold text-[var(--text-heading)]">{rev.customerName}</p>
                <p className="text-xs text-[var(--text-muted)]">{rev.companyAndTower}</p>
                <Badge variant="default" className="mt-2">
                  Ordered: {rev.orderedItem}
                </Badge>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* 8. Delivery Information & WhatsApp Support (Soft Peach Surface) */}
      <section
        aria-labelledby="delivery-info-heading"
        className="mx-4 rounded-[28px] border border-[var(--border)] bg-[var(--bg-peach)]/45 p-5 sm:mx-8 sm:p-8 lg:mx-12 grid gap-6 lg:grid-cols-12"
      >
        <GlassCard className="space-y-4 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-[var(--primary)]" />
            <h2 id="delivery-info-heading" className="font-display text-xl font-bold">
              Building Delivery Zones &amp; Estimates
            </h2>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Minimum order {formatCurrency(businessConfig.minimumOrderAmount)}. Times shown are
            estimated delivery durations based on kitchen prep and tower transit, not guaranteed
            arrival times. Self Pickup carries zero delivery charge.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            {buildings.map((b) => (
              <div
                key={b.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-main)] p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[var(--text-heading)]">
                    <Building2 className="h-4 w-4 text-[var(--primary)]" />
                    {b.name}
                  </span>
                  <Badge
                    variant={b.isDeliveryAvailable ? 'success' : 'warning'}
                    className="shrink-0 whitespace-nowrap"
                  >
                    {b.isDeliveryAvailable ? formatCurrency(b.deliveryFee) : 'Pickup Only'}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {b.towerName} • Floors 1–{b.floors[b.floors.length - 1]}
                </p>
                <p className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                  <Clock className="h-3 w-3 text-[var(--success)]" />
                  ~{b.estimatedTransitMinutes} min tower transit (est.)
                </p>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard
          className="flex flex-col justify-between space-y-5 border border-[var(--border)] bg-[var(--bg-card)] lg:col-span-5"
        >
          <div className="space-y-3">
            <Badge variant="success">
              <MessageCircle className="h-3 w-3" />
              WhatsApp Desk Concierge
            </Badge>
            <h2 className="font-display text-2xl font-bold">
              Need Bulk Catering or Instant Order Help?
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Message our central kitchen team directly on WhatsApp for corporate team lunches,
              allergy checks, or urgent floor delivery updates.
            </p>
            <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--bg-mint)]/60 p-3 text-xs text-[var(--text-primary)]">
              <p className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[var(--primary)]" />
                <span>Desk, Reception &amp; Kitchen Counter Pickup supported</span>
              </p>
              <p className="flex items-center gap-2">
                <PackageCheck className="h-4 w-4 text-[var(--success)]" />
                <span>One-click prefilled WhatsApp order receipt at checkout</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="primary" size="md" className="w-full sm:w-auto">
              <a
                href={buildWhatsAppSupportUrl(
                  businessConfig.whatsappBusinessNumber,
                  selectedBuilding.name,
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            </Button>
            <Button asChild variant="outline" size="md">
              <Link to="/menu">Start Ordering</Link>
            </Button>
          </div>
        </GlassCard>
      </section>

      <ProductDetailModal
        product={inspectedProduct}
        onClose={() => setInspectedProduct(null)}
      />
    </PageTransition>
  )
}
