export type UserRole =
  | 'customer'
  | 'super_admin'
  | 'business_owner'
  | 'branch_manager'
  | 'kitchen_manager'
  | 'delivery_manager'
  | 'finance_manager'
  | 'kitchen_staff'
  | 'delivery_staff'

export interface UserProfile {
  id: string
  email: string
  fullName: string
  phoneNumber: string
  companyName: string
  defaultBuildingId: string
  avatarUrl?: string
  referralCode: string
  emailVerified: boolean
  isDemoAccount: boolean
  createdAt: string
}

export interface NotificationPreferences {
  inApp: boolean
  emailUpdates: boolean
  whatsappUpdates: boolean
  smsUpdates: boolean
  promotionalMarketing: boolean
}

export interface LoyaltySummary {
  pointsBalance: number
  tier: 'Silver' | 'Gold' | 'Platinum'
  referralCount: number
  lifetimeCreditsEarned: number
}

export interface SubscriptionPreview {
  id: string
  planName: string
  cadence: 'Daily' | 'Weekly' | 'Monthly'
  status: 'Active' | 'Paused'
  remainingMeals: number
  nextDeliveryLabel: string
}

export interface ReferralEntry {
  id: string
  referredName: string
  status: 'Pending' | 'Credited'
  rewardPoints: number
  dateLabel: string
}
