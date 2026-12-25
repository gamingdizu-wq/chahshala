import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useOrdering } from '@/context/ordering-context'
import type { Product } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { EmptyState, PageTransition } from '@/components/ui/states'
import {
  MenuFilterBar,
  type MenuFilterState,
  type SortOption,
} from '@/components/ordering/MenuFilterBar'
import { ProductCard } from '@/components/ordering/ProductCard'
import { ProductDetailModal } from '@/components/ordering/ProductDetailModal'

const DEFAULT_FILTERS: MenuFilterState = {
  search: '',
  categorySlug: 'all',
  dietary: 'all',
  maxPrice: 500,
  availableOnly: false,
  popularOnly: false,
  sortBy: 'popular',
}

export function MenuPage() {
  const { products, categories } = useOrdering()
  const [searchParams, setSearchParams] = useSearchParams()
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null)
  const [localFilters, setLocalFilters] = useState<Omit<MenuFilterState, 'categorySlug' | 'search'>>({
    dietary: DEFAULT_FILTERS.dietary,
    maxPrice: DEFAULT_FILTERS.maxPrice,
    availableOnly: DEFAULT_FILTERS.availableOnly,
    popularOnly: DEFAULT_FILTERS.popularOnly,
    sortBy: DEFAULT_FILTERS.sortBy,
  })

  const categorySlug = searchParams.get('category') ?? 'all'
  const search = searchParams.get('search') ?? ''

  const filters = useMemo<MenuFilterState>(
    () => ({
      ...localFilters,
      categorySlug,
      search,
    }),
    [localFilters, categorySlug, search],
  )

  const handleFiltersChange = (next: MenuFilterState) => {
    setLocalFilters({
      dietary: next.dietary,
      maxPrice: next.maxPrice,
      availableOnly: next.availableOnly,
      popularOnly: next.popularOnly,
      sortBy: next.sortBy,
    })

    const nextParams = new URLSearchParams()
    if (next.categorySlug !== 'all') nextParams.set('category', next.categorySlug)
    if (next.search) nextParams.set('search', next.search)
    setSearchParams(nextParams, { replace: true })
  }

  const filteredProducts = useMemo(() => {
    const query = filters.search.trim().toLowerCase()
    const matches = products.filter((product) => {
      if (filters.categorySlug !== 'all' && product.categorySlug !== filters.categorySlug) {
        return false
      }
      if (filters.dietary !== 'all' && product.dietaryType !== filters.dietary) {
        return false
      }
      if (filters.availableOnly && (!product.isAvailable || product.stockQuantity <= 0)) {
        return false
      }
      if (filters.popularOnly && !product.isBestSeller && product.popularityScore < 90) {
        return false
      }
      const effectivePrice = product.discountedPrice ?? product.price
      if (effectivePrice > filters.maxPrice) {
        return false
      }
      if (query) {
        const hay = `${product.name} ${product.shortDescription} ${product.categoryName}`.toLowerCase()
        if (!hay.includes(query)) return false
      }
      return true
    })

    const sortFns: Record<SortOption, (a: Product, b: Product) => number> = {
      popular: (a, b) => b.popularityScore - a.popularityScore,
      rating: (a, b) => b.rating - a.rating,
      'price-asc': (a, b) =>
        (a.discountedPrice ?? a.price) - (b.discountedPrice ?? b.price),
      'price-desc': (a, b) =>
        (b.discountedPrice ?? b.price) - (a.discountedPrice ?? a.price),
    }

    return [...matches].sort(sortFns[filters.sortBy])
  }, [filters, products])

  const handleReset = () => {
    setLocalFilters({
      dietary: DEFAULT_FILTERS.dietary,
      maxPrice: DEFAULT_FILTERS.maxPrice,
      availableOnly: DEFAULT_FILTERS.availableOnly,
      popularOnly: DEFAULT_FILTERS.popularOnly,
      sortBy: DEFAULT_FILTERS.sortBy,
    })
    setSearchParams({}, { replace: true })
  }

  return (
    <PageTransition className="space-y-6">
      <div className="space-y-2">
        <Badge variant="brand">Corporate Menu Catalog</Badge>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
          Explore All Meals, Snacks &amp; Beverages
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Filter by category, dietary preference, budget, availability, or sort by rating and
          popularity.
        </p>
      </div>

      <MenuFilterBar
        categories={categories.filter((c) => c.isActive)}
        filters={filters}
        onChange={handleFiltersChange}
        onReset={handleReset}
        resultCount={filteredProducts.length}
      />

      {filteredProducts.length === 0 ? (
        <EmptyState
          title="No matching dishes found"
          description="Adjust your search query, increase max price, or clear active dietary filters."
          actionLabel="Reset all filters"
          onAction={handleReset}
        />
      ) : filters.categorySlug === 'all' && !filters.search.trim() ? (
        <div className="space-y-8">
          {categories
            .filter((c) => c.isActive)
            .map((cat) => {
              const catItems = filteredProducts.filter((p) => p.categorySlug === cat.slug)
              if (catItems.length === 0) return null
              return (
                <section
                  key={cat.id}
                  aria-labelledby={`cat-sec-${cat.slug}`}
                  className="space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                    <div>
                      <h2
                        id={`cat-sec-${cat.slug}`}
                        className="font-display text-xl font-bold text-[var(--text-heading)] sm:text-2xl"
                      >
                        {cat.name}
                      </h2>
                      <p className="text-xs text-[var(--text-muted)]">{cat.description}</p>
                    </div>
                    <Badge variant="brand">{catItems.length} item{catItems.length > 1 ? 's' : ''}</Badge>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {catItems.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        onInspect={setInspectedProduct}
                      />
                    ))}
                  </div>
                </section>
              )
            })}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onInspect={setInspectedProduct}
            />
          ))}
        </div>
      )}

      <ProductDetailModal
        product={inspectedProduct}
        onClose={() => setInspectedProduct(null)}
      />
    </PageTransition>
  )
}
