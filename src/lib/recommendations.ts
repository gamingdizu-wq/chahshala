import { roundCurrency } from '@/lib/pricing'
import type { CartItem, OrderRecord, Product } from '@/types/ordering'

export type MealPeriod = 'breakfast' | 'lunch' | 'evening' | 'dinner'

export interface RecommendedProduct {
  product: Product
  score: number
  primaryReason: string
  reasons: string[]
}

export interface ComboPriceBreakdown {
  individualTotal: number
  discountPercent: number
  discountAmount: number
  comboPrice: number
  savings: number
}

const MEAL_PERIOD_CATEGORIES: Record<MealPeriod, string[]> = {
  breakfast: ['breakfast', 'coffee', 'tea', 'bakery', 'cold-drinks'],
  lunch: ['lunch', 'corporate-meals', 'indian-food', 'healthy-food', 'meal-combos'],
  evening: ['snacks', 'tea', 'coffee', 'sandwiches', 'burgers', 'fast-food'],
  dinner: ['dinner', 'indian-food', 'pizza', 'healthy-food', 'desserts'],
}

const COMPLEMENTARY_PAIRS: Record<string, string[]> = {
  'indian-food': ['tea', 'cold-drinks', 'desserts'],
  'corporate-meals': ['coffee', 'tea', 'desserts', 'cold-drinks'],
  burgers: ['cold-drinks', 'snacks', 'desserts'],
  sandwiches: ['coffee', 'tea', 'desserts'],
  pizza: ['cold-drinks', 'desserts'],
  breakfast: ['coffee', 'tea'],
  'healthy-food': ['coffee', 'tea', 'cold-drinks'],
  lunch: ['desserts', 'tea', 'cold-drinks'],
}

export function getMealPeriodForHour(hour: number): MealPeriod {
  if (hour >= 6 && hour < 11) return 'breakfast'
  if (hour >= 11 && hour < 16) return 'lunch'
  if (hour >= 16 && hour < 20) return 'evening'
  return 'dinner'
}

export function computeSmartRecommendations(params: {
  products: Product[]
  orders: OrderRecord[]
  favouriteIds: string[]
  buildingName: string
  cartItems: CartItem[]
  mealPeriod: MealPeriod
  limit?: number
}): RecommendedProduct[] {
  const {
    products,
    orders,
    favouriteIds,
    buildingName,
    cartItems,
    mealPeriod,
    limit = 4,
  } = params

  const available = products.filter((p) => p.isAvailable && p.stockQuantity > 0)
  const cartProductIds = new Set(cartItems.map((c) => c.productId))

  // Frequency from customer/all orders & building popularity
  const orderFrequency = new Map<string, number>()
  const buildingFrequency = new Map<string, number>()

  for (const ord of orders) {
    if (ord.status === 'Cancelled' || ord.status === 'Rejected') continue
    const isTargetBuilding = ord.address.buildingName === buildingName
    for (const item of ord.items) {
      orderFrequency.set(
        item.productId,
        (orderFrequency.get(item.productId) ?? 0) + item.quantity,
      )
      if (isTargetBuilding) {
        buildingFrequency.set(
          item.productId,
          (buildingFrequency.get(item.productId) ?? 0) + item.quantity,
        )
      }
    }
  }

  // Complementary categories based on items currently in cart
  const desiredComplementSlugs = new Set<string>()
  for (const ci of cartItems) {
    const prod = products.find((p) => p.id === ci.productId)
    if (!prod) continue
    for (const pairSlug of COMPLEMENTARY_PAIRS[prod.categorySlug] ?? []) {
      desiredComplementSlugs.add(pairSlug)
    }
  }

  const timeCategories = MEAL_PERIOD_CATEGORIES[mealPeriod]

  const scored: RecommendedProduct[] = available
    .filter((p) => !cartProductIds.has(p.id))
    .map((product) => {
      let score = product.popularityScore * 0.25 + product.rating * 6
      const reasons: string[] = []

      if (timeCategories.includes(product.categorySlug)) {
        score += 24
        reasons.push(`Ideal for ${mealPeriod}`)
      }

      if (favouriteIds.includes(product.id)) {
        score += 22
        reasons.push('In your favourites')
      }

      const bldCount = buildingFrequency.get(product.id) ?? 0
      if (bldCount > 0) {
        score += Math.min(24, bldCount * 6)
        reasons.push(`Popular in ${buildingName}`)
      }

      const histCount = orderFrequency.get(product.id) ?? 0
      if (histCount > 0) {
        score += Math.min(18, histCount * 4)
        reasons.push('Ordered frequently')
      }

      if (desiredComplementSlugs.has(product.categorySlug)) {
        score += 26
        reasons.push('Pairs with your cart')
      }

      if (reasons.length === 0) {
        reasons.push(product.isBestSeller ? 'Tower Best Seller' : 'Top Rated Pick')
      }

      return {
        product,
        score: Math.round(score * 10) / 10,
        primaryReason: reasons[0],
        reasons,
      }
    })

  return scored.sort((a, b) => b.score - a.score).slice(0, limit)
}

export function computeComplementarySuggestions(params: {
  products: Product[]
  cartItems: CartItem[]
  limit?: number
}): Product[] {
  const { products, cartItems, limit = 3 } = params
  if (cartItems.length === 0) return []

  const inCartIds = new Set(cartItems.map((c) => c.productId))
  const pairSlugs = new Set<string>()
  for (const item of cartItems) {
    const prod = products.find((p) => p.id === item.productId)
    if (!prod) continue
    for (const slug of COMPLEMENTARY_PAIRS[prod.categorySlug] ?? []) {
      pairSlugs.add(slug)
    }
  }

  return products
    .filter(
      (p) =>
        p.isAvailable &&
        p.stockQuantity > 0 &&
        !inCartIds.has(p.id) &&
        (pairSlugs.size === 0 || pairSlugs.has(p.categorySlug)),
    )
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, limit)
}

export function computeAffordableAlternatives(params: {
  products: Product[]
  targetProduct: Product
  limit?: number
}): Product[] {
  const { products, targetProduct, limit = 2 } = params
  const targetPrice = targetProduct.discountedPrice ?? targetProduct.price
  return products
    .filter((p) => {
      if (p.id === targetProduct.id || !p.isAvailable || p.stockQuantity <= 0) {
        return false
      }
      if (p.dietaryType !== targetProduct.dietaryType) return false
      const price = p.discountedPrice ?? p.price
      return price < targetPrice
    })
    .sort(
      (a, b) =>
        (a.discountedPrice ?? a.price) - (b.discountedPrice ?? b.price),
    )
    .slice(0, limit)
}

export function calculateCustomComboPrice(
  items: { product: Product; quantity: number }[],
  explicitDiscountPercent?: number,
  overridePrice?: number | null,
): ComboPriceBreakdown {
  const totalQty = items.reduce((s, i) => s + i.quantity, 0)
  const individualTotal = roundCurrency(
    items.reduce(
      (s, i) => s + (i.product.discountedPrice ?? i.product.price) * i.quantity,
      0,
    ),
  )

  const autoDiscount = totalQty >= 3 ? 18 : totalQty >= 2 ? 12 : 0
  const discountPercent = explicitDiscountPercent ?? autoDiscount

  if (overridePrice !== undefined && overridePrice !== null && overridePrice >= 0) {
    const comboPrice = roundCurrency(Math.min(individualTotal, overridePrice))
    const savings = roundCurrency(Math.max(0, individualTotal - comboPrice))
    const derivedPct =
      individualTotal > 0 ? Math.round((savings / individualTotal) * 100) : 0
    return {
      individualTotal,
      discountPercent: derivedPct,
      discountAmount: savings,
      comboPrice,
      savings,
    }
  }

  const discountAmount = roundCurrency((individualTotal * discountPercent) / 100)
  const comboPrice = roundCurrency(Math.max(0, individualTotal - discountAmount))
  return {
    individualTotal,
    discountPercent,
    discountAmount,
    comboPrice,
    savings: discountAmount,
  }
}
