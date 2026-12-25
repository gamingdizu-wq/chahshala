import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { roundCurrency } from '@/lib/pricing'
import {
  canCreditLoyaltyOnce,
  computeLoyaltyTier,
  validateWalletSpend,
} from '@/lib/retention'
import {
  RetentionContext,
  type RetentionContextValue,
} from '@/context/retention-context'
import type {
  CorporateWallet,
  LoyaltyTransaction,
  RetentionCampaign,
  WalletTransaction,
} from '@/types/retention'

const KEYS = {
  loyaltyTx: 'aetherbite-loyalty-tx-v1',
  wallets: 'aetherbite-corporate-wallets-v1',
  walletTx: 'aetherbite-wallet-tx-v1',
  campaigns: 'aetherbite-retention-campaigns-v1',
}

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage errors
  }
}

const NOW_ISO = new Date().toISOString()

const DEFAULT_LOYALTY_TX: LoyaltyTransaction[] = [
  {
    id: 'ltx-1',
    pointsDelta: 120,
    type: 'first_order',
    idempotencyKey: 'first_order_welcome',
    description: 'First Corporate Order Welcome Bonus',
    createdAt: NOW_ISO,
  },
  {
    id: 'ltx-2',
    pointsDelta: 200,
    type: 'referral',
    idempotencyKey: 'referral_bundle_2',
    description: 'Referral credits from 2 colleague signups',
    createdAt: NOW_ISO,
  },
]

const DEFAULT_WALLETS: CorporateWallet[] = [
  {
    id: 'cw-rohan',
    employeeName: 'Rohan Sharma',
    employeeEmail: 'rohan@aetherlabs.in',
    companyName: 'AetherLabs Tech Pvt Ltd',
    balance: 1850,
    dailyLimit: 350,
    monthlyLimit: 5000,
    dailySpent: 0,
    monthlySpent: 1150,
    isActive: true,
  },
  {
    id: 'cw-ananya',
    employeeName: 'Ananya Verma',
    employeeEmail: 'ananya@finedge.in',
    companyName: 'FinEdge Solutions',
    balance: 2400,
    dailyLimit: 400,
    monthlyLimit: 6000,
    dailySpent: 150,
    monthlySpent: 1600,
    isActive: true,
  },
]

const DEFAULT_WALLET_TX: WalletTransaction[] = [
  {
    id: 'wtx-1',
    walletId: 'cw-rohan',
    amount: 3000,
    direction: 'credit',
    description: 'Monthly Employer Meal Allowance (Dec)',
    createdAt: NOW_ISO,
  },
  {
    id: 'wtx-2',
    walletId: 'cw-rohan',
    amount: 1150,
    direction: 'debit',
    orderId: 'AB-2026-410510',
    description: 'Corporate meal orders',
    createdAt: NOW_ISO,
  },
]

const DEFAULT_CAMPAIGNS: RetentionCampaign[] = [
  {
    id: 'cmp-1',
    name: 'Lunch Win-Back 15%',
    targetSegment: 'inactive_14d',
    channel: 'whatsapp',
    promoCode: 'OFFICE15',
    sentCount: 28,
    conversionCount: 9,
    status: 'Active',
    createdAt: NOW_ISO,
  },
]

export function RetentionProvider({ children }: { children: ReactNode }) {
  const [loyaltyTransactions, setLoyaltyTransactions] = useState<LoyaltyTransaction[]>(
    () => readStorage(KEYS.loyaltyTx, DEFAULT_LOYALTY_TX),
  )
  const [corporateWallets, setCorporateWallets] = useState<CorporateWallet[]>(() =>
    readStorage(KEYS.wallets, DEFAULT_WALLETS),
  )
  const [walletTransactions, setWalletTransactions] = useState<WalletTransaction[]>(() =>
    readStorage(KEYS.walletTx, DEFAULT_WALLET_TX),
  )
  const [campaigns, setCampaigns] = useState<RetentionCampaign[]>(() =>
    readStorage(KEYS.campaigns, DEFAULT_CAMPAIGNS),
  )

  useEffect(() => writeStorage(KEYS.loyaltyTx, loyaltyTransactions), [loyaltyTransactions])
  useEffect(() => writeStorage(KEYS.wallets, corporateWallets), [corporateWallets])
  useEffect(() => writeStorage(KEYS.walletTx, walletTransactions), [walletTransactions])
  useEffect(() => writeStorage(KEYS.campaigns, campaigns), [campaigns])

  const pointsBalance = useMemo(
    () =>
      Math.max(
        0,
        loyaltyTransactions.reduce((sum, tx) => sum + tx.pointsDelta, 0),
      ),
    [loyaltyTransactions],
  )

  const lifetimeEarned = useMemo(
    () =>
      loyaltyTransactions
        .filter((tx) => tx.pointsDelta > 0)
        .reduce((sum, tx) => sum + tx.pointsDelta, 0),
    [loyaltyTransactions],
  )

  const tier = useMemo(() => computeLoyaltyTier(lifetimeEarned), [lifetimeEarned])
  const activeWallet = corporateWallets[0] ?? DEFAULT_WALLETS[0]

  const creditPointsOnce = useCallback<RetentionContextValue['creditPointsOnce']>(
    (params) => {
      if (params.points <= 0) {
        return { ok: false, reason: 'Credit points must be positive.' }
      }
      if (!canCreditLoyaltyOnce(loyaltyTransactions, params.idempotencyKey)) {
        return {
          ok: false,
          reason: `Points already credited for "${params.idempotencyKey}".`,
        }
      }
      const next: LoyaltyTransaction = {
        id: `ltx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pointsDelta: Math.round(params.points),
        type: params.type,
        idempotencyKey: params.idempotencyKey,
        description: params.description,
        createdAt: new Date().toISOString(),
      }
      setLoyaltyTransactions((prev) => [next, ...prev])
      return { ok: true }
    },
    [loyaltyTransactions],
  )

  const redeemPoints = useCallback<RetentionContextValue['redeemPoints']>(
    (points, orderId) => {
      const amt = Math.round(points)
      if (amt <= 0) return { ok: false, reason: 'Enter a positive point amount.' }
      if (amt > pointsBalance) {
        return { ok: false, reason: 'Insufficient reward points balance.' }
      }
      const next: LoyaltyTransaction = {
        id: `ltx-${Date.now()}`,
        pointsDelta: -amt,
        type: 'redeem',
        idempotencyKey: `redeem:${orderId ?? Date.now()}`,
        description: orderId
          ? `Redeemed for Order ${orderId}`
          : 'Redeemed reward points',
        createdAt: new Date().toISOString(),
      }
      setLoyaltyTransactions((prev) => [next, ...prev])
      return { ok: true }
    },
    [pointsBalance],
  )

  const spendFromWallet = useCallback<RetentionContextValue['spendFromWallet']>(
    (walletId, amount, orderId) => {
      const wallet = corporateWallets.find((w) => w.id === walletId)
      if (!wallet) {
        return {
          ok: false,
          coveredAmount: 0,
          employeeSelfPayAmount: amount,
          reason: 'Corporate wallet not found.',
        }
      }
      const check = validateWalletSpend(wallet, amount)
      if (!check.ok || check.coveredAmount <= 0) {
        return check
      }

      setCorporateWallets((prev) =>
        prev.map((w) =>
          w.id === walletId
            ? {
                ...w,
                balance: roundCurrency(Math.max(0, w.balance - check.coveredAmount)),
                dailySpent: roundCurrency(w.dailySpent + check.coveredAmount),
                monthlySpent: roundCurrency(w.monthlySpent + check.coveredAmount),
              }
            : w,
        ),
      )

      setWalletTransactions((prev) => [
        {
          id: `wtx-${Date.now()}`,
          walletId,
          amount: check.coveredAmount,
          direction: 'debit',
          orderId,
          description:
            check.employeeSelfPayAmount > 0
              ? `Employer meal credit (Employee paid ₹${check.employeeSelfPayAmount} extra)`
              : `Order ${orderId} paid via corporate wallet`,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ])

      return check
    },
    [corporateWallets],
  )

  const topUpWallet = useCallback((walletId: string, amount: number, note = 'Employer top-up') => {
    if (amount <= 0) return
    const safeAmt = roundCurrency(amount)
    setCorporateWallets((prev) =>
      prev.map((w) =>
        w.id === walletId ? { ...w, balance: roundCurrency(w.balance + safeAmt) } : w,
      ),
    )
    setWalletTransactions((prev) => [
      {
        id: `wtx-${Date.now()}`,
        walletId,
        amount: safeAmt,
        direction: 'credit',
        description: note,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ])
  }, [])

  const updateWalletControls = useCallback<RetentionContextValue['updateWalletControls']>(
    (walletId, patch) => {
      setCorporateWallets((prev) =>
        prev.map((w) => (w.id === walletId ? { ...w, ...patch } : w)),
      )
    },
    [],
  )

  const createRetentionCampaign = useCallback<
    RetentionContextValue['createRetentionCampaign']
  >((params) => {
    const campaign: RetentionCampaign = {
      id: `cmp-${Date.now()}`,
      name: params.name.trim(),
      targetSegment: params.targetSegment,
      channel: params.channel,
      promoCode: params.promoCode.trim().toUpperCase(),
      sentCount: params.targetCount,
      conversionCount: 0,
      status: 'Active',
      createdAt: new Date().toISOString(),
    }
    setCampaigns((prev) => [campaign, ...prev])
    return campaign
  }, [])

  const updateRetentionCampaign = useCallback<
    RetentionContextValue['updateRetentionCampaign']
  >((id, patch) => {
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              ...patch,
              name: patch.name !== undefined ? patch.name.trim() : c.name,
              promoCode:
                patch.promoCode !== undefined
                  ? patch.promoCode.trim().toUpperCase()
                  : c.promoCode,
            }
          : c,
      ),
    )
  }, [])

  const deleteRetentionCampaign = useCallback<
    RetentionContextValue['deleteRetentionCampaign']
  >((id) => {
    setCampaigns((prev) => prev.filter((c) => c.id !== id))
  }, [])

  const value = useMemo<RetentionContextValue>(
    () => ({
      pointsBalance,
      lifetimeEarned,
      tier,
      loyaltyTransactions,
      corporateWallets,
      activeWallet,
      walletTransactions,
      campaigns,
      creditPointsOnce,
      redeemPoints,
      spendFromWallet,
      topUpWallet,
      updateWalletControls,
      createRetentionCampaign,
      updateRetentionCampaign,
      deleteRetentionCampaign,
    }),
    [
      pointsBalance,
      lifetimeEarned,
      tier,
      loyaltyTransactions,
      corporateWallets,
      activeWallet,
      walletTransactions,
      campaigns,
      creditPointsOnce,
      redeemPoints,
      spendFromWallet,
      topUpWallet,
      updateWalletControls,
      createRetentionCampaign,
      updateRetentionCampaign,
      deleteRetentionCampaign,
    ],
  )

  return <RetentionContext.Provider value={value}>{children}</RetentionContext.Provider>
}
