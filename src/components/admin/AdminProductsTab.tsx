import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { Edit3, Plus, Search, Trash2, Upload } from 'lucide-react'
import { useOrdering } from '@/context/ordering-context'
import { formatCurrency } from '@/lib/utils'
import type { DietaryType, Product } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { GlassModal } from '@/components/ui/modal'

function buildEmptyProduct(categorySlug: string, categoryName: string): Product {
  return {
    id: `prod-${Date.now()}`,
    name: '',
    slug: '',
    shortDescription: '',
    fullDescription: '',
    categorySlug,
    categoryName,
    price: 199,
    discountedPrice: null,
    prepTimeMinutes: 12,
    isAvailable: true,
    stockQuantity: 25,
    rating: 4.8,
    reviewCount: 0,
    popularityScore: 80,
    dietaryType: 'veg',
    allergens: [],
    imageGradient: 'from-violet-500/30 via-blue-500/20 to-orange-500/25',
    imageEmoji: '🍽️',
    imageUrl: '',
    isFeatured: false,
    isBestSeller: false,
    isRecommended: true,
    isTodaysSpecial: false,
    isTrending: false,
    isCombo: false,
    isCorporateOffer: false,
    customizations: [],
  }
}

export function AdminProductsTab() {
  const {
    products,
    categories,
    upsertProduct,
    deleteProduct,
    toggleProductAvailability,
  } = useOrdering()

  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [allergenInput, setAllergenInput] = useState('')

  const availableImages = useMemo(
    () =>
      Array.from(
        new Set(
          products
            .map((p) => p.imageUrl)
            .filter((u): u is string => Boolean(u && u.startsWith('/images/'))),
        ),
      ).sort(),
    [products],
  )

  const handleImageFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !editing) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditing((prev) => (prev ? { ...prev, imageUrl: reader.result as string } : prev))
      }
    }
    reader.readAsDataURL(file)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return products
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q),
    )
  }, [products, search])

  const openCreate = () => {
    const firstCat = categories[0]
    const draft = buildEmptyProduct(
      firstCat?.slug ?? 'snacks',
      firstCat?.name ?? 'Snacks',
    )
    setAllergenInput('')
    setEditing(draft)
  }

  const openEdit = (prod: Product) => {
    setAllergenInput(prod.allergens.join(', '))
    setEditing({ ...prod })
  }

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    if (!editing || !editing.name.trim()) return
    const cat = categories.find((c) => c.slug === editing.categorySlug)
    const slug =
      editing.slug.trim() ||
      editing.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
    const allergens = allergenInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    upsertProduct({
      ...editing,
      name: editing.name.trim(),
      slug,
      categoryName: cat?.name ?? editing.categoryName,
      fullDescription: editing.fullDescription.trim() || editing.shortDescription.trim(),
      allergens,
      imageUrl: editing.imageUrl?.trim() || undefined,
    })
    setEditing(null)
  }

  return (
    <div className="space-y-5">
      <GlassCard className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold">Product Catalog Management</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Changes sync immediately to the customer storefront and searchable menu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-60">
            <GlassInput
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <Button type="button" variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </div>
      </GlassCard>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((prod) => (
          <GlassCard key={prod.id} className="flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src={prod.imageUrl || '/images/paneer-bowl.jpg'}
                    alt={prod.name}
                    className="h-11 w-11 shrink-0 rounded-xl object-cover"
                  />
                  <div>
                    <p className="font-display text-sm font-bold leading-snug">{prod.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {prod.categoryName} • {prod.prepTimeMinutes}m prep
                    </p>
                  </div>
                </div>
                <Badge variant={prod.dietaryType === 'veg' ? 'veg' : 'nonveg'}>
                  {prod.dietaryType === 'veg' ? 'Veg' : 'Non-Veg'}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={prod.isAvailable ? 'success' : 'danger'}>
                  {prod.isAvailable ? 'Available' : 'Unavailable'}
                </Badge>
                <Badge variant={prod.stockQuantity <= 15 ? 'warning' : 'default'}>
                  Stock: {prod.stockQuantity}
                </Badge>
                {prod.isFeatured && <Badge variant="brand">Featured</Badge>}
                {prod.isBestSeller && <Badge variant="accent">Best Seller</Badge>}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-glass)] pt-3">
              <div className="font-mono text-sm font-bold">
                {formatCurrency(prod.discountedPrice ?? prod.price)}
                {prod.discountedPrice !== null && (
                  <span className="ml-1.5 text-xs font-normal line-through text-[var(--text-muted)]">
                    {formatCurrency(prod.price)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="glass"
                  onClick={() => toggleProductAvailability(prod.id)}
                >
                  {prod.isAvailable ? 'Disable' : 'Enable'}
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Edit ${prod.name}`}
                  onClick={() => openEdit(prod)}
                >
                  <Edit3 className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Delete ${prod.name}`}
                  onClick={() => deleteProduct(prod.id)}
                >
                  <Trash2 className="h-4 w-4 text-rose-400" />
                </Button>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Add / Edit Product Modal */}
      <GlassModal
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
        title={
          editing && products.some((p) => p.id === editing.id)
            ? `Edit ${editing.name}`
            : 'Add New Product'
        }
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <GlassInput
                label="Product Name"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="prod-cat-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Category
                </label>
                <select
                  id="prod-cat-select"
                  value={editing.categorySlug}
                  onChange={(e) => setEditing({ ...editing, categorySlug: e.target.value })}
                  className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug} className="bg-slate-900 text-white">
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <GlassInput
                label="Regular Price (INR)"
                type="number"
                min={1}
                required
                value={editing.price}
                onChange={(e) =>
                  setEditing({ ...editing, price: Number(e.target.value) || 0 })
                }
              />

              <GlassInput
                label="Discounted Price (Optional)"
                type="number"
                min={0}
                value={editing.discountedPrice ?? ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    discountedPrice: e.target.value ? Number(e.target.value) : null,
                  })
                }
              />

              <GlassInput
                label="Prep Time (Minutes)"
                type="number"
                min={1}
                required
                value={editing.prepTimeMinutes}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    prepTimeMinutes: Number(e.target.value) || 10,
                  })
                }
              />

              <GlassInput
                label="Stock Quantity"
                type="number"
                min={0}
                required
                value={editing.stockQuantity}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    stockQuantity: Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="prod-diet-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Dietary Type
                </label>
                <select
                  id="prod-diet-select"
                  value={editing.dietaryType}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      dietaryType: e.target.value as DietaryType,
                    })
                  }
                  className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                >
                  <option value="veg" className="bg-slate-900 text-white">
                    Vegetarian
                  </option>
                  <option value="non-veg" className="bg-slate-900 text-white">
                    Non-Vegetarian
                  </option>
                </select>
              </div>

              <GlassInput
                label="Image URL"
                placeholder="/images/paneer-bowl.png"
                value={editing.imageUrl ?? ''}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
              />
            </div>

            {/* Product Image Preview, /images/ Picker & Local Upload */}
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 sm:flex-row sm:items-center">
              <img
                src={editing.imageUrl || '/images/paneer-bowl.png'}
                alt={editing.name || 'Product preview'}
                className="h-16 w-16 shrink-0 rounded-xl bg-[var(--bg-peach)]/50 object-contain p-1"
              />
              <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1 space-y-1">
                  <label
                    htmlFor="prod-image-picker"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Select from public/images
                  </label>
                  <select
                    id="prod-image-picker"
                    value={availableImages.includes(editing.imageUrl ?? '') ? editing.imageUrl : ''}
                    onChange={(e) => {
                      if (e.target.value) {
                        setEditing({ ...editing, imageUrl: e.target.value })
                      }
                    }}
                    className="h-9 w-full rounded-xl glass-surface px-2.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value="">— Choose image file —</option>
                    {availableImages.map((imgPath) => (
                      <option key={imgPath} value={imgPath}>
                        {imgPath.replace('/images/', '')}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-glass)] bg-[var(--bg-card)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--primary)] transition">
                  <Upload className="h-3.5 w-3.5 text-[var(--primary)]" />
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <GlassInput
              label="Short Description"
              required
              value={editing.shortDescription}
              onChange={(e) =>
                setEditing({ ...editing, shortDescription: e.target.value })
              }
            />

            <GlassInput
              label="Allergens (comma-separated, verified only)"
              placeholder="Dairy, Gluten, Tree Nuts"
              value={allergenInput}
              onChange={(e) => setAllergenInput(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 text-xs">
              {(
                [
                  { key: 'isAvailable', label: 'Available' },
                  { key: 'isFeatured', label: 'Featured' },
                  { key: 'isBestSeller', label: 'Best Seller' },
                  { key: 'isTodaysSpecial', label: "Today's Special" },
                  { key: 'isCombo', label: 'Combo' },
                  { key: 'isCorporateOffer', label: 'Corporate Offer' },
                ] as const
              ).map((flag) => (
                <label
                  key={flag.key}
                  className="flex items-center gap-2 rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3 py-2 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(editing[flag.key])}
                    onChange={(e) =>
                      setEditing({ ...editing, [flag.key]: e.target.checked })
                    }
                    className="accent-orange-500"
                  />
                  <span>{flag.label}</span>
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Product
              </Button>
            </div>
          </form>
        )}
      </GlassModal>
    </div>
  )
}
