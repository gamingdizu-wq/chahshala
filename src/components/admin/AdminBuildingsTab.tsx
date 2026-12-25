import { useMemo, useState, type FormEvent } from 'react'
import {
  Building2,
  Crown,
  Edit3,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { useOrdering } from '@/context/ordering-context'
import { formatCurrency } from '@/lib/utils'
import type { Building } from '@/types/ordering'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { GlassModal } from '@/components/ui/modal'

function emptyBuilding(): Building {
  return {
    id: `bld-${Date.now()}`,
    name: '',
    towerName: '',
    businessPark: '',
    floors: [1, 2, 3, 4, 5, 6, 7, 8],
    deliveryFee: 20,
    isDeliveryAvailable: true,
    estimatedTransitMinutes: 8,
    kitchenName: 'Central Kitchen',
    kitchenCapacityPerSlot: 40,
    openHours: '08:00 AM – 10:00 PM',
    priceAdjustmentPercent: 0,
    activePromotion: '',
    assignedDeliveryTeam: 'Express Wing Runners',
  }
}

export function AdminBuildingsTab() {
  const { isSupabaseLive, roles, canManageBuilding, signInDemoCustomer } = useAuth()
  const {
    buildings,
    orders,
    upsertBuilding,
    toggleBuildingDelivery,
    deleteBuilding,
  } = useOrdering()

  const [editing, setEditing] = useState<Building | null>(null)
  const [floorCountInput, setFloorCountInput] = useState('10')
  const [notice, setNotice] = useState<string | null>(null)

  const visibleBuildings = useMemo(
    () => buildings.filter((b) => canManageBuilding(b.id)),
    [buildings, canManageBuilding],
  )

  const buildingStats = useMemo(() => {
    return visibleBuildings.map((b) => {
      const matchingOrders = orders.filter(
        (o) =>
          o.address.buildingName === b.name &&
          o.status !== 'Cancelled' &&
          o.status !== 'Rejected',
      )
      const revenue =
        Math.round(matchingOrders.reduce((s, o) => s + o.totalAmount, 0) * 100) / 100
      return {
        building: b,
        orderCount: matchingOrders.length,
        revenue,
      }
    })
  }, [orders, visibleBuildings])

  const ownerTotals = useMemo(() => {
    const totalRevenue = buildingStats.reduce((s, x) => s + x.revenue, 0)
    const totalOrders = buildingStats.reduce((s, x) => s + x.orderCount, 0)
    const totalCapacity = visibleBuildings.reduce(
      (s, b) => s + b.kitchenCapacityPerSlot,
      0,
    )
    const best = [...buildingStats].sort((a, b) => b.revenue - a.revenue)[0]
    return { totalRevenue, totalOrders, totalCapacity, best }
  }, [buildingStats, visibleBuildings])

  const openCreate = () => {
    setFloorCountInput('10')
    setEditing(emptyBuilding())
  }

  const openEdit = (b: Building) => {
    setFloorCountInput(String(b.floors.length))
    setEditing({ ...b })
  }

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    if (!editing || !editing.name.trim()) return
    const count = Math.min(60, Math.max(1, Number(floorCountInput) || 8))
    const floors = Array.from({ length: count }, (_, idx) => idx + 1)
    upsertBuilding({
      ...editing,
      name: editing.name.trim(),
      towerName: editing.towerName.trim() || 'Main Tower',
      businessPark: editing.businessPark.trim() || 'Corporate Business Park',
      floors,
      activePromotion: editing.activePromotion?.trim() || undefined,
    })
    setNotice(`Saved building configuration for "${editing.name.trim()}".`)
    setEditing(null)
  }

  const isBranchScoped =
    roles.includes('branch_manager') &&
    !roles.includes('super_admin') &&
    !roles.includes('business_owner')

  return (
    <div className="space-y-6">
      {/* Branch Manager Scope Banner / Demo Role Switcher */}
      <GlassCard className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isBranchScoped ? 'warning' : 'brand'}>
              <ShieldCheck className="h-3 w-3" />
              {isBranchScoped
                ? 'Branch Manager Scope (Assigned Buildings Only)'
                : 'Central Business Owner View (All Buildings)'}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Showing {visibleBuildings.length} of {buildings.length} commercial buildings based
            on role permissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isSupabaseLive && (
            <>
              <Button
                type="button"
                size="sm"
                variant={!isBranchScoped ? 'brand' : 'glass'}
                onClick={() => signInDemoCustomer('business_owner', [])}
              >
                Owner (All Towers)
              </Button>
              <Button
                type="button"
                size="sm"
                variant={isBranchScoped ? 'brand' : 'glass'}
                onClick={() => signInDemoCustomer('branch_manager', ['bld-cyber-a'])}
              >
                Tower A Branch Manager
              </Button>
            </>
          )}
          {!isBranchScoped && (
            <Button type="button" size="sm" variant="primary" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" />
              Add Building
            </Button>
          )}
        </div>
      </GlassCard>

      {/* Central Owner KPI Rollup */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard variant="elevated" glowBorder className="space-y-1">
          <p className="text-xs text-[var(--text-muted)]">All-Building Revenue</p>
          <p className="font-mono text-2xl font-bold text-orange-400">
            {formatCurrency(ownerTotals.totalRevenue)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {ownerTotals.totalOrders} completed/active orders
          </p>
        </GlassCard>

        <GlassCard className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Best Performing Building</span>
            <Crown className="h-4 w-4 text-amber-400" />
          </div>
          <p className="font-display text-lg font-bold truncate">
            {ownerTotals.best?.building.name ?? 'N/A'}
          </p>
          <p className="font-mono text-xs text-emerald-400">
            {formatCurrency(ownerTotals.best?.revenue ?? 0)}
          </p>
        </GlassCard>

        <GlassCard className="space-y-1">
          <p className="text-xs text-[var(--text-muted)]">Combined Kitchen Capacity</p>
          <p className="font-mono text-2xl font-bold">
            {ownerTotals.totalCapacity} / slot
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Across {visibleBuildings.length} active branch(es)
          </p>
        </GlassCard>

        <GlassCard className="space-y-1">
          <p className="text-xs text-[var(--text-muted)]">Delivery Coverage</p>
          <p className="font-mono text-2xl font-bold">
            {visibleBuildings.filter((b) => b.isDeliveryAvailable).length} /{' '}
            {visibleBuildings.length} Live
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Building-level toggles sync immediately
          </p>
        </GlassCard>
      </div>

      {notice && (
        <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-400">
          {notice}
        </p>
      )}

      {/* Building Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {buildingStats.map(({ building: b, orderCount, revenue }) => (
          <GlassCard key={b.id} className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Building2 className="h-4 w-4 text-orange-400" />
                  <h2 className="font-display text-base font-bold">{b.name}</h2>
                  <Badge variant={b.isDeliveryAvailable ? 'success' : 'warning'}>
                    {b.isDeliveryAvailable ? 'Delivering' : 'Pickup Only'}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {b.towerName} • {b.businessPark} • {b.floors.length} floors
                </p>
              </div>

              <div className="text-right">
                <p className="font-mono text-base font-bold text-orange-400">
                  {formatCurrency(revenue)}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">{orderCount} orders</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-xs">
              <div>
                <span className="text-[10px] text-[var(--text-muted)]">Delivery Fee / ETA</span>
                <p className="font-mono font-semibold">
                  {formatCurrency(b.deliveryFee)} • ~{b.estimatedTransitMinutes}m
                </p>
              </div>
              <div>
                <span className="text-[10px] text-[var(--text-muted)]">Kitchen &amp; Cap</span>
                <p className="font-semibold truncate">
                  {b.kitchenName} ({b.kitchenCapacityPerSlot})
                </p>
              </div>
              <div>
                <span className="text-[10px] text-[var(--text-muted)]">Branch Hours</span>
                <p>{b.openHours}</p>
              </div>
              <div>
                <span className="text-[10px] text-[var(--text-muted)]">Delivery Team</span>
                <p className="truncate">{b.assignedDeliveryTeam ?? 'Unassigned'}</p>
              </div>
            </div>

            {b.activePromotion && (
              <p className="flex items-center gap-1.5 text-xs text-violet-300">
                <Sparkles className="h-3.5 w-3.5 text-orange-400" />
                {b.activePromotion}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-glass)] pt-3">
              <Button
                type="button"
                size="sm"
                variant="glass"
                onClick={() => toggleBuildingDelivery(b.id)}
              >
                {b.isDeliveryAvailable ? 'Pause Delivery' : 'Enable Delivery'}
              </Button>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="glass"
                  aria-label={`Edit ${b.name}`}
                  onClick={() => openEdit(b)}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </Button>
                {!isBranchScoped && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete ${b.name}`}
                    onClick={() => {
                      const res = deleteBuilding(b.id)
                      if (!res.ok) setNotice(res.error ?? 'Could not delete.')
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-rose-400" />
                  </Button>
                )}
              </div>
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Add / Edit Building Modal */}
      <GlassModal
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
        title={
          editing && buildings.some((b) => b.id === editing.id)
            ? `Configure ${editing.name}`
            : 'Add Office Building / Branch'
        }
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <GlassInput
                label="Building Name"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              />
              <GlassInput
                label="Tower Name"
                required
                value={editing.towerName}
                onChange={(e) => setEditing({ ...editing, towerName: e.target.value })}
              />
              <GlassInput
                label="Business Park"
                value={editing.businessPark}
                onChange={(e) => setEditing({ ...editing, businessPark: e.target.value })}
              />
              <GlassInput
                label="Number of Floors"
                type="number"
                min={1}
                max={60}
                value={floorCountInput}
                onChange={(e) => setFloorCountInput(e.target.value)}
              />
              <GlassInput
                label="Delivery Fee (INR)"
                type="number"
                min={0}
                value={editing.deliveryFee}
                onChange={(e) =>
                  setEditing({ ...editing, deliveryFee: Number(e.target.value) || 0 })
                }
              />
              <GlassInput
                label="Transit Time (Minutes)"
                type="number"
                min={1}
                value={editing.estimatedTransitMinutes}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    estimatedTransitMinutes: Number(e.target.value) || 5,
                  })
                }
              />
              <GlassInput
                label="Assigned Kitchen"
                value={editing.kitchenName}
                onChange={(e) => setEditing({ ...editing, kitchenName: e.target.value })}
              />
              <GlassInput
                label="Kitchen Capacity / Slot"
                type="number"
                min={5}
                value={editing.kitchenCapacityPerSlot}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    kitchenCapacityPerSlot: Number(e.target.value) || 20,
                  })
                }
              />
              <GlassInput
                label="Branch Operating Hours"
                value={editing.openHours}
                onChange={(e) => setEditing({ ...editing, openHours: e.target.value })}
              />
              <GlassInput
                label="Assigned Delivery Team"
                value={editing.assignedDeliveryTeam ?? ''}
                onChange={(e) =>
                  setEditing({ ...editing, assignedDeliveryTeam: e.target.value })
                }
              />
            </div>

            <GlassInput
              label="Building-Specific Promotion Banner"
              placeholder="e.g. Free Chai on Tower A Lunch Orders"
              value={editing.activePromotion ?? ''}
              onChange={(e) =>
                setEditing({ ...editing, activePromotion: e.target.value })
              }
            />

            <label className="flex items-center gap-2.5 rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isDeliveryAvailable}
                onChange={(e) =>
                  setEditing({ ...editing, isDeliveryAvailable: e.target.checked })
                }
                className="h-4 w-4 rounded accent-[var(--primary)]"
              />
              <span>Delivery Active (uncheck for Pickup Only)</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Building
              </Button>
            </div>
          </form>
        )}
      </GlassModal>
    </div>
  )
}
