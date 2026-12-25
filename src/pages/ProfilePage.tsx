import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Award,
  Bell,
  Building2,
  CalendarClock,
  Copy,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Trash2,
  User,
} from 'lucide-react'
import { BUILDINGS } from '@/data/catalog'
import { useAuth } from '@/context/auth-context'
import { useOrdering } from '@/context/ordering-context'
import { cn, formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { EmptyState, PageTransition } from '@/components/ui/states'

type ProfileTab = 'overview' | 'addresses' | 'orders' | 'favourites' | 'preferences'

export function ProfilePage() {
  const navigate = useNavigate()
  const {
    user,
    roles,
    signOut,
    updateProfile,
    notificationPrefs,
    updateNotificationPrefs,
    loyalty,
    subscriptions,
    referrals,
  } = useAuth()

  const {
    products,
    savedAddresses,
    selectedAddressId,
    selectAddress,
    saveOfficeAddress,
    deleteSavedAddress,
    orders,
    reorderFromOrder,
    favouriteIds,
    toggleFavourite,
    addToCart,
    setCartOpen,
  } = useOrdering()

  const [activeTab, setActiveTab] = useState<ProfileTab>('overview')
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '')
  const [companyName, setCompanyName] = useState(user?.companyName ?? '')
  const [defaultBuildingId, setDefaultBuildingId] = useState(
    user?.defaultBuildingId ?? BUILDINGS[0].id,
  )
  const [profileNotice, setProfileNotice] = useState<string | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)

  // New office address inline form
  const [newLabel, setNewLabel] = useState('')
  const [newBuildingId, setNewBuildingId] = useState(BUILDINGS[0].id)
  const [newFloor, setNewFloor] = useState('4')
  const [newOffice, setNewOffice] = useState('')

  if (!user) {
    return null
  }

  const favouriteProducts = products.filter((p) => favouriteIds.includes(p.id))

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    const res = await updateProfile({
      fullName,
      phoneNumber,
      companyName,
      defaultBuildingId,
    })
    setProfileNotice(res.message)
  }

  const handleAddAddress = (e: FormEvent) => {
    e.preventDefault()
    if (!newLabel.trim() || !newOffice.trim()) return
    const building = BUILDINGS.find((b) => b.id === newBuildingId) ?? BUILDINGS[0]
    saveOfficeAddress({
      label: newLabel.trim(),
      buildingId: building.id,
      buildingName: building.name,
      towerName: building.towerName,
      floorNumber: newFloor,
      officeNumber: newOffice.trim(),
      companyName: companyName || 'Corporate Office',
      customerName: fullName || user.fullName || 'Customer',
      phoneNumber: phoneNumber || user.phoneNumber || '9876501234',
      deliveryInstructions: '',
      deliveryMode: 'desk',
    })
    setNewLabel('')
    setNewOffice('')
  }

  const handleCopyReferral = async () => {
    try {
      await navigator.clipboard.writeText(user.referralCode)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2000)
    } catch {
      // Clipboard may be unavailable
    }
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/auth')
  }

  return (
    <PageTransition className="space-y-6">
      {/* Profile Header */}
      <GlassCard variant="elevated" glowBorder className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-orange-500 text-white font-display text-xl font-bold shadow-lg">
            {(user.fullName || user.email || 'U').slice(0, 1).toUpperCase()}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold">
                {user.fullName || 'Corporate Customer'}
              </h1>
              <Badge variant={user.isDemoAccount ? 'warning' : 'success'}>
                {user.isDemoAccount ? 'Demo Profile' : 'Verified Account'}
              </Badge>
              <Badge variant="brand">{loyalty.tier} Member</Badge>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {user.email} • Roles: {roles.join(', ')}
            </p>
          </div>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </GlassCard>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Profile sections">
        {(
          [
            { id: 'overview', label: 'Profile & Loyalty', icon: <User className="h-3.5 w-3.5" /> },
            { id: 'addresses', label: `Addresses (${savedAddresses.length})`, icon: <MapPin className="h-3.5 w-3.5" /> },
            { id: 'orders', label: `Order History (${orders.length})`, icon: <Package className="h-3.5 w-3.5" /> },
            { id: 'favourites', label: `Favourites (${favouriteProducts.length})`, icon: <Heart className="h-3.5 w-3.5" /> },
            { id: 'preferences', label: 'Notifications', icon: <Bell className="h-3.5 w-3.5" /> },
          ] as const
        ).map((tab) => (
          <Button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            variant={activeTab === tab.id ? 'brand' : 'glass'}
            size="sm"
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon}
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Tab 1: Profile Edit, Loyalty, Subscriptions & Referrals */}
      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-lg font-bold">Personal &amp; Work Details</h2>
            {profileNotice && (
              <p className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                {profileNotice}
              </p>
            )}
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <GlassInput
                  label="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                <GlassInput
                  label="Phone Number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                />
                <GlassInput
                  label="Company Name"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-building"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    Default Building
                  </label>
                  <select
                    id="profile-building"
                    value={defaultBuildingId}
                    onChange={(e) => setDefaultBuildingId(e.target.value)}
                    className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                  >
                    {BUILDINGS.map((b) => (
                      <option key={b.id} value={b.id} className="bg-slate-900 text-white">
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <Button type="submit" variant="primary">
                Save Profile Changes
              </Button>
            </form>
          </GlassCard>

          <div className="space-y-4 lg:col-span-5">
            {/* Loyalty & Referral Card */}
            <GlassCard variant="accent" className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-display text-base font-bold">
                  <Award className="h-5 w-5 text-orange-400" />
                  Loyalty &amp; Referrals
                </span>
                <Badge variant="brand">{loyalty.tier}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                  <p className="text-[11px] text-[var(--text-muted)]">Available Points</p>
                  <p className="font-mono text-xl font-bold text-orange-400">
                    {loyalty.pointsBalance} pts
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                  <p className="text-[11px] text-[var(--text-muted)]">Successful Referrals</p>
                  <p className="font-mono text-xl font-bold">{loyalty.referralCount}</p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3 py-2 text-xs">
                <div>
                  <span className="text-[var(--text-muted)]">Your Code: </span>
                  <span className="font-mono font-bold">{user.referralCode}</span>
                </div>
                <Button type="button" size="sm" variant="ghost" onClick={handleCopyReferral}>
                  <Copy className="h-3.5 w-3.5" />
                  {copiedCode ? 'Copied' : 'Copy'}
                </Button>
              </div>

              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Referral History
                </p>
                {referrals.map((ref) => (
                  <div
                    key={ref.id}
                    className="flex items-center justify-between text-xs text-[var(--text-secondary)]"
                  >
                    <span>
                      {ref.referredName} ({ref.dateLabel})
                    </span>
                    <Badge variant="success">+{ref.rewardPoints} pts</Badge>
                  </div>
                ))}
              </div>
            </GlassCard>

            {/* Active Subscriptions Summary */}
            <GlassCard className="space-y-3">
              <div className="flex items-center gap-2 font-display text-base font-bold">
                <CalendarClock className="h-5 w-5 text-violet-400" />
                Active Meal Subscriptions
              </div>
              {subscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{sub.planName}</span>
                    <Badge variant="success">{sub.status}</Badge>
                  </div>
                  <p className="text-[var(--text-muted)]">
                    {sub.cadence} • {sub.remainingMeals} meals remaining • Next:{' '}
                    {sub.nextDeliveryLabel}
                  </p>
                </div>
              ))}
            </GlassCard>
          </div>
        </div>
      )}

      {/* Tab 2: Saved Office Addresses */}
      {activeTab === 'addresses' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {savedAddresses.map((addr) => {
              const isSelected = addr.id === selectedAddressId
              return (
                <GlassCard
                  key={addr.id}
                  className={cn(
                    'flex items-center justify-between gap-4',
                    isSelected && 'border-orange-400/60',
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-orange-400" />
                      <span className="font-display font-bold">{addr.label}</span>
                      {isSelected && <Badge variant="accent">Active Default</Badge>}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {addr.buildingName} • Floor {addr.floorNumber}, Office{' '}
                      {addr.officeNumber}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {addr.companyName} • {addr.deliveryMode}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!isSelected && (
                      <Button
                        type="button"
                        size="sm"
                        variant="glass"
                        onClick={() => selectAddress(addr.id)}
                      >
                        Select
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Delete ${addr.label}`}
                      onClick={() => deleteSavedAddress(addr.id)}
                    >
                      <Trash2 className="h-4 w-4 text-rose-400" />
                    </Button>
                  </div>
                </GlassCard>
              )
            })}
          </div>

          <GlassCard className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-lg font-bold">Add Office Address</h2>
            <form onSubmit={handleAddAddress} className="space-y-3">
              <GlassInput
                label="Address Label"
                required
                placeholder="e.g. Conference Room 4"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
              />
              <div className="space-y-1.5">
                <label
                  htmlFor="new-addr-building"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Building
                </label>
                <select
                  id="new-addr-building"
                  value={newBuildingId}
                  onChange={(e) => setNewBuildingId(e.target.value)}
                  className="h-11 w-full rounded-xl glass-surface px-3 text-sm text-[var(--text-primary)]"
                >
                  {BUILDINGS.map((b) => (
                    <option key={b.id} value={b.id} className="bg-slate-900 text-white">
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <GlassInput
                  label="Floor"
                  required
                  value={newFloor}
                  onChange={(e) => setNewFloor(e.target.value)}
                />
                <GlassInput
                  label="Office / Desk"
                  required
                  placeholder="405-C"
                  value={newOffice}
                  onChange={(e) => setNewOffice(e.target.value)}
                />
              </div>
              <Button type="submit" variant="primary" className="w-full">
                <Plus className="h-4 w-4" />
                Save Office Address
              </Button>
            </form>
          </GlassCard>
        </div>
      )}

      {/* Tab 3: Order History & One-Click Reorder */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <EmptyState
              title="No past orders yet"
              description="Place your first corporate meal order to track status updates and reorder in one click."
              actionLabel="Browse Menu"
              onAction={() => navigate('/menu')}
            />
          ) : (
            orders.map((order) => (
              <GlassCard key={order.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-sm font-bold">{order.id}</span>
                    <p className="text-xs text-[var(--text-muted)]">
                      {order.address.buildingName}, Floor {order.address.floorNumber} •{' '}
                      {order.items.length} item(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="brand">{order.status}</Badge>
                    <span className="font-mono text-sm font-bold text-orange-400">
                      {formatCurrency(order.totalAmount)}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => reorderFromOrder(order)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reorder
                    </Button>
                  </div>
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  {order.items.map((i) => `${i.productName} × ${i.quantity}`).join(' • ')}
                </div>
              </GlassCard>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Favourite Products */}
      {activeTab === 'favourites' && (
        <div className="space-y-4">
          {favouriteProducts.length === 0 ? (
            <EmptyState
              title="No favourite dishes saved"
              description="Tap the heart icon on any menu dish to save it here for rapid daily ordering."
              actionLabel="Explore Menu"
              onAction={() => navigate('/menu')}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {favouriteProducts.map((prod) => (
                <GlassCard key={prod.id} className="flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display font-bold">{prod.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">{prod.categoryName}</p>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove ${prod.name} from favourites`}
                      onClick={() => toggleFavourite(prod.id)}
                    >
                      <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="font-mono font-bold">
                      {formatCurrency(prod.discountedPrice ?? prod.price)}
                    </span>
                    <div className="flex gap-2">
                      <Button asChild size="sm" variant="glass">
                        <Link to={`/menu?category=${prod.categorySlug}`}>View</Link>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        disabled={!prod.isAvailable}
                        onClick={() => {
                          addToCart(prod)
                          setCartOpen(true)
                        }}
                      >
                        Add
                      </Button>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Notification Preferences */}
      {activeTab === 'preferences' && (
        <GlassCard className="max-w-2xl space-y-4">
          <h2 className="font-display text-lg font-bold">Notification &amp; Consent Settings</h2>
          <div className="space-y-3">
            {(
              [
                {
                  key: 'inApp',
                  title: 'In-App Live Order Alerts',
                  desc: 'Instant status updates inside Chahshala',
                },
                {
                  key: 'whatsappUpdates',
                  title: 'WhatsApp Order Notifications',
                  desc: 'Receive accepted, preparing, and desk arrival messages',
                },
                {
                  key: 'emailUpdates',
                  title: 'Email Receipts & Invoices',
                  desc: 'Order confirmation and GST invoice copies',
                },
                {
                  key: 'smsUpdates',
                  title: 'SMS Fallback Alerts',
                  desc: 'Optional SMS when desk delivery arrives',
                },
                {
                  key: 'promotionalMarketing',
                  title: 'Promotional Offers & Chef Drops (Consent)',
                  desc: 'Receive special corporate meal coupons and seasonal announcements',
                },
              ] as const
            ).map((item) => {
              const checked = notificationPrefs[item.key]
              return (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3.5 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold">{item.title}</p>
                    <p className="text-xs text-[var(--text-muted)]">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      updateNotificationPrefs({
                        ...notificationPrefs,
                        [item.key]: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-orange-500 cursor-pointer"
                  />
                </label>
              )
            })}
          </div>
        </GlassCard>
      )}
    </PageTransition>
  )
}
