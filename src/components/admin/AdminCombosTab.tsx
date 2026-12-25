import { useState, type FormEvent } from 'react'
import { Layers, Pencil, Plus, Tag, Trash2 } from 'lucide-react'
import { useOrdering } from '@/context/ordering-context'
import { calculateCustomComboPrice } from '@/lib/recommendations'
import { formatCurrency } from '@/lib/utils'
import type { ComboType, Coupon, Product, SmartCombo } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'

export function AdminCombosTab() {
  const {
    combos,
    products,
    coupons,
    upsertCombo,
    deleteCombo,
    upsertCoupon,
    toggleCouponActive,
    deleteCoupon,
  } = useOrdering()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [comboType, setComboType] = useState<ComboType>('lunch')
  const [discountPercent, setDiscountPercent] = useState('15')
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([
    'prod-101',
    'prod-105',
  ])

  // Today's Special Offers Coupon Editor state
  const [editingCouponCode, setEditingCouponCode] = useState<string | null>(null)
  const [couponCodeInput, setCouponCodeInput] = useState('')
  const [couponTitle, setCouponTitle] = useState('')
  const [couponDesc, setCouponDesc] = useState('')
  const [couponType, setCouponType] = useState<'percentage' | 'flat'>('percentage')
  const [couponValue, setCouponValue] = useState('15')
  const [couponMinOrder, setCouponMinOrder] = useState('199')
  const [couponMaxDiscount, setCouponMaxDiscount] = useState('120')
  const [couponNotice, setCouponNotice] = useState<string | null>(null)

  const handleSaveCoupon = (e: FormEvent) => {
    e.preventDefault()
    const cleanCode = couponCodeInput.trim().toUpperCase()
    if (!cleanCode || !couponTitle.trim()) return

    const nextCoupon: Coupon = {
      code: cleanCode,
      title: couponTitle.trim(),
      description:
        couponDesc.trim() ||
        (couponType === 'percentage'
          ? `${Number(couponValue) || 10}% off on orders above ₹${Number(couponMinOrder) || 0}`
          : `Flat ₹${Number(couponValue) || 50} off on orders above ₹${Number(couponMinOrder) || 0}`),
      discountType: couponType,
      discountValue: Math.max(1, Number(couponValue) || 10),
      minOrderAmount: Math.max(0, Number(couponMinOrder) || 0),
      maxDiscount:
        couponType === 'percentage' && Number(couponMaxDiscount) > 0
          ? Number(couponMaxDiscount)
          : undefined,
      isActive: true,
    }

    upsertCoupon(nextCoupon, editingCouponCode ?? undefined)
    setCouponNotice(
      editingCouponCode
        ? `Coupon ${cleanCode} updated across Storefront & Cart.`
        : `Coupon ${cleanCode} added to Today's Special Offers.`,
    )
    setEditingCouponCode(null)
    setCouponCodeInput('')
    setCouponTitle('')
    setCouponDesc('')
  }

  const startEditCoupon = (c: Coupon) => {
    setEditingCouponCode(c.code)
    setCouponCodeInput(c.code)
    setCouponTitle(c.title)
    setCouponDesc(c.description)
    setCouponType(c.discountType)
    setCouponValue(String(c.discountValue))
    setCouponMinOrder(String(c.minOrderAmount))
    setCouponMaxDiscount(c.maxDiscount ? String(c.maxDiscount) : '')
    setCouponNotice(null)
  }

  const cancelEditCoupon = () => {
    setEditingCouponCode(null)
    setCouponCodeInput('')
    setCouponTitle('')
    setCouponDesc('')
  }

  const toggleProduct = (productId: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId],
    )
  }

  const handleCreateCombo = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || selectedProductIds.length < 2) return
    const nextCombo: SmartCombo = {
      id: `combo-${Date.now()}`,
      name: name.trim(),
      description:
        description.trim() || 'Curated office bundle with automatic combo discount.',
      comboType,
      discountPercent: Math.min(60, Math.max(5, Number(discountPercent) || 15)),
      items: selectedProductIds.map((id) => ({ productId: id, quantity: 1 })),
      addonProductIds: ['prod-111'],
      isActive: true,
      isFeatured: true,
    }
    upsertCombo(nextCombo)
    setName('')
    setDescription('')
  }

  return (
    <div className="space-y-6">
      <GlassCard className="space-y-4">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <Layers className="h-5 w-5 text-orange-400" />
            Smart Combos &amp; Value Bundles
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Create meal bundles that automatically appear in the Smart Combo Builder (`/combos`).
          </p>
        </div>

        <form onSubmit={handleCreateCombo} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <GlassInput
              label="Combo Name"
              required
              placeholder="e.g. Sprint Review Pizza & Chai Pack"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="combo-type-select"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Combo Type
              </label>
              <select
                id="combo-type-select"
                value={comboType}
                onChange={(e) => setComboType(e.target.value as ComboType)}
                className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="lunch" className="bg-slate-900 text-white">
                  Lunch Combo
                </option>
                <option value="breakfast" className="bg-slate-900 text-white">
                  Breakfast Combo
                </option>
                <option value="tea_snacks" className="bg-slate-900 text-white">
                  Tea &amp; Snacks
                </option>
                <option value="burger_fries" className="bg-slate-900 text-white">
                  Burger &amp; Fries
                </option>
                <option value="corporate" className="bg-slate-900 text-white">
                  Corporate Pack
                </option>
              </select>
            </div>

            <GlassInput
              label="Discount (%)"
              type="number"
              min={5}
              max={60}
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
            />
          </div>

          <GlassInput
            label="Description"
            placeholder="Short combo summary..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Select 2+ Products ({selectedProductIds.length} selected)
            </span>
            <div className="flex flex-wrap gap-2">
              {products.map((prod) => {
                const selected = selectedProductIds.includes(prod.id)
                return (
                  <button
                    key={prod.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleProduct(prod.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                      selected
                        ? 'border-[#D14836] bg-[#D14836]/15 text-[var(--text-primary)]'
                        : 'border-[var(--border-glass)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <img
                      src={prod.imageUrl || '/images/paneer-bowl.jpg'}
                      alt=""
                      className="h-4 w-4 rounded-full object-cover"
                    />
                    {prod.name}
                  </button>
                )
              })}
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={selectedProductIds.length < 2}
          >
            <Plus className="h-4 w-4" />
            Create Combo
          </Button>
        </form>
      </GlassCard>

      <div className="grid gap-4 md:grid-cols-2">
        {combos.map((combo) => {
          const entries = combo.items
            .map((ref) => {
              const p = products.find((prod) => prod.id === ref.productId)
              return p ? { product: p, quantity: ref.quantity } : null
            })
            .filter((x): x is { product: Product; quantity: number } => Boolean(x))
          const pricing = calculateCustomComboPrice(
            entries,
            combo.discountPercent,
            combo.overridePrice,
          )

          return (
            <GlassCard key={combo.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant={combo.isActive ? 'success' : 'default'}>
                      {combo.isActive ? 'Active' : 'Paused'}
                    </Badge>
                    <Badge variant="accent">{pricing.discountPercent}% OFF</Badge>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold">{combo.name}</h3>
                  <p className="text-xs text-[var(--text-muted)]">{combo.description}</p>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="glass"
                    onClick={() => upsertCombo({ ...combo, isActive: !combo.isActive })}
                  >
                    {combo.isActive ? 'Pause' : 'Enable'}
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete ${combo.name}`}
                    onClick={() => deleteCombo(combo.id)}
                  >
                    <Trash2 className="h-4 w-4 text-rose-400" />
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-glass)] pt-2 text-xs">
                <span className="text-[var(--text-muted)]">
                  {entries.map((e) => e.product.name).join(' + ')}
                </span>
                <span className="font-mono font-bold text-orange-400">
                  {formatCurrency(pricing.comboPrice)}
                </span>
              </div>
            </GlassCard>
          )
        })}
      </div>

      {/* Today's Special Offers & Coupon Codes Manager */}
      <GlassCard className="space-y-4">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <Tag className="h-5 w-5 text-[#D14836]" />
            Today&apos;s Special Offers — Coupon Codes
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Create, edit, pause, or delete coupon codes shown on Storefront &amp; validated in Cart.
          </p>
        </div>

        {couponNotice && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
            {couponNotice}
          </div>
        )}

        <form onSubmit={handleSaveCoupon} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <GlassInput
              label="Coupon Code"
              required
              placeholder="e.g. OFFICE20"
              value={couponCodeInput}
              onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
            />
            <GlassInput
              label="Offer Title"
              required
              placeholder="e.g. 20% Corporate Perk"
              value={couponTitle}
              onChange={(e) => setCouponTitle(e.target.value)}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="coupon-type-select"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Discount Type
              </label>
              <select
                id="coupon-type-select"
                value={couponType}
                onChange={(e) => setCouponType(e.target.value as 'percentage' | 'flat')}
                className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="flat">Flat Amount (₹)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <GlassInput
              label={couponType === 'percentage' ? 'Discount (%)' : 'Discount (₹)'}
              type="number"
              min={1}
              value={couponValue}
              onChange={(e) => setCouponValue(e.target.value)}
            />
            <GlassInput
              label="Min Order (₹)"
              type="number"
              min={0}
              value={couponMinOrder}
              onChange={(e) => setCouponMinOrder(e.target.value)}
            />
            <GlassInput
              label="Max Discount (₹)"
              type="number"
              min={0}
              placeholder="Optional"
              value={couponMaxDiscount}
              onChange={(e) => setCouponMaxDiscount(e.target.value)}
            />
            <GlassInput
              label="Coupon Description"
              placeholder="e.g. 20% off orders above ₹249"
              value={couponDesc}
              onChange={(e) => setCouponDesc(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" variant="primary" size="sm">
              <Plus className="h-4 w-4" />
              {editingCouponCode ? 'Save Coupon Changes' : 'Add Coupon Offer'}
            </Button>
            {editingCouponCode && (
              <Button type="button" variant="glass" size="sm" onClick={cancelEditCoupon}>
                Cancel Edit
              </Button>
            )}
          </div>
        </form>

        <div className="grid gap-3 md:grid-cols-3">
          {coupons.map((coupon) => (
            <div
              key={coupon.code}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4 text-xs"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg border border-[#D14836]/25 bg-[#fff3e4] px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#b93815]">
                    {coupon.code}
                  </span>
                  <Badge variant={coupon.isActive ? 'success' : 'default'}>
                    {coupon.isActive ? 'Active' : 'Paused'}
                  </Badge>
                </div>
                <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {coupon.title}
                </p>
                <p className="text-[var(--text-muted)]">{coupon.description}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-glass)] pt-2">
                <Button
                  type="button"
                  size="sm"
                  variant="glass"
                  aria-label={`Edit coupon ${coupon.code}`}
                  onClick={() => startEditCoupon(coupon)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="glass"
                  onClick={() => toggleCouponActive(coupon.code)}
                >
                  {coupon.isActive ? 'Pause' : 'Enable'}
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Delete coupon ${coupon.code}`}
                  onClick={() => {
                    deleteCoupon(coupon.code)
                    if (editingCouponCode === coupon.code) cancelEditCoupon()
                  }}
                >
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  )
}
