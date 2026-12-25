import { useState } from 'react'
import {
  Award,
  Building2,
  Gift,
  History,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { useRetention } from '@/context/retention-context'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GlassCard } from '@/components/ui/glass-card'
import { PageTransition } from '@/components/ui/states'

export function RewardsWalletPage() {
  const {
    pointsBalance,
    lifetimeEarned,
    tier,
    loyaltyTransactions,
    activeWallet,
    walletTransactions,
    creditPointsOnce,
    redeemPoints,
  } = useRetention()

  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const nextTierThreshold = tier === 'Silver' ? 500 : tier === 'Gold' ? 1500 : 1500
  const tierProgressPct = Math.min(
    100,
    Math.round((lifetimeEarned / nextTierThreshold) * 100),
  )

  const myWalletTx = walletTransactions.filter((t) => t.walletId === activeWallet.id)
  const dailyPct = Math.min(
    100,
    Math.round((activeWallet.dailySpent / Math.max(1, activeWallet.dailyLimit)) * 100),
  )
  const monthlyPct = Math.min(
    100,
    Math.round((activeWallet.monthlySpent / Math.max(1, activeWallet.monthlyLimit)) * 100),
  )

  const handleClaimBirthday = () => {
    const res = creditPointsOnce({
      points: 150,
      type: 'birthday',
      idempotencyKey: `birthday:${new Date().getFullYear()}`,
      description: 'Annual Birthday Celebration Reward',
    })
    setNotice(
      res.ok
        ? { ok: true, text: 'Claimed 150 Birthday Reward Points!' }
        : { ok: false, text: res.reason ?? 'Already claimed.' },
    )
  }

  const handleRedeemSample = () => {
    const res = redeemPoints(100)
    setNotice(
      res.ok
        ? { ok: true, text: 'Redeemed 100 points (₹100 voucher credit logged).' }
        : { ok: false, text: res.reason ?? 'Could not redeem.' },
    )
  }

  return (
    <PageTransition className="space-y-8">
      <div className="space-y-2">
        <Badge variant="accent">
          <Sparkles className="h-3 w-3" />
          Loyalty &amp; Corporate Wallet
        </Badge>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
          Rewards, Tiers &amp; Employee Meal Wallet
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Track Silver, Gold, and Platinum perks, redeem points, and view employer-sponsored
          meal credits and spending limits.
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            notice.ok
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-400'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Loyalty & Membership Card */}
        <GlassCard variant="elevated" glowBorder className="lg:col-span-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/30">
                <Award className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold">Chahshala Rewards</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Earn 1 point per ₹20 ordered
                </p>
              </div>
            </div>
            <Badge variant="brand">{tier} Tier</Badge>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Available Points
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-orange-400">
                {pointsBalance} pts
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Lifetime Earned
              </p>
              <p className="mt-1 font-mono text-2xl font-bold">{lifetimeEarned} pts</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-[var(--text-secondary)]">
              <span>Tier Progress ({tier})</span>
              <span className="font-mono">
                {lifetimeEarned} / {nextTierThreshold} pts
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-[var(--bg-subtle)] border border-[var(--border-glass)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-orange-500 transition-all"
                style={{ width: `${tierProgressPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="primary" onClick={handleClaimBirthday}>
              <Gift className="h-3.5 w-3.5" />
              Claim Birthday Bonus (+150 pts)
            </Button>
            <Button type="button" size="sm" variant="glass" onClick={handleRedeemSample}>
              Redeem 100 pts (₹100)
            </Button>
          </div>
        </GlassCard>

        {/* Corporate Employee Wallet Card */}
        <GlassCard variant="elevated" glowBorder className="lg:col-span-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
                <Wallet className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold">Corporate Employee Wallet</h2>
                <p className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                  <Building2 className="h-3 w-3 text-orange-400" />
                  {activeWallet.companyName} • {activeWallet.employeeName}
                </p>
              </div>
            </div>
            <Badge variant={activeWallet.isActive ? 'success' : 'danger'}>
              {activeWallet.isActive ? 'Active' : 'Frozen'}
            </Badge>
          </div>

          <div className="rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] p-4">
            <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Employer-Funded Balance
            </p>
            <p className="mt-1 font-mono text-3xl font-bold text-emerald-400">
              {formatCurrency(activeWallet.balance)}
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between">
                <span>Daily Spending Limit</span>
                <span className="font-mono font-semibold">
                  {formatCurrency(activeWallet.dailySpent)} /{' '}
                  {formatCurrency(activeWallet.dailyLimit)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-blue-500"
                  style={{ width: `${dailyPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <span>Monthly Spending Limit</span>
                <span className="font-mono font-semibold">
                  {formatCurrency(activeWallet.monthlySpent)} /{' '}
                  {formatCurrency(activeWallet.monthlyLimit)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-violet-500"
                  style={{ width: `${monthlyPct}%` }}
                />
              </div>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Transaction Histories */}
      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="space-y-3">
          <h3 className="flex items-center gap-2 font-display text-base font-bold">
            <History className="h-4 w-4 text-orange-400" />
            Reward Transaction History
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {loyaltyTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold">{tx.description}</p>
                  <p className="text-[11px] capitalize text-[var(--text-muted)]">
                    {tx.type.replace(/_/g, ' ')}
                  </p>
                </div>
                <span
                  className={`font-mono font-bold ${
                    tx.pointsDelta >= 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta} pts
                </span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="space-y-3">
          <h3 className="flex items-center gap-2 font-display text-base font-bold">
            <History className="h-4 w-4 text-blue-400" />
            Corporate Wallet Ledger
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {myWalletTx.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-glass)] bg-[var(--bg-subtle)] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold">{tx.description}</p>
                  {tx.orderId && (
                    <p className="font-mono text-[11px] text-[var(--text-muted)]">
                      Order {tx.orderId}
                    </p>
                  )}
                </div>
                <span
                  className={`font-mono font-bold ${
                    tx.direction === 'credit' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {tx.direction === 'credit' ? '+' : '-'}
                  {formatCurrency(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </PageTransition>
  )
}
