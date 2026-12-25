export type LoyaltyTier = 'Silver' | 'Gold' | 'Platinum'

export type LoyaltyTransactionType =
  | 'order_earn'
  | 'redeem'
  | 'first_order'
  | 'birthday'
  | 'referral'
  | 'adjustment'

export interface LoyaltyTransaction {
  id: string
  pointsDelta: number
  type: LoyaltyTransactionType
  idempotencyKey: string
  description: string
  createdAt: string
}

export interface CorporateWallet {
  id: string
  employeeName: string
  employeeEmail: string
  companyName: string
  balance: number
  dailyLimit: number
  monthlyLimit: number
  dailySpent: number
  monthlySpent: number
  isActive: boolean
}

export interface WalletTransaction {
  id: string
  walletId: string
  amount: number
  direction: 'credit' | 'debit'
  orderId?: string
  description: string
  createdAt: string
}

export interface RetentionCampaign {
  id: string
  name: string
  targetSegment: 'inactive_14d' | 'repeat_vip' | 'all_consented'
  channel: 'in_app' | 'whatsapp' | 'email'
  promoCode: string
  sentCount: number
  conversionCount: number
  status: 'Draft' | 'Active' | 'Paused' | 'Completed'
  createdAt: string
}
