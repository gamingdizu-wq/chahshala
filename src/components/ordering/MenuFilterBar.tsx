import { Search, SlidersHorizontal, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FoodCategory } from '@/types/ordering'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'

export type SortOption = 'popular' | 'rating' | 'price-asc' | 'price-desc'
export type DietaryFilter = 'all' | 'veg' | 'non-veg'

export interface MenuFilterState {
  search: string
  categorySlug: string
  dietary: DietaryFilter
  maxPrice: number
  availableOnly: boolean
  popularOnly: boolean
  sortBy: SortOption
}

export interface MenuFilterBarProps {
  categories: FoodCategory[]
  filters: MenuFilterState
  onChange: (next: MenuFilterState) => void
  onReset: () => void
  resultCount: number
}

export function MenuFilterBar({
  categories,
  filters,
  onChange,
  onReset,
  resultCount,
}: MenuFilterBarProps) {
  const update = <K extends keyof MenuFilterState>(key: K, value: MenuFilterState[K]) => {
    onChange({ ...filters, [key]: value })
  }

  return (
    <GlassCard className="space-y-4">
      <div className="grid gap-3 md:grid-cols-12 md:items-end">
        <div className="md:col-span-5">
          <GlassInput
            label="Search Menu"
            placeholder="Search dishes, categories, ingredients..."
            value={filters.search}
            onChange={(e) => update('search', e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            rightElement={
              filters.search ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => update('search', '')}
                  className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : undefined
            }
          />
        </div>

        <div className="space-y-1.5 md:col-span-4">
          <label
            htmlFor="category-select"
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
          >
            Category
          </label>
          <select
            id="category-select"
            value={filters.categorySlug}
            onChange={(e) => update('categorySlug', e.target.value)}
            className="h-11 w-full rounded-xl glass-surface px-3.5 text-sm text-[var(--text-primary)] focus:border-violet-400/60 focus:outline-none"
          >
            <option value="all" className="bg-slate-900 text-white">
              All Categories ({categories.length})
            </option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug} className="bg-slate-900 text-white">
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5 md:col-span-3">
          <label
            htmlFor="sort-select"
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
          >
            Sort By
          </label>
          <select
            id="sort-select"
            value={filters.sortBy}
            onChange={(e) => update('sortBy', e.target.value as SortOption)}
            className="h-11 w-full rounded-xl glass-surface px-3.5 text-sm text-[var(--text-primary)] focus:border-violet-400/60 focus:outline-none"
          >
            <option value="popular" className="bg-slate-900 text-white">
              Most Popular
            </option>
            <option value="rating" className="bg-slate-900 text-white">
              Highest Rated
            </option>
            <option value="price-asc" className="bg-slate-900 text-white">
              Price: Low to High
            </option>
            <option value="price-desc" className="bg-slate-900 text-white">
              Price: High to Low
            </option>
          </select>
        </div>
      </div>

      {/* Filter Pills + Price Slider */}
      <div className="flex flex-col gap-3 border-t border-[var(--border-glass)] pt-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] mr-1">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters:
          </span>

          {(['all', 'veg', 'non-veg'] as const).map((diet) => (
            <button
              key={diet}
              type="button"
              aria-pressed={filters.dietary === diet}
              aria-label={diet === 'all' ? 'All Diets' : diet === 'veg' ? 'Pure Veg' : 'Non-Veg'}
              title={diet === 'all' ? 'All Diets' : diet === 'veg' ? 'Pure Veg' : 'Non-Veg'}
              onClick={() => update('dietary', diet)}
              className={cn(
                'inline-flex items-center justify-center rounded-full border text-xs font-semibold transition cursor-pointer',
                diet === 'all' ? 'px-3 py-1' : 'h-8 w-8 p-0',
                filters.dietary === diet
                  ? 'border-[var(--primary)] bg-[var(--bg-coral)] text-[var(--primary-deep)]'
                  : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--primary)]/40',
              )}
            >
              {diet === 'all' ? (
                'All Diets'
              ) : (
                <img
                  src={
                    diet === 'veg'
                      ? '/images/icons/veg-leaf.png'
                      : '/images/icons/nonveg-drumstick.png'
                  }
                  alt=""
                  aria-hidden="true"
                  className="h-4 w-4 object-contain"
                />
              )}
            </button>
          ))}

          <button
            type="button"
            aria-pressed={filters.availableOnly}
            onClick={() => update('availableOnly', !filters.availableOnly)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer',
              filters.availableOnly
                ? 'border-emerald-400 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
            )}
          >
            Available Only
          </button>

          <button
            type="button"
            aria-pressed={filters.popularOnly}
            onClick={() => update('popularOnly', !filters.popularOnly)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer',
              filters.popularOnly
                ? 'border-orange-400 bg-orange-500/15 text-orange-600 dark:text-orange-300'
                : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
            )}
          >
            Popular Only
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span>Max Price:</span>
            <input
              type="range"
              min={100}
              max={500}
              step={25}
              value={filters.maxPrice}
              onChange={(e) => update('maxPrice', Number(e.target.value))}
              aria-label="Maximum price filter"
              className="accent-orange-500 cursor-pointer"
            />
            <span className="font-mono font-bold text-[var(--text-primary)]">
              ₹{filters.maxPrice}
            </span>
          </label>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              {resultCount} {resultCount === 1 ? 'dish' : 'dishes'}
            </span>
            <Button type="button" size="sm" variant="ghost" onClick={onReset}>
              Reset
            </Button>
          </div>
        </div>
      </div>
    </GlassCard>
  )
}
