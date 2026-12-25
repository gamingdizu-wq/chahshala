import { createContext, useContext } from 'react'
import type {
  CorporateWallet,
  LoyaltyTier,
  LoyaltyTransaction,
  LoyaltyTransactionType,
  RetentionCampaign,
  WalletTransaction,
} from '@/types/retention'

export interface RetentionContextValue {
  pointsBalance: number
  lifetimeEarned: number
  tier: LoyaltyTier
  loyaltyTransactions: LoyaltyTransaction[]
  corporateWallets: CorporateWallet[]
  activeWallet: CorporateWallet
  walletTransactions: WalletTransaction[]
  campaigns: RetentionCampaign[]
  creditPointsOnce: (params: {
    points: number
    type: LoyaltyTransactionType
    idempotencyKey: string
    description: string
  }) => { ok: boolean; reason?: string }
  redeemPoints: (points: number, orderId?: string) => { ok: boolean; reason?: string }
  spendFromWallet: (
    walletId: string,
    amount: number,
    orderId: string,
  ) => {
    ok: boolean
    coveredAmount: number
    employeeSelfPayAmount: number
    reason?: string
  }
  topUpWallet: (walletId: string, amount: number, note?: string) => void
  updateWalletControls: (
    walletId: string,
    patch: Partial<Pick<CorporateWallet, 'dailyLimit' | 'monthlyLimit' | 'isActive'>>,
  ) => void
  createRetentionCampaign: (params: {
    name: string
    targetSegment: RetentionCampaign['targetSegment']
    channel: RetentionCampaign['channel']
    promoCode: string
    targetCount: number
  }) => RetentionCampaign
  updateRetentionCampaign: (
    id: string,
    patch: Partial<
      Pick<
        RetentionCampaign,
        'name' | 'targetSegment' | 'channel' | 'promoCode' | 'status'
      >
    >,
  ) => void
  deleteRetentionCampaign: (id: string) => void
}

export const RetentionContext = createContext<RetentionContextValue | undefined>(
  undefined,
)

export function useRetention(): RetentionContextValue {
  const ctx = useContext(RetentionContext)
  if (!ctx) {
    throw new Error('useRetention must be used within a RetentionProvider')
  }
  return ctx
}
