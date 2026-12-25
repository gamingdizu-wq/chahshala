import { useMemo, useState, type FormEvent } from 'react'
import {
  Award,
  Edit3,
  Megaphone,
  PauseCircle,
  PlayCircle,
  PlusCircle,
  Trash2,
  TrendingUp,
  UserCheck,
  Wallet,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { useOrdering } from '@/context/ordering-context'
import { useRetention } from '@/context/retention-context'
import { computeRetentionInsights } from '@/lib/retention'
import { formatCurrency } from '@/lib/utils'
import type { RetentionCampaign } from '@/types/retention'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { GlassInput } from '@/components/ui/input'
import { GlassModal } from '@/components/ui/modal'

export function AdminRetentionTab() {
  const { orders } = useOrdering()
  const { notificationPrefs } = useAuth()
  const {
    pointsBalance,
    tier,
    corporateWallets,
    topUpWallet,
    updateWalletControls,
    campaigns,
    createRetentionCampaign,
    updateRetentionCampaign,
    deleteRetentionCampaign,
  } = useRetention()

  const [topUpAmount, setTopUpAmount] = useState('500')
  const [cmpName, setCmpName] = useState('')
  const [cmpSegment, setCmpSegment] =
    useState<RetentionCampaign['targetSegment']>('inactive_14d')
  const [cmpChannel, setCmpChannel] =
    useState<RetentionCampaign['channel']>('whatsapp')
  const [cmpPromo, setCmpPromo] = useState('OFFICE15')
  const [editingCampaign, setEditingCampaign] = useState<RetentionCampaign | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [referenceNow] = useState(() => Date.now())

  const insights = useMemo(
    () => computeRetentionInsights(orders, 14, referenceNow),
    [orders, referenceNow],
  )

  const totalWalletLiability = corporateWallets.reduce((s, w) => s + w.balance, 0)
  const totalCompanyBilled = corporateWallets.reduce((s, w) => s + w.monthlySpent, 0)

  const handleLaunchCampaign = (e: FormEvent) => {
    e.preventDefault()
    if (!cmpName.trim()) return
    const targetCount =
      cmpSegment === 'inactive_14d'
        ? Math.max(1, insights.inactiveCustomers.length)
        : Math.max(1, insights.customers.length)

    const created = createRetentionCampaign({
      name: cmpName,
      targetSegment: cmpSegment,
      channel: cmpChannel,
      promoCode: cmpPromo,
      targetCount,
    })
    setCmpName('')
    setNotice(
      `Launched "${created.name}" (${created.channel}) to consented segment (${created.sentCount} recipients).`,
    )
  }

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard variant="elevated" glowBorder className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Repeat Purchase Rate</span>
            <UserCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-mono text-2xl font-bold">{insights.repeatRatePercent}%</p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {insights.inactiveCustomers.length} inactive (14+ days)
          </p>
        </GlassCard>

        <GlassCard className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Avg Customer Lifetime Value</span>
            <TrendingUp className="h-4 w-4 text-orange-400" />
          </div>
          <p className="font-mono text-2xl font-bold text-orange-400">
            {formatCurrency(insights.avgClv)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Across {insights.customers.length} active buyers
          </p>
        </GlassCard>

        <GlassCard className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Corporate Wallet Pool</span>
            <Wallet className="h-4 w-4 text-blue-400" />
          </div>
          <p className="font-mono text-2xl font-bold">
            {formatCurrency(totalWalletLiability)}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Monthly billed: {formatCurrency(totalCompanyBilled)}
          </p>
        </GlassCard>

        <GlassCard className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Active Loyalty Pool</span>
            <Award className="h-4 w-4 text-violet-400" />
          </div>
          <p className="font-mono text-2xl font-bold">{pointsBalance} pts</p>
          <p className="text-[11px] text-[var(--text-muted)]">Sample tier: {tier}</p>
        </GlassCard>
      </div>

      {notice && (
        <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-400">
          {notice}
        </p>
      )}

      {/* Corporate Employee Wallets Administration */}
      <GlassCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">
              Corporate Employee Wallet Controls &amp; Company Billing
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Add employer meal credits, enforce daily/monthly spending caps, or freeze wallets.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="admin-topup-amt" className="text-[var(--text-muted)]">
              Top-Up (INR):
            </label>
            <input
              id="admin-topup-amt"
              type="number"
              min={50}
              value={topUpAmount}
              onChange={(e) => setTopUpAmount(e.target.value)}
              className="h-9 w-24 rounded-xl glass-surface px-2.5 font-mono text-xs"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {corporateWallets.map((w) => (
            <div
              key={w.id}
              className="rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4 space-y-3 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-bold">{w.employeeName}</p>
                  <p className="text-[var(--text-muted)]">
                    {w.companyName} • {w.employeeEmail}
                  </p>
                </div>
                <Badge variant={w.isActive ? 'success' : 'danger'}>
                  {w.isActive ? 'Active' : 'Frozen'}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg-elevated)] p-2.5">
                <div>
                  <span className="text-[10px] text-[var(--text-muted)]">Balance</span>
                  <p className="font-mono font-bold text-emerald-400">
                    {formatCurrency(w.balance)}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-muted)]">Daily Cap</span>
                  <p className="font-mono font-bold">
                    {formatCurrency(w.dailySpent)}/{formatCurrency(w.dailyLimit)}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-muted)]">Monthly Cap</span>
                  <p className="font-mono font-bold">
                    {formatCurrency(w.monthlySpent)}/{formatCurrency(w.monthlyLimit)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    const amt = Math.max(50, Number(topUpAmount) || 500)
                    topUpWallet(w.id, amt, `Admin Employer Credit (${w.companyName})`)
                    setNotice(`Credited ${formatCurrency(amt)} to ${w.employeeName}'s wallet.`)
                  }}
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Add {formatCurrency(Math.max(50, Number(topUpAmount) || 500))}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="glass"
                  onClick={() =>
                    updateWalletControls(w.id, { dailyLimit: w.dailyLimit + 100 })
                  }
                >
                  +₹100 Daily Cap
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={w.isActive ? 'danger' : 'brand'}
                  onClick={() => updateWalletControls(w.id, { isActive: !w.isActive })}
                >
                  {w.isActive ? 'Freeze' : 'Unfreeze'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Retention & Win-Back Campaigns */}
      <div className="grid gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Megaphone className="h-5 w-5 text-orange-400" />
              Win-Back &amp; Retention Campaign
            </h2>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Promotional messages are dispatched only to customers with marketing consent
            (current user consent:{' '}
            <strong>{notificationPrefs.promotionalMarketing ? 'Opted In' : 'Opted Out'}</strong>
            ).
          </p>
          <form onSubmit={handleLaunchCampaign} className="space-y-3">
            <GlassInput
              id="create-campaign-name"
              label="Campaign Name"
              required
              placeholder="e.g. Come Back For Free Chai"
              value={cmpName}
              onChange={(e) => setCmpName(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="cmp-segment"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Segment
                </label>
                <select
                  id="cmp-segment"
                  value={cmpSegment}
                  onChange={(e) =>
                    setCmpSegment(
                      e.target.value as RetentionCampaign['targetSegment'],
                    )
                  }
                  className="h-11 w-full rounded-xl glass-surface px-3 text-xs text-[var(--text-primary)]"
                >
                  <option value="inactive_14d" className="bg-slate-900 text-white">
                    Inactive 14+ Days
                  </option>
                  <option value="repeat_vip" className="bg-slate-900 text-white">
                    Repeat VIP Buyers
                  </option>
                  <option value="all_consented" className="bg-slate-900 text-white">
                    All Consented Users
                  </option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="cmp-channel"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Channel
                </label>
                <select
                  id="cmp-channel"
                  value={cmpChannel}
                  onChange={(e) =>
                    setCmpChannel(e.target.value as RetentionCampaign['channel'])
                  }
                  className="h-11 w-full rounded-xl glass-surface px-3 text-xs text-[var(--text-primary)]"
                >
                  <option value="whatsapp" className="bg-slate-900 text-white">
                    WhatsApp
                  </option>
                  <option value="email" className="bg-slate-900 text-white">
                    Email
                  </option>
                  <option value="in_app" className="bg-slate-900 text-white">
                    In-App Banner
                  </option>
                </select>
              </div>
            </div>
            <GlassInput
              label="Coupon Code"
              value={cmpPromo}
              onChange={(e) => setCmpPromo(e.target.value)}
            />
            <Button type="submit" variant="primary" className="w-full">
              Launch Retention Campaign
            </Button>
          </form>
        </GlassCard>

        <GlassCard className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Active Campaigns &amp; CLV</h2>
            <Badge variant="info">{campaigns.length} campaigns</Badge>
          </div>
          {campaigns.length === 0 ? (
            <p className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4 text-xs text-[var(--text-muted)]">
              No retention campaigns configured yet. Launch one from the panel on the left.
            </p>
          ) : (
            <div className="space-y-2.5">
              {campaigns.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display font-bold">{c.name}</p>
                      <Badge
                        variant={
                          c.status === 'Active'
                            ? 'success'
                            : c.status === 'Paused'
                              ? 'warning'
                              : c.status === 'Completed'
                                ? 'info'
                                : 'default'
                        }
                      >
                        {c.status}
                      </Badge>
                    </div>
                    <p className="text-[var(--text-muted)]">
                      Segment: {c.targetSegment} • Channel: {c.channel} • Promo:{' '}
                      <span className="font-mono font-semibold text-[#D14836]">
                        {c.promoCode}
                      </span>
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Sent: {c.sentCount} • Conversions: {c.conversionCount}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={c.status === 'Active' ? 'glass' : 'brand'}
                      onClick={() => {
                        const nextStatus = c.status === 'Active' ? 'Paused' : 'Active'
                        updateRetentionCampaign(c.id, { status: nextStatus })
                        setNotice(`Campaign "${c.name}" marked ${nextStatus}.`)
                      }}
                    >
                      {c.status === 'Active' ? (
                        <>
                          <PauseCircle className="h-3.5 w-3.5" />
                          Pause
                        </>
                      ) : (
                        <>
                          <PlayCircle className="h-3.5 w-3.5" />
                          Activate
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="glass"
                      aria-label={`Edit ${c.name}`}
                      onClick={() => setEditingCampaign(c)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      aria-label={`Delete ${c.name}`}
                      onClick={() => {
                        deleteRetentionCampaign(c.id)
                        setNotice(`Deleted campaign "${c.name}".`)
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      <GlassModal
        open={Boolean(editingCampaign)}
        onOpenChange={(open) => {
          if (!open) setEditingCampaign(null)
        }}
        title={editingCampaign ? `Edit ${editingCampaign.name}` : 'Edit Campaign'}
        description="Update target segment, channel, promo code, or active status."
      >
        {editingCampaign && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!editingCampaign.name.trim()) return
              updateRetentionCampaign(editingCampaign.id, {
                name: editingCampaign.name,
                targetSegment: editingCampaign.targetSegment,
                channel: editingCampaign.channel,
                promoCode: editingCampaign.promoCode,
                status: editingCampaign.status,
              })
              setNotice(`Updated campaign "${editingCampaign.name}".`)
              setEditingCampaign(null)
            }}
            className="space-y-3"
          >
            <GlassInput
              id="edit-campaign-name"
              label="Campaign Name"
              required
              value={editingCampaign.name}
              onChange={(e) =>
                setEditingCampaign({ ...editingCampaign, name: e.target.value })
              }
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-cmp-segment"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Segment
                </label>
                <select
                  id="edit-cmp-segment"
                  value={editingCampaign.targetSegment}
                  onChange={(e) =>
                    setEditingCampaign({
                      ...editingCampaign,
                      targetSegment: e.target.value as RetentionCampaign['targetSegment'],
                    })
                  }
                  className="glass-input h-10 w-full rounded-xl px-3 text-xs"
                >
                  <option value="inactive_14d">Inactive 14+ Days</option>
                  <option value="repeat_vip">Repeat VIP Buyers</option>
                  <option value="all_consented">All Consented Users</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-cmp-channel"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Channel
                </label>
                <select
                  id="edit-cmp-channel"
                  value={editingCampaign.channel}
                  onChange={(e) =>
                    setEditingCampaign({
                      ...editingCampaign,
                      channel: e.target.value as RetentionCampaign['channel'],
                    })
                  }
                  className="glass-input h-10 w-full rounded-xl px-3 text-xs"
                >
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="in_app">In-App Banner</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <GlassInput
                label="Promo Code"
                value={editingCampaign.promoCode}
                onChange={(e) =>
                  setEditingCampaign({ ...editingCampaign, promoCode: e.target.value })
                }
              />
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-cmp-status"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Status
                </label>
                <select
                  id="edit-cmp-status"
                  value={editingCampaign.status}
                  onChange={(e) =>
                    setEditingCampaign({
                      ...editingCampaign,
                      status: e.target.value as RetentionCampaign['status'],
                    })
                  }
                  className="glass-input h-10 w-full rounded-xl px-3 text-xs"
                >
                  <option value="Active">Active</option>
                  <option value="Paused">Paused</option>
                  <option value="Draft">Draft</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="glass"
                onClick={() => setEditingCampaign(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Campaign
              </Button>
            </div>
          </form>
        )}
      </GlassModal>
    </div>
  )
}
