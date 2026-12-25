import { useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, Edit3, Plus, Trash2 } from 'lucide-react'
import { useOrdering } from '@/context/ordering-context'
import type { FoodCategory } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { GlassModal } from '@/components/ui/modal'

export function AdminCategoriesTab() {
  const {
    categories,
    products,
    upsertCategory,
    deleteCategory,
    reorderCategory,
  } = useOrdering()

  const [editing, setEditing] = useState<FoodCategory | null>(null)
  const [error, setError] = useState<string | null>(null)

  const sortedCategories = [...categories].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  )

  const openCreate = () => {
    setError(null)
    setEditing({
      id: `cat-${Date.now()}`,
      slug: '',
      name: '',
      description: '',
      iconName: 'Utensils',
      accentGradient: 'from-violet-500/30 to-blue-500/20',
      displayOrder: sortedCategories.length + 1,
      isActive: true,
    })
  }

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    if (!editing || !editing.name.trim()) return
    const slug =
      editing.slug.trim() ||
      editing.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
    upsertCategory({
      ...editing,
      name: editing.name.trim(),
      slug,
    })
    setEditing(null)
  }

  const handleDelete = (catId: string) => {
    const res = deleteCategory(catId)
    if (!res.ok) {
      setError(res.error ?? 'Could not delete category.')
    } else {
      setError(null)
    }
  }

  return (
    <div className="space-y-5">
      <GlassCard className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold">Category Management</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Create, edit, reorder, enable/disable, or delete food categories shown to customers.
          </p>
        </div>

        <Button type="button" variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Category
        </Button>
      </GlassCard>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-400"
        >
          {error}
        </p>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {sortedCategories.map((cat, idx) => {
          const count = products.filter((p) => p.categorySlug === cat.slug).length
          return (
            <GlassCard key={cat.id} className="flex items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    #{cat.displayOrder}
                  </span>
                  <span className="font-display text-sm font-bold">{cat.name}</span>
                  <Badge variant={cat.isActive ? 'success' : 'default'}>
                    {cat.isActive ? 'Active' : 'Hidden'}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {cat.description} • {count} product(s)
                </p>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={idx === 0}
                  aria-label={`Move ${cat.name} up`}
                  onClick={() => reorderCategory(cat.id, 'up')}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={idx === sortedCategories.length - 1}
                  aria-label={`Move ${cat.name} down`}
                  onClick={() => reorderCategory(cat.id, 'down')}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Edit ${cat.name}`}
                  onClick={() => setEditing({ ...cat })}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Delete ${cat.name}`}
                  onClick={() => handleDelete(cat.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                </Button>
              </div>
            </GlassCard>
          )
        })}
      </div>

      <GlassModal
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
        title={
          editing && categories.some((c) => c.id === editing.id)
            ? `Edit ${editing.name}`
            : 'Create Category'
        }
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <GlassInput
              label="Category Name"
              required
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            />
            <GlassInput
              label="Description"
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                className="accent-orange-500"
              />
              <span>Visible on Customer Storefront</span>
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Category
              </Button>
            </div>
          </form>
        )}
      </GlassModal>
    </div>
  )
}
